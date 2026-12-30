import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest'
import { Break, initArray, initObject, initString, iterate, KArray, KObject, type KString, LowerCase, retry, reverseBoolean, templateLogError, type StringBoolean } from '../src'

/** An option only known at run time. */
const flag = (value: boolean): boolean => value

describe('overloads: the type follows the options and the value', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('iterate', () => {
    const all = iterate(i => i * 2, { until: 2, withReturnValue: true })
    expectTypeOf(all).toEqualTypeOf<number[]>()
    expect(all).toEqual([2, 4])
    const stopped = iterate(i => i === 2 ? Break : i, { until: 5, withReturnValue: true })
    expectTypeOf(stopped).toEqualTypeOf<number[]>()
    expect(stopped).toEqual([1])
    const nothing = iterate(i => i, { withReturnValue: false })
    expectTypeOf(nothing).toEqualTypeOf<undefined>()
    expect(nothing).toBeUndefined()
    expectTypeOf(iterate(i => i, { until: 2 })).toEqualTypeOf<number[] | undefined>()
  })

  it('retry', () => {
    const value = retry(() => 5, { withReturnValue: true })
    expectTypeOf(value).toEqualTypeOf<number | null>()
    expect(value).toBe(5)
    const fallback = retry((): number => { throw Error('x') }, { attempts: 1, withReturnValue: true, fallback: () => 'x' as string })
    expectTypeOf(fallback).toEqualTypeOf<number | string>()
    expect(fallback).toBe('x')
    const nothing = retry(() => 5)
    expectTypeOf(nothing).toEqualTypeOf<void>()
    expect(nothing).toBeUndefined()
    expectTypeOf(retry(() => 5, { withReturnValue: flag(true) })).toEqualTypeOf<void | number | null>()
  })

  it('reverseBoolean', () => {
    expectTypeOf(reverseBoolean(flag(true))).toEqualTypeOf<boolean>()
    const text = reverseBoolean('TRUE')
    expectTypeOf(text).toEqualTypeOf<StringBoolean>()
    expect(text).toBe('FALSE')
  })

  it('templateLogError', () => {
    const rethrow = () => templateLogError(Error('x'), 'test')
    expectTypeOf(rethrow).returns.toEqualTypeOf<never>()
    expect(rethrow).toThrow('x')
    const onlyLog = () => templateLogError(Error('x'), 'test', { withThrow: false })
    expectTypeOf(onlyLog).returns.toEqualTypeOf<void>()
    expect(onlyLog).not.toThrow()
  })

  it('KArray get, random, extract and unwrap', () => {
    const list = KArray.from([1, 2, 3])
    expectTypeOf(list.get(1)).toEqualTypeOf<number | undefined>()
    expectTypeOf(list.get(1, { defaultIndex: true })).toEqualTypeOf<number | undefined>()
    expect(list.get(1, { defaultIndex: true })).toBe(2)
    const many = list.get(1, 3)
    expectTypeOf(many).toEqualTypeOf<KArray<number | undefined>>()
    expect([...many]).toEqual([1, 3])
    expect([...list.get(1, 2, { defaultIndex: true })]).toEqual([2, 3])
    expectTypeOf(list.get([1])).toEqualTypeOf<number | KArray<number | undefined> | undefined>()

    expectTypeOf(list.random()).toEqualTypeOf<number>()
    expectTypeOf(list.random(1)).toEqualTypeOf<KArray<number>>()
    expect(list.random(1)).toBeInstanceOf(KArray)

    const rows = KArray.from([[1, 2], [3, 4]]),
      column = rows.extract(1),
      columns = rows.extract(1, 2)
    expectTypeOf(column).toEqualTypeOf<KArray<number | undefined>>()
    expect([...column]).toEqual([1, 3])
    expectTypeOf(columns).toEqualTypeOf<KArray<KArray<number | undefined>>>()
    expect([...columns].map(cells => [...cells])).toEqual([[1, 3], [2, 4]])
    expectTypeOf(rows.extract(1, { useWrap: 1 })).toEqualTypeOf<KArray<unknown> | undefined>()

    expectTypeOf(KArray.unwrap([1])).toEqualTypeOf<number[]>()
    expectTypeOf(KArray.unwrap(list)).toEqualTypeOf<number[]>()
    expectTypeOf(KArray.unwrap(new Date())).toEqualTypeOf<Date>()
  })

  it('KObject get, random and keyOf', () => {
    const object = initObject<number>({ a: 1, b: 2 })
    expectTypeOf(object.get('a')).toEqualTypeOf<number>()
    expectTypeOf(object.get('a', { isDeleteNull: true })).toEqualTypeOf<number>()
    const many = object.get('a', 'b')
    expectTypeOf(many).toEqualTypeOf<KArray<number>>()
    expect([...many]).toEqual([1, 2])

    expectTypeOf(object.random()).toEqualTypeOf<number>()
    expectTypeOf(object.random(1)).toEqualTypeOf<KObject<number>>()

    expectTypeOf(object.keyOf(1)).toEqualTypeOf<KString | undefined>()
    expectTypeOf(object.keyOf(1, 2)).toEqualTypeOf<KArray<KString | undefined>>()
    expect(object.keyOf(1, 2).map(String)).toEqual(initArray(['a', 'b']))
    expectTypeOf(object.keyOf([1, 2])).toEqualTypeOf<KArray<KString | undefined> | KString | undefined>()
    // an array is never typed as one key, also when the value type is not known
    expectTypeOf(initObject<unknown>({ a: 1 }).keyOf([1, 2])).toEqualTypeOf<KArray<KString | undefined> | KString | undefined>()
  })

  it('KString normalizeFromCamelCase', () => {
    expectTypeOf(initString('namaLengkap').normalizeFromCamelCase(LowerCase)).toEqualTypeOf<KString>()
    expectTypeOf(initString('namaLengkap').normalizeFromCamelCase()).toEqualTypeOf<KString | ''>()
  })
})

describe('initObject', () => {
  it('keeps the written keys in object', () => {
    const { a, b } = initObject({ a: 'x', b: 1 }).object
    expectTypeOf(a).toEqualTypeOf<string>()
    expectTypeOf(b).toEqualTypeOf<number>()
    expect([a, b]).toEqual(['x', 1])
    // @ts-expect-error: not a key of the object
    const { c }: { c: string } = initObject({ a: 'x' }).object
    expect(c).toBeUndefined()
  })

  it('is still a KObject of the values', () => {
    const texts: KObject<string> = initObject({ a: 'x' }),
      mixed: KObject<string | number | null> = initObject({ a: 'x' }),
      record: Record<string, number> = { a: 1 },
      numbers: KObject<number> = initObject(record)
    expect(texts.set('b', 'y').get('b')).toBe('y')
    expect([mixed.get('a'), numbers.get('a')]).toEqual(['x', 1])
    expectTypeOf(initObject()).toEqualTypeOf<KObject<unknown>>()
    expectTypeOf(initObject({})).toEqualTypeOf<KObject<unknown>>()
    expectTypeOf(initObject<number>({ a: 1 })).toEqualTypeOf<KObject<number>>()
  })
})
