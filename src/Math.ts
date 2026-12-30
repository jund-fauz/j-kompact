import { flat, getOptions, initArray } from './Array.ts'
import type { NestedNumber } from './Array.types.ts'

/**
 * Rounds a number up (alias of `Math.ceil`).
 *
 * @param number - The number to round up.
 */
export function roundup(number: number): number {
  return Math.ceil(number)
}

/**
 * Rounds a number down (alias of `Math.floor`).
 *
 * @param number - The number to round down.
 */
export function rounddown(number: number): number {
  return Math.floor(number)
}

/**
 * Returns the distance between two numbers: the absolute value of their difference.
 *
 * @param aNumber - The first number.
 * @param anotherNumber - The second number; the order does not matter.
 */
export function diff(aNumber: number, anotherNumber: number): number {
  return Math.abs(aNumber - anotherNumber)
}

/**
 * Sums numbers or numeric strings. Nested arrays are flattened.
 * When every value is a string, they are summed without floating point errors (`'0.1' + '0.2'` -> `0.3`);
 * otherwise the values are added with `Number`, and `null` / `undefined` count as 0.
 * With `needPrecision: true` the sum is exact (big.js) and returned as a decimal string.
 *
 * @param arr - The values to sum. The last one can be an options object.
 * @param options.needPrecision - `true`: an exact sum (big.js), returned as a decimal string. Default `false`: a number.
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
 *
 * @param arr - The value to subtract from, followed by the values to subtract. The last one can be an options object.
 * @param options.positive - `true` (default): the absolute value of the result. `false`: the result can be negative.
 * @param options.needPrecision - `true`: an exact result (big.js), returned as a decimal string. Default `false`: a number.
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
 *
 * @param number - The numbers, or arrays of numbers. None gives `-Infinity`.
 */
export function max(...number: Array<number | number[]>): number {
  return Math.max(...flat(number))
}

/**
 * Returns the smallest number. Nested arrays are flattened.
 *
 * @param number - The numbers, or arrays of numbers. None gives `Infinity`.
 */
export function min(...number: Array<number | number[]>): number {
  return Math.min(...flat(number))
}
