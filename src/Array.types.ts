import type { KArray } from './Array.ts'
import type { And, Ascending, Descending, Or } from './Type.ts'

/**
 * Options of `initArray` / `KArray.init`.
 */
export type KArrayOptions = {
    /** `true`: flattens nested arrays of any depth. Default `false`. */
    flatting?: boolean
    /** `true`: removes every falsy value (`null`, `undefined`, `0`, `''`, `false`, `NaN`). Default `false`. */
    deleteNull?: boolean
    /** `true`: flattens nested arrays and removes duplicates and falsy values. Default `false`. */
    unique?: boolean
    /** `true`: `search` and `cut` log what they compare. Default `false`. */
    withLog?: boolean
    /** `true`: a string becomes one item. Default `false`: it is split by `', '`. */
    notSplitString?: boolean
}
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
 * A value, or an array of values and arrays nested to any depth (`1`, `[1, [2, [3]]]`), as `flatPush` takes them.
 * The first level is checked against `T`; deeper levels are any array (a recursive type makes `KArray` too deep for TypeScript).
 * @internal
 */
export type Nested<T> = T | ReadonlyArray<T | ReadonlyArray<unknown>>

/**
 * A value `sum` and `subtract` take: a number, a numeric string, `null` / `undefined` (0), or a (nested) array of them.
 * @internal
 */
export type NestedNumber = Nested<number | string | null | undefined>

/**
 * The item type of an array type.
 * @internal
 */
export type ArrayElement<A> = A extends readonly (infer U)[] ? U : never

/**
 * The item type after flattening every level of nesting (`flat(array)`, `flatten()`): arrays are opened
 * until a value that is not an array is reached.
 * @internal
 */
export type DeepItem<T> = T extends readonly (infer U)[] ? DeepItem<U> : T

/**
 * The item type of `flatten(depth)` with a depth only known at run time: a value of any level of nesting,
 * including the nested arrays a small `depth` leaves in place.
 * @internal
 */
export type FlattenItem<T> = T extends readonly (infer U)[] ? U | FlattenItem<U> : T

/**
 * The result of a `when` / `unless` callback: the array itself (`Self`) when the callback gives `null` / `undefined`
 * (or nothing), otherwise its result.
 * @internal
 */
export type OrThis<R, Self> = R extends null | undefined | void ? Self : R
