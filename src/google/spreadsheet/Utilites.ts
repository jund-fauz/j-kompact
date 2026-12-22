import { localize } from '../../Language.ts'
import { initKDate, isDate, type KDate } from '../../Date.ts'
import { between } from '../../Comparison.ts'

/**
 * Converts a spreadsheet date serial number into an `KDate`.
 */
export function toKDate(value: number): KDate {
  const date = initKDate(Math.round((value - 25569) * 86400000))
  if (!isDate(date)) throw Error(localize({ id: `${value} bukanlah angka tanggal yang valid`, en: `${value} is not a valid spreadsheet date number` }))
  return date
}

/**
 * Checks whether a value is a valid year (1999 - 2099).
 */
export function isYear(value: any): boolean {
  value = Number(value)
  return !isNaN(value) && between(1999, value, 2099)
}