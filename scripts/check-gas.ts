/**
 * Checks the types of the built Apps Script files: nothing in them may be `any`.
 *
 * `src/` has no `any`, so an `any` in the built files is a type that the build lost. Neither the type check of `src/`
 * nor the tests see it, and the code still runs. Every top-level function, class (methods and fields), and variable of
 * the built files is read by TypeScript 7 and 5.9, the two versions OpenIDEA uses: they infer JavaScript differently.
 *
 * The overloads of the source are counted too: without them a function still has a type, only a wider one, not `any`.
 *
 * On GitHub Actions the problems are yellow warnings and a table in the summary of the run, and the exit code is 0: they
 * do not stop a release. Anywhere else the exit code is 1.
 *
 * Usage: bun run test:gas (after bun run build:gas)
 *
 * Other projects (kompact-auto) import `checkGas()` to check their own build.
 */
import { appendFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { readOverloads } from './gas-jsdoc.ts'

/** What is checked: its name in the report, and the TypeScript type that must not be `any`. */
export type GasSymbol = { name: string, type: string }

export type GasProblem = { name: string, problem: string, versions: string[] }

export type CheckGasOptions = {
  /** Folder of the built `.js` files. */
  outDir: string
  /** Folder of the TypeScript source, to compare the overloads with. Not compared when it is left out. */
  srcDir?: string
  /** Built files left out (e.g. copied files, which this build does not write). */
  skippedFiles?: string[]
}

/** The TypeScript versions, with the command that runs each. */
const COMPILERS: Record<string, string[]> = {
    'TypeScript 7': ['bun', 'x', 'tsc'],
    // Not a devDependency: its `tsc` would take the place of the one of TypeScript 7
    'TypeScript 5.9': ['bun', 'x', '--package', 'typescript@5.9.3', 'tsc']
  },
  // GitHub shows at most 10 warnings of a step
  MAX_WARNINGS = 9,
  // `Problem<T>` is `never` for a good type, or the text of the problem. A function has up to 5 overloads
  // `KObject` and arrays are matched by their fields: comparing all methods (`KObject<infer U>`, `(infer U)[]`) can be too
  // deep for TypeScript 7
  // `Params` is `unknown` when TypeScript 5.9 adds `undefined` to a rest parameter of type `unknown[]`: not a problem
  HELPERS = `type IsAny<T> = 0 extends 1 & T ? true : false
type Value<T> = IsAny<T> extends true ? 'any' : [T] extends [never] ? never
  : T extends { readonly [no: number]: infer U, readonly length: number } ? (IsAny<U> extends true ? 'array of any' : never)
  : T extends { object: Record<string, infer U>, defaultOf: unknown } ? (IsAny<U> extends true ? 'KObject<any>' : never) : never
type Params<P> = P extends readonly [] ? never : { [K in keyof P]-?: Value<P[K]> extends never ? never : 'parameter: any' } extends infer R extends readonly unknown[] ? (unknown extends R[number] ? never : R[number]) : never
type Result<R> = Value<R> extends never ? never : \`returns \${Value<R>}\`
type Problem<T> = IsAny<T> extends true ? 'any'
  : T extends { (...a: infer A): infer R, (...a: infer B): infer S, (...a: infer C): infer U, (...a: infer D): infer V, (...a: infer E): infer W }
    ? Params<A> | Params<B> | Params<C> | Params<D> | Params<E> | Result<R> | Result<S> | Result<U> | Result<V> | Result<W>
  : T extends (...a: infer A) => infer R ? Params<A> | Result<R> : Value<T>
`

/**
 * Lists the top-level functions, variables, and classes (with their methods, getters, and fields) of a built file.
 */
export function gasSymbols(code: string): GasSymbol[] {
  const symbols = new Map<string, string>()
  let className = '',
    inVar = false
  for (const line of code.replace(/\/\*[\s\S]*?\*\//g, comment => comment.replace(/[^\n]/g, '')).split('\n')) {
    const top = line.match(/^(?:async )?(function\*?|class|var|const|let) ([\w$]+)/)
    if (top) {
      const [, kind, name] = top
      className = kind === 'class' ? name! : ''
      inVar = !/^(function|class)/.test(kind!)
      if (kind !== 'class')
        symbols.set(name!, `typeof ${name}`)
      continue
    }
    if (/^[^\s]/.test(line)) {
      className = ''
      inVar = false
      continue
    }
    // `var a = 1,\n  b = 2`
    const chained = inVar && line.match(/^ {2}([\w$]+) = /)
    if (chained)
      symbols.set(chained[1]!, `typeof ${chained[1]}`)
    if (!className)
      continue
    const method = line.match(/^ {2}(static )?(?:async )?(?:get )?\*?([\w$]+)\(.*\) \{$/)
    if (method && method[2] !== 'constructor')
      symbols.set(`${className}.${method[2]}`, method[1] ? `(typeof ${className})['${method[2]}']` : `InstanceType<typeof ${className}>['${method[2]}']`)
    const field = line.match(/^ {4,}this\.([\w$]+) = /)
    if (field && !symbols.has(`${className}.${field[1]}`))
      symbols.set(`${className}.${field[1]}`, `InstanceType<typeof ${className}>['${field[1]}']`)
  }
  return [...symbols].map(([name, type]) => ({ name, type }))
}

/**
 * `@param {T} items` of a rest parameter (`...items`) -> `@param {...(T)} items`: TypeScript reads the first as the type of
 * the whole array. The Apps Script plugin of OpenIDEA does the same for the libraries it reads.
 */
export function markRestParams(code: string): string {
  return code.replace(/(\/\*\*(?:(?!\*\/)[\s\S])*\*\/)(\n[^\n]*\.\.\.([\w$]+)\) \{\n)/g, (_, comment: string, line: string, name: string) =>
    comment.replace(new RegExp(`(@param )\\{(?!\\.\\.\\.)(.*)\\} \\[?${name.replace(/\$/g, '\\$')}\\b\\]?`), `$1{...($2)} ${name}`) + line)
}

/**
 * Finds the functions and methods of a TypeScript source whose overloads are not all in the built code.
 */
export function lostOverloads(source: string, code: string): GasProblem[] {
  return readOverloads(source).flatMap(({ className, isStatic, name, signatures }) => {
    const start = className ? code.search(new RegExp(`^class ${className}\\b`, 'm')) : 0,
      end = className ? code.indexOf('\n}', start) : code.length,
      escaped = name.replace(/\$/g, '\\$'),
      body = start < 0 ? '' : code.slice(start, end),
      at = body.search(new RegExp(className ? `^ {2}${isStatic ? 'static ' : ''}(async )?${escaped}\\(` : `^(async )?function ${escaped}\\(`, 'm')),
      comments = at < 0 ? '' : body.slice(0, at).match(/(\/\*\*(?:(?!\*\/)[\s\S])*\*\/\s*)+$/)?.[0] ?? '',
      kept = comments.match(/@overload\b/g)?.length ?? 0
    return kept === signatures.length ? [] : [{
      name: className ? `${className}.${name}` : name,
      problem: `${kept} of ${signatures.length} overloads`,
      versions: ['build']
    }]
  })
}

/**
 * Checks the built files of `outDir`. Returns the problems, with the TypeScript versions that have each.
 */
export async function checkGas({ outDir, srcDir, skippedFiles = ['0_Big.js'] }: CheckGasOptions): Promise<{ checked: number, problems: GasProblem[] }> {
  const dir = resolve(outDir),
    checkDir = `${dir}.check`,
    files = readdirSync(dir).filter(file => file.endsWith('.js') && !skippedFiles.includes(file)),
    codes = new Map(files.map(file => [file, readFileSync(join(dir, file), 'utf8').replace(/\r\n/g, '\n')])),
    symbols = [...codes.values()].flatMap(gasSymbols),
    firstLine = HELPERS.split('\n').length,
    problems = new Map<string, GasProblem>()
  if (!symbols.length)
    throw Error(`Nothing to check in ${outDir}: build it first`)

  // One line for each symbol: `[Problem<...>]` is `[never]` when there is no problem
  rmSync(checkDir, { recursive: true, force: true })
  mkdirSync(checkDir, { recursive: true })
  for (const [file, code] of codes)
    writeFileSync(join(checkDir, file), markRestParams(code))
  writeFileSync(join(checkDir, 'check.ts'), HELPERS + symbols.map(({ type }, no) => `const check${no}_: [Problem<${type}>] = [null! as never]; const ok${no}_: [never] = check${no}_`).join('\n'))
  writeFileSync(join(checkDir, 'tsconfig.json'), JSON.stringify({
    compilerOptions: {
      allowJs: true, checkJs: false, noEmit: true, skipLibCheck: true, strict: true,
      target: 'ES2022', lib: ['ES2024'], module: 'preserve', moduleDetection: 'legacy', types: ['google-apps-script']
    },
    files: ['check.ts', ...files]
  }))

  const outputs = await Promise.all(Object.entries(COMPILERS).map(async ([version, command]) => {
    const process_ = Bun.spawn([...command, '-p', join(checkDir, 'tsconfig.json'), '--pretty', 'false'], { cwd: process.cwd(), stdout: 'pipe', stderr: 'pipe' }),
      [output, errors, exitCode] = await Promise.all([new Response(process_.stdout).text(), new Response(process_.stderr).text(), process_.exited])
    return { version, output, errors, exitCode }
  }))
  for (const { version, output, errors, exitCode } of outputs) {
    let found = 0
    for (const [, line, message] of output.matchAll(/check\.ts\((\d+),\d+\): error TS\d+: (.*)/g)) {
      const symbol = symbols[Number(line) - firstLine]
      if (!symbol)
        throw Error(`${version}: ${message}`)
      found++
      const problem = message!.match(/^Type '\[(.*)\]' is not assignable to type '\[never\]'/)?.[1]?.replaceAll('"', '') ?? message!,
        key = `${symbol.name}: ${problem}`,
        known = problems.get(key)
      if (!known)
        problems.set(key, { name: symbol.name, problem, versions: [version] })
      else if (!known.versions.includes(version))
        known.versions.push(version)
    }
    // The compiler itself failed (not installed, wrong option, ...): not a clean result
    if (exitCode && !found)
      throw Error(`${version} failed with exit code ${exitCode}: ${(output + errors).trim().slice(0, 2000)}`)
  }
  rmSync(checkDir, { recursive: true, force: true })
  if (srcDir) {
    const code = [...codes.values()].join('\n')
    for (const file of readdirSync(srcDir, { recursive: true, encoding: 'utf8' }))
      if (file.endsWith('.ts'))
        for (const problem of lostOverloads(readFileSync(join(srcDir, file), 'utf8'), code))
          problems.set(`${problem.name}: ${problem.problem}`, problem)
  }
  return { checked: symbols.length, problems: [...problems.values()] }
}

/**
 * Prints the result of `checkGas()`: warnings and a summary on GitHub Actions, or a list and exit code 1 anywhere else.
 */
export function reportGas({ checked, problems }: { checked: number, problems: GasProblem[] }): void {
  if (!problems.length)
    return console.log(`The types of ${checked} functions, methods, fields, and variables are kept in the built files`)
  const title = `${problems.length} type(s) lost in the built files (${checked} checked)`,
    texts = problems.map(({ name, problem, versions }) => `${name}: ${problem} (${versions.join(', ')})`)
  if (!process.env.GITHUB_ACTIONS) {
    console.error(`${title}\n${texts.map(text => `- ${text}`).join('\n')}`)
    process.exitCode = 1
    return
  }
  const shown = texts.slice(0, MAX_WARNINGS)
  for (const text of shown)
    console.log(`::warning title=Type lost in the build::${text}`)
  if (texts.length > shown.length)
    console.log(`::warning title=Type lost in the build::${texts.length - shown.length} more in the summary of the run`)
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### ⚠️ ${title}\n\n| Name | Problem | Version |\n| --- | --- | --- |\n${problems.map(({ name, problem, versions }) => `| \`${name}\` | ${problem.replaceAll('|', '\\|')} | ${versions.join(', ')} |`).join('\n')}\n`)
}

if (import.meta.main)
  reportGas(await checkGas({ outDir: 'dist/gas', srcDir: 'src' }))
