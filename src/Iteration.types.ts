/**
 * Options of `iterate`, without `withReturnValue`.
 * @internal
 */
export type IterateOptions = { from?: number, until?: number, untilBefore?: boolean, addition?: number }

/**
 * Options of `retry`, without `withReturnValue` and `fallback`.
 * @internal
 */
export type RetryOptions = { attempts?: number, waitingInSec?: number }
