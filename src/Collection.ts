/**
 * Internal helpers of the Laravel-style Collection methods of `KArray` and `KObject`
 * (see `notes/decisions/0011-method-collection-laravel.md` and `0015-karray-hanya-array.md`). The `_` suffix marks them as internal
 * (in an Apps Script library they are still visible to the consumer).
 */
import { KObject } from './Object.ts'
import { KArray } from './Array.ts'

import type { DefaultValue, Plain } from './Collection.types.ts'

/**
 * @internal
 * Whether the value is a non-null, non-array object (any prototype, so also e.g. a `Date` or `KObject`).
 *
 * @param value - The value to check.
 */
export function isPlain_(value: unknown): value is object {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/**
 * @internal
 * Compares two values like the PHP spaceship operator: `-1`, `0` or `1`. `null` / `undefined` go first.
 *
 * @param a - The first value; `-1` means it goes first.
 * @param b - The second value; `1` means it goes first.
 */
export function compare_<T>(a: T, b: T): number {
  if (a === b)
    return 0
  if (a == null)
    return -1
  if (b == null)
    return 1
  return a < b ? -1 : a > b ? 1 : 0
}

/**
 * @internal
 * Returns the default value, or calls it (with `args`) when it is a function.
 *
 * @param value - The default value, or a function that gives it.
 * @param args - The arguments for `value` when it is a function.
 */
export function resolveDefault_<D>(value: D, ...args: unknown[]): DefaultValue<D> {
  return (typeof value === 'function' ? value(...args) : value) as DefaultValue<D>
}

/**
 * @internal
 * The key of a group: `true` / `false` become `1` / `0`, `null` / `undefined` become an empty string.
 *
 * @param value - The value to use as a key.
 */
export function groupKey_(value: unknown): string {
  return typeof value === 'boolean' ? String(+value) : value == null ? '' : String(value)
}

/**
 * @internal
 * Converts nested `KArray` / `KObject` into plain arrays / objects.
 *
 * @param value - The value to convert. Anything that is not an array, a `KObject` or a plain object is returned as it is.
 */
export function toPlain_<T>(value: T): Plain<T> {
  if (value instanceof KObject)
    return toPlain_(value.object) as Plain<T>
  if (Array.isArray(value))
    return Array.from(value as unknown[], toPlain_) as Plain<T>
  if (isPlain_(value) && Object.getPrototypeOf(value) === Object.prototype)
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, toPlain_(item)])) as Plain<T>
  return value as Plain<T>
}

/**
 * @internal
 * Copies an array (or any iterable) into a new `KArray`.
 *
 * @param array - The array (or other iterable) to copy.
 */
export function toKArray_<T>(array: Iterable<T>): KArray<T> {
  return KArray.from(array) as KArray<T>
}

/**
 * @internal
 * A big.js value from a number, a numeric string, `null` (0) or anything else (converted with `Number`).
 *
 * @param value - The value to convert. `null` / `undefined` become `0`; numbers and strings stay as they are.
 */
export function toBigInput_(value: unknown): number | string {
  return value == null ? 0 : typeof value === 'number' || typeof value === 'string' ? value : Number(value)
}

/**
 * @internal
 * The median of numbers, or `null` when there are none.
 *
 * @param numbers - The numbers, in any order; the array is not changed.
 */
export function medianOf_(numbers: number[]): number | null {
  if (!numbers.length)
    return null
  const sorted = [...numbers].sort((a, b) => a - b),
    middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2
}

/**
 * @internal
 * The values that appear most often, or `null` when there are none.
 *
 * @param values - The values to count (compared like the keys of a `Map`).
 */
export function modeOf_<T>(values: T[]): T[] | null {
  if (!values.length)
    return null
  const counts = new Map<T, number>()
  values.forEach(value => counts.set(value, (counts.get(value) ?? 0) + 1))
  const highest = Math.max(...counts.values())
  return [...counts.entries()].filter(([, count]) => count === highest).map(([value]) => value)
}

/**
 * @internal
 * PHP `array_slice` semantics for `take(offset, length)`: negative `offset` counts from the end;
 * `length` `null` / `undefined` means to the end, a negative `length` stops that many before the end.
 *
 * @param size - The number of items in the list.
 * @param offset - The zero-based index to start at. Negative: from the end.
 * @param length - The number of items. `null` / left out: to the end. Negative: stops that many items before the end.
 */
export function sliceRange_(size: number, offset: number, length?: number | null): [number, number] {
  const start = offset < 0 ? Math.max(size + offset, 0) : Math.min(offset, size),
    end = length == null ? size : length < 0 ? Math.max(size + length, start) : Math.min(start + length, size)
  return [start, end]
}

/**
 * @internal
 * A test from a callback, or from a value (compared with `==`, or `===` when `strict`).
 *
 * @param valueOrCallback - A test `(item, index)`, which is returned as it is, or the value an item must be equal to.
 * @param strict - `true`: compares the value with `===`. Default `false`: with `==`. Not used with a callback.
 */
export function testOf_<T>(valueOrCallback: unknown, strict = false): (item: T, index: number) => unknown {
  if (typeof valueOrCallback === 'function')
    return valueOrCallback as (item: T, index: number) => unknown
  return strict ? (item: T) => item === valueOrCallback : (item: T) => item == valueOrCallback
}

/**
 * @internal
 * A plain object from a plain object or a `KObject`.
 *
 * @param value - The plain object or `KObject`. The result is not a copy.
 */
export function plainOf_<T>(value: Record<string, T> | KObject<T>): Record<string, T> {
  return value instanceof KObject ? value.object : value
}

/**
 * @internal
 * Merges two objects, objects with the same key are merged too. Without `combineScalars` the second value wins;
 * with it (PHP `array_merge_recursive`) two other values with the same key become one array.
 *
 * @param base - The first object; it is not changed.
 * @param other - The object to merge into it.
 * @param combineScalars - What to do when both have the key and they are not both objects. `true`: the two values become one array. `false`: the value of `other` wins.
 */
export function mergeDeep_(base: Record<string, unknown>, other: Record<string, unknown> | KObject<unknown>, combineScalars: boolean): Record<string, unknown> {
  const result: Record<string, unknown> = { ...base }
  for (const [key, value] of Object.entries(plainOf_(other))) {
    const current = result[key]
    if (!Object.hasOwn(result, key))
      result[key] = value
    else if (isPlain_(current) && isPlain_(value))
      result[key] = mergeDeep_(plainOf_(current as Record<string, unknown> | KObject<unknown>), plainOf_(value as Record<string, unknown> | KObject<unknown>), combineScalars)
    else
      result[key] = combineScalars ? [...([] as unknown[]).concat(current), ...([] as unknown[]).concat(value)] : value
  }
  return result
}
