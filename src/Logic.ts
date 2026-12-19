/**
 * Returns the value of the key that matches `what`, like a `switch` written as an object.
 *
 * @experimental
 *
 * @example
 * ```ts
 * match('b', { a: 1, b: 2 }) // 2
 * ```
 */
export function match<T>(what: string, keyAndValue: Record<string, T>): T | undefined {
  return keyAndValue[what]
}
