/**
 * Adjusts the JSDoc written by ts-to-jsdoc to the style of master-library:
 *
 * - Rest parameters: `@param {...Array<E>} [name]` -> `@param {E} name` (the element type).
 *   Type aliases from `@typedef` in the same file are expanded first (e.g. `CompareParam<number>`).
 * - Optional / default parameters: `[name]` / `[name=1]` -> `name`.
 * - Types: `any` -> `*`, `typeof And` -> `And`, `T extends ... ? ... : ...` -> `T`,
 *   no spaces around `|`, and types written on many lines are put on one line.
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
 * Master style for a type: `*` for any, `X` for `typeof X`, `X` for conditional types on X, no spaces around `|`.
 */
function simplify(type: string): string {
  return type
    .replace(/\b(\w+) extends [^?]+\?[^:]+:\s*[^>,|)]+/g, '$1')
    .replace(/\bany\b/g, '*')
    .replace(/\btypeof (\w+)/g, '$1')
    .replace(/\s*\|\s*/g, '|')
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
      return splitTop(match[1]!, ',').flatMap(item => item.startsWith('...') ? restElement(item.slice(3), typedefs) : [item])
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
 * Adjusts the JSDoc of a file written by ts-to-jsdoc to the style of master-library.
 */
export function adjustJsDoc(code: string): string {
  code = code
    .replace(/^\/\*\* @import .* \*\/\r?\n/gm, '')
    .replace(/\/\*\*[\s\S]*?\*\//g, joinTypeLines)
  const typedefs = readTypedefs(code)
  return code
    .replace(/^[ \t]*\*[ \t]*@(static|override)[ \t]*\r?\n/gm, '')
    .replace(/^[ \t]*\/\*\* @default .* \*\/[ \t]*\r?\n/gm, '')
    .split('\n')
    .map(line => adjustTag(line, typedefs))
    .join('\n')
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
      // `[name]` / `[name=default]` -> `name` (the default can contain brackets, e.g. `[array=[]]`)
      const param = rest.startsWith(' [') ? optionalParam(rest) : rest.match(/^ (\w+)(.*)$/)
      if (!param)
        return line
      const paramType = type.startsWith('...')
        ? [...new Set(restElement(type.slice(3), typedefs).map(simplify))].join('|')
        : simplify(type)
      return `${prefix}@param {${paramType}} ${param[1]}${param[2]}`
    }
    case 'returns':
    case 'return':
      return `${prefix}@return {${simplify(type)}}${rest}`
    default:
      return `${prefix}@${tag} {${simplify(type)}}${rest}`
  }
}
