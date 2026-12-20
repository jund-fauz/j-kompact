import type { KArray } from './Array.ts'
import type { And, Ascending, Descending, Or } from './Type.ts'

/**
 * Options of `initKArray` / `KArray.init`.
 */
export type KArrayOptions = { flatting?: boolean, deleteNull?: boolean, unique?: boolean, withLog?: boolean, notSplitString?: boolean }
/**
 * Callback for `KArray` methods: receives the value, its index, and the array.
 */
export type callbackFunction<T, U> = (value: T, no: number, array: KArray<T>) => U
/**
 * Sort direction for `KArray.sort`: `Ascending` or `Descending`.
 */
export type OrderBy = typeof Ascending | typeof Descending
/**
 * Logic for comparing many values: `And` (all of them) or `Or` (any of them).
 */
export type Logic = typeof And | typeof Or
/**
 * The possible results of the `typeof` operator.
 */
export type TypeOfResult = 'string' | 'number' | 'bigint' | 'boolean' | 'symbol' | 'undefined' | 'object' | 'function'

export type SwitchDimension<T, Dimension extends number> = {
    1: T[];
    2: T[][];
    3: T[][][];
    4: T[][][][];
    5: T[][][][][];
}[Dimension extends keyof 1 | 2 | 3 | 4 | 5 ? Dimension : never]

export type NestedArray<T, Dimension extends number> =
    Dimension extends 1 | 2 | 3 | 4 | 5 ? SwitchDimension<T, Dimension> : any[]
