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
 */
export function notSameWith(value: unknown, ...arr: unknown[]): boolean {
  return !flat(arr).includes(value)
}

/**
 * Checks whether `value` is between `start` and `until`.
 * Supported comparisons: '<' (default, both exclusive), '<=' (both inclusive), '<=<' (only `start` inclusive),
 * '<<=' (only `until` inclusive). `null` / `undefined` count as 0. With an array of comparisons,
 * each value is checked with the comparison at the same index (a single value is used for all).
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
 */
export function isFalsy(...array: CompareParam<unknown>): boolean {
  const { logic = And } = getOptions<{ logic?: Logic }>(array)
  array = array.lazyFlat()
  return logic === And
    ? array.filter(data => !data).length === array.length
    : array.some(data => !data)
}
