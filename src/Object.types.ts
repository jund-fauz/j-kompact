import type { KArray } from './Array.ts'
import type { kArray, kObject } from './Type.ts'

export type kObjectCallbackFunction<T, U> = (key: string, value: T) => U
export type CustomKClass = typeof kObject | typeof kArray

/**
 * A `KArray` that can also be called: `object.keys` and `object.keys()` give the same `KArray`.
 */
export type CallableKArray<T> = KArray<T> & (() => KArray<T>)
