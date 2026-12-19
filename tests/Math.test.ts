import { describe, expect, it } from 'vitest'
import { rounddown, roundup } from '../src'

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
