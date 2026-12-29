import { flat, getOptions, initArray } from './Array.ts'
import type { NestedNumber } from './Array.types.ts'

/**
 * Rounds a number up (alias of `Math.ceil`).
 */
export function roundup(number: number): number {
  return Math.ceil(number)
}

/**
 * Rounds a number down (alias of `Math.floor`).
 */
export function rounddown(number: number): number {
  return Math.floor(number)
}

/**
 * Returns the distance between two numbers: the absolute value of their difference.
 */
export function diff(aNumber: number, anotherNumber: number): number {
  return Math.abs(aNumber - anotherNumber)
}

/**
 * Sums numbers or numeric strings. Nested arrays are flattened.
 * When every value is a string, they are summed without floating point errors (`'0.1' + '0.2'` -> `0.3`);
 * otherwise the values are added with `Number`, and `null` / `undefined` count as 0.
 * With `needPrecision: true` the sum is exact (big.js) and returned as a decimal string.
 */
export function sum(...arr: Array<NestedNumber> | [...Array<NestedNumber>, { needPrecision?: false }]): number

export function sum(...arr: [...Array<NestedNumber>, { needPrecision: true }]): string

export function sum(...arr: [...Array<NestedNumber>, { needPrecision?: boolean }]): number | string

export function sum(...arr: Array<NestedNumber> | [...Array<NestedNumber>, { needPrecision?: boolean }]): number | string {
  const option = getOptions<{ needPrecision?: boolean }>(arr)
  return initArray(arr).sum(option)
}

/**
 * Subtracts the rest of the values from the first one. Nested arrays are flattened.
 * `null` / `undefined` count as 0. The result is absolute unless `positive: false`.
 * With `needPrecision: true` the result is exact (big.js) and returned as a decimal string.
 */
export function subtract(...arr: Array<NestedNumber> | [...Array<NestedNumber>, { positive?: boolean, needPrecision?: false }]): number

export function subtract(...arr: [...Array<NestedNumber>, { positive?: boolean, needPrecision: true }]): string

export function subtract(...arr: [...Array<NestedNumber>, { positive?: boolean, needPrecision?: boolean }]): number | string

export function subtract(...arr: Array<NestedNumber> | [...Array<NestedNumber>, { positive?: boolean, needPrecision?: boolean }]): number | string {
  const option = getOptions<{ positive?: boolean, needPrecision?: boolean }>(arr)
  return initArray(arr).subtract(option)
}

/**
 * Returns the largest number. Nested arrays are flattened.
 */
export function max(...number: Array<number | number[]>): number {
  return Math.max(...flat(number))
}

/**
 * Returns the smallest number. Nested arrays are flattened.
 */
export function min(...number: Array<number | number[]>): number {
  return Math.min(...flat(number))
}
