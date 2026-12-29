import { flat, getOptions, initArray } from './Array.ts'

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
 * The result is absolute unless `positive: false`.
 */
export function subtract(...arr: Array<number | string | Array<number | string>> | [...Array<number | string | Array<number | string>>, { positive?: boolean }]): number {
  const { positive = true } = getOptions<{ positive?: boolean }>(arr),
    numbers = flat(arr) as Array<number | string>
  if (!numbers.length) return 0
  const [first, ...rest] = numbers,
    result = rest.reduce<number>((total, num) => total - Number(num), Number(first))
  return positive ? Math.abs(result) : result
}

/**
 * Returns the largest number. Nested arrays are flattened.
 */
export function max(...number: Array<number | number[]>): number {
  return Math.max(...flat(number))
}
