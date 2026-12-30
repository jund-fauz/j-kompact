/**
 * Short month name in any language (`monthNames` checks every name against it).
 *
 * Written out, not read from `monthNames` (`typeof monthNames[Language]['short'][number]`), so that the JSDoc of the
 * Apps Script build is understood by WebStorm too: its JSDoc types do not read indexed access on `typeof` a value.
 */
export type ShortMonth = 'JAN' | 'FEB' | 'MAR' | 'APR' | 'MEI' | 'MAY' | 'JUN' | 'JUL' | 'AGS' | 'AUG' | 'SEP' | 'OKT' | 'OCT' | 'NOV' | 'DES' | 'DEC'

/**
 * Long month name in any language (`monthNames` checks every name against it), written out like `ShortMonth`.
 */
export type LongMonth = 'JANUARI' | 'JANUARY' | 'FEBRUARI' | 'FEBRUARY' | 'MARET' | 'MARCH' | 'APRIL' | 'MEI' | 'MAY'
    | 'JUNI' | 'JUNE' | 'JULI' | 'JULY' | 'AGUSTUS' | 'AUGUST' | 'SEPTEMBER' | 'OKTOBER' | 'OCTOBER' | 'NOVEMBER' | 'DESEMBER' | 'DECEMBER'

/**
 * Date object for `initDate`. Missing parts are filled from today.
 */
export type DateObject = {
    /** The full year (e.g. `2026`). Default: the current year. */
    year?: number
    /** The one-based month (1-12), or a month name in any case and any supported language. Default: the current month. */
    month?: number | LongMonth | ShortMonth
    /** The day of the month (1-31). Default: today. */
    date?: number
}
