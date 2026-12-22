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
 * A depth only known at run time (`number`, a negative or a decimal number) or above 10 gives `T | unknown[]`.
 *
 * Written level by level (not recursively with a tuple counter) so that the JSDoc of the Apps Script build
 * is understood by WebStorm too: its JSDoc types read neither tuple lengths nor `number extends Dimension`.
 * `1 extends Dimension` sends `number` (which WebStorm takes for `0`) to `T | unknown[]`.
 * @internal
 */
export type NestedArray<T, Dimension extends number> =
    Dimension extends 0 ? 1 extends Dimension ? T | unknown[] : T
    : Dimension extends 1 ? Array<T>
    : Dimension extends 2 ? Array<Array<T>>
    : Dimension extends 3 ? Array<Array<Array<T>>>
    : Dimension extends 4 ? Array<Array<Array<Array<T>>>>
    : Dimension extends 5 ? Array<Array<Array<Array<Array<T>>>>>
    : Dimension extends 6 ? Array<Array<Array<Array<Array<Array<T>>>>>>
    : Dimension extends 7 ? Array<Array<Array<Array<Array<Array<Array<T>>>>>>>
    : Dimension extends 8 ? Array<Array<Array<Array<Array<Array<Array<Array<T>>>>>>>>
    : Dimension extends 9 ? Array<Array<Array<Array<Array<Array<Array<Array<Array<T>>>>>>>>>
    : Dimension extends 10 ? Array<Array<Array<Array<Array<Array<Array<Array<Array<Array<T>>>>>>>>>>
    : T | unknown[]

/**
 * The item type of an array type.
 * @internal
 */
export type ArrayElement<A> = A extends readonly (infer U)[] ? U : never
