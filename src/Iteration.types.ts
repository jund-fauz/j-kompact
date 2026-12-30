/**
 * Options of `iterate`, without `withReturnValue`.
 * @internal
 */
export type IterateOptions = {
    /** The first number. Default `1`. */
    from?: number
    /** The last number (inclusive). Default `1`; when `from` is larger than 1 and `until` is `1`, only `from` is used. */
    until?: number
    /** `true`: stops before `until`. Default `false`: `until` is included. */
    untilBefore?: boolean
    /** The number added after every call. Default `1`. */
    addition?: number
}

/**
 * Options of `retry`, without `withReturnValue` and `fallback`.
 * @internal
 */
export type RetryOptions = {
    /** The maximum number of calls. Default `3`. */
    attempts?: number
    /** The seconds to wait after the first failure; multiplied by the attempt number after the next ones. Default `2`. */
    waitingInSec?: number
}
