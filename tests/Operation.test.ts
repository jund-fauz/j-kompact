import { describe, expect, it } from 'vitest'
import { max, subtract, sum } from '../src'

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
})

describe('max', () => {
  it('should return the largest number, flattening nested arrays', () => {
    expect(max(1, [5, 3], 2)).toBe(5)
  })
})
