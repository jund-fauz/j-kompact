import { flat, getOptions, initArray } from './Array.ts'
import type { Nested } from './Array.types.ts'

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
 * otherwise the values are added with `Number`.
 */
export function sum(...arr: Array<number | string | Array<number | string>>): number {
  return initArray(flat(arr) as Array<number | string>).sum()
}

/**
 * Subtracts the rest of the values from the first one. Nested arrays are flattened.
 * `null` / `undefined` count as 0. The result is absolute unless `positive: false`.
 */
export function subtract(...arr: Array<Nested<number | string | null | undefined>> | [...Array<Nested<number | string | null | undefined>>, { positive?: boolean }]): number {
  const { positive = true } = getOptions<{ positive?: boolean }>(arr),
    numbers = flat(arr) as Array<number | string | null | undefined>
  if (!numbers.length) return 0
  const [first, ...rest] = numbers,
    result = rest.reduce<number>((total, num) => total - Number(num ?? 0), Number(first ?? 0))
  return positive ? Math.abs(result) : result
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
