import { describe, expect, it } from 'vitest'
import { moveTemplates } from '../scripts/build-gas.ts'
import { gasSymbols, lostOverloads, markRestParams } from '../scripts/check-gas.ts'
import { adjustJsDoc, readOverloads } from '../scripts/gas-jsdoc.ts'

describe('moveTemplates', () => {
  it('puts @template above @overload', () => {
    expect(moveTemplates('/**\n * @overload\n * @template T\n * @template U\n * @param {T} a\n * @return {U}\n */'))
      .toBe('/**\n * @template T\n * @template U\n * @overload\n * @param {T} a\n * @return {U}\n */')
  })

  it('puts @template above @typedef', () => {
    expect(moveTemplates('/**\n * Text\n * @typedef {Object} A\n * @template T\n * @property {T} a\n */'))
      .toBe('/**\n * Text\n * @template T\n * @typedef {Object} A\n * @property {T} a\n */')
  })

  it('leaves other comments as they are', () => {
    const code = '/**\n * Text\n * @template T\n * @param {T} a\n */\nfunction f(a) {\n}'
    expect(moveTemplates(code)).toBe(code)
  })
})

describe('adjustJsDoc', () => {
  it('keeps the brackets of optional parameters, not of the ones with a default', () => {
    expect(adjustJsDoc('/**\n * @param {string} [a] - Text\n * @param {string[]} [b=[]]\n * @param {...string[]} [c]\n */')).toBe('/**\n * @param {string} [a] - Text\n * @param {string[]} b\n * @param {string} c\n */')
  })

  it('writes the overloads of a method, with the descriptions of the implementation', () => {
    const source = 'export class A<T> {\n  /** Reads. */\n  get(at: number, options?: { x?: 1 }): T | undefined\n\n  get<U extends string = "a">(...at: Array<number | U> | [...number[], { y: 1 }]): T[]\n\n  get(...at: unknown[]): unknown {\n    return get(at)\n  }\n}',
      code = 'class A {\n    /**\n     * Reads.\n     * @param {unknown} at - The index.\n     * @return {unknown} The value.\n     */\n    get(...at) {\n    }\n}'
    expect(adjustJsDoc(code, source)).toBe('/**\n * @template T\n */\nclass A {\n    /**\n     * Reads.\n     * @overload\n     * @param {number} at - The index.\n     * @param {{ x?: 1 }} [options]\n     * @return {T|undefined} The value.\n     */\n\n    /**\n     * Reads.\n     * @template {string} [U="a"]\n     * @overload\n     * @param {...(number|U|{ y: 1 })[]} at - The index.\n     * @return {T[]} The value.\n     */\n\n    /**\n     * Reads.\n     * @param {unknown} at - The index.\n     * @return {unknown} The value.\n     */\n    get(...at) {\n    }\n}')
  })

  it('leaves out the optional marks of a rest tuple', () => {
    expect(adjustJsDoc('/**\n * @param {...[string, string?, (number|null)?]} a\n */\nfunction f(...a) {\n}')).toContain('@param {string|number|null} a')
  })

  it('replaces the overloads ts-to-jsdoc writes for a function', () => {
    expect(adjustJsDoc('/**\n * @overload\n * @param {string} [a]\n */\n/**\n * Text\n * @param {unknown} a\n */\nexport function f(a) {\n}', 'export function f(a: string): 1\nexport function f(a: number): 2\nexport function f(a: unknown): unknown {\n}'))
      .toBe('/**\n * Text\n * @overload\n * @param {string} a\n * @return {1}\n */\n\n/**\n * Text\n * @overload\n * @param {number} a\n * @return {2}\n */\n\n/**\n * Text\n * @param {unknown} a\n */\nexport function f(a) {\n}')
  })

  it('keeps a type that is only an index signature', () => {
    expect(adjustJsDoc('/**\n * @typedef {Object} A\n * @template T\n */', 'export type A<T> = { [key: string]: T | A<T> }'))
      .toBe('/**\n * @typedef {{ [key: string]: T|A<T> }} A\n * @template T\n */')
  })

  it('writes the type of a field above its assignment in the constructor', () => {
    const source = 'export class A {\n  sheet: KArray<string>\n  after?: () => void\n  unset!: string\n}',
      code = 'export class A {\n    sheet;\n    after;\n    unset;\n    first() {\n        this.sheet = null;\n    }\n    constructor() {\n        this.sheet = initArray();\n        this.after = f;\n    }\n}'
    expect(adjustJsDoc(code, source)).toBe('export class A {\n    sheet;\n    after;\n    unset;\n    first() {\n        this.sheet = null;\n    }\n    constructor() {\n        /** @type {KArray<string>} */\n        this.sheet = initArray();\n        /** @type {(() => void)|undefined} */\n        this.after = f;\n    }\n}')
  })

  it('adds the type to the JSDoc of a field with a value', () => {
    expect(adjustJsDoc('class A {\n    /** Text */\n    a = null;\n}', 'class A {\n  /** Text */\n  a: string | null = null\n}'))
      .toBe('class A {\n    /** Text\n     * @type {string|null}\n     */\n    a = null;\n}')
  })
})

describe('gasSymbols', () => {
  it('lists functions, variables, methods, and fields', () => {
    const code = 'var a = 1,\n\n  b = 2\n\nfunction f() {\n  const c = 1\n}\n\nclass K {\n  static s() {\n  }\n\n  constructor() {\n    this.x = 1\n  }\n\n  get g() {\n  }\n}'
    expect(gasSymbols(code).map(({ name }) => name)).toEqual(['a', 'b', 'f', 'K.s', 'K.x', 'K.g'])
  })
})

describe('readOverloads', () => {
  it('leaves out functions whose body is on the same line', () => {
    expect(readOverloads('export function me(): string { return a() }\nexport function f(a: 1): { a: 1 }\nexport function f(a: unknown): unknown {\n}').map(({ name, signatures }) => [name, signatures.length])).toEqual([['f', 1]])
  })

  it('reads a signature on many lines', () => {
    expect(readOverloads('class A {\n  /** Text */\n  f(\n    a: 1,\n    b: 2\n  ): 3\n  f(a: unknown): unknown {\n  }\n}')[0]!.signatures).toEqual([{ templates: [], params: ['a: 1', 'b: 2'], result: '3' }])
  })
})

describe('lostOverloads', () => {
  const source = 'class A {\n  f(a: 1): 1\n  f(a: 2): 2\n  f(a: unknown): unknown {\n  }\n}'

  it('finds overloads that are not in the built code', () => {
    expect(lostOverloads(source, 'class A {\n  /** Text */\n  f(a) {\n  }\n}')).toEqual([{ name: 'A.f', problem: '0 of 2 overloads', versions: ['build'] }])
  })

  it('finds nothing when all are kept', () => {
    expect(lostOverloads(source, 'class A {\n  /** @overload */\n\n  /** @overload */\n\n  /** Text */\n  f(a) {\n  }\n}')).toEqual([])
  })
})

describe('markRestParams', () => {
  it('marks only the rest parameter', () => {
    expect(markRestParams('/**\n * @param {number} at\n * @param {T|{ a?: 1 }} items\n */\nfunction f(at, ...items) {\n}'))
      .toBe('/**\n * @param {number} at\n * @param {...(T|{ a?: 1 })} items\n */\nfunction f(at, ...items) {\n}')
  })
})
