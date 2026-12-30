import { log } from './Dynamic.ts'

/**
 * Logs an error in a standard format (function name, message, and stack trace),
 * then rethrows it unless `withThrow: false`.
 *
 * @param e - The error to log.
 * @param functionName - The name of the function where it happened. Default `''`: not logged.
 * @param options.withThrow - `true` (default): rethrows the error after logging it. `false`: only logs it.
 * @param options.prefixMessage - A text logged on its own line before the error. Default `''`: none.
 */
export function templateLogError(e: Error, functionName?: string, options?: { withThrow?: true, prefixMessage?: string }): never

export function templateLogError(e: Error, functionName?: string, options?: { withThrow?: boolean, prefixMessage?: string }): void

export function templateLogError(e: Error, functionName: string = '', options: { withThrow?: boolean, prefixMessage?: string } = {}): void {
  const { withThrow = true, prefixMessage = '' } = options
  log(`${prefixMessage ? `${prefixMessage}\n` : ''}${functionName ? `Function: ${functionName}\n` : ''}Error: ${e.message}\n${e.stack}`)
  if (withThrow)
    throw e
}