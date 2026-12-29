import { describe, expect, it } from 'vitest'
import { initArray, initObject, KArray, KObject } from '../src/index.ts'

const arr = <T>(items: T[]): KArray<T> => initArray<T>(items)
const plain = (value: unknown): unknown => JSON.parse(JSON.stringify(value))

const users = [
  { name: 'Ann', age: 30, team: 'a', tags: { primary: 'x' } },
  { name: 'Bob', age: 17, team: 'b', tags: { primary: 'y' } },
  { name: 'Cid', age: 45, team: 'a', tags: { primary: 'x' } },
  { name: 'Dan', age: null as number | null, team: 'b', tags: { primary: 'z' } }
]

describe('KArray overrides', () => {
  it('where returns the first item whose key is === the value (v0.10.0)', () => {
    const list = arr(users)
    expect(list.where('team', 'b')).toBe(users[1])
    // @ts-expect-error -- the value must have the type of item[key]; at runtime a different type never matches
    expect(list.where('age', '30')).toBeUndefined()
    // @ts-expect-error -- the key must be a key of the item; a dot is not a path
    expect(list.where('tags.primary', 'x')).toBeUndefined()
    expect(list.where('name', 'Zed')).toBeUndefined()
  })

  it('filter needs a callback and returns a KArray', () => {
    const filtered = arr([1, 2, 3]).filter((v) => v > 1)
    expect([...filtered]).toEqual([2, 3])
    expect(filtered).toBeInstanceOf(KArray)
  })

  it('toSorted / toReversed / with / toSpliced return a KArray', () => {
    const list = arr([3, 1, 10, 2])
    expect(list.toSorted()).toBeInstanceOf(KArray)
    expect([...list.toSorted()]).toEqual([1, 2, 3, 10])
    expect([...list.toSorted((a, b) => b - a)]).toEqual([10, 3, 2, 1])
    expect([...list]).toEqual([3, 1, 10, 2])
    expect(list.toReversed()).toBeInstanceOf(KArray)
    expect([...list.toReversed()]).toEqual([2, 10, 1, 3])
    expect(list.with(0, 9)).toBeInstanceOf(KArray)
    expect([...list.with(-1, 9)]).toEqual([3, 1, 10, 9])
    expect([...list.toSpliced(1, 2, 7, 8, 9)]).toEqual([3, 7, 8, 9, 2])
    expect([...list.toSpliced(2)]).toEqual([3, 1])
    expect(list.toSpliced(0, 1)).toBeInstanceOf(KArray)
    expect([...arr(['b', 'a']).toSorted()]).toEqual(['a', 'b'])
  })

  it('unique / sum / max / min take no argument (v0.10.0)', () => {
    const list = arr([1, 1, [2, null], 2, 3, 0])
    expect(list.unique()).toBe(list)
    expect([...list]).toEqual([1, 2, 3])
    expect(arr(['0.1', '0.2']).sum()).toBe(0.3)
    expect(arr([1, '2', 3]).sum()).toBe(6)
    expect(arr([]).sum()).toBe(0)
    expect(arr([1, 5, 3]).max()).toBe(5)
    expect(arr([4, 5, 3]).min()).toBe(3)
    expect(arr([]).max()).toBe(-Infinity)
    expect(arr([4, 5, 3]).minMax()).toEqual([3, 5])
  })

  it('sum with needPrecision returns an exact decimal string', () => {
    expect(arr([0.1, 0.2]).sum({ needPrecision: true })).toBe('0.3')
    expect(arr(['1.10', 2.2, null]).sum({ needPrecision: true })).toBe('3.3')
    expect(arr([]).sum({ needPrecision: true })).toBe('0')
    expect(arr([1e21, 1]).sum({ needPrecision: true })).toBe('1000000000000000000001')
    expect(typeof arr([1, 2]).sum({ needPrecision: false })).toBe('number')
  })

  it('the field / callback forms are gone from KArray', () => {
    const list = arr(users) as unknown as Record<string, unknown>
    for (const name of ['whereStrict', 'whereIn', 'whereInStrict', 'whereNotIn', 'whereNotInStrict', 'whereBetween',
      'whereNotBetween', 'whereNull', 'whereNotNull', 'pluck', 'firstWhere', 'groupBy', 'keyBy', 'sortBy', 'sortByDesc',
      'partition', 'firstOrFail', 'sole', 'hasMany', 'hasSole', 'everyWhere'])
      expect(list[name]).toBeUndefined()
  })
})

describe('KArray Laravel methods', () => {
  it('reads', () => {
    const list = arr([1, 2, 3])
    expect(list.all()).toEqual([1, 2, 3])
    expect(list.all()).not.toBeInstanceOf(KArray)
    expect(list.count()).toBe(3)
    expect(list.isEmpty()).toBe(false)
    expect(arr([]).isNotEmpty()).toBe(false)
    expect([...list.indexes()]).toEqual([0, 1, 2])
    expect(list.first()).toBe(1)
    expect(list.first((v) => v > 1)).toBe(2)
    expect(list.first((v) => v > 5, () => 'none')).toBe('none')
    expect(list.last()).toBe(3)
    expect(list.last((v) => v < 3)).toBe(2)
    expect(list.last((v) => v > 5, 0)).toBe(0)
    expect(arr([]).first(undefined, 'x')).toBe('x')
  })

  it('contains family compares values only', () => {
    const list = arr([1, '2', 3])
    expect(list.contains(2)).toBe(true)
    expect(list.containsStrict(2)).toBe(false)
    expect(list.containsStrict('2')).toBe(true)
    expect(list.doesntContain(9)).toBe(true)
    expect(list.doesntContain('3')).toBe(false)
    const fn = () => true
    expect(arr([1]).contains(fn)).toBe(false)
    expect(arr([fn]).contains(fn)).toBe(true)
  })

  it('each / reject / mapWithKeys', () => {
    const seen: number[] = []
    arr([1, 2, 3]).each((v, i) => { seen.push(v + i); return v < 2 })
    expect(seen).toEqual([1, 3])
    expect([...arr([1, 2, 3, 2]).reject(2)]).toEqual([1, 3])
    expect([...arr([1, 2, 3]).reject((v) => v > 1)]).toEqual([1])
    const keyed = arr(users).mapWithKeys((u) => [u.name, u.age])
    expect(keyed).toBeInstanceOf(KObject)
    expect(keyed.get('Bob')).toBe(17)
    expect(plain(arr([1, 2]).mapWithKeys((v) => ({ ['k' + v]: v })))).toEqual({ k1: 1, k2: 2 })
  })

  it('statistics', () => {
    expect(arr([1, 2, 3, null]).avg()).toBe(2)
    expect(arr([30, 17, 45, null]).average()).toBeCloseTo(30.667, 2)
    expect(arr([]).avg()).toBeNull()
    expect(arr([2, null, 1]).median()).toBe(1.5)
    expect(arr([3, 1, 2]).median()).toBe(2)
    expect(arr([4, 1, 2, 3]).median()).toBe(2.5)
    expect([...arr([1, 2, 2, 3, 3])!.mode()!]).toEqual([2, 3])
    expect(arr([]).mode()).toBeNull()
    expect(arr(users).percentage((u) => u.team === 'a')).toBe(50)
    expect(arr([1, 2, 3]).percentage((v) => v > 1, 1)).toBe(66.7)
    expect(arr([]).percentage(() => true)).toBeNull()
  })

  it('grouping', () => {
    expect(plain(arr(['a', 'b', 'a']).countBy())).toEqual({ a: 2, b: 1 })
    expect(plain(arr([true, false, true, null]).countBy())).toEqual({ 1: 2, 0: 1, '': 1 })
    expect(arr(['a']).countBy()).toBeInstanceOf(KObject)
    expect(plain(arr([1, 2, 3]).mapToGroups((v) => [v % 2 ? 'odd' : 'even', v]))).toEqual({ odd: [1, 3], even: [2] })
    expect(plain(arr([1, 2, 3]).mapToDictionary((v) => [v % 2 ? 'odd' : 'even', v]))).toEqual({ odd: [1, 3], even: [2] })
  })

  it('whereInstanceOf', () => {
    expect(arr([new Date(), 1, new Map()]).whereInstanceOf(Date)).toHaveLength(1)
    expect(arr([new Date(), 1, new Map()]).whereInstanceOf([Date, Map])).toHaveLength(2)
  })

  it('sorting', () => {
    expect([...arr([2, 10, 1]).sortDesc()]).toEqual([10, 2, 1])
  })

  it('flow helpers', () => {
    const list = arr([1, 2])
    expect(list.pipe(l => l.count())).toBe(2)
    let tapped = 0
    expect(list.tap(() => tapped++)).toBe(list)
    expect(tapped).toBe(1)
    expect(list.when(true, l => l.count())).toBe(2)
    expect(list.when(false, l => l.count())).toBe(list)
    expect(list.when(false, undefined, () => 'else')).toBe('else')
    expect(list.when(() => 5, (_, v) => v)).toBe(5)
    expect(list.unless(false, l => l.count())).toBe(2)
    expect(list.unless(true, l => l.count())).toBe(list)
    expect(arr([]).whenEmpty(() => 'empty')).toBe('empty')
    expect(list.whenEmpty(() => 'empty')).toBe(list)
    expect(list.whenNotEmpty(() => 'full')).toBe('full')
  })

  it('implode / joinWith / duplicates', () => {
    expect(arr(['a', 'b']).implode('-')).toBe('a-b')
    expect(arr([1, null, 2]).implode(',')).toBe('1,,2')
    expect(arr(['a', 'b', 'c']).joinWith(', ', ' and ')).toBe('a, b and c')
    expect(arr(['a', 'b']).joinWith(', ', ' and ')).toBe('a and b')
    expect(arr(['a']).joinWith(', ', ' and ')).toBe('a')
    expect(arr(['a', 'b']).joinWith('-')).toBe('a-b')
    expect([...arr([1, 2, 1, 3, 2, 1]).duplicates()]).toEqual([1, 2, 1])
    expect(arr([1, 1]).duplicates()).toBeInstanceOf(KArray)
  })

  it('slicing', () => {
    const list = arr([1, 2, 3, 4, 5])
    expect([...list.take(2)]).toEqual([1, 2])
    expect([...list.take(-2)]).toEqual([4, 5])
    expect([...list.take(0)]).toEqual([])
    expect([...list.take(1, 2)]).toEqual([2, 3])
    expect([...list.take(-3, 2)]).toEqual([3, 4])
    expect([...list.take(2, null)]).toEqual([3, 4, 5])
    expect([...list.take(1, -1)]).toEqual([2, 3, 4])
    expect([...list.take(9, 2)]).toEqual([])
    expect(list.take(1)).toBeInstanceOf(KArray)
    expect([...list.skip(3)]).toEqual([4, 5])
    expect([...list.chunk(2).map(c => [...c])]).toEqual([[1, 2], [3, 4], [5]])
    expect(list.chunk(0)).toHaveLength(0)
    expect([...list.nth(2)]).toEqual([1, 3, 5])
    expect([...list.nth(2, 1)]).toEqual([2, 4])
    expect([...list.forPage(2, 2)]).toEqual([3, 4])
    expect([...list.sliding(2).map(c => [...c])]).toEqual([[1, 2], [2, 3], [3, 4], [4, 5]])
    expect([...list.sliding(3, 2).map(c => [...c])]).toEqual([[1, 2, 3], [3, 4, 5]])
    expect([...list.split(2).map(c => [...c])]).toEqual([[1, 2, 3], [4, 5]])
    expect([...list.splitIn(3).map(c => [...c])]).toEqual([[1, 2], [3, 4], [5]])
    expect([...arr([1, 2, 4, 5, 7]).chunkWhile((v, _, chunk) => v === chunk.at(-1)! + 1).map(c => [...c])]).toEqual([[1, 2], [4, 5], [7]])
    expect([...list.takeUntil(3)]).toEqual([1, 2])
    expect([...list.takeUntil((v) => v > 3)]).toEqual([1, 2, 3])
    expect([...list.takeWhile((v) => v < 3)]).toEqual([1, 2])
    expect([...list.skipUntil(3)]).toEqual([3, 4, 5])
    expect([...list.skipWhile((v) => v < 3)]).toEqual([3, 4, 5])
    expect(list.before(3)).toBe(2)
    expect(list.before(1)).toBeUndefined()
    expect(list.after(3)).toBe(4)
    expect(list.after(5)).toBeUndefined()
    expect(list.after((v) => v === 2)).toBe(3)
  })

  it('random / shuffle', () => {
    const list = arr([1, 2, 3, 4, 5])
    expect(list.includes(list.random() as number)).toBe(true)
    const some = list.random(3) as KArray<number>
    expect(some).toHaveLength(3)
    expect(new Set(some).size).toBe(3)
    expect([...some]).toEqual([...some].sort((a, b) => a - b))
    expect(() => list.random(6)).toThrow()
    expect(() => arr([]).random()).toThrow()
    const shuffled = list.shuffle()
    expect([...shuffled].sort()).toEqual([1, 2, 3, 4, 5])
    expect([...list]).toEqual([1, 2, 3, 4, 5])
    expect(shuffled).toBeInstanceOf(KArray)
  })

  it('mutating helpers', () => {
    const list = arr([1, 2, 3, 4, 5])
    expect([...list.popMany(2)]).toEqual([5, 4])
    expect([...list]).toEqual([1, 2, 3])
    expect([...list.shiftMany(2)]).toEqual([1, 2])
    expect([...list]).toEqual([3])
    expect([...list.popMany(5)]).toEqual([3])
    expect(list.prepend(0)).toBe(list)
    expect([...list]).toEqual([0])
  })

  it('shape helpers', () => {
    expect([...arr([1, 2]).pad(4, 0)]).toEqual([1, 2, 0, 0])
    expect([...arr([1, 2]).pad(-4, 0)]).toEqual([0, 0, 1, 2])
    expect([...arr([1, 2]).pad(1, 0)]).toEqual([1, 2])
    expect([...arr([1, 2]).zip(['a', 'b'], [true]).map(r => [...r])]).toEqual([[1, 'a', true], [2, 'b', undefined]])
    expect([...arr([1, 2]).crossJoin(['a', 'b']).map(r => [...r])]).toEqual([[1, 'a'], [1, 'b'], [2, 'a'], [2, 'b']])
    expect([...arr<number | number[]>([[1, 2], [3], 4]).collapse()]).toEqual([1, 2, 3])
    expect([...arr<number | Array<number | Array<number | number[]>>>([1, [2, [3, [4]]]]).flatten(1)]).toEqual([1, 2, [3, [4]]])
    expect([...arr<number | Array<number | Array<number | number[]>>>([1, [2, [3, [4]]]]).flatten()]).toEqual([1, 2, 3, 4])
    expect([...arr([1, 2, 3]).diff([2])]).toEqual([1, 3])
    expect([...arr([1, 2, 3]).intersect([2, 3, 4])]).toEqual([2, 3])
    expect([...arr([1, 2]).multiply(2)]).toEqual([1, 2, 1, 2])
    expect(arr([1]).containsOneItem()).toBe(true)
    expect(arr([1, 2]).containsOneItem((v) => v > 1)).toBe(true)
    expect(arr([1, 2]).containsManyItems()).toBe(true)
    expect(plain(arr(['a', 'b']).combine([1, 2]))).toEqual({ a: 1, b: 2 })
  })

  it('conversion and statics', () => {
    const nested = arr<KObject<KArray<number>> | number>([initObject({ a: arr([1]) }), 2])
    expect(nested.toArray()).toEqual([{ a: [1] }, 2])
    expect(nested.toJson()).toBe('[{"a":[1]},2]')
    expect(arr([1]).toJson(2)).toBe('[\n  1\n]')
    expect([...KArray.range(1, 5, 2)]).toEqual([1, 3, 5])
    expect([...KArray.range(3, 1)]).toEqual([3, 2, 1])
    expect(() => KArray.range(1, 2, 0)).toThrow()
    expect([...KArray.times(3)]).toEqual([1, 2, 3])
    expect([...KArray.times(2, n => n * 10)]).toEqual([10, 20])
    expect(KArray.times(0)).toHaveLength(0)
    expect(KArray.unwrap([1])).toEqual([1])
    expect(KArray.unwrap(5)).toBe(5)
  })
})

describe('KObject default', () => {
  const prices = initObject<number | null>({ apple: 3, pear: null })

  it('uses the default for missing / null values and leaves the original alone', () => {
    const withDefault = prices.default(0)
    expect(withDefault.get('apple')).toBe(3)
    expect(withDefault.get('pear')).toBe(0)
    expect(withDefault.get('kiwi')).toBe(0)
    expect(prices.get('kiwi')).toBeUndefined()
    expect(withDefault).not.toBe(prices)
  })

  it('applies to each key and before isDeleteNull', () => {
    expect([...(prices.default(0).get('apple', 'kiwi') as KArray<number>)]).toEqual([3, 0])
    expect([...(prices.default(null).get('apple', 'kiwi', { isDeleteNull: true }) as KArray<number>)]).toEqual([3])
    expect([...(prices.default(5).get('apple', 'kiwi', { isDeleteNull: true }) as KArray<number>)]).toEqual([3, 5])
  })

  it('calls a function default per empty key with (key, value)', () => {
    const calls: unknown[][] = []
    const withFn = prices.default((key, value) => { calls.push([key, value]); return key.length })
    expect(withFn.get('apple')).toBe(3)
    expect(withFn.get('pear')).toBe(4)
    expect(withFn.get('kiwi')).toBe(4)
    expect(calls).toEqual([['pear', null], ['kiwi', undefined]])
    expect(prices.default(() => 1).default(2).get('kiwi')).toBe(2)
  })

  it('is not carried to the results of map, filter and others', () => {
    const withDefault = prices.default(0)
    expect(withDefault.map((key, value) => [key, value]).get('kiwi')).toBeUndefined()
    expect(withDefault.filter(() => true).get('kiwi')).toBeUndefined()
    expect(withDefault.only('apple').get('kiwi')).toBeUndefined()
  })

  it('does not become a key of the object', () => {
    expect(Object.keys(prices.default(1).object)).toEqual(['apple', 'pear'])
    expect(plain(prices.default(1))).toEqual({ apple: 3, pear: null })
  })

  it('reads keys that look like members (count, first, ...) with get', () => {
    const data = initObject({ count: 3, first: 'x', max: 9 })
    expect(data.get('count')).toBe(3)
    expect(data.get('first')).toBe('x')
    expect(data.object.max).toBe(9)
  })
})

describe('KObject Laravel methods', () => {
  const stock = () => initObject({ a: 1, b: 2, c: 3, d: null })

  it('reads', () => {
    expect(stock().all()).toEqual({ a: 1, b: 2, c: 3, d: null })
    expect(stock().count()).toBe(4)
    expect(initObject({}).isEmpty()).toBe(true)
    expect(stock().isNotEmpty()).toBe(true)
    expect(stock().first()).toBe(1)
    expect(stock().first((key, value) => value !== null && value > 1)).toBe(2)
    expect(stock().first((key) => key === 'zz', 'none')).toBe('none')
    expect(stock().last((key, value) => value != null)).toBe(3)
    expect(initObject({}).last(undefined, () => 'x')).toBe('x')
  })

  it('callbacks receive (key, value)', () => {
    const seen: string[] = []
    stock().each((key, value) => { seen.push(`${key}${value}`); return key !== 'b' })
    expect(seen).toEqual(['a1', 'b2'])
    expect(plain(stock().reject((key, value) => value == null))).toEqual({ a: 1, b: 2, c: 3 })
    expect(plain(stock().reject(2))).toEqual({ a: 1, c: 3, d: null })
    expect(plain(stock().mapWithKeys((key, value) => [key.toUpperCase(), value]))).toEqual({ A: 1, B: 2, C: 3, D: null })
  })

  it('aggregates', () => {
    expect(stock().sum()).toBe(6)
    expect(initObject({ a: 0.1, b: 0.2 }).sum({ needPrecision: true })).toBe('0.3')
    expect(typeof stock().sum({ needPrecision: false })).toBe('number')
    expect(stock().avg()).toBe(2)
    expect(stock().average()).toBe(2)
    expect(initObject({ a: 1, b: 3 }).median()).toBe(2)
    expect([...initObject({ a: 1, b: 1, c: 2 }).mode()!]).toEqual([1])
    expect(stock().percentage((key, value) => value !== null && value > 1)).toBe(50)
  })

  it('contains family compares values only', () => {
    expect(stock().contains(2)).toBe(true)
    expect(stock().contains('2')).toBe(true)
    expect(stock().containsStrict('2')).toBe(false)
    expect(stock().containsStrict(2)).toBe(true)
    expect(stock().doesntContain(9)).toBe(true)
    expect(plain(initObject({ a: new Date(0), b: 1 }).whereInstanceOf(Date))).toEqual({ a: new Date(0).toJSON() })
  })

  it('the field / callback forms are gone from KObject', () => {
    const data = initObject({ a: 1 }) as unknown as Record<string, unknown>
    for (const name of ['whereStrict', 'whereIn', 'whereInStrict', 'whereNotIn', 'whereNotInStrict', 'whereBetween',
      'whereNotBetween', 'whereNull', 'whereNotNull', 'pluck', 'firstWhere', 'max', 'min', 'groupBy', 'keyBy', 'sortBy',
      'sortByDesc', 'unique', 'partition', 'firstOrFail', 'sole', 'everyWhere'])
      expect(data[name]).toBeUndefined()
  })

  it('grouping', () => {
    expect(plain(initObject({ a: 1, b: 1, c: 2 }).duplicates())).toEqual({ b: 1 })
    expect(plain(initObject({ a: 'x', b: 'y', c: 'x' }).countBy())).toEqual({ x: 2, y: 1 })
    expect(plain(initObject({ a: 1, b: 2 }).mapToGroups((key, value) => [value > 1 ? 'big' : 'small', key]))).toEqual({ small: ['a'], big: ['b'] })
    expect(plain(initObject({ a: 1, b: 2 }).mapToDictionary((key, value) => ['all', value]))).toEqual({ all: [1, 2] })
  })

  it('slicing', () => {
    const data = initObject({ a: 1, b: 2, c: 3, d: 4 })
    expect(Object.keys(data.take(2).object)).toEqual(['a', 'b'])
    expect(Object.keys(data.take(-2).object)).toEqual(['c', 'd'])
    expect(Object.keys(data.take(1, 2).object)).toEqual(['b', 'c'])
    expect(Object.keys(data.take(1, -1).object)).toEqual(['b', 'c'])
    expect(Object.keys(data.skip(3).object)).toEqual(['d'])
    expect([...data.chunk(3).map(c => Object.keys(c.object))]).toEqual([['a', 'b', 'c'], ['d']])
  })

  it('random / shuffle / implode / flatMap', () => {
    const data = initObject({ a: 1, b: 2, c: 3 })
    expect([1, 2, 3]).toContain(data.random())
    expect(Object.keys((data.random(2) as KObject<number>).object)).toHaveLength(2)
    expect(() => data.random(4)).toThrow()
    expect(Object.keys(data.shuffle().object).sort()).toEqual(['a', 'b', 'c'])
    expect(data.implode('-')).toBe('1-2-3')
    expect(plain(data.flatMap((key, value) => ({ [key + value]: value })))).toEqual({ a1: 1, b2: 2, c3: 3 })
  })

  it('flow helpers and conversion', () => {
    const data = initObject({ a: 1 })
    expect(data.pipe(d => d.count())).toBe(1)
    expect(data.tap(() => 0)).toBe(data)
    expect(data.when(true, d => 'yes')).toBe('yes')
    expect(data.unless(true, d => 'yes')).toBe(data)
    expect(initObject({}).whenEmpty(() => 'e')).toBe('e')
    expect(data.whenNotEmpty(() => 'n')).toBe('n')
    const nested = initObject({ list: arr([1]), obj: initObject({ x: 1 }) })
    expect(nested.toArray()).toEqual({ list: [1], obj: { x: 1 } })
    expect(nested.toJson()).toBe('{"list":[1],"obj":{"x":1}}')
  })

  it('key based methods', () => {
    const data = initObject({ a: 1, b: 2 })
    expect(data.has('a', 'b')).toBe(true)
    expect(data.has('a', 'z')).toBe(false)
    expect(data.hasAny(['z', 'b'])).toBe(true)
    expect(data.hasAny('z')).toBe(false)
    expect(plain(data.only('a'))).toEqual({ a: 1 })
    expect(plain(data.select(['b']))).toEqual({ b: 2 })
    expect(plain(data.except('a'))).toEqual({ b: 2 })
    expect(plain(data.flip())).toEqual({ 1: 'a', 2: 'b' })
    expect(plain(data.merge({ b: 9, c: 3 }))).toEqual({ a: 1, b: 9, c: 3 })
    expect(plain(data.union({ b: 9, c: 3 }))).toEqual({ a: 1, b: 2, c: 3 })
    expect(plain(data.replace(initObject({ a: 5 })))).toEqual({ a: 5, b: 2 })
    expect(plain(initObject({ a: { x: 1, y: 2 }, b: 1 }).replaceRecursive({ a: { y: 3 }, b: 2 }))).toEqual({ a: { x: 1, y: 3 }, b: 2 })
    expect(plain(initObject({ a: { x: 1 }, b: 1 }).mergeRecursive({ a: { x: 2 }, b: 2, c: 3 }))).toEqual({ a: { x: [1, 2] }, b: [1, 2], c: 3 })
    expect(plain(initObject({ x: 'k1', y: 'k2' }).combine([1, 2]))).toEqual({ k1: 1, k2: 2 })
    expect(data.object).toEqual({ a: 1, b: 2 })
  })

  it('put / forget / pull / getOrPut mutate in place', () => {
    const data = initObject<number | string>({ a: 1, b: 2, c: 3 })
    expect(data.put('d', 4)).toBe(data)
    expect(data.get('d')).toBe(4)
    data.forget('a', ['b'])
    expect(Object.keys(data.object)).toEqual(['c', 'd'])
    expect(data.pull('c')).toBe(3)
    expect(data.pull('zz', () => 'fallback')).toBe('fallback')
    expect(data.has('c')).toBe(false)
    expect(data.getOrPut('e', (key: string) => key + '!')).toBe('e!')
    expect(data.getOrPut('e', 'other')).toBe('e!')
    expect(data.keys()).toHaveLength(2)
  })

  it('key sorting and comparing', () => {
    const data = initObject({ b: 1, a: 2, c: 3 })
    expect(Object.keys(data.sortKeys().object)).toEqual(['a', 'b', 'c'])
    expect(Object.keys(data.sortKeysDesc().object)).toEqual(['c', 'b', 'a'])
    expect(Object.keys(data.sortKeysUsing((x, y) => y.localeCompare(x)).object)).toEqual(['c', 'b', 'a'])
    expect(plain(data.diffKeys({ a: 0 }))).toEqual({ b: 1, c: 3 })
    expect(plain(data.diffAssoc({ a: 2, b: 5 }))).toEqual({ b: 1, c: 3 })
    expect(plain(data.intersectByKeys(initObject({ a: 0 })))).toEqual({ a: 2 })
    expect(plain(data.intersectAssoc({ a: 2, b: 5 }))).toEqual({ a: 2 })
  })

  it('dot / undot / collapseWithKeys / reduce', () => {
    const data = initObject({ a: { b: 1, c: [10, 20] }, d: 2, e: {} })
    expect(plain(data.dot())).toEqual({ 'a.b': 1, 'a.c.0': 10, 'a.c.1': 20, d: 2, e: {} })
    expect(plain(data.dot().undot())).toEqual({ a: { b: 1, c: { 0: 10, 1: 20 } }, d: 2, e: {} })
    expect(plain(initObject({ x: { a: 1 }, y: initObject({ b: 2 }), z: 3 }).collapseWithKeys())).toEqual({ a: 1, b: 2 })
    expect(initObject({ a: 1, b: 2 }).reduce((carry: number, key, value) => carry + value, 10)).toBe(13)
    expect(initObject({ a: 1, b: 2 }).reduceWithKeys((carry: string, key) => carry + key, '')).toBe('ab')
  })
})

describe('KArray subclasses keep their class', () => {
  class Sub<T> extends KArray<T> {}
  const sub = () => Sub.from([3, 1, 2]) as KArray<number>

  it('methods that build a new array use the class of this', () => {
    const list = sub()
    const results: unknown[] = [
      list.clone(), list.add(4), list.toSorted(), list.toReversed(), list.with(0, 9), list.toSpliced(0, 1),
      list.indexes(), list.chunk(2), list.chunk(2)[0], list.zip([1]), list.zip([1])[0], list.crossJoin([1]),
      list.crossJoin([1])[0], list.take(2), list.skip(1), list.pad(5, 0), list.pad(1, 0), list.sliding(2), list.split(2),
      list.chunkWhile(() => true), list.collapse(), list.flatten(), list.multiply(2), list.random(2), list.shuffle(),
      list.mode(), list.duplicates(), list.wrap(), list.skipUntil(9), list.takeUntil(9),
      Sub.from([[1, 2], [3, 4]]).toParam(), sub().popMany(1), sub().shiftMany(1)
    ]
    results.forEach(result => expect(result).toBeInstanceOf(Sub))
    expect(list.mapToGroups(v => ['all', v]).get('all')).toBeInstanceOf(Sub)
    expect(Sub.range(1, 3)).toBeInstanceOf(Sub)
    expect(Sub.times(2)).toBeInstanceOf(Sub)
    expect([...list.add(4)]).toEqual([3, 1, 2, 4])
  })

  it('KArray itself still gives a KArray, and a species that is not a KArray falls back to KArray', () => {
    expect(arr([1, 2]).chunk(1)).toBeInstanceOf(KArray)
    expect(arr([1, 2]).chunk(1)).not.toBeInstanceOf(Sub)
    class Plain<T> extends KArray<T> {
      static override get [Symbol.species]() { return Array }
    }
    const result = (Plain.from([1, 2]) as KArray<number>).clone()
    expect(result).toBeInstanceOf(KArray)
    expect(result).not.toBeInstanceOf(Plain)
  })
})
