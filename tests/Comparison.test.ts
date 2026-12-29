import { describe, expect, it, vi } from 'vitest'
import { between, containOneOf, isFalsy, isSame, isTruthy, isTypeOf, lowerThan, notSameWith, sameWith, Or } from '../src'
import type { Logic, TypeOfResult } from '../src'
import { value1, value2, value3 } from './Value.ts'

describe('isSame', () => {
  it('should return true if there is no unique value in the given values', () => {
    expect(isSame(1, 1, 1, 1, 1, 1, 1)).toBe(true)
  })

  it.for([
    [1, 2, 1, 1, 1, 1, 1],
    [1, '1']
  ])('should return false if there is one or more value are different each other', (param) => {
    expect(isSame(...param)).toBe(false)
  })
})

describe('sameWith', () => {
  it.for([
    [value2, value2, value2, value2, value2, value2, value2],
    [value1, value2, value1, value2, value1, value2, value1, { logic: Or }]
  ])('should return true if the given value (strict) same with the other values based on the given logic', (param) => {
    expect(sameWith(...(param as [string, Logic]))).toBe(true)
  })

  it('should return false if the given value (strict) not same with the other values based on the given logic', () => {
    expect(sameWith(value1, value2)).toBe(false)
  })
})

describe('notSameWith', () => {
  it('should return false if the given value (strict) same with one of the other values', () => {
    expect(notSameWith(value1, value1, value2)).toBe(false)
  })

  it('should return true if the given value (strict) not same with all of the other values', () => {
    expect(notSameWith(value1, value2, value3)).toBe(true)
  })
})

describe('between', () => {
  it.for([
    [1, 2, 3, '<'],
    [1, 1, 1, '<='],
    [1, 1, 2, '<=<'],
    [1, 2, 2, '<<='],
  ])(`should return true if the value is between 'start' and 'until' based on the given comparison logic`, (param) => {
    expect(between(...(param as [number, number, number]))).toBe(true)
  })

  it.for([
    [1, 1, 3, '<'],
    [1, 3, 2, '<='],
    [1, 2, 2, '<=<'],
    [1, 1, 2, '<<='],
  ])(`should return false if the value is not between 'start' and 'until' based on the given comparison logic`, (param) => {
    expect(between(...(param as [number, number, number]))).toBe(false)
  })
})

describe('lowerThan', () => {
  it.for([
    [1, 2, 3, 4, 5, 6, 7, 8],
    [5, 2, 3, 4, 5, 6, 7, 8, { logic: Or }]
  ])('should return true if the given value is lower than the other values based on the given logic', (param) => {
    expect(lowerThan(...(param as [number]))).toBe(true)
  })

  it.for([
    [5, 2, 3, 4, 5, 6, 7, 8],
    [8, 2, 3, 4, 5, 6, 7, 8, { logic: Or }],
  ])('should return false if the given value is higher than or equal with the other values based on the given logic', (param) => {
    expect(lowerThan(...(param as [number]))).toBe(false)
  })
})

describe('isTypeOf', () => {
  it.for([
    [value1, value2, value3],
    [value1, 2, 3.5, { logic: Or }],
  ])('should return true if the given values is type of given type based on the given logic', (param) => {
    expect(isTypeOf('string', ...param)).toBe(true)
  })

  it.for([
    ['number', value1, value2, value3],
    ['boolean', value1, 2, 3.5, { logic: Or }]
  ])('should return false if the given values is not type of given type based on the given logic', (param) => {
    expect(isTypeOf(...(param as [TypeOfResult]))).toBe(false)
  })
})

describe('containOneOf', () => {
  it('should check strings case-insensitively by default', () => {
    expect(containOneOf(` ${value1} `, 'SAY', 'nope')).toBe(true)
    expect(containOneOf(value1, 'SAY', { caseSensitive: true })).toBe(false)
  })

  it('should check other values by strict equality', () => {
    expect(containOneOf(2, [1, 2, 3])).toBe(true)
    expect(containOneOf(4, 1, 2, 3)).toBe(false)
  })

  it('should check every item of an array value', () => {
    expect(containOneOf(['a', 'b'], 'b')).toBe(true)
    expect(containOneOf([' Abc ', 'x'], 'B')).toBe(true)
    expect(containOneOf(['Abc'], 'B', { caseSensitive: true })).toBe(false)
    expect(containOneOf([1, 2], [3, 2])).toBe(true)
    expect(containOneOf([1, 2], 3)).toBe(false)
  })
})

describe('isTruthy', () => {
  it.for([
    [[1, value1, true], true],
    [[1, 0], false],
    [[0, 1, { logic: Or }], true]
  ])('should check whether %o are truthy', ([param, expected]) => {
    expect(isTruthy(...(param as unknown[]))).toBe(expected)
  })
})

describe('isFalsy', () => {
  it.for([
    [[0, '', null], true],
    [[0, 1], false],
    [[0, 1, { logic: Or }], true]
  ])('should check whether %o are falsy', ([param, expected]) => {
    expect(isFalsy(...(param as unknown[]))).toBe(expected)
  })
})

describe('sameWith (arrays and options)', () => {
  it('should compare arrays by their sorted values', () => {
    expect(sameWith([1, 2, 3], [3, 2, 1], { withLog: false })).toBe(true)
    expect(sameWith([1, 2], [1, 3], { withLog: false })).toBe(false)
  })

  it('should not change the order of the compared arrays', () => {
    const value = [3, 1, 2], other = [2, 3, 1]
    expect(sameWith(value, other)).toBe(true)
    expect(value).toEqual([3, 1, 2])
    expect(other).toEqual([2, 3, 1])
  })

  it('should not log by default and log when withLog is true', () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {})
    sameWith(1, 1)
    expect(spy).not.toHaveBeenCalled()
    sameWith(1, 1, { withLog: true })
    expect(spy).toHaveBeenCalledTimes(2)
    spy.mockRestore()
  })

  it('should only read the last value as options if it has withLog or logic', () => {
    expect(sameWith({ a: 1 }, { a: 1 }, { withLog: false })).toBe(true)
    expect(sameWith<object>({ a: 1, b: 2 }, { a: 1 })).toBe(true)
  })
})

describe('between (empty values)', () => {
  it('should treat null / undefined as 0', () => {
    expect(between(null, [null, 5], undefined, ['<=', '<=<'])).toBe(false)
    expect(between(null, null, 1, '<=<')).toBe(true)
  })
})
