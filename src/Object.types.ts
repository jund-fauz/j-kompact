import type { KArray } from './Array.ts'
import type { KObject } from './Object.ts'
import type { kArray, kObject } from './Type.ts'

export type kObjectCallbackFunction<T, U> = (key: string, value: T) => U
export type CustomKClass = typeof kObject | typeof kArray

/**
 * The value `initKArray(value)` gives: a string is split into strings, another iterable gives its items, any other value is wrapped.
 * @internal
 */
export type ToKArray<T> = T extends string ? KArray<string> : T extends Iterable<infer U> ? KArray<U> : KArray<T>

/**
 * The value `initObject(value)` gives.
 * @internal
 */
export type ToKObject<T> = KObject<T extends readonly (infer U)[] ? U : T extends object ? T[keyof T] : unknown>

/**
 * The value type after `KObject.convertValueAs(type)`.
 * @internal
 */
export type ConvertedValue<T, Type extends CustomKClass> = Type extends typeof kArray ? ToKArray<T> : ToKObject<T>

/**
 * A `KArray` that can also be called: `object.keys` and `object.keys()` give the same `KArray`.
 */
export type CallableKArray<T> = KArray<T> & (() => KArray<T>)
