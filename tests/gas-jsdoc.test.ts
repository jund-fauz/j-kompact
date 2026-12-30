import { describe, expect, it } from 'vitest'
import { moveTemplates } from '../scripts/build-gas.ts'
import { gasSymbols, markRestParams } from '../scripts/check-gas.ts'
import { adjustJsDoc } from '../scripts/gas-jsdoc.ts'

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
  it('keeps optional parameters only in @overload', () => {
    expect(adjustJsDoc('/**\n * @overload\n * @param {string} [a]\n */\n/**\n * @param {string} [a]\n */'))
      .toBe('/**\n * @overload\n * @param {string} [a]\n */\n/**\n * @param {string} a\n */')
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

describe('markRestParams', () => {
  it('marks only the rest parameter', () => {
    expect(markRestParams('/**\n * @param {number} at\n * @param {T|{ a?: 1 }} items\n */\nfunction f(at, ...items) {\n}'))
      .toBe('/**\n * @param {number} at\n * @param {...(T|{ a?: 1 })} items\n */\nfunction f(at, ...items) {\n}')
  })
})
