import { describe, expect, it } from 'vitest'
import { value1 } from './Value.ts'
import { Capitalize, formatNumber, initKString, isString, LowerCase, KString, Or, sentence, toString, UpperCase } from '../src'

describe('KString', () => {
  describe('toJSON', () => {
    it('should be serialized as a primitive string', () => {
      expect(JSON.stringify({ value1: initKString(value1) })).toBe(JSON.stringify({ value1 }))
    })
  })

  describe('toCamelCase', () => {
    it.for([
      ['hello world-foo_bar', 'helloWorldFooBar'],
      ['Nama Lengkap', 'namaLengkap'],
      ['NAMA', 'nama']
    ])('should convert "%s" to "%s"', ([param, expected]) => {
      const result = initKString(param).toCamelCase()
      expect(result).toBeInstanceOf(KString)
      expect(result.toString()).toBe(expected)
    })
  })

  describe('normalizeFromCamelCase', () => {
    it.for([
      [undefined, 'Nama lengkap saya'],
      [Capitalize, 'Nama lengkap saya'],
      [LowerCase, 'nama lengkap saya'],
      [UpperCase, 'NAMA LENGKAP SAYA']
    ])('should split camelCase into words with mode %s', ([mode, expected]) => {
      expect(initKString('namaLengkapSaya').normalizeFromCamelCase(mode as any)!.toString()).toBe(expected)
    })
  })

  describe('capitalize', () => {
    it.for([
      ['hELLO', 'Hello'],
      ['h', 'H'],
      ['', '']
    ])('should capitalize "%s"', ([param, expected]) => {
      expect(initKString(param).capitalize().toString()).toBe(expected)
    })
  })

  describe('includes', () => {
    it.for([
      [['never', 'say'], true],
      [['never', 'xyz'], false],
      [['never', 'xyz', { logic: Or }], true],
      [['abc', 'xyz', { logic: Or }], false],
      [[['never', 'say']], true]
    ])('should check whether the text includes %o', ([param, expected]) => {
      expect(initKString(value1).includes(...(param as string[]))).toBe(expected)
    })
  })

  describe('endWith', () => {
    it.for([
      ['file.TXT', ['.TXT'], true],
      ['file.TXT', ['.txt'], false],
      ['file.TXT', ['.txt', { caseInsensitive: true }], true],
      ['file.txt', ['.csv', '.txt'], false],
      ['file.txt', ['.csv', '.txt', { logic: Or }], true]
    ])('should check whether "%s" ends with %o', ([value, param, expected]) => {
      expect(initKString(value as string).endWith(...(param as string[]))).toBe(expected)
    })
  })

  describe('formatNumber', () => {
    it.for([
      ['5', undefined, '05'],
      ['5', 3, '005'],
      ['123', 2, '123']
    ])('should pad "%s" with zero to %s digits', ([value, digitCount, expected]) => {
      expect(initKString(value as string).formatNumber(digitCount as number)).toBe(expected)
    })
  })
})

describe('initKString', () => {
  it('should return KString', () => {
    expect(initKString(value1)).toBeInstanceOf(KString)
    expect(initKString(value1).toString()).toBe(value1)
  })

  it('should convert a non-string value into KString', () => {
    expect(initKString(5).toString()).toBe('5')
  })
})

describe('toString', () => {
  it('should stringify a value as JSON', () => {
    expect(toString({ value1 })).toBe(`{"value1":"${value1}"}`)
  })
})

describe('isString', () => {
  it.for([
    [value1, true],
    [initKString(value1), true],
    [new String(value1), true],
    [1, false],
    [null, false]
  ])('should check whether %o is a string', ([param, expected]) => {
    expect(isString(param)).toBe(expected)
  })
})

describe('formatNumber', () => {
  it.for([
    [7, undefined, '07'],
    [7, 3, '007'],
    [123, 2, '123']
  ])('should format number %i with %s digits', ([number, digitCount, expected]) => {
    expect(formatNumber(number as number, digitCount as number)).toBe(expected)
  })
})

describe('sentence', () => {
  it('should join words and arrays of words with spaces', () => {
    expect(sentence('never', ['say', 'never'])).toBe(value1)
  })
})

describe('KString.toCamelCase (leading separator)', () => {
  it('should lowercase the first letter', () => {
    expect(initKString('-nama lengkap').toCamelCase().toString()).toBe('namaLengkap')
  })
})
