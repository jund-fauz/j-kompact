/**
 * Adjusts the JSDoc written by ts-to-jsdoc to the Apps Script style:
 *
 * - Rest parameters: `@param {...Array<E>} [name]` -> `@param {E} name` (the element type).
 *   Type aliases from `@typedef` in the same file are expanded first (e.g. `CompareParam<number>`).
 * - Default parameters: `[name=1]` -> `name` (the code has the default). Optional ones keep `[name]`: without it TypeScript
 *   takes them for required, and `KArray` (`sort(orderBy?)`) is then not an array for TypeScript 7.
 * - Overloads of functions and methods are written from the TypeScript source, one `@overload` comment each, with the
 *   description of the implementation: ts-to-jsdoc leaves out the ones of methods, and the `...` of rest parameters.
 * - Types: `any` -> `*`, `T extends ... ? ... : ...` -> `T` (not in `@typedef`, where conditional types are kept
 *   whole, with the type after each `?` in parentheses for WebStorm), no spaces around `|`, and types written on many
 *   lines are put on one line. `typeof X` is kept (unlike master's `X`): WebStorm reads `X` as another type.
 * - Generic classes get the `@template` tags ts-to-jsdoc leaves out (read from the TypeScript source), so WebStorm
 *   knows the `T` of their methods.
 * - Class fields get the type of their declaration (`sheet: KArray<string>`) as `@type` at their first `this.x = ...`:
 *   ts-to-jsdoc writes only `sheet;`, which tsc drops.
 * - A type with only an index signature (`{ [key: string]: T }`) keeps it: ts-to-jsdoc writes `Object`.
 * - `@type` tags ts-to-jsdoc infers and cuts (`... 5 more ...`, `{ ...; }`) are dropped: they are not valid types.
 * - `@returns` -> `@return`, and the `@static` / `@override` tags and `@default` comments are dropped.
 * - `/** @import ... *\/` comments are dropped.
 */

type Typedef = { body: string, templates: string[] }

/**
 * Splits a type at a top-level separator (ignores the ones inside `<>`, `()`, `[]`, `{}`).
 */
function splitTop(type: string, separator: string): string[] {
  const parts: string[] = []
  let depth = 0,
    current = ''
  for (let i = 0; i < type.length; i++) {
    const char = type[i]!
    if ('<([{'.includes(char))
      depth++
    else if ('>)]}'.includes(char) && type[i - 1] !== '=')
      depth--
    if (depth === 0 && type.startsWith(separator, i)) {
      parts.push(current.trim())
      current = ''
      i += separator.length - 1
      continue
    }
    current += char
  }
  parts.push(current.trim())
  return parts.filter(Boolean)
}

/**
 * Apps Script style for a type: `*` for any, no spaces around `|`, and, except in a `@typedef`, `X` for conditional
 * types on X. A `@typedef` keeps conditional types: the regex only reads a flat `X extends Y ? A : B`
 * (it would break nested conditional types, `infer` or template literal types).
 */
function simplify(type: string, typedef = false): string {
  if (!typedef)
    type = type.replace(/\b(\w+) extends [^?]+\?[^:]+:\s*[^>,|)]+/g, '$1')
  return type
    .replace(/\bany\b/g, '*')
    .replace(/\s*\|\s*/g, '|')
}

/**
 * Index after the end of the template literal type that starts at `start`.
 */
function skipTemplate(type: string, start: number): number {
  const end = type.indexOf('`', start + 1)
  return end < 0 ? type.length : end + 1
}

/**
 * Whether the whole type is one group in parentheses: `(A)`, not `(A)|(B)`.
 */
function isParenthesized(type: string): boolean {
  if (!type.startsWith('('))
    return false
  let depth = 0
  for (let i = 0; i < type.length; i++) {
    if (type[i] === '(')
      depth++
    else if (type[i] === ')' && --depth === 0)
      return i === type.length - 1
  }
  return false
}

/**
 * Puts the type after each ` ? ` of a conditional type in parentheses: WebStorm reads `? U` (a type name after `?`)
 * as the nullable type `?U` and rejects the whole type (`? (U)` and `? Array<U>` are read as they should).
 */
function parenthesizeConditionals(type: string): string {
  let result = ''
  for (let i = 0; i < type.length; i++) {
    if (type[i] === '`') {
      const end = skipTemplate(type, i)
      result += type.slice(i, end)
      i = end - 1
      continue
    }
    if (!type.startsWith(' ? ', i)) {
      result += type[i]
      continue
    }
    // The type after `?` ends at the ` : ` of this `?` (the `? :` of nested conditional types and brackets are skipped)
    let depth = 0,
      pending = 0,
      end = i + 3
    for (; end < type.length; end++) {
      const char = type[end]!
      if (char === '`')
        end = skipTemplate(type, end) - 1
      else if ('<([{'.includes(char))
        depth++
      else if ('>)]}'.includes(char) && type[end - 1] !== '=')
        depth--
      else if (depth === 0 && type.startsWith(' ? ', end))
        pending++
      else if (depth === 0 && type.startsWith(' : ', end) && pending-- === 0)
        break
    }
    const branch = parenthesizeConditionals(type.slice(i + 3, end).trim())
    result += ` ? ${isParenthesized(branch) ? branch : `(${branch})`}`
    i = end - 1
  }
  return result
}

/**
 * Expands a type alias from `@typedef` (with its `@template` parameters), or returns the type as it is.
 */
function expandAlias(type: string, typedefs: Map<string, Typedef>): string {
  const match = type.match(/^(\w+)(?:<(.+)>)?$/s),
    typedef = match && typedefs.get(match[1]!)
  if (!typedef)
    return type
  const args = match[2] ? splitTop(match[2], ',') : []
  return typedef.templates.reduce((body, template, no) => body.replace(new RegExp(`\\b${template}\\b`, 'g'), args[no] ?? '*'), typedef.body)
}

/**
 * Element type of a rest parameter: `Array<E>` / `E[]` / `[a, ...Array<b>]` -> `E` / `a|b`.
 */
function restElement(type: string, typedefs: Map<string, Typedef>): string[] {
  return splitTop(type, '|').flatMap(member => {
    member = expandAlias(member, typedefs)
    let match
    if ((match = member.match(/^Array<(.+)>$/s)))
      return splitTop(match[1]!, '|')
    if (!member.startsWith('[') && (match = member.match(/^(.+)\[\]$/s)))
      return [match[1]!.replace(/^\((.*)\)$/s, '$1')]
    if ((match = member.match(/^\[(.*)\]$/s)))
      return splitTop(match[1]!, ',').flatMap(item => item.startsWith('...') ? restElement(item.slice(3), typedefs) : splitTop(item.replace(/\?$/, '').replace(/^\((.*)\)$/s, '$1'), '|'))
    return [member]
  })
}

/**
 * Puts every `{type}` of a JSDoc tag on one line.
 */
function joinTypeLines(comment: string): string {
  let result = '',
    i = 0
  while (i < comment.length) {
    const tag = comment.slice(i).match(/^@\w+\s*\{/)
    if (!tag) {
      result += comment[i++]
      continue
    }
    let depth = 0,
      end = i + tag[0].length - 1
    for (; end < comment.length; end++) {
      if (comment[end] === '{')
        depth++
      else if (comment[end] === '}' && --depth === 0)
        break
    }
    result += comment.slice(i, end + 1).replace(/\s*\n\s*\*\s?/g, ' ').replace(/\s{2,}/g, ' ')
    i = end + 1
  }
  return result
}

/**
 * Reads the `@typedef`s of a file, with their `@template` parameters.
 */
function readTypedefs(code: string): Map<string, Typedef> {
  const typedefs = new Map<string, Typedef>()
  for (const [comment] of code.matchAll(/\/\*\*[\s\S]*?\*\//g)) {
    const typedef = comment.match(/@typedef \{(.+)\} (\w+)/)
    if (typedef)
      typedefs.set(typedef[2]!, {
        body: typedef[1]!,
        templates: [...comment.matchAll(/@template (?:\{[^}]*\} )?(\w+)/g)].map(template => template[1]!)
      })
  }
  return typedefs
}

/**
 * The `@template` tag of a type parameter: `T extends string = string` -> `@template {string} [T=string]`.
 */
function templateTag(parameter: string): string {
  const [, name, constraint, fallback] = parameter.match(/^(?:const\s+)?(\w+)(?:\s+extends\s+(.+?))?(?:\s*=(?!>)\s*(.+))?$/s)!
  return `@template ${constraint ? `{${simplify(constraint)}} ` : ''}${fallback ? `[${name}=${simplify(fallback)}]` : name}`
}

/**
 * The `@template` tags of the generic classes of a TypeScript source, by class name:
 * `class KString<T extends string = string>` -> `KString: ['@template {string} [T=string]']`.
 */
function classTemplates(source: string): Map<string, string[]> {
  const templates = new Map<string, string[]>()
  for (const match of source.matchAll(/^(?:export )?(?:abstract )?class (\w+)</gm)) {
    let depth = 0,
      end = match.index + match[0].length - 1
    for (; end < source.length; end++) {
      if (source[end] === '<')
        depth++
      else if (source[end] === '>' && source[end - 1] !== '=' && --depth === 0)
        break
    }
    templates.set(match[1]!, splitTop(source.slice(match.index + match[0].length, end), ',').map(templateTag))
  }
  return templates
}

/**
 * Adds the `@template` tags of the generic classes of `source` to their JSDoc (a JSDoc is created if there is none).
 */
function addClassTemplates(code: string, source: string): string {
  for (const [name, templates] of classTemplates(source)) {
    const tags = templates.map(template => ` * ${template}`).join('\n'),
      classLine = new RegExp(`^(export )?class ${name}\\b`, 'm'),
      at = code.search(classLine)
    if (at < 0)
      continue
    const before = code.slice(0, at)
    code = /\*\/[ \t]*\r?\n$/.test(before)
      ? `${before.replace(/\r?\n?[ \t]*\*\/[ \t]*\r?\n$/, `\n${tags}\n */\n`)}${code.slice(at)}`
      : `${before}/**\n${tags}\n */\n${code.slice(at)}`
  }
  return code
}

/**
 * Puts back the index signature ts-to-jsdoc drops from a type that has nothing else:
 * `type A<T> = { [key: string]: T }` is written as `@typedef {Object} A`, which TypeScript reads as `any`.
 */
function addIndexSignatures(code: string, source: string): string {
  return code.replace(/\/\*\*(?:(?!\*\/)[\s\S])*\*\//g, comment => {
    const name = comment.match(/@typedef \{Object\} ([\w$]+)/)?.[1],
      body = name && !comment.includes('@property') && source.match(new RegExp(`^(?:export )?type ${name.replace(/\$/g, '\\$')}\\b.* = (\\{ \\[\\w+: \\w+\\]: .+ \\});?$`, 'm'))?.[1]
    return body ? comment.replace('@typedef {Object}', () => `@typedef {${body}}`) : comment
  })
}

/**
 * Text of a class in `code`: from its `class` line to its closing `}` at the start of a line.
 */
function classRange(code: string, name: string): [start: number, end: number] | null {
  const start = code.search(new RegExp(`^(export )?(abstract )?class ${name}\\b`, 'm'))
  if (start < 0)
    return null
  const end = code.slice(start).search(/^\}/m)
  return end < 0 ? null : [start, start + end]
}

/**
 * Writes the declared type of the class fields of `source` (`sheet: KArray<string>`) above their first `this.sheet = ...`,
 * in the constructor if it is set there, or above the field itself if it has a value (`object = {}`). Fields that are never set, or already have a `@type` there, are left as they are.
 */
function addFieldTypes(code: string, source: string): string {
  for (const [, name] of source.matchAll(/^(?:export )?(?:abstract )?class (\w+)/gm)) {
    const sourceRange = classRange(source, name!)
    if (!sourceRange)
      continue
    // Only the fields of the class itself are indented once; a type written on many lines is not read
    for (const [, field, optional, declared] of source.slice(...sourceRange).matchAll(/^(?: {2}|\t)(?:(?:declare|public|private|protected|readonly) )*([\w$]+)(\?)?!?: ([^\n]+?);?$/gm)) {
      const type = splitTop(declared!, ' = ')[0]!,
        range = classRange(code, name!)
      if (!range || /[{(<[,|&]$/.test(type))
        continue
      const body = code.slice(...range),
        constructorAt = Math.max(body.search(/^\s*constructor\(/m), 0),
        assignment = new RegExp(`^([ \\t]*)this\\.${field!.replace(/\$/g, '\\$')} = `, 'm'),
        inConstructor = body.slice(constructorAt).search(assignment),
        // `object = {}` in the class body: tsc moves it, with its comments, to the constructor
        initialized = body.search(new RegExp(`^ {4}${field!.replace(/\$/g, '\\$')} = `, 'm')),
        at = initialized >= 0 ? initialized : inConstructor < 0 ? body.search(assignment) : constructorAt + inConstructor,
        // The JSDoc right above, which gets the `@type`
        doc = body.slice(0, Math.max(at, 0)).match(/\/\*\*(?:(?!\*\/)[\s\S])*\*\/\s*$/)?.[0]
      if (at < 0 || doc?.includes('@type '))
        continue
      const indent = body.slice(at).match(/^[ \t]*/)![0],
        full = optional ? `${type.includes('=>') ? `(${type})` : type}|undefined` : type,
        tag = `@type {${simplify(full)}}`,
        before = code.slice(0, range[0] + at)
      code = (doc ? `${before.replace(/\s*\*\/\s*$/, '')}\n${indent} * ${tag}\n${indent} */\n` : `${before}${indent}/** ${tag} */\n`) + code.slice(range[0] + at)
    }
  }
  return code
}

/**
 * Index after the bracket that closes the one at `start`, or `-1` when it is not closed.
 */
function closingIndex(text: string, start: number): number {
  let depth = 0
  for (let i = start; i < text.length; i++) {
    if ('<([{'.includes(text[i]!))
      depth++
    else if ('>)]}'.includes(text[i]!) && !(text[i] === '>' && text[i - 1] === '=') && --depth === 0)
      return i + 1
  }
  return -1
}

/** An overload signature: its type parameters, its parameters, and its return type, as written in TypeScript. */
type Signature = { templates: string[], params: string[], result: string }

export type Overloads = { className: string, isStatic: boolean, name: string, signatures: Signature[] }

/**
 * Lists the overloaded functions and methods of a TypeScript source, with the signatures callers see (the one of the
 * implementation is left out).
 */
export function readOverloads(source: string): Overloads[] {
  const overloads = new Map<string, Overloads>(),
    lines = source.replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, comment => comment.replace(/[^\n]/g, '')).split('\n')
  let className = '',
    memberIndent = ''
  for (let i = 0; i < lines.length; i++) {
    const classLine = lines[i]!.match(/^(?:export )?(?:abstract )?class (\w+)/)
    if (classLine) {
      className = classLine[1]!
      memberIndent = ''
      continue
    }
    if (/^\}/.test(lines[i]!))
      className = ''
    if (className && !memberIndent)
      memberIndent = lines[i]!.match(/^\s+(?=\S)/)?.[0] ?? ''
    const head = className
      ? lines[i]!.match(/^(\s+)((?:(?:static|async|public|private|protected|override) )*)([\w$]+)(?=[<(])/)
      : lines[i]!.match(/^()((?:export )?(?:async )?function )([\w$]+)(?=[<(])/)
    if (!head || (className && head[1] !== memberIndent))
      continue
    // A signature can be written on many lines
    let text = lines[i]!.slice(head[0].length),
      last = i
    const paramsAt = () => {
        const start = text.startsWith('<') ? closingIndex(text, 0) : 0
        return start < 0 || !text.slice(start).startsWith('(') ? -1 : start
      },
      isComplete = () => paramsAt() >= 0 && closingIndex(text, paramsAt()) >= 0
    while (!isComplete() && last + 1 < lines.length && last - i < 40)
      text += ` ${lines[++last]!.trim()}`
    if (!isComplete())
      continue
    const start = paramsAt(),
      end = closingIndex(text, start),
      result = text.slice(end).match(/^\s*:\s*(.+?);?\s*$/s)?.[1]
    i = last
    // The implementation has a body, which can be on the same line: `(): string { return a }`
    if (!result || /\{$/.test(result) || /([\w\])}'"]|[^=]>)\s*\{.*\}$/s.test(result))
      continue
    const isStatic = /\bstatic\b/.test(head[2]!),
      key = `${className}.${isStatic}.${head[3]}`,
      known = overloads.get(key) ?? { className, isStatic, name: head[3]!, signatures: [] }
    known.signatures.push({
      templates: start ? splitTop(text.slice(1, start - 1), ',') : [],
      params: splitTop(text.slice(start + 1, end - 1), ','),
      result
    })
    overloads.set(key, known)
  }
  return [...overloads.values()]
}

/**
 * Reads the JSDoc of an implementation: its description, and the descriptions of its parameters and return value.
 */
function readDescriptions(doc: string): { text: string[], params: Map<string, string>, result: string } {
  const text: string[] = [],
    params = new Map<string, string>()
  let result = '',
    add = (line: string) => { text.push(line) }
  for (const line of doc.replace(/^\s*\/\*\*[ \t]?|\s*\*\/\s*$/g, '').split('\n').map(line => line.replace(/^\s*\* ?/, '').trimEnd())) {
    const tag = line.match(/^@(param|return|returns|template|example|throws|default|type)\b\s*/)
    if (!tag) {
      add(line)
      continue
    }
    let rest = line.slice(tag[0].length)
    if (rest.startsWith('{'))
      rest = rest.slice(closingIndex(rest, 0)).trimStart()
    add = () => {}
    if (tag[1] === 'param') {
      const [, name, description] = rest.match(/^\[?([\w$.]+)[^\s]*\s*(.*)$/s) ?? []
      if (!name)
        continue
      params.set(name, description!)
      add = line => { params.set(name, `${params.get(name)} ${line.trim()}`.trim()) }
    } else if (/^returns?$/.test(tag[1]!)) {
      result = rest
      add = line => { result = `${result} ${line.trim()}`.trim() }
    }
  }
  while (text.length && !text.at(-1)!.trim())
    text.pop()
  while (text.length && !text[0]!.trim())
    text.shift()
  return { text, params, result }
}

/**
 * Writes an `@overload` comment for every overload signature of `source`, above the JSDoc of its implementation.
 *
 * A rest parameter is written `{...(T)[]}`: in `@overload`, TypeScript takes `{...T}` for the type of the whole array.
 */
function addOverloads(code: string, source: string, typedefs: Map<string, Typedef>): string {
  const overloads = readOverloads(source)
  if (overloads.length)
    code = code.replace(/^\/\*\*(?:(?!\*\/)[\s\S])*?@overload\b(?:(?!\*\/)[\s\S])*\*\/\s*?\n/gm, '')
  for (const { className, isStatic, name, signatures } of overloads) {
    const range = className ? classRange(code, className) : [0, code.length],
      escaped = name.replace(/\$/g, '\\$'),
      body = range ? code.slice(...range as [number, number]) : '',
      line = body.search(new RegExp(className ? `^ {4}${isStatic ? 'static ' : ''}(async )?${escaped}\\(` : `^(export )?(async )?function ${escaped}\\(`, 'm'))
    if (line < 0)
      throw Error(`The implementation of the overloads of ${className ? `${className}.` : ''}${name} is not in the built file`)
    const doc = body.slice(0, line).match(/[ \t]*\/\*\*(?:(?!\*\/)[\s\S])*\*\/\s*$/)?.[0] ?? '',
      at = range![0]! + line - doc.length,
      indent = className ? '    ' : '',
      { text, params, result } = readDescriptions(doc),
      comments = signatures.map(signature => [
        '/**',
        ...text.map(line => ` * ${line}`.trimEnd()),
        ...signature.templates.map(template => ` * ${templateTag(template)}`),
        ' * @overload',
        ...signature.params.map(param => {
          const [, rest, paramName, optional, type] = param.match(/^(\.\.\.)?([\w$]+)(\?)?\s*:\s*(.+)$/s)!,
            written = rest ? `...(${[...new Set(restElement(type!, typedefs).map(type => simplify(type, true)))].join('|')})[]` : simplify(type!, true)
          return ` * @param {${written}} ${optional ? `[${paramName}]` : paramName} ${params.get(paramName!) ?? ''}`.trimEnd()
        }),
        ` * @return {${simplify(signature.result, true)}} ${result}`.trimEnd(),
        ' */'
      ].map(line => `${indent}${line}`).join('\n'))
    code = `${code.slice(0, at)}${comments.join('\n\n')}\n\n${code.slice(at)}`
  }
  return code
}

/**
 * Adjusts the JSDoc of a file written by ts-to-jsdoc to the Apps Script style.
 * `source` is the TypeScript the file comes from (for the `@template` tags of its generic classes,
 * the types of its class fields, and its overloads).
 */
export function adjustJsDoc(code: string, source = ''): string {
  code = addIndexSignatures(addClassTemplates(code, source), source)
    .replace(/^\/\*\* @import .* \*\/\r?\n/gm, '')
    .replace(/\/\*\*[\s\S]*?\*\//g, joinTypeLines)
  const typedefs = readTypedefs(code)
  code = code
    .replace(/^[ \t]*\*[ \t]*@type \{.*(\.\.\. \d+ more \.\.\.|\{ \.\.\.; \}).*\}[ \t]*\r?\n/gm, '')
    .replace(/^[ \t]*\*[ \t]*@(static|override)[ \t]*\r?\n/gm, '')
    .replace(/^[ \t]*\/\*\* @default .* \*\/[ \t]*\r?\n/gm, '')
    .split('\n')
    .map(line => adjustTag(line, typedefs))
    .join('\n')
  return addOverloads(addFieldTypes(code, source), source, typedefs)
}

/**
 * Reads ` [name=default] description` into `[, name, description]`.
 */
function optionalParam(rest: string): [string, string, string] | null {
  let depth = 0
  for (let i = 1; i < rest.length; i++) {
    if (rest[i] === '[')
      depth++
    else if (rest[i] === ']' && --depth === 0) {
      const name = rest.slice(2, i).match(/^\w+/)
      return name ? [rest, name[0], rest.slice(i + 1)] : null
    }
  }
  return null
}

/**
 * Adjusts one JSDoc line with a `@tag {type} ...` (the type can contain `{}`).
 */
function adjustTag(line: string, typedefs: Map<string, Typedef>): string {
  const start = line.match(/^(\s*(?:\/\*\*\s*|\*\s*))@(param|returns|return|typedef|property) \{/)
  if (!start)
    return line
  let depth = 0,
    end = start[0].length - 1
  for (; end < line.length; end++) {
    if (line[end] === '{')
      depth++
    else if (line[end] === '}' && --depth === 0)
      break
  }
  const [prefix, tag] = [start[1]!, start[2]!],
    type = line.slice(start[0].length, end),
    rest = line.slice(end + 1)
  switch (tag) {
    case 'param': {
      // `[name=default]` -> `name` (the default can contain brackets, e.g. `[array=[]]`)
      const param = rest.startsWith(' [') ? optionalParam(rest) : rest.match(/^ (\w+)(.*)$/)
      if (!param)
        return line
      const paramType = type.startsWith('...')
        ? [...new Set(restElement(type.slice(3), typedefs).map(type => simplify(type)))].join('|')
        : simplify(type)
      const isOptional = !type.startsWith('...') && rest.startsWith(` [${param[1]}]`)
      return `${prefix}@param {${paramType}} ${isOptional ? `[${param[1]}]` : param[1]}${param[2]}`
    }
    case 'returns':
    case 'return':
      return `${prefix}@return {${simplify(type)}}${rest}`
    case 'typedef':
      return `${prefix}@typedef {${parenthesizeConditionals(simplify(type, true))}}${rest}`
    default:
      return `${prefix}@${tag} {${simplify(type)}}${rest}`
  }
}
