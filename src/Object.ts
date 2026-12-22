import { localize } from './Language.ts'
import { getOptions, initKArray, isAllArray, isArray, type KArray } from './Array.ts'
import { initKString, KString } from './String.ts'
import { kArray, kObject } from './Type.ts'
import { log } from './Dynamic.ts'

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
const kObjectFields = ['object', 'entriesVersion', 'keysVersion', 'valuesVersion']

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

  /**
   * Gets the value of one key, or an `KArray` of values for many keys.
   */
  get(...keys: string[] | [...string[], { isDeleteNull: boolean }] | [string[], { isDeleteNull: boolean }]): T | KArray<T> {
    const { isDeleteNull = false } = getOptions(keys),
      mLArrayKeys = initKArray(keys as string[], { flatting: true }),
      process = (key: string) => this[key] as T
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
