import { afterEach, describe, expect, expectTypeOf, it, vi } from 'vitest'
import type { LongMonth, ShortMonth } from '../src/Date.types.ts'
import type { Language } from '../src/Language.types.ts'
import {
  getLanguage, initKArray, initKDate, initKObject, languages, localize, longMonths, monthNames, range,
  reverseBoolean, setLanguage, shortMonths, toKDate, type StringBoolean
} from '../src'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  setLanguage('id')
})

describe('setLanguage / getLanguage', () => {
  it('should be Indonesian by default, like master-library', () => {
    expect(getLanguage()).toBe('id')
    expect(languages).toEqual(['id', 'en'])
    expect(shortMonths.get(5)).toBe('MEI')
  })

  it('should set a supported language', () => {
    expect(setLanguage('en')).toBe('en')
    expect(getLanguage()).toBe('en')
  })

  it('should throw for an unsupported language, in the current language', () => {
    expect(() => setLanguage('fr' as 'en')).toThrow('Bahasa tidak didukung: fr. Pilih salah satu dari: id, en, auto')
    setLanguage('en')
    expect(() => setLanguage('fr' as 'en')).toThrow('Unsupported language: fr. Choose one of: id, en, auto')
  })

  describe('auto', () => {
    it('should take the locale of the Apps Script user', () => {
      vi.stubGlobal('Session', { getActiveUserLocale: () => 'en_US' })
      expect(setLanguage('auto')).toBe('en')
      vi.stubGlobal('Session', { getActiveUserLocale: () => 'id' })
      expect(setLanguage('auto')).toBe('id')
    })

    it('should fall back to Indonesian for an empty or unsupported locale', () => {
      vi.stubGlobal('Session', { getActiveUserLocale: () => '' })
      expect(setLanguage('auto')).toBe('id')
      vi.stubGlobal('Session', { getActiveUserLocale: () => 'ja' })
      expect(setLanguage('auto')).toBe('id')
      vi.stubGlobal('Session', { getActiveUserLocale: () => { throw Error('no user') } })
      expect(setLanguage('auto')).toBe('id')
    })

    it('should take the Intl locale outside Apps Script', () => {
      vi.spyOn(Intl, 'DateTimeFormat').mockReturnValue({ resolvedOptions: () => ({ locale: 'en-GB' }) } as Intl.DateTimeFormat)
      expect(setLanguage('auto')).toBe('en')
    })
  })
})

describe('localize', () => {
  it('should pick the text of the current language', () => {
    expect(localize({ id: 'Halo', en: 'Hello' })).toBe('Halo')
    setLanguage('en')
    expect(localize({ id: 'Halo', en: 'Hello' })).toBe('Hello')
  })
})

describe('month names', () => {
  it('should switch shortMonths / longMonths in place', () => {
    const short = shortMonths
    setLanguage('en')
    expect(short).toBe(shortMonths)
    expect([...shortMonths]).toEqual(monthNames.en.short)
    expect([...longMonths]).toEqual(monthNames.en.long)
    expect(initKDate(2024, 3, 1).longMonth.toString()).toBe('MARCH')
    setLanguage('id')
    expect([...shortMonths]).toEqual(monthNames.id.short)
    expect(initKDate(2024, 3, 1).longMonth.toString()).toBe('MARET')
  })

  it('should read month names of every language', () => {
    expect(initKDate({ year: 2024, month: 'october' as 'OKTOBER', date: 1 }).month).toBe(10)
    expect(initKDate(2024, 'AGS', 1).month).toBe(8)
    setLanguage('en')
    expect(initKDate(2024, 'MEI', 1).month).toBe(5)
    expect(initKDate(2024, 'AUG', 1).month).toBe(8)
    const date = initKDate(2024, 1, 1)
    date.month = 'DESEMBER'
    expect(date.month).toBe(12)
    // Not a month name: 0, like position() in master-library (the month before January)
    expect(initKDate(2024, 'XYZ', 1).format('yyyy-MM')).toBe('2023-12')
  })
})

describe('texts', () => {
  it('should give the English texts', () => {
    setLanguage('en')
    expect(initKArray([1, 2, 3]).readableJoin()).toBe('1, 2, and 3')
    expect(() => initKArray([1, 2, 3], { withLog: false }).cut(0)).toThrow('Start / end must not be 0')
    expect(() => reverseBoolean('true' as StringBoolean)).toThrow("Invalid boolean string: true. Expected 'TRUE' or 'FALSE'")
    expect(() => range(5, 1)).toThrow(`'until' should be greater than or equal to 'from'`)
    expect(() => toKDate(NaN)).toThrow('NaN is not a valid spreadsheet date number')
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})
    initKObject({ a: 1 }).convertValueAs('Unknown' as 'KArray')
    expect(log).toHaveBeenCalledWith('Invalid type: Unknown')
  })

  it('should give the Indonesian texts by default', () => {
    expect(initKArray([1, 2, 3]).readableJoin()).toBe('1, 2, dan 3')
  })
})

describe('month name types', () => {
  // ShortMonth / LongMonth are written out (for WebStorm): they must hold the names of monthNames, no more, no less
  it('should match the names of monthNames', () => {
    expectTypeOf<ShortMonth>().toEqualTypeOf<typeof monthNames[Language]['short'][number]>()
    expectTypeOf<LongMonth>().toEqualTypeOf<typeof monthNames[Language]['long'][number]>()
  })
})
