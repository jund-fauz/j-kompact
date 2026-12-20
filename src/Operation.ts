import { flat, getOptions, initKArray } from './Array.ts'

/**
 * Sums numbers or numeric strings. Nested arrays are flattened.
 * Numeric strings are summed without floating point errors (`'0.1' + '0.2'` -> `0.3`).
 */
export function sum(...arr: Array<number | string | Array<number | string>>): number {
  return initKArray(flat(arr) as Array<number | string>).sum()
}

/**
 * Subtracts the rest of the values from the first one. Nested arrays are flattened.
 * The result is absolute unless `positive: false`.
 */
export function subtract(...arr: Array<number | string | Array<number | string>> | [...Array<number | string | Array<number | string>>, { positive?: boolean }]): number {
  const { positive = true } = getOptions(arr),
    numbers = flat(arr) as Array<number | string>
  if (!numbers.length) return 0
  const result = (numbers as any[]).reduce((total: number, num: number | string) => total - (typeof num === 'number' ? num : Number(num)))
  return positive ? Math.abs(result) : result
}

/**
 * Returns the largest number. Nested arrays are flattened.
 */
export function max(...number: Array<number | number[]>): number {
  return Math.max(...flat(number))
}
