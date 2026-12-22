import { describe, expect, it } from 'vitest'
import { trim, initKObject, KObject } from '../src'
import { value2 } from './Value.ts'

describe('trim', () => {
  const notYetTrimmedValue2 = ` ${value2} `
  it.for([
    [notYetTrimmedValue2, value2],
    [[notYetTrimmedValue2, [notYetTrimmedValue2], { notYetTrimmedValue2 }], [value2, [value2], initKObject({ notYetTrimmedValue2: value2 })]],
    [{ notYetTrimmedValue2, duBistGenug: [notYetTrimmedValue2] }, initKObject({
      notYetTrimmedValue2: value2,
      duBistGenug: [value2]
    })],
  ])('should trim all string even in an array or an object', ([value, expected]) => {
    expect(trim(value)).toEqual(expected)
  })
  it('should return a js object when needed', () => {
    expect(trim({
      notYetTrimmedValue2,
      duBistGenug: [notYetTrimmedValue2]
    }, { useJsObject: true })).toEqual({
      notYetTrimmedValue2: value2,
      duBistGenug: [value2]
    })
  })
})

describe('trim (other values)', () => {
  it('should trim the values of an KObject', () => {
    const result = trim(initKObject({ name: ` ${value2} ` }))
    expect(result).toBeInstanceOf(KObject)
    expect(result.object).toEqual({ name: value2 })
  })

  it('should return non-string values as they are', () => {
    expect(trim(5)).toBe(5)
    expect(trim(null)).toBe(null)
  })
})
