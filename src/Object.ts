import { localize } from './Language.ts'
import { getOptions, initKArray, isAllArray, isArray, type KArray } from './Array.ts'
import { initKString, KString } from './String.ts'
import { kArray, kObject } from './Type.ts'
import { log } from './Dynamic.ts'
import {
  compare_, dataGet_, groupKey_, isPlain_, mergeDeep_, operatorFilter_, pairFilterArgs_, pairRetriever_, plainOf_,
  resolveDefault_, sliceRange_, toKArray_, toPlain_
} from './Collection.ts'

import type { kObjectCallbackFunction, CustomKClass, CallableKArray, ConvertedValue } from './Object.types.ts'

/**
 * Wraps a `KArray` so it can be read as it is (getter style) or called (method style).
 * `instanceof KArray` stays `true`; `Array.isArray()` is only `true` for the called form.
 */
const callables = new WeakMap<KArray<any>, CallableKArray<any>>()

// Internal helpers: the `_` suffix only marks them as internal (in an Apps Script library
// they are still visible to the consumer).
function callable_<T>(array: KArray<T>): CallableKArray<T> {
  if (!callables.has(array))
    callables.set(array, createCallable_(array))
  return callables.get(array)!
}

function createCallable_<T>(array: KArray<T>): CallableKArray<T> {
  return new Proxy((() => array) as unknown as CallableKArray<T>, {
    apply: target => (target as unknown as () => KArray<T>)(),
    get: (_, key) => {
      // JSON.stringify() skips functions: give it the array
      if (key === 'toJSON')
        return () => [...array]
      const value = Reflect.get(array, key, array)
      return typeof value === 'function' && key !== 'constructor' ? value.bind(array) : value
    },
    set: (_, key, value) => Reflect.set(array, key, value),
    has: (_, key) => key in array,
    getPrototypeOf: () => Object.getPrototypeOf(array)
  })
}

/** The fields of a `KObject`, which keys of the object must not replace. */
const kObjectFields = ['object', 'entriesVersion', 'keysVersion', 'valuesVersion', 'defaultOf']

/**
 * @internal
 * Whether `key` is the name of a member of `KObject` (a field, a method, a getter, or a member of every object).
 */
function isMember_(key: string): boolean {
  return kObjectFields.includes(key) || key in KObject.prototype
}

/**
 * A wrapper around a plain object with array-like helpers (`map`, `filter`, `forEach`, ...)
 * and multi-key access. Keys are also exposed as properties. Create an instance with `initKObject`.
 */
export class KObject<T> {
  [key: string]: any

  object: Record<string, T> = {}
  entriesVersion: KArray<Array<string | T>> | null = null
  keysVersion: KArray<string> = initKArray()
  valuesVersion: KArray<T> = initKArray()
  /** @internal The default of `default()`: `{ value }`, or `null` when there is none. */
  defaultOf: { value: unknown } | null = null

  static fromEntries<T>(entries: Iterable<readonly [PropertyKey, T]>): KObject<T> {
    return new this(Object.fromEntries(entries))
  }

  static assign<T>(values: KArray<Record<string, T>>): KObject<T> {
    const result = {}
    values.iterate((data: Record<string, T>) => Object.assign(result, data))
    return new this(result)
  }

  constructor(object: Record<string, T>) {
    this._init(object)
  }

  /**
   * The `[key, value]` pairs: `object.entries` or `object.entries()`.
   */
  get entries(): CallableKArray<(string | T)[]> {
    if (!this.entriesVersion)
      this.entriesVersion = initKArray(Object.entries(this.object)) as KArray<(string | T)[]>
    return callable_(this.entriesVersion)
  }

  /**
   * The keys: `object.keys` or `object.keys()`.
   */
  get keys(): CallableKArray<string> {
    if (!this.keysVersion.length)
      this.keysVersion = initKArray(Object.keys(this.object))
    return callable_(this.keysVersion)
  }

  /**
   * The values: `object.values` or `object.values()`.
   */
  get values(): CallableKArray<T> {
    if (!this.valuesVersion.length)
      this.valuesVersion = initKArray(Object.values(this.object))
    return callable_(this.valuesVersion)
  }

  /**
   * Swaps `{ key: value }` into `{ value: key }`.
   */
  reverse(): KObject<string> {
    return this.map((key: string, value: T) => [value as PropertyKey, key])
  }

  map<U>(callbackFunc: kObjectCallbackFunction<T, [PropertyKey, U]>): KObject<U> {
    return KObject.fromEntries(this.mapToArray(callbackFunc))
  }

  forEach<U>(func: kObjectCallbackFunction<T, U>) {
    this.entries.forEach(([key, value]) => func(key as string, value as T))
  }

  mapToArray<U>(func: kObjectCallbackFunction<T, U>): KArray<U> {
    return this.entries.map(([key, value]) => func(key as string, value as T))
  }

  filter(func: kObjectCallbackFunction<T, boolean>): KObject<T> {
    return KObject.fromEntries(this.entries.filter(([key, value]: Array<string|T>) => func(key as string, value as T)) as KArray<[string, T]>)
  }

  // ---- Laravel Collection methods (notes/decisions/0011-method-collection-laravel.md) ----
  // Callbacks receive `(key, value)`. Methods that give "a collection of items" work on the values.

  /**
   * A clone that uses `value` for the keys that are empty (`null` / `undefined` / not in the object) in `get()`.
   * A function is called per empty key with `(key, value)` and its result is used. The default is not carried
   * to the results of `map`, `filter`, ... and the original object is not changed.
   * A second `default()` replaces the first one.
   */
  default(callback: (key: string, value: any) => unknown): KObject<T>

  default(value: unknown): KObject<T>

  default(value: unknown): KObject<T> {
    const result = new KObject<T>(this.object)
    result.defaultOf = { value }
    return result
  }

  /**
   * A plain copy of the object.
   */
  all(): Record<string, T> {
    return { ...this.object }
  }

  count(): number {
    return Object.keys(this.object).length
  }

  isEmpty(): boolean {
    return this.count() === 0
  }

  isNotEmpty(): boolean {
    return this.count() > 0
  }

  /**
   * The first value (whose `(key, value)` passes the callback), or `defaultValue` (called if it is a function).
   */
  first(callback?: (key: string, value: T) => unknown, defaultValue?: unknown): T | any {
    const found = Object.entries(this.object).find(([key, value]) => !callback || callback(key, value))
    return found ? found[1] : resolveDefault_(defaultValue)
  }

  /**
   * The last value (whose `(key, value)` passes the callback), or `defaultValue` (called if it is a function).
   */
  last(callback?: (key: string, value: T) => unknown, defaultValue?: unknown): T | any {
    const found = Object.entries(this.object).findLast(([key, value]) => !callback || callback(key, value))
    return found ? found[1] : resolveDefault_(defaultValue)
  }

  /**
   * The first value that matches (callback `(key, value)`, `(field)`, `(field, value)` or `(field, operator, value)`
   * of the value); throws if there is none.
   */
  firstOrFail(...args: any[]): T {
    const test = pairFilterArgs_(args),
      found = Object.entries(this.object).find(([key, value]) => test(key, value))
    if (!found)
      throw Error(localize({ id: 'Item tidak ditemukan', en: 'Item not found' }))
    return found[1]
  }

  /**
   * The only value that matches (same arguments as `firstOrFail`); throws if there is none or more than one.
   */
  sole(...args: any[]): T {
    const test = pairFilterArgs_(args),
      found = Object.entries(this.object).filter(([key, value]) => test(key, value))
    if (!found.length)
      throw Error(localize({ id: 'Item tidak ditemukan', en: 'Item not found' }))
    if (found.length > 1)
      throw Error(localize({ id: `Ditemukan ${found.length} item`, en: `${found.length} items found` }))
    return found[0]![1]
  }

  /**
   * The first value that matches `(field)`, `(field, value)` or `(field, operator, value)` of the value.
   */
  firstWhere(...args: any[]): T | undefined {
    const test = operatorFilter_(args)
    return Object.values(this.object).find(value => test(value))
  }

  /**
   * Whether a value matches: a value (compared with `==`), a callback `(key, value)`, or `(field, value)` / `(field, operator, value)`.
   */
  contains(...args: any[]): boolean {
    if (args.length === 1 && typeof args[0] !== 'function')
      return Object.values(this.object).some(value => value == args[0])
    const test = pairFilterArgs_(args)
    return Object.entries(this.object).some(([key, value]) => test(key, value))
  }

  /**
   * Like `contains`, but a value is compared with `===`.
   */
  containsStrict(...args: any[]): boolean {
    if (args.length === 1 && typeof args[0] !== 'function')
      return Object.values(this.object).some(value => value === args[0])
    if (args.length === 2)
      return Object.values(this.object).some(value => dataGet_(value, args[0]) === args[1])
    return this.contains(...args)
  }

  doesntContain(...args: any[]): boolean {
    return !this.contains(...args)
  }

  /**
   * Calls the callback for every `(key, value)`; returning `false` stops. Returns the object itself.
   */
  each(callback: (key: string, value: T) => unknown): this {
    for (const [key, value] of Object.entries(this.object))
      if (callback(key, value) === false)
        break
    return this
  }

  /**
   * The entries that fail the callback; a value that is not a function removes the entries equal (`==`) to it.
   */
  reject(callbackOrValue: ((key: string, value: T) => unknown) | unknown): KObject<T> {
    const entries = Object.entries(this.object)
    return KObject.fromEntries(typeof callbackOrValue === 'function'
      ? entries.filter(([key, value]) => !callbackOrValue(key, value))
      : entries.filter(([, value]) => value != callbackOrValue)) as KObject<T>
  }

  /**
   * Maps to `[key, value]` pairs (or small objects) and builds a new `KObject` from them.
   */
  mapWithKeys<U>(callback: (key: string, value: T) => [PropertyKey, U] | Record<string, U>): KObject<U> {
    const result: Record<string, U> = {}
    for (const [key, value] of Object.entries(this.object)) {
      const pair = callback(key, value)
      if (Array.isArray(pair))
        result[pair[0] as string] = pair[1]
      else
        Object.assign(result, pair)
    }
    return new KObject(result)
  }

  /**
   * @internal
   * The values as a `KArray`, or the results of a field (dotted path of the value) / `(key, value)` callback.
   */
  mapped_(retriever?: any): KArray<any> {
    const get = retriever == null ? (_: string, value: T) => value : pairRetriever_(retriever)
    return toKArray_(Object.entries(this.object).map(([key, value]) => get(key, value)))
  }

  /**
   * Sums the values (or the results of a field / callback). With `{ needPrecision: true }` the sum is exact (big.js)
   * and returned as a decimal string.
   */
  sum(retriever?: string | ((key: string, value: T) => unknown) | null): number

  sum(retriever: string | ((key: string, value: T) => unknown) | null | undefined, options: { needPrecision: true }): string

  sum(options: { needPrecision: true }): string

  sum(retriever?: any, options?: { needPrecision?: boolean }): number | string {
    if (isObject(retriever) && typeof retriever !== 'function') {
      options = retriever
      retriever = undefined
    }
    return (this.mapped_(retriever) as any).sum(undefined, options)
  }

  avg(retriever?: string | ((key: string, value: T) => unknown)): number | null {
    return this.mapped_(retriever).avg()
  }

  average(retriever?: string | ((key: string, value: T) => unknown)): number | null {
    return this.avg(retriever)
  }

  median(retriever?: string | ((key: string, value: T) => unknown)): number | null {
    return this.mapped_(retriever).median()
  }

  mode(retriever?: string | ((key: string, value: T) => unknown)): KArray<any> | null {
    return this.mapped_(retriever).mode()
  }

  /**
   * The largest value (or result), ignoring `null` / `undefined`; `null` if there is none.
   */
  max(retriever?: string | ((key: string, value: T) => unknown)): any {
    return this.mapped_(retriever).max((value: any) => value)
  }

  /**
   * The smallest value (or result), ignoring `null` / `undefined`; `null` if there is none.
   */
  min(retriever?: string | ((key: string, value: T) => unknown)): any {
    return this.mapped_(retriever).min((value: any) => value)
  }

  /**
   * Groups the values by a field (dotted path of the value) or a `(key, value)` callback result: a `KObject` of `KArray`s.
   * With `{ preserveKeys: true }` each group is a `KObject` that keeps the original keys.
   */
  groupBy(retriever: string | ((key: string, value: T) => unknown)): KObject<KArray<T>>

  groupBy(retriever: string | ((key: string, value: T) => unknown), options: { preserveKeys: true }): KObject<KObject<T>>

  groupBy(retriever: string | ((key: string, value: T) => unknown), options?: { preserveKeys?: boolean }): KObject<KArray<T>> | KObject<KObject<T>>

  groupBy(retriever: string | ((key: string, value: T) => unknown), options: { preserveKeys?: boolean } = {}): KObject<KArray<T>> | KObject<KObject<T>> {
    const get = pairRetriever_(retriever),
      groups: Record<string, KArray<T>> = {},
      keyed: Record<string, Record<string, T>> = {}
    for (const [key, value] of Object.entries(this.object)) {
      const group = groupKey_(get(key, value))
      if (options.preserveKeys)
        (keyed[group] ??= {})[key] = value
      else
        (groups[group] ??= toKArray_<T>([])).push(value)
    }
    return options.preserveKeys
      ? new KObject(Object.fromEntries(Object.entries(keyed).map(([group, values]) => [group, new KObject(values)])))
      : new KObject(groups)
  }

  /**
   * A `KObject` of the values, keyed by a field (dotted path of the value) or a `(key, value)` callback result.
   */
  keyBy(retriever: string | ((key: string, value: T) => unknown)): KObject<T> {
    const get = pairRetriever_(retriever),
      result: Record<string, T> = {}
    for (const [key, value] of Object.entries(this.object))
      result[groupKey_(get(key, value))] = value
    return new KObject(result)
  }

  /**
   * The values of a field (dotted path) of each value. With `keyField` a `KObject` keyed by that field.
   */
  pluck(field: string): KArray<any>

  pluck(field: string, keyField: string): KObject<any>

  pluck(field: string, keyField?: string): KArray<any> | KObject<any> {
    const values = Object.values(this.object)
    if (keyField == null)
      return toKArray_(values.map(value => dataGet_(value, field)))
    return new KObject(Object.fromEntries(values.map(value => [groupKey_(dataGet_(value, keyField)), dataGet_(value, field)])))
  }

  /**
   * @internal
   * The entries whose value passes the test, as a `KObject`.
   */
  filterValues_(test: (value: T) => unknown): KObject<T> {
    return KObject.fromEntries(Object.entries(this.object).filter(([, value]) => test(value))) as KObject<T>
  }

  whereStrict(field: string, value: unknown): KObject<T> {
    return this.filterValues_(item => dataGet_(item, field) === value)
  }

  whereIn(field: string, values: Iterable<unknown>, strict = false): KObject<T> {
    const list = [...values]
    return this.filterValues_(item => list.some(value => strict ? dataGet_(item, field) === value : dataGet_(item, field) == value))
  }

  whereInStrict(field: string, values: Iterable<unknown>): KObject<T> {
    return this.whereIn(field, values, true)
  }

  whereNotIn(field: string, values: Iterable<unknown>, strict = false): KObject<T> {
    const list = [...values]
    return this.filterValues_(item => !list.some(value => strict ? dataGet_(item, field) === value : dataGet_(item, field) == value))
  }

  whereNotInStrict(field: string, values: Iterable<unknown>): KObject<T> {
    return this.whereNotIn(field, values, true)
  }

  whereBetween(field: string, range: [unknown, unknown]): KObject<T> {
    return this.filterValues_(item => dataGet_(item, field) >= (range[0] as any) && dataGet_(item, field) <= (range[1] as any))
  }

  whereNotBetween(field: string, range: [unknown, unknown]): KObject<T> {
    return this.filterValues_(item => dataGet_(item, field) < (range[0] as any) || dataGet_(item, field) > (range[1] as any))
  }

  whereNull(field?: string): KObject<T> {
    return this.filterValues_(item => dataGet_(item, field) == null)
  }

  whereNotNull(field?: string): KObject<T> {
    return this.filterValues_(item => dataGet_(item, field) != null)
  }

  whereInstanceOf(types: Function | Function[]): KObject<T> {
    const list = Array.isArray(types) ? types : [types]
    return this.filterValues_(item => list.some(type => item instanceof (type as any)))
  }

  /**
   * Whether every value matches: `(field, value)`, `(field, operator, value)`, `(field)` (truthy) or a `(key, value)` callback.
   */
  everyWhere(...args: any[]): boolean {
    const test = pairFilterArgs_(args)
    return Object.entries(this.object).every(([key, value]) => test(key, value))
  }

  /**
   * A new `KObject` sorted by a field (dotted path of the value) or a `(key, value)` callback result.
   * Values are compared with `<` / `>`; `null` goes first. Keys that look like integers are always
   * listed first, in numeric order (JavaScript objects).
   */
  sortBy(retriever: string | ((key: string, value: T) => unknown), descending = false): KObject<T> {
    const get = pairRetriever_(retriever),
      direction = descending ? -1 : 1,
      pairs = Object.entries(this.object).map(entry => ({ entry, sortKey: get(entry[0], entry[1]) }))
    pairs.sort((a, b) => compare_(a.sortKey, b.sortKey) * direction)
    return KObject.fromEntries(pairs.map(pair => pair.entry)) as KObject<T>
  }

  sortByDesc(retriever: string | ((key: string, value: T) => unknown)): KObject<T> {
    return this.sortBy(retriever, true)
  }

  /**
   * The first entry of every distinct value (or field / `(key, value)` callback result), as a new `KObject`.
   */
  unique(retriever?: string | ((key: string, value: T) => unknown)): KObject<T> {
    const get = retriever == null ? (_: string, value: T) => value : pairRetriever_(retriever),
      seen = new Set<unknown>()
    return KObject.fromEntries(Object.entries(this.object).filter(([key, value]) => {
      const id = get(key, value)
      return seen.has(id) ? false : !!seen.add(id)
    })) as KObject<T>
  }

  /**
   * The nested `KArray` / `KObject` converted to a plain object (a deep copy).
   */
  toArray(): Record<string, any> {
    return toPlain_(this.object)
  }

  /**
   * The JSON text of the plain object; `space` indents it.
   */
  toJson(space?: number): string {
    return JSON.stringify(toPlain_(this.object), null, space)
  }

  /**
   * Calls the callback with the object and returns its result.
   */
  pipe<U>(callback: (object: this) => U): U {
    return callback(this)
  }

  /**
   * Calls the callback with the object and returns the object itself.
   */
  tap(callback: (object: this) => unknown): this {
    callback(this)
    return this
  }

  /**
   * Runs `callback(object, value)` when the value is truthy (a function value is called with the object first),
   * otherwise `fallback(object, value)`. Returns the callback result, or the object when it returns nothing.
   */
  when(value: unknown, callback?: (object: this, value: any) => unknown, fallback?: (object: this, value: any) => unknown): any {
    const resolved = typeof value === 'function' ? value(this) : value,
      run = resolved ? callback : fallback
    return run ? run(this, resolved) ?? this : this
  }

  /**
   * The opposite of `when`: `callback` runs when the value is falsy.
   */
  unless(value: unknown, callback?: (object: this, value: any) => unknown, fallback?: (object: this, value: any) => unknown): any {
    const resolved = typeof value === 'function' ? value(this) : value
    return this.when(!resolved, callback && (object => callback(object, resolved)), fallback && (object => fallback(object, resolved)))
  }

  whenEmpty(callback: (object: this) => unknown, fallback?: (object: this) => unknown): any {
    return this.when(this.isEmpty(), callback, fallback)
  }

  whenNotEmpty(callback: (object: this) => unknown, fallback?: (object: this) => unknown): any {
    return this.when(this.isNotEmpty(), callback, fallback)
  }

  /**
   * Joins the values: `implode(glue)`; `implode(field, glue)` joins a field (dotted path) or `(key, value)`
   * callback result when the first value is an array or object.
   */
  implode(fieldOrGlue: string | ((key: string, value: T) => unknown), glue = ''): string {
    const first = Object.values(this.object)[0]
    return first !== null && typeof first === 'object'
      ? this.mapped_(fieldOrGlue).join(glue)
      : Object.values(this.object).join(fieldOrGlue as string)
  }

  /**
   * Two `KObject`s: the entries that pass the test and the entries that do not (arguments of `firstOrFail`).
   */
  partition(...args: any[]): KArray<KObject<T>> {
    const test = pairFilterArgs_(args),
      entries = Object.entries(this.object)
    return toKArray_([
      KObject.fromEntries(entries.filter(([key, value]) => test(key, value))) as KObject<T>,
      KObject.fromEntries(entries.filter(([key, value]) => !test(key, value))) as KObject<T>
    ])
  }

  /**
   * Counts how often each value (of a field, a callback result, or the value) appears: a `KObject`.
   */
  countBy(retriever?: string | ((key: string, value: T) => unknown)): KObject<number> {
    return this.mapped_(retriever).countBy()
  }

  /**
   * The entries whose value (or field / callback result) appeared before (compared with `===`).
   */
  duplicates(retriever?: string | ((key: string, value: T) => unknown)): KObject<T> {
    const get = retriever == null ? (_: string, value: T) => value : pairRetriever_(retriever),
      seen = new Set<unknown>()
    return KObject.fromEntries(Object.entries(this.object).filter(([key, value]) => {
      const id = get(key, value)
      if (seen.has(id))
        return true
      seen.add(id)
      return false
    })) as KObject<T>
  }

  /**
   * Splits into `KObject`s of `size` entries (the last one can be smaller).
   */
  chunk(size: number): KArray<KObject<T>> {
    const entries = Object.entries(this.object),
      result = toKArray_<KObject<T>>([])
    for (let at = 0; size >= 1 && at < entries.length; at += size)
      result.push(KObject.fromEntries(entries.slice(at, at + size)) as KObject<T>)
    return result
  }

  /**
   * `take(count)`: the first `count` entries (negative: the last `|count|` entries).
   * `take(offset, length)`: Laravel `slice`: `length` entries from `offset` (negative: from the end;
   * `length` `null` / left out: to the end; negative `length`: stops that many entries before the end).
   */
  take(count: number): KObject<T>

  take(offset: number, length?: number | null): KObject<T>

  take(...args: [number] | [number, (number | null)?]): KObject<T> {
    const entries = Object.entries(this.object)
    if (args.length === 1)
      return KObject.fromEntries(args[0] < 0 ? entries.slice(args[0]) : entries.slice(0, args[0])) as KObject<T>
    const [start, end] = sliceRange_(entries.length, args[0], args[1])
    return KObject.fromEntries(entries.slice(start, end)) as KObject<T>
  }

  /**
   * Skips the first `count` entries.
   */
  skip(count: number): KObject<T> {
    return KObject.fromEntries(Object.entries(this.object).slice(count)) as KObject<T>
  }

  /**
   * One random value, or (with `count`) a `KObject` of `count` different random entries in their original order.
   * Throws when there are not enough entries.
   */
  random(count?: number): T | KObject<T> {
    const entries = Object.entries(this.object),
      pick = count ?? 1
    if (pick > entries.length)
      throw Error(localize({ id: `Tidak bisa mengambil ${pick} item dari ${entries.length}`, en: `Cannot take ${pick} items from ${entries.length}` }))
    const indexes = toKArray_(entries.map((_, index) => index)).shuffleInPlace_().slice(0, pick).sort((a, b) => a - b),
      chosen = indexes.map(index => entries[index]!)
    return count == null ? chosen[0]![1] : KObject.fromEntries(chosen) as KObject<T>
  }

  /**
   * A new `KObject` with the entries in random order (keys that look like integers stay in numeric order).
   */
  shuffle(): KObject<T> {
    return KObject.fromEntries(toKArray_(Object.entries(this.object)).shuffleInPlace_()) as KObject<T>
  }

  /**
   * Maps every `(key, value)` to an object and merges the results into one `KObject`.
   */
  flatMap<U>(callback: (key: string, value: T) => Record<string, U> | KObject<U>): KObject<U> {
    const result: Record<string, U> = {}
    for (const [key, value] of Object.entries(this.object))
      Object.assign(result, plainOf_(callback(key, value)))
    return new KObject(result)
  }

  /**
   * Maps to `[key, value]` pairs and groups the values by key: a `KObject` of `KArray`s.
   */
  mapToGroups<U>(callback: (key: string, value: T) => [PropertyKey, U]): KObject<KArray<U>> {
    const groups: Record<string, KArray<U>> = {}
    for (const [key, value] of Object.entries(this.object)) {
      const [groupName, item] = callback(key, value)
      ;(groups[groupKey_(groupName)] ??= toKArray_<U>([])).push(item)
    }
    return new KObject(groups)
  }

  /**
   * Like `mapToGroups`, but the groups are plain arrays.
   */
  mapToDictionary<U>(callback: (key: string, value: T) => [PropertyKey, U]): KObject<U[]> {
    return this.mapToGroups(callback).map((name, group) => [name, [...group]]) as any
  }

  /**
   * The percentage (0-100) of the entries that pass the callback, rounded to `precision` decimals; `null` if empty.
   */
  percentage(callback: (key: string, value: T) => unknown, precision = 2): number | null {
    const entries = Object.entries(this.object)
    if (!entries.length)
      return null
    return Number((entries.filter(([key, value]) => callback(key, value)).length / entries.length * 100).toFixed(precision))
  }

  /**
   * Whether the object has all the keys.
   */
  has(...keys: Array<string | string[]>): boolean {
    return keys.flat().every(key => Object.hasOwn(this.object, key))
  }

  /**
   * Whether the object has at least one of the keys.
   */
  hasAny(...keys: Array<string | string[]>): boolean {
    return keys.flat().some(key => Object.hasOwn(this.object, key))
  }

  /**
   * Sets one key (adds or replaces) and returns the object itself.
   */
  put(key: string, value: T): this {
    this.object[key] = value
    if (!isMember_(key))
      this[key] = value
    return this.reset()
  }

  /**
   * Removes the keys (in place); same as `delete`.
   */
  forget(...keys: Array<string | string[]>): this {
    return this.delete(...(keys.flat() as string[]))
  }

  /**
   * Removes a key (in place) and returns its value, or `defaultValue` (called if it is a function) when it is not there.
   */
  pull(key: string, defaultValue?: unknown): T | any {
    if (!Object.hasOwn(this.object, key))
      return resolveDefault_(defaultValue)
    const value = this.object[key]
    this.delete(key)
    return value
  }

  /**
   * The value of a key; when it is not there it is set to `value` (a function is called with the key) and returned.
   */
  getOrPut(key: string, value: T | ((key: string) => T)): T {
    if (!Object.hasOwn(this.object, key))
      this.put(key, resolveDefault_(value, key))
    return this.object[key] as T
  }

  /**
   * A new `KObject` with only the given keys.
   */
  only(...keys: Array<string | string[]>): KObject<T> {
    const wanted = new Set(keys.flat())
    return KObject.fromEntries(Object.entries(this.object).filter(([key]) => wanted.has(key))) as KObject<T>
  }

  /**
   * A new `KObject` with only the given keys; same as `only`.
   */
  select(...keys: Array<string | string[]>): KObject<T> {
    return this.only(...keys)
  }

  /**
   * A new `KObject` without the given keys.
   */
  except(...keys: Array<string | string[]>): KObject<T> {
    const unwanted = new Set(keys.flat())
    return KObject.fromEntries(Object.entries(this.object).filter(([key]) => !unwanted.has(key))) as KObject<T>
  }

  /**
   * Swaps `{ key: value }` into `{ value: key }`; same as `reverse`.
   */
  flip(): KObject<string> {
    return this.reverse()
  }

  /**
   * A new `KObject` with the keys of both (the other object wins).
   */
  merge(other: Record<string, T> | KObject<T>): KObject<T> {
    return new KObject({ ...this.object, ...plainOf_(other) })
  }

  /**
   * Like `merge`, but two objects with the same key are merged too, and two other values with the same key
   * become one array (PHP `array_merge_recursive`).
   */
  mergeRecursive(other: Record<string, any> | KObject<any>): KObject<any> {
    return new KObject(mergeDeep_(this.object, other, true))
  }

  /**
   * A new `KObject` with the keys of both (the other object wins); same as `merge`.
   */
  replace(other: Record<string, T> | KObject<T>): KObject<T> {
    return this.merge(other)
  }

  /**
   * Like `replace`, but two objects with the same key are replaced key by key.
   */
  replaceRecursive(other: Record<string, any> | KObject<any>): KObject<any> {
    return new KObject(mergeDeep_(this.object, other, false))
  }

  /**
   * A new `KObject` with the keys of this one, plus the keys of the other that are not in this one.
   */
  union(other: Record<string, T> | KObject<T>): KObject<T> {
    return new KObject({ ...plainOf_(other), ...this.object })
  }

  /**
   * A `KObject` that uses the values of this object as keys and `values` as the values.
   */
  combine(values: Iterable<unknown>): KObject<any> {
    const list = [...values]
    return new KObject(Object.fromEntries(Object.values(this.object).map((key, index) => [key, list[index]])))
  }

  /**
   * A new `KObject` with the keys sorted.
   */
  sortKeys(): KObject<T> {
    return this.sortKeysUsing(compare_)
  }

  /**
   * A new `KObject` with the keys sorted from the largest to the smallest.
   */
  sortKeysDesc(): KObject<T> {
    return this.sortKeysUsing((a, b) => compare_(b, a))
  }

  /**
   * A new `KObject` with the keys sorted by a `(keyA, keyB) => number` callback.
   * Keys that look like integers are always listed first, in numeric order (JavaScript objects).
   */
  sortKeysUsing(callback: (a: string, b: string) => number): KObject<T> {
    return KObject.fromEntries(Object.entries(this.object).sort(([a], [b]) => callback(a, b))) as KObject<T>
  }

  /**
   * The entries whose key is not in the other object.
   */
  diffKeys(other: Record<string, any> | KObject<any>): KObject<T> {
    const keys = plainOf_(other)
    return KObject.fromEntries(Object.entries(this.object).filter(([key]) => !Object.hasOwn(keys, key))) as KObject<T>
  }

  /**
   * The entries that are not in the other object with the same key and the same value (`===`).
   */
  diffAssoc(other: Record<string, any> | KObject<any>): KObject<T> {
    const entries = plainOf_(other)
    return KObject.fromEntries(Object.entries(this.object).filter(([key, value]) => !(Object.hasOwn(entries, key) && entries[key] === value))) as KObject<T>
  }

  /**
   * The entries whose key is also in the other object.
   */
  intersectByKeys(other: Record<string, any> | KObject<any>): KObject<T> {
    const keys = plainOf_(other)
    return KObject.fromEntries(Object.entries(this.object).filter(([key]) => Object.hasOwn(keys, key))) as KObject<T>
  }

  /**
   * The entries that are also in the other object with the same key and the same value (`===`).
   */
  intersectAssoc(other: Record<string, any> | KObject<any>): KObject<T> {
    const entries = plainOf_(other)
    return KObject.fromEntries(Object.entries(this.object).filter(([key, value]) => Object.hasOwn(entries, key) && entries[key] === value)) as KObject<T>
  }

  /**
   * Flattens nested objects and arrays into one level with dotted keys: `{ a: { b: 1 } }` -> `{ 'a.b': 1 }`.
   * Empty objects / arrays are kept as they are.
   */
  dot(): KObject<any> {
    const result: Record<string, any> = {},
      isNested = (value: any) => value !== null && typeof value === 'object' && (Array.isArray(value) || Object.getPrototypeOf(value) === Object.prototype),
      walk = (value: any, prefix: string) => {
        const entries = Object.entries(value)
        if (!entries.length && prefix)
          result[prefix] = value
        for (const [key, item] of entries) {
          const name = prefix ? `${prefix}.${key}` : key,
            inner = item instanceof KObject ? item.object : item
          if (isNested(inner))
            walk(inner, name)
          else
            result[name] = inner
        }
      }
    walk(this.object, '')
    return new KObject(result)
  }

  /**
   * The opposite of `dot`: `{ 'a.b': 1 }` -> `{ a: { b: 1 } }` (nested values are plain objects).
   */
  undot(): KObject<any> {
    const result: Record<string, any> = {}
    for (const [path, value] of Object.entries(this.object)) {
      const segments = path.split('.')
      let current = result
      segments.slice(0, -1).forEach(segment => {
        if (!isPlain_(current[segment]))
          current[segment] = {}
        current = current[segment]
      })
      current[segments.at(-1)!] = value
    }
    return new KObject(result)
  }

  /**
   * Merges the values that are objects (or `KObject`s) into one `KObject`; other values are dropped.
   */
  collapseWithKeys(): KObject<any> {
    const result: Record<string, any> = {}
    for (const value of Object.values(this.object))
      if (value instanceof KObject || (isPlain_(value) && Object.getPrototypeOf(value) === Object.prototype))
        Object.assign(result, plainOf_(value))
    return new KObject(result)
  }

  /**
   * Reduces the entries to one value: `callback(carry, key, value)`, starting with `initial`.
   */
  reduce<U>(callback: (carry: U, key: string, value: T) => U, initial?: U): U {
    return Object.entries(this.object).reduce((carry, [key, value]) => callback(carry, key, value), initial as U)
  }

  reduceWithKeys<U>(callback: (carry: U, key: string, value: T) => U, initial?: U): U {
    return this.reduce(callback, initial)
  }

  /**
   * Gets the value of one key, or an `KArray` of values for many keys.
   * After `default(value)`, a value that is `null` / `undefined` (or a missing key) is replaced by the default
   * (a function default is called with `(key, value)`), before `isDeleteNull` is applied.
   */
  get(...keys: string[] | [...string[], { isDeleteNull: boolean }] | [string[], { isDeleteNull: boolean }]): T | KArray<T> {
    const { isDeleteNull = false } = getOptions(keys),
      mLArrayKeys = initKArray(keys as string[], { flatting: true }),
      process = (key: string) => {
        const value = Object.hasOwn(this.object, key) ? this.object[key] as T : undefined
        return value == null && this.defaultOf ? resolveDefault_(this.defaultOf.value, key, value) as T : value as T
      }
    if (mLArrayKeys.length > 1) {
      const result = mLArrayKeys.map(process) as unknown as KArray<T>
      return isDeleteNull
        ? result.deleteNull()
        : result
    }
    return process(mLArrayKeys[0]!)
  }

  keyOf(...values: T[]): KArray<KString | undefined> | KString | undefined {
    const kArrayValues = initKArray(values, { flatting: true }),
      result = kArrayValues.map(value => {
        let result: KString | string | undefined = this.reverse()[value as string]
        if (typeof result === 'string')
          result = initKString(result)
        return result
      })
    return result.length > 1 ? result : result[0]
  }

  delete(...keys: string[]): this {
    initKArray(keys, { flatting: true })
      .iterate((key: string) => {
        delete this.object[key]
        delete this[key]
      })
    return this.reset()
  }

  /**
   * The plain object, so `JSON.stringify(kObject)` gives `{"name":"Jundi"}` instead of the `KObject` fields.
   * A copy: changing it does not change the `KObject`.
   */
  toJSON(): Record<string, T> {
    return { ...this.object }
  }

  reset(): this {
    this.entriesVersion = null
    this.keysVersion = initKArray()
    this.valuesVersion = initKArray()
    return this
  }

  set(keys: string | string[] | Record<string, T> | KArray<string> | KObject<T>, values: T | T[] | KArray<T> | null = null): this {
    if (isObject(keys))
      initKObject(keys as Record<string, T>).forEach((key, value) => this.object[key] = this[key] = value)
    else {
      const [keysWrapped, valuesWrapped] = [initKArray(keys), initKArray(values)]
      keysWrapped.iterate((data, no) => this.object[data as string] = this[data as string] = valuesWrapped[no] as T)
    }
    return this.reset()
  }

  convertValueAs<Type extends CustomKClass>(type: Type): KObject<ConvertedValue<T, Type>> {
    // TS does not narrow a generic return type per `case`, so every branch is cast
    switch (type) {
      case kArray:
        return this.map((key, value) => [key, initKArray(value)]) as unknown as KObject<ConvertedValue<T, Type>>
      case kObject:
        return this.map((key, value) => [key, initKObject(value as Record<string, T>)]) as unknown as KObject<ConvertedValue<T, Type>>
      default:
        log(localize({ id: `Tipe tidak valid: ${type}`, en: `Invalid type: ${type}` }))
        return this as unknown as KObject<ConvertedValue<T, Type>>
    }
  }

  /**
   * Merges another object (plain or `KObject`) into this one: `{ ...this.object, ...otherObject }`
   * (the other object wins). Every key becomes a property too, with its latest value, unless the key
   * is the name of a member of `KObject` (`map`, `object`, ...): read those with `object[key]` / `get`.
   * Used by the constructor.
   */
  _init(otherObject: Record<string, T> | KObject<T>) {
    if (otherObject instanceof KObject)
      otherObject = otherObject.object
    this.object = { ...this.object, ...otherObject }
    this.reset()
    this.forEach((key, value) => {
      if (!isMember_(key))
        this[key] = value
    })
  }

  /**
   * Adds new key-value pairs: `add({ b: 2, c: 3 })`, `add(otherKObject)` or `add('b', 2)`.
   * Throws when a key is already in the object (nothing is added then): use `set` to change a value.
   * The keys become properties like with `_init`.
   */
  add(keys: string | Record<string, T> | KObject<T>, value?: T): this {
    const added = typeof keys === 'string'
      ? { [keys]: value as T }
      : keys instanceof KObject ? keys.object : keys
    const existing = Object.keys(added).filter(key => Object.prototype.hasOwnProperty.call(this.object, key))
    if (existing.length)
      throw Error(localize({
        id: `Key sudah ada: ${existing.join(', ')}. Pakai set() untuk mengubah nilainya.`,
        en: `Key already exists: ${existing.join(', ')}. Use set() to change its value.`
      }))
    this._init(added)
    return this
  }
}

/**
 * Creates an `KObject` from a plain object.
 *
 * @example
 * ```ts
 * initKObject({ name: 'Jundi' }).get('name') // 'Jundi'
 * ```
 */
export function initKObject<T>(object: Record<string, T> = {}): KObject<T> {
  return new KObject(object) as KObject<T>
}

/**
 * Checks whether values are plain objects or `KObject`s (not arrays and not null).
 */
export function isObject(...values: any[]): boolean {
  return values.every(value => value && (value.constructor.toString().startsWith('function Object()') || value instanceof KObject) && !isArray(value))
}

/**
 * Checks whether an object has no keys.
 */
export function isEmpty<T>(object: Record<string, T>): boolean {
  return !(!!Object.keys(object).length)
}

/**
 * Parses a JSON string, an array of entries, or an array of objects into an object.
 */
export function parse<T>(param: Record<string, T>[] | Iterable<readonly [PropertyKey, any]> | string): Record<string, T> {
  if (typeof param === 'string')
    return JSON.parse(param)
  if (isAllArray(...param))
    return Object.fromEntries(param as Iterable<readonly [PropertyKey, any]>)
  return Object.assign({}, ...param)
}

/**
 * Converts an `KObject` (or an array of them) into plain JavaScript objects.
 */
export function toJSObject(value: any): Object {
  if (isArray(value)) return value.map(toJSObject)
  if (value instanceof KObject) return value.object
  return value
}
