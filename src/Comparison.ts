import { And } from './Type.ts'
import { isObject } from './Object.ts'
import { flat, getOptions, isAllArray, lazyWrap, KArray } from './Array.ts'
import type { Logic, TypeOfResult } from './Array.types.ts'
import type { CompareNumber, CompareParam } from './Comparison.types.ts'
import { isString, toString } from "./String.ts";
import { log } from './Dynamic.ts'

/**
 * Checks whether `value` contains (or equals) one of the other values.
 * Strings are compared case-insensitively unless `caseSensitive: true`.
 * An array `value` contains one of them when one of its items does.
 *
 * @param value - The value to search in: a string (part of the text is enough), an array (every item is checked), or any other value (compared like `includes`).
 * @param contains - The values to look for; nested arrays are flattened. The last one can be an options object.
 * @param options.caseSensitive - `true`: upper and lower case differ. Default `false`: they are the same.
 */
export function containOneOf(value: unknown, ...contains: unknown[] | [...unknown[], { caseSensitive?: boolean }]): boolean {
  const { caseSensitive = false } = getOptions<{ caseSensitive?: boolean }>(contains),
    flattenContains = contains.lazyFlat()
  // An array contains one of the values when one of its items does
  if (Array.isArray(value))
    return value.some(item => containOneOf(item, flattenContains, { caseSensitive }))
  if (isTypeOf('string', value, flattenContains)) {
    const text = (value as string | String).trim()
    return (flattenContains as Array<string | String>).some(val =>
      caseSensitive
        ? text.includes(val as string)
        : text.toLowerCase().includes(val.toLowerCase())
    )
  } else
    return flattenContains.includes(value)
}

/**
 * Checks whether all values are strictly equal (no different value).
 *
 * @param arr - The values to compare; nested arrays are flattened. No values gives `false`.
 */
export function isSame(...arr: unknown[]): boolean {
  return new Set(flat(arr)).size === 1
}

/**
 * Checks whether `value` equals the other values, using `And` (default) or `Or` logic.
 * Objects match when every key of the other value has the same (`===`) value in `value`;
 * arrays match when their sorted values are equal (the arrays themselves are not changed).
 * The other values are flattened unless they are all arrays. `withLog` logs both sides.
 * The last value is only read as options if it has `withLog` (default `false`) or `logic`.
 *
 * @param value - The value to compare the others with.
 * @param arr - The other values. The last one can be an options object.
 * @param options.withLog - `true`: logs both sides of the comparison. Default `false`.
 * @param options.logic - `And` (default): every other value must match. `Or`: at least one.
 */
export function sameWith<T>(value: T, ...arr: T[] | [{ withLog?: boolean, logic?: Logic }]): boolean {
  const { withLog = false, logic = And } = (
    isObject(arr.at(-1)) &&
    ('withLog' in (arr.at(-1) as object)
      || 'logic' in (arr.at(-1) as object))
  ) ? getOptions<{ withLog?: boolean, logic?: Logic }>(arr) : {}
  let values = arr as T[]
  if (!isAllArray(...values))
    values = values.lazyFlat() as T[]
  if (withLog) {
    log(`Value: ${toString(value)}`)
    log(`Compare With: ${toString(values)}`)
  }
  /** Compares one other value with `value`. */
  const compare = (val: T) => {
    switch (true) {
      case isObject(value) && isObject(val):
        return Object.keys(val as object).every(key => (val as Record<string, unknown>)[key] === (value as Record<string, unknown>)[key])
      case isAllArray(value, val):
        return toString((val as unknown[]).toSorted()) === toString((value as unknown[]).toSorted())
      default:
        return val === value
    }
  }
  return logic === And
    ? values.every(compare)
    : values.some(compare)
}

/**
 * Checks whether `value` differs from all the other values.
 *
 * @param value - The value to check.
 * @param arr - The values it must differ from; nested arrays are flattened.
 */
export function notSameWith(value: unknown, ...arr: unknown[]): boolean {
  return !flat(arr).includes(value)
}

/**
 * Checks whether `value` is between `start` and `until`.
 * Supported comparisons: '<' (default, both exclusive), '<=' (both inclusive), '<=<' (only `start` inclusive),
 * '<<=' (only `until` inclusive). `null` / `undefined` count as 0. With an array of comparisons,
 * each value is checked with the comparison at the same index (a single value is used for all).
 *
 * @param start - The lower bound.
 * @param value - The value to check, or an array of values (one per comparison).
 * @param until - The upper bound.
 * @param compare - Which bounds are included: `'<'` (default) none, `'<='` both, `'<=<'` only `start`, `'<<='` only `until`. An array checks several comparisons, which must all pass.
 */
export function between(start: number | null | undefined, value: number | null | undefined | Array<number | null | undefined>, until: number | null | undefined, compare: CompareNumber | CompareNumber[] = '<'): boolean {
  const from = start ?? 0, to = until ?? 0
  let values = lazyWrap(value).map(value => value ?? 0)
  const compares = lazyWrap(compare)
  if (values.length !== compare.length && values.length === 1)
    values = KArray.repeat(values[0], compare.length) as number[]
  return compares.every((compare: string, no: number) => {
    const number = values[no] as number
    switch (compare) {
      case '<':
        return (from < number) && (number < to)
      case '<=':
        return (from <= number) && (number <= to)
      case '<=<':
        return (from <= number) && (number < to)
      case '<<=':
        return (from < number) && (number <= to)
    }
  })
}

/**
 * Checks whether `value` is lower than the other values, using `And` (default) or `Or` logic.
 *
 * @param value - The number to check.
 * @param comparations - The numbers to compare with. The last one can be an options object.
 * @param options.logic - `And` (default): `value` must be lower than every number. `Or`: than at least one.
 */
export function lowerThan(value: number, ...comparations: CompareParam<number>): boolean {
  const { logic = And } = getOptions<{ logic?: Logic }>(comparations),
    /** Checks whether `value` is lower than one comparison value. */
    isLowerThan = (comparation: number) => value < comparation
  return logic === And
    ? flat(comparations as number[]).every(isLowerThan)
    : flat(comparations as number[]).some(isLowerThan)
}

/**
 * Checks the `typeof` of many values at once, using `And` (default) or `Or` logic.
 * `'string'` also accepts `String` / `KString` objects.
 *
 * @param type - The expected `typeof` result.
 * @param array - The values to check; nested arrays are flattened. The last one can be an options object.
 * @param options.logic - `And` (default): every value must have the type. `Or`: at least one.
 */
export function isTypeOf(type: TypeOfResult, ...array: CompareParam<unknown>): boolean {
  const { logic = And } = getOptions<{ logic?: Logic }>(array)
  array = array.lazyFlat()
  return logic === And
    ? array.every(val => type === 'string' ? isString(val) : typeof val === type)
    : array.some(val => type === 'string' ? isString(val) : typeof val === type)
}

/**
 * Checks whether the values are truthy, using `And` (default) or `Or` logic.
 *
 * @param array - The values to check; nested arrays are flattened. The last one can be an options object.
 * @param options.logic - `And` (default): every value must be truthy. `Or`: at least one.
 */
export function isTruthy(...array: CompareParam<unknown>): boolean {
  const { logic = And } = getOptions<{ logic?: Logic }>(array)
  array = array.lazyFlat()
  return logic === And
    ? array.filter(data => data).length === array.length
    : array.some(data => data)
}

/**
 * Checks whether the values are falsy, using `And` (default) or `Or` logic.
 *
 * @param array - The values to check; nested arrays are flattened. The last one can be an options object.
 * @param options.logic - `And` (default): every value must be falsy. `Or`: at least one.
 */
export function isFalsy(...array: CompareParam<unknown>): boolean {
  const { logic = And } = getOptions<{ logic?: Logic }>(array)
  array = array.lazyFlat()
  return logic === And
    ? array.filter(data => !data).length === array.length
    : array.some(data => !data)
}
