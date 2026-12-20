/**
 * Internal helpers of the Laravel-style Collection methods of `KArray` and `KObject`
 * (see `notes/decisions/0011-method-collection-laravel.md`). The `_` suffix marks them as internal
 * (in an Apps Script library they are still visible to the consumer).
 */
import { KObject } from './Object.ts'
import { KArray } from './Array.ts'

/**
 * @internal
 * Whether the value is a plain object (not an array, not null).
 */
export function isPlain_(value: any): boolean {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/**
 * @internal
 * Reads a value with a dotted path (`'user.name'`). A key that has dots itself is tried first.
 * `KObject` is read through its `object`. Returns `fallback` when the path does not exist.
 */
export function dataGet_(target: any, path: string | number | null | undefined, fallback?: any): any {
  if (path == null)
    return target
  const unwrap = (value: any) => value instanceof KObject ? value.object : value
  let current = unwrap(target)
  if (current != null && typeof current === 'object' && Object.hasOwn(current, path))
    return current[path] === undefined ? fallback : current[path]
  for (const segment of String(path).split('.')) {
    if (current == null || typeof current !== 'object')
      return fallback
    current = unwrap(current[segment])
    if (current === undefined)
      return fallback
  }
  return current
}

/**
 * @internal
 * A function `(value, index) => any` from a field name (dotted path) or a callback.
 */
export function valueRetriever_(retriever: any): (value: any, index: number) => any {
  return typeof retriever === 'function' ? retriever : (value: any) => dataGet_(value, retriever)
}

/**
 * @internal
 * Compares two values with an operator: `=`, `==`, `===`, `!=`, `<>`, `!==`, `<`, `>`, `<=`, `>=`.
 */
export function compareOperator_(a: any, operator: string, b: any): boolean {
  switch (operator) {
    case '=':
    case '==':
      return a == b
    case '!=':
    case '<>':
      return a != b
    case '===':
      return a === b
    case '!==':
      return a !== b
    case '<':
      return a < b
    case '>':
      return a > b
    case '<=':
      return a <= b
    case '>=':
      return a >= b
    default:
      throw Error(`Invalid operator: ${operator}`)
  }
}

/**
 * @internal
 * The test of `where(key)` (truthy), `where(key, value)` (`=`) and `where(key, operator, value)`.
 * The number of arguments decides the form.
 */
export function operatorFilter_(args: any[]): (item: any) => boolean {
  const [key, operator, value] = args
  if (args.length <= 1)
    return item => !!dataGet_(item, key)
  if (args.length === 2)
    return item => compareOperator_(dataGet_(item, key), '=', operator)
  return item => compareOperator_(dataGet_(item, key), operator, value)
}

/**
 * @internal
 * A test from `(callback)`, `(key)`, `(key, value)` or `(key, operator, value)`; no argument matches everything.
 */
export function filterArgs_(args: any[]): (item: any, index: number) => boolean {
  if (!args.length)
    return () => true
  return typeof args[0] === 'function' ? args[0] : operatorFilter_(args)
}

/**
 * @internal
 * Compares two values like the PHP spaceship operator: `-1`, `0` or `1`. `null` / `undefined` go first.
 */
export function compare_(a: any, b: any): number {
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
 * Returns the default value, or calls it when it is a function.
 */
export function resolveDefault_(value: any, ...args: any[]): any {
  return typeof value === 'function' ? value(...args) : value
}

/**
 * @internal
 * The key of a group: `true` / `false` become `1` / `0`, `null` becomes an empty string.
 */
export function groupKey_(value: any): string {
  return typeof value === 'boolean' ? String(+value) : value == null ? '' : String(value)
}

/**
 * @internal
 * Converts nested `KArray` / `KObject` into plain arrays / objects.
 */
export function toPlain_(value: any): any {
  if (value instanceof KObject)
    return toPlain_(value.object)
  if (Array.isArray(value))
    return Array.from(value, toPlain_)
  if (isPlain_(value) && Object.getPrototypeOf(value) === Object.prototype)
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, toPlain_(item)]))
  return value
}

/**
 * @internal
 * Converts an array to a `KArray`.
 */
export function toKArray_<T>(array: Iterable<T>): KArray<T> {
  return KArray.from(array) as KArray<T>
}

/**
 * @internal
 * A big.js value from a number, a numeric string, `null` (0) or anything else (converted with `Number`).
 */
export function toBigInput_(value: any): number | string {
  return value == null ? 0 : typeof value === 'number' || typeof value === 'string' ? value : Number(value)
}

/**
 * @internal
 * The median of numbers, or `null` when there are none.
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
 * The values that appear most often.
 */
export function modeOf_(values: any[]): any[] | null {
  if (!values.length)
    return null
  const counts = new Map<any, number>()
  values.forEach(value => counts.set(value, (counts.get(value) ?? 0) + 1))
  const highest = Math.max(...counts.values())
  return [...counts.entries()].filter(([, count]) => count === highest).map(([value]) => value)
}

/**
 * @internal
 * PHP `array_slice` semantics for `take(offset, length)`: negative `offset` counts from the end;
 * `length` `null` / `undefined` means to the end, a negative `length` stops that many before the end.
 */
export function sliceRange_(size: number, offset: number, length?: number | null): [number, number] {
  const start = offset < 0 ? Math.max(size + offset, 0) : Math.min(offset, size),
    end = length == null ? size : length < 0 ? Math.max(size + length, start) : Math.min(start + length, size)
  return [start, end]
}

/**
 * @internal
 * A test from a callback, or from a value (compared with `==`, or `===` when `strict`).
 */
export function testOf_<T>(valueOrCallback: unknown, strict = false): (item: T, index: number) => unknown {
  if (typeof valueOrCallback === 'function')
    return valueOrCallback as (item: T, index: number) => unknown
  return strict ? (item: T) => item === valueOrCallback : (item: T) => item == valueOrCallback
}

/**
 * @internal
 * A function `(key, value) => any` from a field name (dotted path of the value) or a `(key, value)` callback.
 */
export function pairRetriever_(retriever: any): (key: string, value: any) => any {
  return typeof retriever === 'function' ? retriever : (_: string, value: any) => dataGet_(value, retriever)
}

/**
 * @internal
 * Like `filterArgs_`, for `KObject`: the callback receives `(key, value)`, the other forms test the value.
 */
export function pairFilterArgs_(args: any[]): (key: string, value: any) => boolean {
  if (!args.length)
    return () => true
  if (typeof args[0] === 'function')
    return args[0]
  const test = operatorFilter_(args)
  return (_: string, value: any) => test(value)
}

/**
 * @internal
 * A plain object from a plain object or a `KObject`.
 */
export function plainOf_(value: any): Record<string, any> {
  return value instanceof KObject ? value.object : value
}

/**
 * @internal
 * Merges two objects, objects with the same key are merged too. Without `combineScalars` the second value wins;
 * with it (PHP `array_merge_recursive`) two other values with the same key become one array.
 */
export function mergeDeep_(base: Record<string, any>, other: Record<string, any>, combineScalars: boolean): Record<string, any> {
  const result: Record<string, any> = { ...base }
  for (const [key, value] of Object.entries(plainOf_(other))) {
    const current = result[key]
    if (!Object.hasOwn(result, key))
      result[key] = value
    else if (isPlain_(current) && isPlain_(value))
      result[key] = mergeDeep_(plainOf_(current), plainOf_(value), combineScalars)
    else
      result[key] = combineScalars ? [...[].concat(current), ...[].concat(value)] : value
  }
  return result
}
