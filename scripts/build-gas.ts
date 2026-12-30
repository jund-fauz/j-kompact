/**
 * Builds j-kompact for Google Apps Script, without a bundler.
 *
 * Apps Script has no module system: every file shares one global scope and
 * `import` / `export` are syntax errors. Steps (one `.js` file per `.ts` file):
 *
 * 1. ts-to-jsdoc turns `src/` into JavaScript, with the TypeScript types written as JSDoc.
 * 2. The module syntax is removed and the JSDoc is adjusted to the Apps Script style
 *    (see `gas-jsdoc.ts`):
 *    - `import ...` lines are dropped: the other files are already in the global scope.
 *    - `export function` / `export class` become plain declarations.
 *    - `export const` becomes `var`, so the value is also visible to the projects
 *      that use the script as a library (they cannot see top-level `const` / `class`).
 * 3. tsc compiles it to ES2020: Apps Script does not support class fields / private fields (#),
 *    so they become `this.x = ...` assignments in the constructor.
 * 4. The code is formatted with ESLint (@stylistic): no semicolons,
 *    2 spaces, single quotes, `x => ...` without parentheses. The line breaks of the
 *    source (`if` bodies, multi-line ternaries) are kept.
 *
 * A `<name>.types.ts` file (type declarations only) is put into `<name>.js`, before its code.
 *
 * Usage: bun run build:gas  →  dist/gas/*.js (copy them into an Apps Script project)
 *
 * Other projects (kompact-auto) import `buildGas()` to build their own `src/` the same way.
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { availableParallelism, freemem } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { ESLint } from 'eslint'
import stylistic from '@stylistic/eslint-plugin'
import { adjustJsDoc } from './gas-jsdoc.ts'

// Apps Script code style
const eslint = new ESLint({
    overrideConfigFile: true,
    fix: true,
    overrideConfig: [{
      languageOptions: { ecmaVersion: 2022, sourceType: 'script' },
      plugins: { '@stylistic': stylistic },
      rules: {
        '@stylistic/semi': ['error', 'never'],
        '@stylistic/indent': ['error', 2, { SwitchCase: 1 }],
        '@stylistic/quotes': ['error', 'single', { avoidEscape: true }],
        '@stylistic/arrow-parens': ['error', 'as-needed'],
        '@stylistic/comma-dangle': ['error', 'never']
      }
    }]
  })

/**
 * Runs a command and stops the build if it fails.
 */
function run(command: string[]) {
  // From the project that builds (j-kompact, or kompact-auto that downloads this file from JSR),
  // so `bun x` finds the tools in its node_modules
  const result = Bun.spawnSync(command, { cwd: process.cwd(), stdout: 'inherit', stderr: 'inherit' })
  if (result.exitCode !== 0)
    throw Error(`${command.slice(0, 3).join(' ')} failed with exit code ${result.exitCode}`)
}

/**
 * Runs ts-to-jsdoc on the `.ts` files in at most 4 processes at the same time, with about the same amount of code each:
 * it handles every file on its own, so the result is the same as with one process. A process takes up to 1.6 GB, so there
 * are fewer when less than 2.5 GB of memory is free for each.
 */
async function tsToJsDoc(files: string[], outDir: string): Promise<void> {
  const count = Math.max(1, Math.min(4, availableParallelism(), files.length, Math.floor(freemem() / 2.5e9))),
    groups = Array.from({ length: count }, () => ({ size: 0, files: [] as string[] }))
  for (const { file, size } of files.map(file => ({ file, size: statSync(file).size })).sort((a, b) => b.size - a.size)) {
    const smallest = groups.reduce((a, b) => b.size < a.size ? b : a)
    smallest.files.push(file)
    smallest.size += size
  }
  mkdirSync(outDir, { recursive: true })
  const exitCodes = await Promise.all(groups.map(group =>
    // The folder of the output exists: `-f`
    Bun.spawn(['bun', join(import.meta.dir, 'ts-to-jsdoc.ts'), '-f', '-o', outDir, ...group.files], { cwd: process.cwd(), stdout: 'inherit', stderr: 'inherit' }).exited))
  if (exitCodes.some(exitCode => exitCode !== 0))
    throw Error(`ts-to-jsdoc failed with exit code ${exitCodes.join(', ')}`)
}

/**
 * Lists the `.js` files of a folder (sub folders included).
 */
function listJs(dir: string): string[] {
  return (readdirSync(dir, { recursive: true }) as string[]).filter(file => file.endsWith('.js'))
}

/**
 * Formats the code with the ESLint rules above.
 */
async function formatCode(code: string): Promise<string> {
  const [result] = await eslint.lintText(code)
  return result?.output ?? code
}

/**
 * ESLint does not indent the inside of comments: aligns every JSDoc line with its `/**`.
 */
function indentJsDoc(code: string): string {
  let indent: string | null = null
  return code.split('\n').map(line => {
    if (indent === null) {
      const start = line.match(/^(\s*)\/\*\*(?!.*\*\/)/)
      if (start)
        indent = start[1]!
      return line
    }
    const fixed = `${indent} ${line.trimStart()}`
    if (line.includes('*/'))
      indent = null
    return fixed
  }).join('\n')
}

/**
 * tsc drops blank lines. Puts one back: before every JSDoc block,
 * top-level declaration, and class method (with the comments right above them).
 */
function addBlankLines(code: string): string {
  const lines = code.split('\n'),
    result: string[] = []
  let inClass = false
  lines.forEach(line => {
    if (/^class /.test(line)) inClass = true
    else if (line === '}') inClass = false
    const isDeclaration = /^(\/\*\*|function |class |var |const |let )/.test(line),
      isMethod = inClass && /^  (static |get |set |async )*[#\w$]+\(.*\) \{$/.test(line) && !/^  (if|for|while|switch|catch)\b/.test(line),
      isMemberDoc = inClass && /^  \/\*\*/.test(line)
    if (isDeclaration || isMethod || isMemberDoc) {
      // Put the blank line above the comments that belong to this line
      let at = result.length
      while (at > 0 && /^\s*(\/\/|\*|\/\*\*)/.test(result[at - 1]!) && !/\*\/\s*$/.test(result[at - 1]!) || (at > 0 && /^\s*\/\//.test(result[at - 1]!)))
        at--
      const previous = result[at - 1]
      if (previous !== undefined && previous.trim() !== '' && !previous.trimEnd().endsWith('{') && !(isDeclaration && !line.startsWith('/**') && previous.trimEnd().endsWith('*/')) && !(isMethod && previous.trimEnd().endsWith('*/')))
        result.splice(at, 0, '')
    }
    result.push(line)
  })
  return result.join('\n')
}

/**
 * ts-to-jsdoc keeps only the implementation of an overloaded method or function, without the JSDoc above the first
 * overload: moves that JSDoc down to the implementation (the line that ends with `{`), so the built file keeps it.
 */
export function moveOverloadDocs(code: string): string {
  const lines = code.split('\n'),
    signature = /^\s*(export )?(static |function |async )*[\w$]+(<.*>)?\(.*\)(: .*)?$/
  for (let i = 0; i < lines.length; i++) {
    if (!/^\s*\/\*\*/.test(lines[i]!))
      continue
    let end = i
    while (end < lines.length && !lines[end]!.includes('*/'))
      end++
    // the overload signatures (no body) right after the JSDoc, blank lines between them allowed
    let next = end + 1, overloads = 0
    while (next < lines.length && (lines[next]!.trim() === '' || (signature.test(lines[next]!) && !lines[next]!.trimEnd().endsWith('{')))) {
      if (lines[next]!.trim() !== '')
        overloads++
      next++
    }
    if (!overloads || next >= lines.length || !lines[next]!.trimEnd().endsWith('{'))
      continue
    const doc = lines.splice(i, end - i + 1)
    lines.splice(next - doc.length, 0, ...doc)
    i = next
  }
  return lines.join('\n')
}

/**
 * Moves the `@template` tags of a JSDoc with `@overload` or `@typedef` above that tag: ts-to-jsdoc writes them below it, and
 * TypeScript then ignores the whole signature (the function becomes `(): any`), or reads the type as not generic (`any`).
 */
export function moveTemplates(code: string): string {
  return code.replace(/\/\*\*[\s\S]*?\*\//g, comment => {
    const lines = comment.split('\n'),
      owner = lines.findIndex(line => /^\s*\*\s*@(overload|typedef)\b/.test(line))
    if (owner < 0)
      return comment
    /** Checks whether a line below `@overload` / `@typedef` is a `@template` tag. */
    const isTemplate = (line: string, no: number) => no > owner && /^\s*\*\s*@template\b/.test(line)
    return [
      ...lines.slice(0, owner),
      ...lines.filter(isTemplate),
      ...lines.filter((line, no) => no >= owner && !isTemplate(line, no))
    ].join('\n')
  })
}

export type BuildGasOptions = {
  /** Folder of the TypeScript source. */
  srcDir: string
  /** Folder of the built `.js` files (emptied first). */
  outDir: string
  /** First line of every built file. */
  header: string
  /** Built files left out (e.g. `index.js`, which only re-exports the other files). */
  skippedFiles?: string[]
  /** Exported constants kept as `const` (not visible to the projects that use the script as a library). */
  keepConst?: string[]
  /**
   * Files copied as they are into `outDir` (e.g. the browser build of a dependency, which `import` removal leaves out).
   * `from` is a path from the working directory, `as` the file name in `outDir`.
   */
  copyFiles?: Array<{ from: string, as: string }>
}

/**
 * Builds the `.ts` files of `srcDir` into Apps Script files in `outDir`. Returns the names of the built files.
 */
export async function buildGas(options: BuildGasOptions): Promise<string[]> {
  const srcDir = resolve(options.srcDir),
    outDir = resolve(options.outDir),
    { header, skippedFiles = ['index.js'], keepConst = [], copyFiles = [] } = options,
    tmpDir = `${outDir}.tmp`,
    srcCopyDir = join(tmpDir, 'src'),
    jsDocDir = join(tmpDir, 'jsdoc'),
    scriptDir = join(tmpDir, 'script'),
    es2020Dir = join(tmpDir, 'es2020')

  rmSync(tmpDir, { recursive: true, force: true })
  rmSync(outDir, { recursive: true, force: true })

  // 1. TypeScript -> JavaScript with JSDoc types
  mkdirSync(tmpDir, { recursive: true })
  // ts-to-jsdoc crashes on a function named like an Object.prototype member (e.g. `toString`):
  // it runs on a copy of src/ where those names are renamed, and they are renamed back afterwards
  const renamed = ['toString'].map(name => ({ name, placeholder: `__jKompact_${name}__` }))
  for (const file of (readdirSync(srcDir, { recursive: true }) as string[]).filter(file => file.endsWith('.ts'))) {
    const code = renamed.reduce((code, { name, placeholder }) => code.replace(new RegExp(`(?<![.\\w$])${name}\\b`, 'g'), placeholder), moveOverloadDocs(readFileSync(join(srcDir, file), 'utf8').replace(/\r\n/g, '\n')))
    mkdirSync(dirname(join(srcCopyDir, file)), { recursive: true })
    writeFileSync(join(srcCopyDir, file), code)
  }
  await tsToJsDoc((readdirSync(srcCopyDir, { recursive: true }) as string[]).filter(file => file.endsWith('.ts')).map(file => join(srcCopyDir, file)), jsDocDir)

  // 2. No module syntax, Apps Script JSDoc style
  mkdirSync(scriptDir, { recursive: true })
  const files = listJs(jsDocDir).filter(file => !skippedFiles.includes(basename(file))),
    // The TypeScript of each file, by name (ts-to-jsdoc may flatten sub folders), for the `@template` tags of its classes
    sources = new Map((readdirSync(srcCopyDir, { recursive: true }) as string[])
      .filter(file => file.endsWith('.ts'))
      .map(file => [basename(file, '.ts'), join(srcCopyDir, file)]))
  for (const file of files) {
    const original = renamed.reduce((code, { name, placeholder }) => code.replaceAll(placeholder, name), readFileSync(join(jsDocDir, file), 'utf8'))
    const source = sources.get(basename(file, '.js')),
      code = moveTemplates(adjustJsDoc(original, source ? readFileSync(source, 'utf8') : ''))
        .replace(/^import\b[^;]*;[ \t]*\r?\n/gm, '')
        .replace(/^export \{\};?[ \t]*\r?\n?/gm, '')
        .replace(/^export (?=(async )?function |class )/gm, '')
        .replace(/^export (const|let) (\{[^}]*\}|[\w$]+)/gm, (_, kind: string, name: string) => `${keepConst.includes(name) ? 'const' : 'var'} ${name}`)
    const leftover = code.match(/^\s*(import|export)\b.*$/m)
    if (leftover)
      throw Error(`Module syntax left in ${file}: ${leftover[0]}`)
    // Files in sub folders are flattened (e.g. google/spreadsheet/Utilites.ts -> Utilites.js)
    writeFileSync(join(scriptDir, basename(file)), code)
  }

  // 3. ES2020 (no class fields), comments kept
  run(['bun', 'x', 'tsc', '--ignoreConfig', '--allowJs', '--noCheck', '--target', 'ES2020', '--lib', 'ES2025', '--outDir', es2020Dir, ...listJs(scriptDir).map(file => join(scriptDir, file))])

  // 4. Format
  mkdirSync(outDir, { recursive: true })
  const built = listJs(es2020Dir),
    // A `<name>.types.ts` file (type declarations only) goes into `<name>.js`, before its code
    /** Checks whether a built file comes from a `<name>.types.ts` file. */
    isTypes = (file: string) => file.endsWith('.types.js'),
    types = new Map<string, string>()
  for (const file of [...built.filter(isTypes), ...built.filter(file => !isTypes(file))]) {
    // Apps Script files are not strict mode
    const code = readFileSync(join(es2020Dir, file), 'utf8').replace(/^(['"])use strict\1;?\n/m, '')
    // Comments are skipped (`/** #Sheets API */` is not a private field)
    const leftover = code.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '').match(/(^|[^\w'"`!])#\w+/m)
    if (leftover)
      throw Error(`Private field (not supported by Apps Script) left in ${file}: ${leftover[0]}`)
    const formatted = addBlankLines(indentJsDoc(await formatCode(code)))
    if (isTypes(file)) {
      types.set(basename(file).replace(/\.types\.js$/, '.js'), formatted)
      continue
    }
    const typesCode = types.get(basename(file))
    writeFileSync(join(outDir, basename(file)), `${header}\n${typesCode ? `${typesCode.trimEnd()}\n\n` : ''}${formatted}`)
  }
  const orphan = [...types.keys()].filter(file => !built.some(builtFile => basename(builtFile) === file))
  if (orphan.length)
    throw Error(`No code file for the types of: ${orphan.join(', ')}`)

  for (const { from, as } of copyFiles)
    writeFileSync(join(outDir, as), readFileSync(resolve(from), 'utf8'))

  rmSync(tmpDir, { recursive: true, force: true })
  return built.filter(file => !isTypes(file)).map(file => basename(file))
}

if (import.meta.main) {
  const { version } = JSON.parse(readFileSync('package.json', 'utf8')),
    outDir = 'dist/gas',
    built = await buildGas({ srcDir: 'src', outDir, header: `// j-kompact v${version} for Google Apps Script (MPL-2.0)`,
      // big.js (global `Big`, used by `sum(..., { needPrecision: true })`): its own file, listed before Array.js
      copyFiles: [{ from: 'node_modules/big.js/big.js', as: '0_Big.js' }]
    })
  console.log(`Built ${built.length} files into ${outDir}`)
}
