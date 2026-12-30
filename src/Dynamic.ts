/**
 * Functions that behave according to the runtime environment.
 * Supports Node.js / Bun / Deno and Google Apps Script.
 */

import { isObject, KObject } from './Object.ts'
import { isArray } from './Array.ts'
import { toString } from './String.ts'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc.js'
import tz from 'dayjs/plugin/timezone.js'

declare var Logger: { log(data: string): void }
declare var Utilities: { sleep(milliseconds: number): void, formatDate(date: Date, timeZone: string, format: string): string }
declare var console: { log(...data: unknown[]): void }

/**
 * Logs with `Logger.log` in Google Apps Script, or `console.log` elsewhere.
 *
 * @param args - The values to log. In Google Apps Script they are joined with a space, and arrays, objects and `KObject`s are logged as JSON.
 */
export function log(...args: unknown[]): void {
  if (typeof Logger !== 'undefined' && typeof Logger.log === 'function')
    Logger.log(
      args.map(arg => {
        if (arg instanceof KObject)
          arg = arg.object
        if (isObject(arg) || isArray(arg))
          return toString(arg)
        return String(arg)
      }).join(' ')
    )
  else
    console.log(...args)
}

/**
 * Blocks execution for a number of seconds.
 * Uses `Utilities.sleep` in Google Apps Script and `Atomics.wait` elsewhere.
 *
 * @param delay - The time to wait, in seconds.
 */
export function wait(delay: number) {
  delay *= 1000
  if (typeof Utilities !== 'undefined' && typeof Utilities.sleep === 'function')
    Utilities.sleep(delay)
  else
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, delay)
}

/**
 * Formats a date with `Utilities.formatDate` in Google Apps Script, or `dayjs` elsewhere.
 * Used by `KDate.format` and `KString.formatDate`.
 *
 * @param date - The date to format.
 * @param format - The date pattern, e.g. `'dd MMMM yyyy'`.
 * @param timezone - The timezone of the result. Default `'Asia/Jakarta'`.
 */
export function formatDate(date: Date, format: string, timezone = 'Asia/Jakarta'): string {
  if (typeof Utilities !== 'undefined' && typeof Utilities.formatDate === 'function')
    return Utilities.formatDate(date, timezone, format)
  dayjs.extend(utc)
  dayjs.extend(tz)
  return dayjs(date)
    .tz(timezone)
    .format(format.replaceAll('y', 'Y').replaceAll('d', 'D'))
}
