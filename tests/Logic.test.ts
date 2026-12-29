import { describe, expect, it } from 'vitest'
import { match } from '../src'
import { value1, value2 } from './Value.ts'

describe('match', () => {
  it('should return the value of the matching key', () => {
    expect(match('b', [['a', value1], ['b', value2]])).toBe(value2)
  })

  it('should return the first pair when a key is repeated', () => {
    expect(match('a', [['a', 1], ['a', 2]])).toBe(1)
  })

  it('should compare the keys with ===', () => {
    expect(match<number | string, string, undefined>(1, [['1', 'text'], [1, 'number']])).toBe('number')
  })

  it('should accept keys of any type', () => {
    const key = { id: 1 }
    expect(match(key, [[{ id: 1 }, 'copy'], [key, 'same']])).toBe('same')
  })

  it('should call a function key with what and match when it returns a truthy value', () => {
    const size = (n: number) => match(n, [[0, 'zero'], [(value) => value > 10, 'big'], [(value) => value > 0, 'small']], 'negative')
    expect(size(0)).toBe('zero')
    expect(size(15)).toBe('big')
    expect(size(3)).toBe('small')
    expect(size(-1)).toBe('negative')
  })

  it('should call a function value with what and return its result', () => {
    const result: number = match(15, [[(n) => n > 10, (n) => n * 2], [0, -1]])
    expect(result).toBe(30)
  })

  it('should call only the function value of the matching pair', () => {
    const called: string[] = []
    expect(match('b', [['a', () => { called.push('a'); return 1 }], ['b', () => { called.push('b'); return 2 }]])).toBe(2)
    expect(called).toEqual(['b'])
  })

  it('should return a function value through a wrapper', () => {
    const fn = () => 'x'
    expect(match('a', [['a', () => fn]])).toBe(fn)
  })

  it('should return undefined if no key matches', () => {
    expect(match('c', [['a', value1], ['b', value2]])).toBeUndefined()
  })

  it('should return the fallback if no key matches', () => {
    expect(match('c', [['a', 1], ['b', 2]], 0)).toBe(0)
  })

  it('should return a matching null or undefined value instead of the fallback', () => {
    expect(match<string, number | null, number>('a', [['a', null]], 0)).toBeNull()
    expect(match<string, number | undefined, number>('a', [['a', undefined]], 0)).toBeUndefined()
  })

  it('should call a function fallback with what when no key matches', () => {
    expect(match('x', [['a', 1]], (what) => `no ${what}`)).toBe('no x')
  })

  it('should not call the function fallback when a key matches', () => {
    let called = false
    expect(match('a', [['a', 1]], () => { called = true; return 0 })).toBe(1)
    expect(called).toBe(false)
  })
})
