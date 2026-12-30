import { localize } from './LanguageBase.ts'
import { getOptions, initArray, isAllArray, isArray, type KArray } from './Array.ts'
import { initString, KString } from './String.ts'
import { kArray, kObject } from './Type.ts'
import { log } from './Dynamic.ts'
import { compare_, groupKey_, isPlain_, mergeDeep_, plainOf_, resolveDefault_, sliceRange_, toKArray_, toPlain_ } from './Collection.ts'

import type { kObjectCallbackFunction, CustomKClass, CallableKArray, ConvertedValue, CollapsedValue, DotValue, JSObject, KObjectOf, NestedObject, Primitive, WhenValue } from './Object.types.ts'
import type { DefaultValue, Plain } from './Collection.types.ts'

/**
 * @internal
 * Cache of the callable wrappers made by `callable_`, one per `KArray`.
 */
const callables = new WeakMap<KArray<unknown>, CallableKArray<unknown>>()

// Internal helpers: the `_` suffix only marks them as internal (in an Apps Script library
// they are still visible to the consumer).
/**
 * @internal
 * Wraps a `KArray` so it can be read as it is (getter style) or called (method style); the wrapper is cached per array.
 * `instanceof KArray` stays `true`; `Array.isArray()` is only `true` for the called form.
 *
 * @param array - The array to wrap.
 */
function callable_<T>(array: KArray<T>): CallableKArray<T> {
  if (!callables.has(array))
    callables.set(array, createCallable_(array) as CallableKArray<unknown>)
  return callables.get(array) as CallableKArray<T>
}

/**
 * @internal
 * Builds the `Proxy` used by `callable_`: calling it returns the array, and every property read or write goes to the array.
 *
 * @param array - The array the wrapper reads from and writes to.
 */
function createCallable_<T>(array: KArray<T>): CallableKArray<T> {
  return new Proxy((() => array) as unknown as CallableKArray<T>, {
    /** Calling the wrapper returns the array itself. */
    apply: target => (target as unknown as () => KArray<T>)(),
    /** Reads a property of the array (methods are bound to it); `toJSON` gives a plain copy of the array. */
    get: (_, key) => {
      // JSON.stringify() skips functions: give it the array
      if (key === 'toJSON')
        return () => [...array]
      const value = Reflect.get(array, key, array)
      return typeof value === 'function' && key !== 'constructor' ? value.bind(array) : value
    },
    /** Writes the property to the array. */
    set: (_, key, value) => Reflect.set(array, key, value),
    /** Checks whether the key is in the array. */
    has: (_, key) => key in array,
    /** Uses the prototype of the array, so `instanceof KArray` stays `true`. */
    getPrototypeOf: () => Object.getPrototypeOf(array)
  })
}

/**
 * A wrapper around a plain object with array-like helpers (`map`, `filter`, `forEach`, ...)
 * and multi-key access. Values are read with `get()` (keys are not exposed as properties). Create an instance with `initObject`.
 */
export class KObject<T> {
  object: Record<string, T> = {}
  /** @internal The default of `default()`: `{ value }`, or `null` when there is none. */
  defaultOf: { value: unknown } | null = null

  /**
   * Creates a `KObject` from `[key, value]` pairs.
   *
   * @param entries - The `[key, value]` pairs. A later key replaces an earlier one.
   */
  static fromEntries<T>(entries: Iterable<readonly [PropertyKey, T]>): KObject<T> {
    return new this(Object.fromEntries(entries))
  }

  /**
   * Merges a `KArray` of plain objects into one new `KObject` (later objects win).
   *
   * @param values - The objects to merge, in order; they are not changed.
   */
  static assign<T>(values: KArray<Record<string, T>>): KObject<T> {
    const result = {}
    values.iterate((data: Record<string, T>) => Object.assign(result, data))
    return new this(result)
  }

  /**
   * Creates a `KObject` with a copy of the keys of `object` (the object itself is not shared).
   *
   * @param object - The object (or `KObject`) whose keys are copied.
   */
  constructor(object: Record<string, T>) {
    this._init(object)
  }

  /**
   * The `[key, value]` pairs: `object.entries` or `object.entries()`.
   */
  get entries(): CallableKArray<(string | T)[]> {
    return callable_(initArray(Object.entries(this.object)) as KArray<(string | T)[]>)
  }

  /**
   * The keys: `object.keys` or `object.keys()`.
   */
  get keys(): CallableKArray<string> {
    return callable_(initArray(Object.keys(this.object)))
  }

  /**
   * The values: `object.values` or `object.values()`.
   */
  get values(): CallableKArray<T> {
    return callable_(initArray(Object.values(this.object)))
  }

  /**
   * Swaps `{ key: value }` into `{ value: key }`.
   */
  reverse(): KObject<string> {
    return this.map((key: string, value: T) => [value as PropertyKey, key])
  }

  /**
   * Maps every `(key, value)` to a `[key, value]` pair and builds a new `KObject` from them.
   *
   * @param callbackFunc - Called with `(key, value)`; returns the new `[key, value]` pair.
   */
  map<U>(callbackFunc: kObjectCallbackFunction<T, [PropertyKey, U]>): KObject<U> {
    return KObject.fromEntries(this.mapToArray(callbackFunc))
  }

  /**
   * Calls the function for every `(key, value)`; returns nothing.
   *
   * @param func - Called with `(key, value)`; its result is ignored.
   */
  forEach<U>(func: kObjectCallbackFunction<T, U>) {
    this.entries.forEach(([key, value]) => func(key as string, value as T))
  }

  /**
   * Maps every `(key, value)` and returns the results as a `KArray`.
   *
   * @param func - Called with `(key, value)`; its result becomes the item.
   */
  mapToArray<U>(func: kObjectCallbackFunction<T, U>): KArray<U> {
    return this.entries.map(([key, value]) => func(key as string, value as T))
  }

  /**
   * A new `KObject` with only the entries whose `(key, value)` passes the function.
   *
   * @param func - Called with `(key, value)`; the entry is kept when the result is truthy.
   */
  filter(func: kObjectCallbackFunction<T, boolean>): KObject<T> {
    return KObject.fromEntries(this.entries.filter(([key, value]: Array<string|T>) => func(key as string, value as T)) as KArray<[string, T]>)
  }

  // ---- Laravel Collection methods (notes/decisions/0011, 0015: only the array / value forms; field-based ones are in fluent-ts Collection) ----
  // Callbacks receive `(key, value)`. Methods that give "a collection of items" work on the values.

  /**
   * A clone that uses `value` for the keys that are empty (`null` / `undefined` / not in the object) in `get()`.
   * A function is called per empty key with `(key, value)` and its result is used. The default is not carried
   * to the results of `map`, `filter`, ... and the original object is not changed.
   * A second `default()` replaces the first one.
   *
   * @param callback - Called with `(key, value)` for every empty key; its result is used as the value.
   * @param value - The value for every empty key.
   */
  default(callback: (key: string, value: null | undefined) => unknown): KObject<T>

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

  /**
   * The number of keys.
   */
  count(): number {
    return Object.keys(this.object).length
  }

  /**
   * Whether the object has no keys.
   */
  isEmpty(): boolean {
    return this.count() === 0
  }

  /**
   * Whether the object has at least one key.
   */
  isNotEmpty(): boolean {
    return this.count() > 0
  }

  /**
   * The first value (whose `(key, value)` passes the callback), or `defaultValue` (called if it is a function).
   *
   * @param callback - Test called with `(key, value)`. Left out: the first value is taken.
   * @param defaultValue - Returned when nothing is found; a function is called and its result returned. Default `undefined`.
   */
  first<D = undefined>(callback?: (key: string, value: T) => unknown, defaultValue?: D): T | DefaultValue<D> {
    const found = Object.entries(this.object).find(([key, value]) => !callback || callback(key, value))
    return found ? found[1] : resolveDefault_(defaultValue as D)
  }

  /**
   * The last value (whose `(key, value)` passes the callback), or `defaultValue` (called if it is a function).
   *
   * @param callback - Test called with `(key, value)`. Left out: the last value is taken.
   * @param defaultValue - Returned when nothing is found; a function is called and its result returned. Default `undefined`.
   */
  last<D = undefined>(callback?: (key: string, value: T) => unknown, defaultValue?: D): T | DefaultValue<D> {
    const found = Object.entries(this.object).findLast(([key, value]) => !callback || callback(key, value))
    return found ? found[1] : resolveDefault_(defaultValue as D)
  }

  /**
   * Calls the callback for every `(key, value)`; returning `false` stops. Returns the object itself.
   *
   * @param callback - Called with `(key, value)`; return `false` to stop.
   */
  each(callback: (key: string, value: T) => unknown): this {
    for (const [key, value] of Object.entries(this.object))
      if (callback(key, value) === false)
        break
    return this
  }

  /**
   * The entries that fail the callback; a value that is not a function removes the entries equal (`==`) to it.
   *
   * @param callback - Called with `(key, value)`; the entry is removed when the result is truthy.
   * @param value - The entries whose value equals this one (`==`) are removed.
   */
  reject(callback: (key: string, value: T) => unknown): KObject<T>
  reject(value: unknown): KObject<T>
  reject(callbackOrValue: unknown): KObject<T> {
    const entries = Object.entries(this.object)
    return KObject.fromEntries(typeof callbackOrValue === 'function'
      ? entries.filter(([key, value]) => !callbackOrValue(key, value))
      : entries.filter(([, value]) => value != callbackOrValue)) as KObject<T>
  }

  /**
   * Maps to `[key, value]` pairs (or small objects) and builds a new `KObject` from them.
   *
   * @param callback - Called with `(key, value)`; returns a `[key, value]` pair, or an object whose keys are all added. A later key replaces an earlier one.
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
   * The entries whose value passes the test, as a `KObject`.
   *
   * @param test - Called with the value; the entry is kept when the result is truthy.
   */
  filterValues_(test: (value: T) => unknown): KObject<T> {
    return KObject.fromEntries(Object.entries(this.object).filter(([, value]) => test(value))) as KObject<T>
  }

  /**
   * The entries whose value is an instance of the given class (or of one of the classes), as a new `KObject`.
   *
   * @param types - The class, or an array of classes (a value needs to match only one).
   */
  whereInstanceOf(types: Function | Function[]): KObject<T> {
    const list = Array.isArray(types) ? types : [types]
    return this.filterValues_(item => list.some(type => item instanceof type))
  }

  /**
   * @internal
   * The values as a `KArray`.
   */
  valueList_(): KArray<T> {
    return initArray(Object.values(this.object)) as KArray<T>
  }

  /**
   * Sums the values (like `KArray.sum`: nested arrays included, `null` / `undefined` count as 0). With `{ needPrecision: true }` the sum is exact (big.js) and returned as a decimal string.
   *
   * @param options.needPrecision - `true`: an exact sum (big.js), returned as a decimal string. Default `false`: a number.
   */
  sum(): number

  sum(options: { needPrecision?: false }): number

  sum(options: { needPrecision: true }): string

  sum(options: { needPrecision?: boolean }): number | string

  sum(options: { needPrecision?: boolean } = {}): number | string {
    return this.valueList_().sum(options)
  }

  /**
   * The average of the values; `null` / `undefined` values are ignored; `null` if there are none.
   */
  avg(): number | null {
    return this.valueList_().avg()
  }

  /**
   * Alias of `avg`.
   */
  average(): number | null {
    return this.avg()
  }

  /**
   * The median of the values; `null` / `undefined` values are ignored; `null` if there are none.
   */
  median(): number | null {
    return this.valueList_().median()
  }

  /**
   * The value(s) that appear most often, as a `KArray`; `null` if there are none.
   */
  mode(): KArray<T> | null {
    return this.valueList_().mode()
  }

  /**
   * Counts how often each value appears: a `KObject` keyed by the value.
   */
  countBy(): KObject<number> {
    return this.valueList_().countBy()
  }

  /**
   * The entries whose value appeared before (compared with `===`), as a new `KObject`.
   */
  duplicates(): KObject<T> {
    const seen = new Set<unknown>()
    return KObject.fromEntries(Object.entries(this.object).filter(([, value]) => seen.has(value) ? true : !seen.add(value))) as KObject<T>
  }

  /**
   * Whether a value equals the given value (compared with `==`).
   *
   * @param value - The value to look for (compared with `==`, so `'1'` matches `1`).
   */
  contains(value: unknown): boolean {
    return Object.values(this.object).some(item => item == value)
  }

  /**
   * Whether a value is the given value (compared with `===`).
   *
   * @param value - The value to look for (compared with `===`).
   */
  containsStrict(value: unknown): boolean {
    return Object.values(this.object).some(item => item === value)
  }

  /**
   * Whether no value equals the given value (compared with `==`): the opposite of `contains`.
   *
   * @param value - The value that must not be there (compared with `==`).
   */
  doesntContain(value: unknown): boolean {
    return !this.contains(value)
  }

  /**
   * Joins the values with `glue`.
   *
   * @param glue - The text between the values.
   */
  implode(glue: string): string {
    return Object.values(this.object).join(glue)
  }

  /**
   * The nested `KArray` / `KObject` converted to a plain object (a deep copy).
   */
  toArray(): Record<string, Plain<T>> {
    return toPlain_(this.object)
  }

  /**
   * The JSON text of the plain object; `space` indents it.
   *
   * @param space - The number of spaces to indent with. Left out: everything on one line.
   */
  toJson(space?: number): string {
    return JSON.stringify(toPlain_(this.object), null, space)
  }

  /**
   * Calls the callback with the object and returns its result.
   *
   * @param callback - Called with the object; its result is returned.
   */
  pipe<U>(callback: (object: this) => U): U {
    return callback(this)
  }

  /**
   * Calls the callback with the object and returns the object itself.
   *
   * @param callback - Called with the object; its result is ignored.
   */
  tap(callback: (object: this) => unknown): this {
    callback(this)
    return this
  }

  /**
   * Runs `callback(object, value)` when the value is truthy (a function value is called with the object first),
   * otherwise `fallback(object, value)`. Returns the callback result, or the object when it returns nothing.
   *
   * @param value - The condition. A function is called with the object and its result is the condition.
   * @param callback - Called with `(object, value)` when the condition is truthy. Left out: the object is returned.
   * @param fallback - Called with `(object, value)` when the condition is falsy. Left out: the object is returned.
   */
  when<V, R = never, F = never>(value: V, callback?: (object: this, value: WhenValue<V>) => R, fallback?: (object: this, value: WhenValue<V>) => F): Exclude<R, null | undefined | void> | Exclude<F, null | undefined | void> | this {
    const resolved = (typeof value === 'function' ? (value as (object: this) => unknown)(this) : value) as WhenValue<V>,
      run = resolved ? callback : fallback
    return (run ? run(this, resolved) ?? this : this) as Exclude<R, null | undefined | void> | Exclude<F, null | undefined | void> | this
  }

  /**
   * The opposite of `when`: `callback` runs when the value is falsy.
   *
   * @param value - The condition. A function is called with the object and its result is the condition.
   * @param callback - Called with `(object, value)` when the condition is falsy. Left out: the object is returned.
   * @param fallback - Called with `(object, value)` when the condition is truthy. Left out: the object is returned.
   */
  unless<V, R = never, F = never>(value: V, callback?: (object: this, value: WhenValue<V>) => R, fallback?: (object: this, value: WhenValue<V>) => F): Exclude<R, null | undefined | void> | Exclude<F, null | undefined | void> | this {
    const resolved = (typeof value === 'function' ? (value as (object: this) => unknown)(this) : value) as WhenValue<V>
    return this.when(!resolved, callback && ((object: this) => callback(object, resolved)), fallback && ((object: this) => fallback(object, resolved)))
  }

  /**
   * Runs `callback(object)` when the object is empty, otherwise `fallback(object)` (like `when`).
   *
   * @param callback - Called with the object when it is empty.
   * @param fallback - Called with the object when it is not empty. Left out: the object is returned.
   */
  whenEmpty<R, F = never>(callback: (object: this) => R, fallback?: (object: this) => F): Exclude<R, null | undefined | void> | Exclude<F, null | undefined | void> | this {
    return this.when(this.isEmpty(), callback, fallback)
  }

  /**
   * Runs `callback(object)` when the object is not empty, otherwise `fallback(object)` (like `when`).
   *
   * @param callback - Called with the object when it is not empty.
   * @param fallback - Called with the object when it is empty. Left out: the object is returned.
   */
  whenNotEmpty<R, F = never>(callback: (object: this) => R, fallback?: (object: this) => F): Exclude<R, null | undefined | void> | Exclude<F, null | undefined | void> | this {
    return this.when(this.isNotEmpty(), callback, fallback)
  }

  /**
   * Splits into `KObject`s of `size` entries (the last one can be smaller).
   *
   * @param size - The number of entries per `KObject`. Below 1 gives an empty result.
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
   *
   * @param count - The number of entries from the start. Negative: from the end.
   * @param offset - The zero-based position to start at, when `length` is given too. Negative: from the end.
   * @param length - The number of entries to take. `null`: to the end. Negative: stops that many entries before the end.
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
   *
   * @param count - The number of entries to skip. Negative: only the last `|count|` entries are kept.
   */
  skip(count: number): KObject<T> {
    return KObject.fromEntries(Object.entries(this.object).slice(count)) as KObject<T>
  }

  /**
   * One random value, or (with `count`) a `KObject` of `count` different random entries in their original order.
   * Throws when there are not enough entries.
   *
   * @param count - The number of entries to take. Left out: one value, not in a `KObject`.
   */
  random(): T

  random(count: number): KObject<T>

  random(count?: number): T | KObject<T>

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
   *
   * @param callback - Called with `(key, value)`; returns the object (or `KObject`) to merge into the result. A later key replaces an earlier one.
   */
  flatMap<U>(callback: (key: string, value: T) => Record<string, U> | KObject<U>): KObject<U> {
    const result: Record<string, U> = {}
    for (const [key, value] of Object.entries(this.object))
      Object.assign(result, plainOf_(callback(key, value)))
    return new KObject(result)
  }

  /**
   * Maps to `[key, value]` pairs and groups the values by key: a `KObject` of `KArray`s.
   *
   * @param callback - Called with `(key, value)`; returns `[key, value]`: the group and the value to add to it.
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
   *
   * @param callback - Called with `(key, value)`; returns `[key, value]`: the group and the value to add to it.
   */
  mapToDictionary<U>(callback: (key: string, value: T) => [PropertyKey, U]): KObject<U[]> {
    return this.mapToGroups(callback).map<U[]>((name, group) => [name, [...group]])
  }

  /**
   * The percentage (0-100) of the entries that pass the callback, rounded to `precision` decimals; `null` if empty.
   *
   * @param callback - Test called with `(key, value)`; an entry counts when the result is truthy.
   * @param precision - The number of decimals of the result. Default `2`.
   */
  percentage(callback: (key: string, value: T) => unknown, precision = 2): number | null {
    const entries = Object.entries(this.object)
    if (!entries.length)
      return null
    return Number((entries.filter(([key, value]) => callback(key, value)).length / entries.length * 100).toFixed(precision))
  }

  /**
   * Whether the object has all the keys.
   *
   * @param keys - The keys, or arrays of keys, that must all be there.
   */
  has(...keys: Array<string | string[]>): boolean {
    return keys.flat().every(key => Object.hasOwn(this.object, key))
  }

  /**
   * Whether the object has at least one of the keys.
   *
   * @param keys - The keys, or arrays of keys, of which one must be there.
   */
  hasAny(...keys: Array<string | string[]>): boolean {
    return keys.flat().some(key => Object.hasOwn(this.object, key))
  }

  /**
   * Sets one key (adds or replaces) and returns the object itself.
   *
   * @param key - The key to set.
   * @param value - The new value.
   */
  put(key: string, value: T): this {
    this.object[key] = value
    return this.reset()
  }

  /**
   * Removes the keys (in place); same as `delete`.
   *
   * @param keys - The keys, or arrays of keys, to remove. Keys that are not there are ignored.
   */
  forget(...keys: Array<string | string[]>): this {
    return this.delete(...(keys.flat() as string[]))
  }

  /**
   * Removes a key (in place) and returns its value, or `defaultValue` (called if it is a function) when it is not there.
   *
   * @param key - The key to remove.
   * @param defaultValue - Returned when the key is not there; a function is called and its result returned. Default `undefined`.
   */
  pull<D = undefined>(key: string, defaultValue?: D): T | DefaultValue<D> {
    if (!Object.hasOwn(this.object, key))
      return resolveDefault_(defaultValue as D)
    const value = this.object[key] as T
    this.delete(key)
    return value
  }

  /**
   * The value of a key; when it is not there it is set to `value` (a function is called with the key) and returned.
   *
   * @param key - The key to read.
   * @param value - The value to set when the key is not there, or a function called with the key that gives it.
   */
  getOrPut(key: string, value: T | ((key: string) => T)): T {
    if (!Object.hasOwn(this.object, key))
      this.put(key, resolveDefault_(value, key) as T)
    return this.object[key] as T
  }

  /**
   * A new `KObject` with only the given keys.
   *
   * @param keys - The keys, or arrays of keys, to keep. Keys that are not there are ignored.
   */
  only(...keys: Array<string | string[]>): KObject<T> {
    const wanted = new Set(keys.flat())
    return KObject.fromEntries(Object.entries(this.object).filter(([key]) => wanted.has(key))) as KObject<T>
  }

  /**
   * A new `KObject` with only the given keys; same as `only`.
   *
   * @param keys - The keys, or arrays of keys, to keep. Keys that are not there are ignored.
   */
  select(...keys: Array<string | string[]>): KObject<T> {
    return this.only(...keys)
  }

  /**
   * A new `KObject` without the given keys.
   *
   * @param keys - The keys, or arrays of keys, to leave out.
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
   *
   * @param other - The object (or `KObject`) to add; its value is used when both have the key.
   */
  merge(other: Record<string, T> | KObject<T>): KObject<T> {
    return new KObject({ ...this.object, ...plainOf_(other) })
  }

  /**
   * Like `merge`, but two objects with the same key are merged too, and two other values with the same key
   * become one array (PHP `array_merge_recursive`).
   *
   * @param other - The object (or `KObject`) to merge with this one.
   */
  mergeRecursive<U>(other: Record<string, U> | KObject<U>): KObject<T | U | Record<string, unknown> | unknown[]> {
    return new KObject(mergeDeep_(this.object, other as Record<string, unknown> | KObject<unknown>, true) as Record<string, T | U | Record<string, unknown> | unknown[]>)
  }

  /**
   * A new `KObject` with the keys of both (the other object wins); same as `merge`.
   *
   * @param other - The object (or `KObject`) to add; its value is used when both have the key.
   */
  replace(other: Record<string, T> | KObject<T>): KObject<T> {
    return this.merge(other)
  }

  /**
   * Like `replace`, but two objects with the same key are replaced key by key.
   *
   * @param other - The object (or `KObject`) with the new values; its value is used when both have the key and they are not both objects.
   */
  replaceRecursive<U>(other: Record<string, U> | KObject<U>): KObject<T | U | Record<string, unknown>> {
    return new KObject(mergeDeep_(this.object, other as Record<string, unknown> | KObject<unknown>, false) as Record<string, T | U | Record<string, unknown>>)
  }

  /**
   * A new `KObject` with the keys of this one, plus the keys of the other that are not in this one.
   *
   * @param other - The object (or `KObject`) to take the missing keys from.
   */
  union(other: Record<string, T> | KObject<T>): KObject<T> {
    return new KObject({ ...plainOf_(other), ...this.object })
  }

  /**
   * A `KObject` that uses the values of this object as keys and `values` as the values.
   *
   * @param values - The values, matched with the keys by position. Missing ones become `undefined`, extra ones are dropped.
   */
  combine<V>(values: Iterable<V>): KObject<V | undefined> {
    const list = [...values]
    return new KObject(Object.fromEntries(Object.values(this.object).map((key, index): [PropertyKey, V | undefined] => [key as PropertyKey, list[index]])))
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
   *
   * @param callback - Called with two keys; a negative result puts the first one first.
   */
  sortKeysUsing(callback: (a: string, b: string) => number): KObject<T> {
    return KObject.fromEntries(Object.entries(this.object).sort(([a], [b]) => callback(a, b))) as KObject<T>
  }

  /**
   * The entries whose key is not in the other object.
   *
   * @param other - The object (or `KObject`) whose keys are left out; its values are not used.
   */
  diffKeys<U>(other: Record<string, U> | KObject<U>): KObject<T> {
    const keys = plainOf_(other)
    return KObject.fromEntries(Object.entries(this.object).filter(([key]) => !Object.hasOwn(keys, key))) as KObject<T>
  }

  /**
   * The entries that are not in the other object with the same key and the same value (`===`).
   *
   * @param other - The object (or `KObject`) whose entries are left out.
   */
  diffAssoc<U>(other: Record<string, U> | KObject<U>): KObject<T> {
    const entries = plainOf_(other)
    return KObject.fromEntries(Object.entries(this.object).filter(([key, value]) => !(Object.hasOwn(entries, key) && entries[key] === value))) as KObject<T>
  }

  /**
   * The entries whose key is also in the other object.
   *
   * @param other - The object (or `KObject`) whose keys are kept; its values are not used.
   */
  intersectByKeys<U>(other: Record<string, U> | KObject<U>): KObject<T> {
    const keys = plainOf_(other)
    return KObject.fromEntries(Object.entries(this.object).filter(([key]) => Object.hasOwn(keys, key))) as KObject<T>
  }

  /**
   * The entries that are also in the other object with the same key and the same value (`===`).
   *
   * @param other - The object (or `KObject`) whose entries are kept.
   */
  intersectAssoc<U>(other: Record<string, U> | KObject<U>): KObject<T> {
    const entries = plainOf_(other)
    return KObject.fromEntries(Object.entries(this.object).filter(([key, value]) => Object.hasOwn(entries, key) && entries[key] === value)) as KObject<T>
  }

  /**
   * Flattens nested objects and arrays into one level with dotted keys: `{ a: { b: 1 } }` -> `{ 'a.b': 1 }`.
   * Empty objects / arrays are kept as they are.
   */
  dot(): KObject<DotValue<T>> {
    const result: Record<string, DotValue<T>> = {},
      /** Whether the value is an array or a plain object, so it is flattened further. */
      isNested = (value: unknown): value is object => value !== null && typeof value === 'object' && (Array.isArray(value) || Object.getPrototypeOf(value) === Object.prototype),
      /** Adds the entries of `value` to the result, with keys prefixed by `prefix`. */
      walk = (value: object, prefix: string) => {
        const entries = Object.entries(value)
        if (!entries.length && prefix)
          result[prefix] = value as DotValue<T>
        for (const [key, item] of entries) {
          const name = prefix ? `${prefix}.${key}` : key,
            inner: unknown = item instanceof KObject ? item.object : item
          if (isNested(inner))
            walk(inner, name)
          else
            result[name] = inner as DotValue<T>
        }
      }
    walk(this.object, '')
    return new KObject(result)
  }

  /**
   * The opposite of `dot`: `{ 'a.b': 1 }` -> `{ a: { b: 1 } }` (nested values are plain objects).
   */
  undot(): KObject<T | NestedObject<T>> {
    const result: NestedObject<T> = {}
    for (const [path, value] of Object.entries(this.object)) {
      const segments = path.split('.')
      let current = result
      segments.slice(0, -1).forEach(segment => {
        if (!isPlain_(current[segment]))
          current[segment] = {}
        current = current[segment] as NestedObject<T>
      })
      current[segments.at(-1)!] = value
    }
    return new KObject(result)
  }

  /**
   * Merges the values that are objects (or `KObject`s) into one `KObject`; other values are dropped.
   */
  collapseWithKeys(): KObject<CollapsedValue<T>> {
    const result: Record<string, CollapsedValue<T>> = {}
    for (const value of Object.values(this.object))
      if (value instanceof KObject || (isPlain_(value) && Object.getPrototypeOf(value) === Object.prototype))
        Object.assign(result, plainOf_(value as Record<string, CollapsedValue<T>> | KObject<CollapsedValue<T>>))
    return new KObject(result)
  }

  /**
   * Reduces the entries to one value: `callback(carry, key, value)`, starting with `initial`.
   *
   * @param callback - Called with `(carry, key, value)`; its result is the `carry` of the next call, and the last one is returned.
   * @param initial - The first `carry`, returned as it is when the object is empty. Default `undefined`.
   */
  reduce<U>(callback: (carry: U, key: string, value: T) => U, initial?: U): U {
    return Object.entries(this.object).reduce((carry, [key, value]) => callback(carry, key, value), initial as U)
  }

  /**
   * Alias of `reduce`.
   *
   * @param callback - Called with `(carry, key, value)`; its result is the `carry` of the next call, and the last one is returned.
   * @param initial - The first `carry`, returned as it is when the object is empty. Default `undefined`.
   */
  reduceWithKeys<U>(callback: (carry: U, key: string, value: T) => U, initial?: U): U {
    return this.reduce(callback, initial)
  }

  /**
   * Gets the value of one key, or an `KArray` of values for many keys.
   * After `default(value)`, a value that is `null` / `undefined` (or a missing key) is replaced by the default
   * (a function default is called with `(key, value)`), before `isDeleteNull` is applied.
   *
   * @param key - The key to read. A key that is not there gives `undefined`, or the default of `default()`.
   * @param options.isDeleteNull - `true`: removes every falsy value (also `0`, `''` and `false`) from the result for many keys; not used for one key. Default `false`: they are kept.
   * @param first - The first of several keys.
   * @param second - The second key.
   * @param others - More keys. The last one can be the options object.
   * @param keys - The keys, or an array of them. The last one can be the options object.
   */
  get(key: string): T

  get(key: string, options: { isDeleteNull: boolean }): T

  get(first: string, second: string, ...others: string[] | [...string[], { isDeleteNull: boolean }]): KArray<T>

  get(...keys: string[] | [...string[], { isDeleteNull: boolean }] | [string[], { isDeleteNull: boolean }]): T | KArray<T>

  get(...keys: string[] | [...string[], { isDeleteNull: boolean }] | [string[], { isDeleteNull: boolean }]): T | KArray<T> {
    const { isDeleteNull = false } = getOptions<{ isDeleteNull?: boolean }>(keys),
      mLArrayKeys = initArray(keys as string[], { flatting: true }),
      /** The value of one key, or the `default()` value when it is `null` / `undefined` / missing. */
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

  /**
   * The key (as a `KString`) whose value is the given value, or `undefined`; a `KArray` of them for many values.
   *
   * @param value - The value to look for (compared as text). When several keys have it, the last one is given.
   * @param first - The first of several values.
   * @param second - The second value.
   * @param others - More values, or arrays of them.
   * @param values - The values, or arrays of them.
   */
  keyOf(value: T & Primitive): KString | undefined

  keyOf(first: T & Primitive, second: T & Primitive, ...others: Array<T | T[]>): KArray<KString | undefined>

  keyOf(...values: Array<T | T[]>): KArray<KString | undefined> | KString | undefined

  keyOf(...values: Array<T | T[]>): KArray<KString | undefined> | KString | undefined {
    const kArrayValues = initArray<T>(values as T[], { flatting: true }),
      result = kArrayValues.map(value => {
        let result: KString | string | undefined = this.reverse().object[value as string] as string | undefined
        if (typeof result === 'string')
          result = initString(result)
        return result
      })
    return result.length > 1 ? result : result[0]
  }

  /**
   * Removes the keys (in place) and returns the object itself.
   *
   * @param keys - The keys to remove; arrays of keys are flattened. Keys that are not there are ignored.
   */
  delete(...keys: string[]): this {
    initArray(keys, { flatting: true })
      .iterate((key: string) => {
        delete this.object[key]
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

  /**
   * Does nothing and returns the `KObject`. `keys` / `values` / `entries` are no longer cached,
   * so there is nothing to clear; kept so existing `reset()` calls keep working.
   */
  reset(): this {
    return this
  }

  /**
   * Sets values in place (adds or replaces): from an object / `KObject` of key-value pairs,
   * or from keys and values matched by position. Returns the object itself.
   *
   * @param keys - An object / `KObject` of key-value pairs, or one key, or an array of keys.
   * @param values - The value, or an array of values matched with the keys by position (missing ones become `undefined`). Not used when `keys` is an object. Default `null`.
   */
  set(keys: string | string[] | Record<string, T> | KArray<string> | KObject<T>, values: T | T[] | KArray<T> | null = null): this {
    if (isObject(keys))
      initObject(keys as Record<string, T>).forEach((key, value) => this.object[key] = value)
    else {
      const [keysWrapped, valuesWrapped] = [initArray(keys), initArray(values)]
      keysWrapped.iterate((data, no) => this.object[data as string] = valuesWrapped[no] as T)
    }
    return this.reset()
  }

  /**
   * A new `KObject` with every value converted with `initArray` (`kArray`) or `initObject` (`kObject`).
   * Any other type logs an error and returns the object itself unchanged.
   *
   * @param type - `kArray` converts with `initArray`, `kObject` with `initObject`.
   */
  convertValueAs<Type extends CustomKClass>(type: Type): KObject<ConvertedValue<T, Type>> {
    // TS does not narrow a generic return type per `case`, so every branch is cast
    switch (type) {
      case kArray:
        return this.map((key, value) => [key, initArray(value)]) as unknown as KObject<ConvertedValue<T, Type>>
      case kObject:
        return this.map((key, value) => [key, initObject(value as Record<string, T>)]) as unknown as KObject<ConvertedValue<T, Type>>
      default:
        log(localize({ id: `Tipe tidak valid: ${type}`, en: `Invalid type: ${type}` }))
        return this as unknown as KObject<ConvertedValue<T, Type>>
    }
  }

  /**
   * Merges another object (plain or `KObject`) into this one, in place (the other object wins;
   * a `__proto__` key stays a plain key). `object` stays the same object, so references to it see the change.
   * Values are read with `get()` only; keys are not copied to properties. Used by the constructor,
   * which starts from an empty object, so the object passed to it is copied, not shared, and by `add`.
   *
   * @param otherObject - The object (or `KObject`) to copy the keys from; it is not changed.
   */
  _init(otherObject: Record<string, T> | KObject<T>) {
    if (otherObject instanceof KObject)
      otherObject = otherObject.object
    for (const key of Object.keys(otherObject)) {
      const value = (otherObject as Record<string, T>)[key] as T
      // a '__proto__' key stays a plain key (as with spread) instead of changing the prototype
      if (key === '__proto__')
        Object.defineProperty(this.object, key, { value, writable: true, enumerable: true, configurable: true })
      else
        this.object[key] = value
    }
  }

  /**
   * Adds new key-value pairs: `add({ b: 2, c: 3 })`, `add(otherKObject)` or `add('b', 2)`.
   * Throws when a key is already in the object (nothing is added then): use `set` to change a value.
   *
   * @param keys - One key, or an object / `KObject` of key-value pairs.
   * @param value - The value of the key. Only used when `keys` is a string.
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
 * Creates a `KObject` from a plain object (its keys are copied).
 *
 * @param object - The plain object to copy. Default: an empty object.
 *
 * @example
 * ```ts
 * initObject({ name: 'Jundi' }).get('name') // 'Jundi'
 * ```
 */
export function initObject<T>(object?: Record<string, never>): KObject<T>

export function initObject<O extends Record<string, unknown>>(object: O): KObjectOf<O>

export function initObject<T>(object?: Record<string, T>): KObject<T>

export function initObject<T>(object: Record<string, T> = {}): KObject<T> {
  return new KObject(object) as KObject<T>
}

/**
 * Checks whether all values are plain objects or `KObject`s (not arrays and not null).
 *
 * @param values - The values to check; all of them must be objects.
 */
export function isObject(...values: unknown[]): boolean {
  return values.every(value => value && ((value as { constructor: Function }).constructor.toString().startsWith('function Object()') || value instanceof KObject) && !isArray(value))
}

/**
 * Checks whether an object has no keys.
 *
 * @param object - The object to check.
 */
export function isEmpty<T>(object: Record<string, T>): boolean {
  return !(!!Object.keys(object).length)
}

/**
 * Parses a JSON string, an array of entries, or an array of objects into an object.
 *
 * @param param - A JSON string, `[key, value]` pairs, or an array of objects to merge (later ones win).
 */
export function parse<T>(param: Record<string, T>[] | Iterable<readonly [PropertyKey, T]> | string): Record<string, T> {
  if (typeof param === 'string')
    return JSON.parse(param)
  if (isAllArray(...param))
    return Object.fromEntries(param as Iterable<readonly [PropertyKey, T]>)
  return Object.assign({}, ...param)
}

/**
 * Converts a `KObject` (or an array of them, recursively) into its plain object (not a copy); other values are returned as they are.
 *
 * @param value - The `KObject` or array to convert, or any other value.
 */
export function toJSObject<T>(value: T): JSObject<T> {
  if (isArray(value)) return value.map(toJSObject) as JSObject<T>
  if (value instanceof KObject) return value.object as JSObject<T>
  return value as JSObject<T>
}
