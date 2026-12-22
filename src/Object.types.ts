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
 * The value `initKObject(value)` gives.
 *
 * The conditional type is outside `KObject<>` and primitives are tested before `object`
 * so that the JSDoc of the Apps Script build is understood by WebStorm too: it does not resolve a conditional type
 * inside type arguments, and takes `number extends object` for true.
 * @internal
 */
export type ToKObject<T> = T extends readonly (infer U)[] ? KObject<U>
    : T extends string | number | bigint | boolean | symbol | null | undefined ? KObject<unknown>
    : T extends object ? KObject<T[keyof T]>
    : KObject<unknown>

/**
 * The value type after `KObject.convertValueAs(type)`.
 *
 * Tests `'KArray'` (the value of `kArray`), not `typeof kArray`, so that the JSDoc of the Apps Script build
 * is understood by WebStorm too: it does not match `Type extends typeof kArray`.
 * @internal
 */
export type ConvertedValue<T, Type extends CustomKClass> = Type extends 'KArray' ? ToKArray<T> : ToKObject<T>

/**
 * A `KArray` that can also be called: `object.keys` and `object.keys()` give the same `KArray`.
 */
export type CallableKArray<T> = KArray<T> & (() => KArray<T>)
