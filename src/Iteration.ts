import { log, wait } from './Dynamic.ts'

import type { DefaultValue } from './Collection.types.ts'
import type { IterateOptions, RetryOptions } from './Iteration.types.ts'

/**
 * Return this from an `iterate` / `KArray.iterate` callback to stop the loop.
 */
export const Break: 'BREAK' = 'BREAK'

/**
 * A configurable `for` loop with a `forEach`-like callback.
 *
 * @param func - Called with the current number; return `Break` to stop.
 * @param options - The numbers to loop over, see `IterateOptions`. Default: one call, with `1`.
 * @param options.withReturnValue - `true`: returns the results as an array. `false`: returns nothing. Left out: they are returned when the first call gives a value other than `undefined`.
 */
export function iterate<T>(func: (no: number) => T | typeof Break, options: IterateOptions & { withReturnValue: true }): T[]

export function iterate(func: (no: number) => unknown, options: IterateOptions & { withReturnValue: false }): undefined

export function iterate<T>(func: (no: number) => T | typeof Break, options?: IterateOptions & { withReturnValue?: boolean }): T[] | undefined

export function iterate<T>(func: (no: number) => T | typeof Break, options: IterateOptions & { withReturnValue?: boolean } = {}): T[] | undefined {
  let { from = 1, until = 1, withReturnValue } = options
  if (from > until && until === 1)
    until = from
  const { untilBefore = false, addition = 1 } = options,
    end = until - +untilBefore,
    result: T[] = []
  for (let i = from; i <= end; i += addition) {
    const returned = func(i)
    if (returned === Break)
      break
    // If not configured, return values are collected when the first iteration returns a value
    if (withReturnValue === undefined)
      withReturnValue = returned !== undefined
    if (withReturnValue)
      result.push(returned as T)
  }
  if (withReturnValue)
    return result
}

/**
 * Calls a function and retries it when it fails, e.g. for API calls.
 * The number of attempts and the delay between them are configurable.
 *
 * @param func - The function to call. It fails when it throws.
 * @param options - The number of attempts and the delay, see `RetryOptions`.
 * @param options.withReturnValue - `true`: returns the result of `func`, or `fallback` when every attempt fails. Default `false`: returns nothing, and the last error is rethrown.
 * @param options.fallback - Used when every attempt fails; a function is called. Its value is only returned with `withReturnValue: true`. Default `null`.
 */
export function retry<T, F = null>(func: () => T, options: RetryOptions & { withReturnValue: true, fallback?: F }): T | DefaultValue<F>

export function retry(func: () => unknown, options?: RetryOptions & { withReturnValue?: false, fallback?: unknown }): void

export function retry<T, F = null>(func: () => T, options: RetryOptions & { withReturnValue?: boolean, fallback?: F }): void | T | DefaultValue<F>

export function retry<T, F = null>(func: () => T, options: RetryOptions & { withReturnValue?: boolean, fallback?: F } = {}): void | T | DefaultValue<F> {
  const { attempts = 3, waitingInSec = 2, withReturnValue = false } = options,
    fallback = (options.fallback ?? null) as F
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      if (withReturnValue)
        return func()
      else
        func()
    } catch (e) {
      const error = e as { message?: string, stack?: string }
      log('Retry', `${attempt}/${attempts}:`, error.message, '\n', error.stack)
      if (attempt === attempts) {
        if (typeof fallback === 'function')
          if (withReturnValue)
            return fallback() as DefaultValue<F>
          else
            fallback()
        else if (withReturnValue)
          return fallback as DefaultValue<F>
        throw e
      }
      wait(attempt * waitingInSec)
    }
  }
}