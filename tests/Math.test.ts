import { describe, expect, it } from 'vitest'
import { diff, max, min, rounddown, roundup, subtract, sum } from '../src'

describe('roundup', () => {
  it.for([
    [1.2, 2],
    [-1.2, -1],
    [3, 3]
  ])('should round %d up to %i', ([number, expected]) => {
    expect(roundup(number as number)).toBe(expected)
  })
})

describe('rounddown', () => {
  it.for([
    [1.8, 1],
    [-1.2, -2],
    [3, 3]
  ])('should round %d down to %i', ([number, expected]) => {
    expect(rounddown(number as number)).toBe(expected)
  })
})

describe('sum', () => {
  it.for([
    [[1, 2, [3]], 6],
    [['0.1', '0.2'], 0.3],
    [['1.5', '2.25'], 3.75]
  ])('should sum %o into %d', ([param, expected]) => {
    expect(sum(...(param as Array<number | string>))).toBe(expected)
  })
})

describe('subtract', () => {
  it.for([
    [[10, 3, [2]], 5],
    [[3, 10], 7],
    [['10', '4'], 6],
    [[], 0]
  ])('should subtract the rest of %o from the first value', ([param, expected]) => {
    expect(subtract(...(param as number[]))).toBe(expected)
  })

  it('should keep the sign when positive is false', () => {
    expect(subtract(3, 10, { positive: false })).toBe(-7)
  })

  it.for([
    [[10, undefined, 3], 7],
    [[undefined, 4], -4],
    [[10, null], 10],
    [[undefined], 0]
  ])('should count null / undefined in %o as 0', ([param, expected]) => {
    expect(subtract(...param as Array<number | null | undefined>, { positive: false })).toBe(expected)
  })

  it('should accept null / undefined and nested arrays without a cast, and reject other types', () => {
    expect(subtract(10, undefined, [null, 3, [2, ['1']]])).toBe(4)
    // @ts-expect-error -- a boolean is not a number, a numeric string, null or undefined
    subtract(10, true)
  })
})

describe('max', () => {
  it('should return the largest number, flattening nested arrays', () => {
    expect(max(1, [5, 3], 2)).toBe(5)
  })
})

describe('min', () => {
  it('should return the smallest number, flattening nested arrays', () => {
    expect(min(4, [5, 1], 2)).toBe(1)
  })

  it('should return Infinity without a number', () => {
    expect(min()).toBe(Infinity)
  })
})

describe('diff', () => {
  it.for([
    [3, 10, 7],
    [10, 3, 7],
    [-2, 2, 4],
    [5, 5, 0]
  ])('should return the distance between %d and %d', ([a, b, expected]) => {
    expect(diff(a as number, b as number)).toBe(expected)
  })
})
