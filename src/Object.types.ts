import type { KArray } from './Array.ts'
import type { KObject } from './Object.ts'
import type { kArray, kObject } from './Type.ts'

export type kObjectCallbackFunction<T, U> = (key: string, value: T) => U
export type CustomKClass = typeof kObject | typeof kArray

/**
 * The `KObject` that `initObject(object)` gives. Its `object` keeps the keys that were written, so the editor can go from
 * `const { name } = initObject({ name: 'Jundi' }).object` to the key and back.
 */
export type KObjectOf<O extends Record<string, unknown>> = KObject<O[keyof O]> & { object: O }

/**
 * A value that is not an object: `keyOf()` of one of them gives one key (an array gives the keys of its items).
 * @internal
 */
export type Primitive = string | number | bigint | boolean | null | undefined

/**
 * The value `initArray(value)` gives: a string is split into strings, another iterable gives its items, any other value is wrapped.
 * @internal
 */
export type ToKArray<T> = T extends string ? KArray<string> : T extends Iterable<infer U> ? KArray<U> : KArray<T>

/**
 * The value `initObject(value)` gives.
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

/**
 * The value `when` / `unless` pass to their callbacks: a function value is called with the object first and gives its result,
 * any other value is passed as it is.
 * @internal
 */
export type WhenValue<V> = V extends (...args: never[]) => infer R ? R : V

/**
 * A value `KObject.dot()` gives: nested `KObject`s, arrays and plain objects are flattened to their values;
 * an empty one is kept (as an empty plain object / array). Other objects (`Date`, `Map`, functions, class instances)
 * and primitives are kept (a class instance is typed like a plain object: TypeScript cannot tell them apart).
 * An object type without an index signature (an `interface`) gives `unknown`.
 *
 * Plain objects are matched with `Record<string, infer U>`, not `T[keyof T]`: the latter makes `tsc` hang
 * (KObject members that return it) and `DotValue<any>` too deep.
 * @internal
 */
export type DotValue<T> = T extends KObject<infer U> ? DotValue<U> | Record<string, never>
    : T extends readonly (infer U)[] ? DotValue<U> | never[]
    : T extends Date | RegExp | Map<unknown, unknown> | Set<unknown> | ((...args: never[]) => unknown) ? T
    : T extends Record<string, infer U> ? DotValue<U> | Record<string, never>
    : T extends object ? unknown
    : T

/**
 * A nested plain object that `KObject.undot()` builds: every level holds the values (`T`) or more levels.
 * @internal
 */
export type NestedObject<T> = { [key: string]: T | NestedObject<T> }

/**
 * A value `KObject.collapseWithKeys()` gives: the values of a `KObject` or plain object value; arrays and other values are dropped.
 * An object type without an index signature (an `interface`) gives `unknown`. Matched with `Record<string, infer U>` (see `DotValue`).
 * @internal
 */
export type CollapsedValue<T> = T extends KObject<infer U> ? U
    : T extends readonly unknown[] | Date | RegExp | Map<unknown, unknown> | Set<unknown> | ((...args: never[]) => unknown) ? never
    : T extends Record<string, infer U> ? U
    : T extends object ? unknown
    : never

/**
 * The value `toJSObject(value)` gives: a `KObject` gives its plain object, a `KArray` stays a `KArray` and an array
 * stays an array (with every item converted), any other value keeps its type.
 * @internal
 */
export type JSObject<T> = T extends KObject<infer U> ? Record<string, U>
    : T extends KArray<infer U> ? KArray<JSObject<U>>
    : T extends readonly (infer U)[] ? Array<JSObject<U>>
    : T
