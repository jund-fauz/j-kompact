import { localize } from '../../LanguageBase.ts'
import { initDate, isDate, type KDate } from '../../Date.ts'
import { between } from '../../Comparison.ts'

/**
 * Converts a spreadsheet date serial number into an `KDate`.
 *
 * @param value - The serial number: days since 30 December 1899, with the time as a fraction. A number that gives no valid date throws.
 */
export function toKDate(value: number): KDate {
  const date = initDate(Math.round((value - 25569) * 86400000))
  if (!isDate(date)) throw Error(localize({ id: `${value} bukanlah angka tanggal yang valid`, en: `${value} is not a valid spreadsheet date number` }))
  return date
}

/**
 * Checks whether a value (number or numeric string) is a valid year: strictly between 1999 and 2099 (2000 - 2098).
 *
 * @param value - The value to check.
 */
export function isYear(value: unknown): boolean {
  const year = Number(value)
  return !isNaN(year) && between(1999, year, 2099)
}