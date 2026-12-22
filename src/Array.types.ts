import type { KArray } from './Array.ts'
import type { And, Ascending, Descending, Or } from './Type.ts'

/**
 * Options of `initKArray` / `KArray.init`.
 */
export type KArrayOptions = { flatting?: boolean, deleteNull?: boolean, unique?: boolean, withLog?: boolean, notSplitString?: boolean }
/**
 * Callback for `KArray` methods: receives the value, its index, and the array.
 */
export type CallbackFunction<T, U> = (value: T, no: number, array: KArray<T>) => U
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

/**
 * `T` wrapped in `Dimension` levels of arrays: `NestedArray<number, 2>` is `number[][]`, `0` gives `T`.
 * A depth only known at run time (`number`, a negative or a decimal number) gives `T | unknown[]`.
 * @internal
 */
export type NestedArray<T, Dimension extends number, Depth extends unknown[] = []> =
    number extends Dimension ? T | unknown[]
    : `${Dimension}` extends `-${string}` | `${string}.${string}` ? T | unknown[]
    : Depth['length'] extends Dimension ? T
    : NestedArray<T[], Dimension, [...Depth, unknown]>

/**
 * The item type of an array type.
 * @internal
 */
export type ArrayElement<A> = A extends readonly (infer U)[] ? U : never
