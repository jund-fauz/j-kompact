import type { Language } from './Language.types.ts'
import type { longMonths, monthNames, shortMonths } from './Date.ts'

export type ShortMonth = typeof monthNames[Language]['short'][number]
export type LongMonth = typeof monthNames[Language]['long'][number]

/**
 * Date object for `initDate`. Missing parts are filled from today.
 */
export type DateObject = { year?: number, month?: number | typeof longMonths[number] | typeof shortMonths[number], date?: number }
