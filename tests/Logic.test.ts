import { describe, expect, it } from 'vitest'
import { match } from '../src'
import { value1, value2 } from './Value.ts'

describe('match', () => {
  it('should return the value of the matching key', () => {
    expect(match('b', { a: value1, b: value2 })).toBe(value2)
  })

  it('should return undefined if no key matches', () => {
    expect(match('c', { a: value1, b: value2 })).toBeUndefined()
  })
})
