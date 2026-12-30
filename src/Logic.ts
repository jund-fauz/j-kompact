/**
 * Like a `switch` written as a list: returns the value of the first `[key, value]` pair whose key matches `what`.
 * A key matches when it is `===` `what`, or, when the key is a function, when it returns a truthy value for `what`
 * (a function key is always called: to match a function itself, use `(value) => value === fn`).
 * A value that is a function is called with `what`, only for the matching pair, and its result is returned
 * (to return a function, use `() => fn`).
 * `fallback` is returned only when no key matches (a matching `null` / `undefined` value is returned as it is);
 * a function fallback is called with `what` and its result is returned.
 *
 * @param what - The value to match.
 * @param keyAndValue - The `[key, value]` pairs, tried in order; the first one that matches is used.
 * @param fallback - Returned when no key matches; a function is called with `what` and its result returned. Default `undefined`.
 *
 * @experimental
 *
 * @example
 * ```ts
 * match('b', [['a', 1], ['b', 2]])                     // 2
 * match('c', [['a', 1], ['b', 2]], 0)                  // 0
 * match(15, [[(n) => n > 10, 'big'], [0, 'zero']])     // 'big'
 * match(15, [[(n) => n > 10, (n) => n * 2]])           // 30
 * match('x', [['a', 1]], (what) => 'no ' + what)        // 'no x'
 * ```
 */
export function match<T, U, F>(what: T, keyAndValue: Array<[T | ((what: T) => unknown), U | ((what: T) => U)]>, fallback: (what: T) => F): U | F

export function match<T, U, F = undefined>(what: T, keyAndValue: Array<[T | ((what: T) => unknown), U | ((what: T) => U)]>, fallback?: F): U | F

export function match<T, U, F>(what: T, keyAndValue: Array<[T | ((what: T) => unknown), U | ((what: T) => U)]>, fallback?: F | ((what: T) => F)): U | F | undefined {
  const pair = keyAndValue.find(([key]) => typeof key === 'function' ? (key as (what: T) => unknown)(what) : key === what)
  if (pair)
    return typeof pair[1] === 'function' ? (pair[1] as (what: T) => U)(what) : pair[1]
  return typeof fallback === 'function' ? (fallback as (what: T) => F)(what) : fallback
}
