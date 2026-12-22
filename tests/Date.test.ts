import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from 'vitest'
import { type DateObject, initKDate, initKString, isDate, KDate, Monthly } from '../src'
import { value2 } from './Value.ts'

describe('KDate', () => {
  let mockKDate: KDate
  beforeEach(() => {
    mockKDate = initKDate('1 Jul 2026')
  })

  describe('setter', () => {
    it('should set date correctly', () => {
      mockKDate.date = 5
      expect(mockKDate.date).toBe(5)
    })

    it('should set month correctly based on input', () => {
      mockKDate.month = 5
      expect(mockKDate.month).toBe(5)

      mockKDate.month = 'JAN'
      expect(mockKDate.month).toBe(1)

      mockKDate.month = 'FEBRUARI'
      expect(mockKDate.month).toBe(2)
    })

    it('should set year correctly', () => {
      mockKDate.year = 2025
      expect(mockKDate.year).toBe(2025)
    })

    it('should can be called by chain (setDate & setMonth) and setted correctly', () => {
      mockKDate
        .setDate(20)
        .setMonth('SEPTEMBER')
      expect(mockKDate.date).toBe(20)
      expect(mockKDate.month).toBe(9)
    })
  })

  describe('getter', () => {
    it('should return each part of the date', () => {
      const date = initKDate(2026, 7, 1, 13, 45, 30, 250)
      expect(date.miliseconds).toBe(250)
      expect(date.seconds).toBe(30)
      expect(date.minutes).toBe(45)
      expect(date.hours).toBe(13)
      expect(date.date).toBe(1)
      expect(date.month).toBe(7)
      expect(date.year).toBe(2026)
    })

    it.for([
      [[2024, 2, 10], 29],
      [[2025, 2, 10], 28],
      [[2026, 4, 10], 30],
      [[2026, 12, 10], 31]
    ])('should return the last date of the month %o', ([param, expected]) => {
      expect(initKDate(...(param as number[])).lastDate).toBe(expected)
    })
  })

  describe('setHours', () => {
    it('should set the time and return the KDate itself for chaining', () => {
      const result = mockKDate.setHours(10, 20, 30, 40)
      expect(result).toBe(mockKDate)
      expect([result.hours, result.minutes, result.seconds, result.miliseconds]).toEqual([10, 20, 30, 40])
    })

    it('should keep the other parts of the time if not given', () => {
      const date = initKDate(2026, 7, 1, 5, 6, 7)
      date.setHours(9)
      expect([date.hours, date.minutes, date.seconds]).toEqual([9, 6, 7])
    })
  })

  describe('nextMonth', () => {
    it('should move to the next year from December', () => {
      const nextMonth = initKDate(2026, 12, 15).nextMonth()
      expect([nextMonth.year, nextMonth.month, nextMonth.date]).toEqual([2027, 1, 1])
    })

    it('should not mutate the original date', () => {
      mockKDate.nextMonth()
      expect(mockKDate.month).toBe(7)
    })

    it('should return new KDate with nextMonth configuration at first date', () => {
      const nextMonth = mockKDate.nextMonth()
      expect(nextMonth).toBeInstanceOf(KDate)
      expect(nextMonth.date).toBe(1)
      expect(nextMonth.month).toBe(8)
      expect(nextMonth.year).toBe(2026)
      expect(nextMonth.lastDate).toBe(31)
    })
  })

  describe('lastMonth', () => {
    it('should move to the previous year from January', () => {
      const lastMonth = initKDate(2026, 1, 15).lastMonth()
      expect([lastMonth.year, lastMonth.month, lastMonth.date]).toEqual([2025, 12, 1])
    })

    it('should return new KDate with lastMonth configuration at first date', () => {
      const lastMonth = mockKDate.lastMonth()
      expect(lastMonth).toBeInstanceOf(KDate)
      expect(lastMonth.date).toBe(1)
      expect(lastMonth.month).toBe(6)
      expect(lastMonth.year).toBe(2026)
      expect(lastMonth.lastDate).toBe(30)
    })
  })

  describe('format', () => {
    it.for([
      ['dd MM yyyy', '01 07 2026'],
      ['d MMM yy', '1 Jul 26'],
      ['MMMM', 'July']
    ])('should formatDate the date correctly (non-GAS)', ([param, expected]) => {
      expect(mockKDate.format(param as string)).toBe(expected)
    })

    it.for([
      ['UTC', '2026-07-01 00:00'],
      ['Asia/Jakarta', '2026-07-01 07:00'],
      ['America/New_York', '2026-06-30 20:00']
    ])('should format the date based on the given timezone (%s)', ([timezone, expected]) => {
      expect(new KDate(Date.UTC(2026, 6, 1)).format('yyyy-MM-dd HH:mm', timezone)).toBe(expected)
    })

    describe('GAS environment', () => {
      afterEach(() => {
        vi.unstubAllGlobals()
      })

      it('should use Utilities.formatDate if available', () => {
        const formatDate: Mock = vi.fn().mockReturnValue(value2)
        vi.stubGlobal('Utilities', { formatDate })
        expect(mockKDate.format('dd MM yyyy', 'UTC')).toBe(value2)
        expect(formatDate).toHaveBeenCalledWith(mockKDate, 'UTC', 'dd MM yyyy')
      })
    })
  })
})

describe('initKDate', () => {
  it.for([
    [2026, 7, 1],
    [2026, '7', 1],
    [2026, 'JUL', 1],
    [2026, 'juli', 1],
    ['1 Jul 2026'],
    [new Date(2026, 6, 1)],
    [initKDate(2026, 7, 1)],
    [{ year: 2026, month: 'JUL', date: 1 }],
    [{ year: 2026, month: 'jul' as DateObject['month'], date: 1 }],
    [{ year: 2026, month: 'JULI', date: 1 }],
    [{ year: 2026, month: 7, date: 1 }]
  ])('should return an instance of KDate and give correct value', (param) => {
    const date = initKDate(...(param as [number, number | string, ...number[]] | [string | Date | KDate | DateObject]))
    expect(date).toBeInstanceOf(KDate)
    expect(date.year).toBe(2026)
    expect(date.month).toBe(7)
    expect(date.shortMonth.toString()).toBe('JUL')
    expect(date.longMonth.toString()).toBe('JULI')
    expect(date.date).toBe(1)
    expect(date.lastDate).toBe(31)
  })

  it('should return the current date if no parameter is given', () => {
    const date = initKDate()
    expect(date).toBeInstanceOf(KDate)
    expect(Math.abs(date.getTime() - Date.now())).toBeLessThan(1000)
  })

  it('should fill the missing parts of DateObject with today', () => {
    const today = new Date(),
      date = initKDate({ month: 2, date: 10 })
    expect([date.year, date.month, date.date]).toEqual([today.getFullYear(), 2, 10])
  })
})

describe('isDate', () => {
  it.for([
    [new Date(), new Date(value2)],
    ['1 Jul 26', 'GL-1235']
  ])('should check whether the given parameter is a valid Date', ([trueParam, falseParam]) => {
    expect(isDate(trueParam)).toBe(true)
    expect(isDate(falseParam)).toBe(false)
  })
})

describe('KDate (migrated)', () => {
  it.for([
    ['1 Jan 2026', '1 Apr 2026', 3],
    ['15 Jan 2026', '14 Apr 2026', 2],
    ['1 Nov 2025', '1 Feb 2026', 3]
  ])('should count the full months from %s until %s', ([from, until, expected]) => {
    expect(initKDate(from as string).diffMonthWith(new Date(until as string))).toBe(expected)
  })

  it('should create monthly dates until the given date (inclusive)', () => {
    const dates = initKDate('15 Nov 2025').createDatesUntil(initKDate('1 Feb 2026'), Monthly)
    expect([...dates.map(date => `${date.month}-${date.year}`)]).toEqual(['11-2025', '12-2025', '1-2026', '2-2026'])
    expect(dates.every(date => date.date === 1)).toBe(true)
  })
})

describe('isDate (year range)', () => {
  it.for([
    ['1 Jan 1999'],
    ['1 Jan 2099'],
    ['1 Jan 1900']
  ])('should return false for %s because the year is outside 1999 - 2099', ([value]) => {
    expect(isDate(value)).toBe(false)
  })

  it('should not limit the year of a Date object', () => {
    expect(isDate(new Date(1900, 0, 1))).toBe(true)
  })
})

describe('KString.formatDate', () => {
  it('should parse the text as a date and format it', () => {
    expect(initKString('1 Jul 2026').formatDate('dd MM yyyy')).toBe('01 07 2026')
  })
})

describe('KDate.diffMonthWith (KDate argument)', () => {
  it('should use an KDate argument as it is', () => {
    expect(initKDate('1 Jan 2026').diffMonthWith(initKDate('1 Mar 2026'))).toBe(2)
  })
})
