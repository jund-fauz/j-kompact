/**
 * @module
 * j-kompact: a utility library for manipulating data in JavaScript / TypeScript,
 * running on Node.js / Bun / Deno and Google Apps Script.
 *
 * @example
 * ```ts
 * import { initKArray, initKObject, initKDate } from '@jund-fauz/j-kompact'
 *
 * initKArray([3, 1, [2]], { flatting: true }).sort() // KArray [1, 2, 3]
 * initKObject({ name: 'Jundi' }).get('name')          // 'Jundi'
 * initKDate({ year: 2026, month: 'JULI', date: 1 }).format('dd MMMM yyyy')
 * ```
 */
export * from './Array.ts'
export * from './Boolean.ts'
export * from './Comparison.ts'
export * from './Date.ts'
export * from './Dynamic.ts'
export * from './Error.ts'
export * from './Iteration.ts'
export * from './Language.ts'
export * from './Logic.ts'
export * from './Manipulation.ts'
export * from './Math.ts'
export * from './Number.ts'
export * from './Object.ts'
export * from './Operation.ts'
export * from './String.ts'
export * from './Type.ts'
export * from './google/spreadsheet/Utilites.ts'
export type { CallbackFunction as callbackFunction, OrderBy, Logic, TypeOfResult } from './Array.types.ts'
export type { StringBoolean } from './Boolean.types.ts'
export type { DateObject } from './Date.types.ts'
export type { Language } from './Language.types.ts'
export type { CallableKArray } from './Object.types.ts'
