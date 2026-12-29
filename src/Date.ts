import { getLanguage, languages, localeLanguage_, localize, setCurrentLanguage_ } from './Language.ts'
import type { Language } from './Language.types.ts'
import type { ShortMonth, LongMonth, DateObject } from './Date.types.ts'
import { initString, type KString } from './String.ts'
import { initArray, type KArray } from './Array.ts'
import { isObject } from './Object.ts'
import { between } from './Comparison.ts'
import { Monthly } from './Type.ts'
import { formatDate } from './Dynamic.ts'

/** Month names per language (upper case). */
export const monthNames = {
  id: {
    short: ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGS', 'SEP', 'OKT', 'NOV', 'DES'],
    long: ['JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI', 'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER']
  },
  en: {
    short: ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'],
    long: ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER']
  }
} as const satisfies Record<Language, { short: readonly ShortMonth[], long: readonly LongMonth[] }>

/** Short month names of the current language (`'JAN'` - `'DES'` by default), see `setLanguage`. */
export const shortMonths: KArray<ShortMonth> = initArray([...monthNames.id.short])

/** Long month names of the current language (`'JANUARI'` - `'DESEMBER'` by default), see `setLanguage`. */
export const longMonths: KArray<LongMonth> = initArray([...monthNames.id.long])

/**
 * @internal
 * Puts the month names of `language` in `shortMonths` / `longMonths` (same arrays, so every
 * reference to them sees the change). Called by `setLanguage`.
 */
export function switchMonths_(language: Language) {
  Array.prototype.splice.call(shortMonths, 0, shortMonths.length, ...monthNames[language].short)
  Array.prototype.splice.call(longMonths, 0, longMonths.length, ...monthNames[language].long)
}

/**
 * Sets the language of the texts.
 * `'auto'` takes the language of the user (`Session.getActiveUserLocale()` in Google Apps Script,
 * the `Intl` locale elsewhere), or Indonesian when that language is not supported.
 * In Google Apps Script the language is reset at every execution: call it at the start.
 *
 * @return The language now used
 */
export function setLanguage(language: Language | 'auto'): Language {
  if (language === 'auto')
    language = localeLanguage_()
  if (!languages.includes(language))
    throw Error(localize({
      id: `Bahasa tidak didukung: ${language}. Pilih salah satu dari: ${languages.join(', ')}, auto`,
      en: `Unsupported language: ${language}. Choose one of: ${languages.join(', ')}, auto`
    }))
  setCurrentLanguage_(language)
  switchMonths_(language)
  return language
}

/**
 * @internal
 * The one-based number of a month name (short when it has 3 letters, else long).
 * The current language is tried first, then the other languages; 0 when it is not a month name.
 *
 * @param upperCase - `false` keeps the case (used by the `month` setter)
 */
function monthPosition_(month: string, upperCase: boolean = true): number {
  const name = (upperCase ? month.toUpperCase() : month) as ShortMonth & LongMonth,
    type = name.length === 3 ? 'short' : 'long'
  for (const language of [getLanguage(), ...languages]) {
    const position = (monthNames[language][type] as readonly string[]).indexOf(name) + 1
    if (position)
      return position
  }
  return 0
}

/**
 * A `Date` subclass with easier getters/setters (one-based month, month names of the
 * current language), chainable methods, and a timezone-aware `format`.
 * Create an instance with `initDate`.
 */
export class KDate extends Date {
  /** Takes the same arguments as `new Date(...)` (zero-based month); use `initDate` for a one-based month or a month name. */
  constructor(...values: number[] | [string | Date | KDate | DateObject]) {
    super(...(values as [number | string | Date]))
  }

  /** Getter */

  /** The milliseconds (0-999). */
  get miliseconds(): number {
    return super.getMilliseconds()
  }

  /** The seconds (0-59). */
  get seconds(): number {
    return super.getSeconds()
  }

  /** The minutes (0-59). */
  get minutes(): number {
    return super.getMinutes()
  }

  /** The hours (0-23). */
  get hours(): number {
    return super.getHours()
  }

  /** The day of the month (1-31). */
  get date(): number {
    return super.getDate()
  }

  /** The last day of this date's month (28-31). */
  get lastDate(): number {
    return new Date(this.year, this.month, 0).getDate()
  }

  /** The one-based month (1-12). */
  get month(): number {
    return this.getMonth() + 1
  }

  /** The short month name in the current language (e.g. `'JAN'`). */
  get shortMonth(): KString {
    return initString(shortMonths.get(this.month))
  }

  /** The long month name in the current language (e.g. `'JANUARI'`). */
  get longMonth(): KString {
    return initString(longMonths.get(this.month))
  }

  /** The full year (e.g. `2026`). */
  get year(): number {
    return this.getFullYear()
  }

  /** Setter */

  /** Sets the day of the month (out-of-range values roll over into other months). */
  set date(date: number) {
    super.setDate(date)
  }

  /** Sets the month from a one-based number or an upper-case month name (any supported language). */
  set month(month: number | string) {
    let param: number
    if (typeof month === 'string')
      param = monthPosition_(month, false)
    else
      param = month
    super.setMonth(param - 1)
  }

  /** Sets the full year. */
  set year(year: number) {
    super.setFullYear(year)
  }

  /** Override */

  /** Like `Date.setHours`, but returns this `KDate` (for chaining) instead of the timestamp. */
  override setHours(hours: number, min?: number, sec?: number, ms?: number): KDate

  override setHours(hours: number, min?: number, sec?: number, ms?: number): number

  override setHours(hours: number, min?: number, sec?: number, ms?: number): KDate | number {
    const parameters = [hours, min, sec, ms].filter(value => value !== undefined) as [number]
    super.setHours(...parameters)
    return this
  }

  /** Sets the day of the month and returns this `KDate` (for chaining) instead of the timestamp. */
  override setDate(date: number): KDate

  override setDate(date: number): number

  override setDate(date: number): KDate | number {
    this.date = date
    return this
  }

  /**
   * Sets the month from a one-based number or a month name (unlike `Date.setMonth`) and returns
   * this `KDate` (for chaining). A `date` argument is ignored.
   */
  override setMonth(month: number | string): KDate

  override setMonth(month: number, date?: number): number

  override setMonth(month: number | string): KDate | number {
    this.month = month
    return this
  }

  /** A new `KDate` on the 1st of the previous month (this date is not changed). */
  lastMonth(): KDate {
    return new KDate(this.getTime()).setDate(1).setMonth(this.month - 1)
  }

  /** A new `KDate` on the 1st of the next month (this date is not changed). */
  nextMonth(): KDate {
    return new KDate(this.getTime()).setDate(1).setMonth(this.month + 1)
  }

  /** Formats this date with a date pattern in `timezone` (default `'Asia/Jakarta'`), see `formatDate`. */
  format(format: string, timezone = 'Asia/Jakarta'): string {
    return formatDate(this, format, timezone)
  }

  /**
   * Counts the full months from this date to `another` (a `Date` is converted first):
   * the month difference, minus one when the day of `another` is lower. Negative when `another` is earlier.
   */
  diffMonthWith(another: KDate | Date): number {
    if (!(another instanceof KDate))
      another = initDate(another)
    const anotherDate = another as KDate
    let diff = ((anotherDate.year - this.year) * 12) + anotherDate.month - this.month
    if (anotherDate.date < this.date) diff--
    return diff
  }

  /**
   * Creates the dates from this date's month until the month of `until` (inclusive), one per month on the 1st.
   * Note: sets this date to the 1st of its month, and this same instance is the first item.
   * `type` only supports `Monthly`.
   */
  createDatesUntil(until: KDate, type: typeof Monthly = Monthly): KArray<KDate> {
    const array: KArray<KDate> = initArray()
    let from: KDate = this.setDate(1)
    switch (type) {
      case Monthly:
        while (from.year < until.year || (from.year === until.year && from.month <= until.month)) {
          array.push(from)
          from = from.nextMonth()
        }
        break
    }
    return array
  }
}

/**
 * Creates an `KDate` from `new Date(...)`-like arguments, a `Date` / `KDate`, or a `DateObject`.
 * Unlike `new Date(...)`, the month is one-based and can be a month name.
 * Missing fields of a `DateObject` default to today; no argument gives the current date and time.
 *
 * @example
 * ```ts
 * initDate({ year: 2026, month: 'JULI', date: 1 })
 * initDate(2026, 7, 1)
 * initDate(2026, 'JUL', 1)
 * ```
 */
export function initDate(...value: number[] | [number, number | string, ...number[]] | [string | Date | KDate | DateObject]): KDate {
  switch (true) {
    case isObject(value[0]):
      const today = new KDate()
      let { date = today.date, month = today.month, year = today.year } = value[0] as DateObject
      if (typeof month === 'string') {
        month = monthPosition_(month)
      }
      return new KDate(year, (month as number) - 1, date)
    case !!value.length:
      if (typeof value[1] === 'string' && isNaN(Number(value[1]))) {
        value[1] = monthPosition_(value[1])
      }
      if (!isNaN(Number(value[1])))
        value[1] = Number(value[1]) - 1
      return new KDate(...(value as number[]))
    default:
      return new KDate()
  }
}

/**
 * Checks whether a string or `Date` object is a valid date.
 * A string must parse to a year between 2000 and 2098 and must not start with letters followed by `-` / `_` and digits;
 * other types give `false`.
 */
export function isDate(value: unknown): boolean {
  if (value instanceof Date) return !isNaN(value.getTime())
  if (typeof value !== 'string' || /^[a-zA-Z]+[-_]\d+/.test(value)) return false
  const date = new Date(value)
  return !isNaN(date.getTime()) && between(1999, date.getFullYear(), 2099)
}