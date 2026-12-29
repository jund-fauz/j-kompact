import type { KObject } from './Object.ts'

/**
 * The value a default (`defaultValue` of `first`, `last`, `pull`, ...) gives: a function is called and gives its result,
 * any other value is given as it is.
 * @internal
 */
export type DefaultValue<D> = D extends (...args: never[]) => infer R ? R : D

/**
 * The value `toArray()` / `toPlain_` gives: a `KObject` becomes a plain object, an array (`KArray` too) a plain array,
 * and the values of a plain object level by level. Other objects (`Date`, `Map`, functions, class instances) and
 * primitives keep their type (a class instance is typed like a plain object: TypeScript cannot tell them apart).
 * @internal
 */
export type Plain<T> = T extends KObject<infer U> ? Record<string, Plain<U>>
    : T extends readonly (infer U)[] ? Array<Plain<U>>
    : T extends Date | RegExp | Map<unknown, unknown> | Set<unknown> | ((...args: never[]) => unknown) ? T
    : T extends object ? { [K in keyof T]: Plain<T[K]> }
    : T
