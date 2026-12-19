import { getOptions, initArray, isAllArray, isArray, type KArray } from './Array.ts'
import { initString, KString } from './String.ts'
import { kArray, kObject } from './Type.ts'
import { log } from './Dynamic.ts'

type kObjectCallbackFunction<T, U> = (key: string, value: T) => U
type CustomKClass = typeof kObject | typeof kArray

/**
 * A wrapper around a plain object with array-like helpers (`map`, `filter`, `forEach`, ...)
 * and multi-key access. Keys are also exposed as properties. Create an instance with `initObject`.
 */
export class KObject<T> {
  [key: string]: any

  object: Record<string, T> = {}
  entriesVersion: KArray<Array<string | T>> | null = null
  keysVersion: KArray<string> = initArray()
  valuesVersion: KArray<T> = initArray()

  static fromEntries<T>(entries: Iterable<readonly [PropertyKey, any]>): KObject<any> {
    return new this(Object.fromEntries(entries))
  }

  static assign<T>(values: KArray<Record<string, T>>): KObject<T> {
    const result = {}
    values.iterate((data: Record<string, T>) => Object.assign(result, data))
    return new this(result)
  }

  constructor(object: Record<string, T>) {
    this.add(object)
  }

  get entries(): KArray<(string | T)[]> {
    if (!this.entriesVersion)
      this.entriesVersion = initArray(Object.entries(this.object)) as KArray<[string, T]>
    return this.entriesVersion
  }

  get keys(): KArray<string> {
    if (!this.keysVersion?.length)
      this.keysVersion = initArray(Object.keys(this.object))
    return this.keysVersion
  }

  get values(): KArray<T> {
    if (!this.valuesVersion.length)
      this.valuesVersion = initArray(Object.values(this.object))
    return this.valuesVersion
  }

  /**
   * Swaps `{ key: value }` into `{ value: key }`.
   */
  reverse(): KObject<string> {
    return this.reEntries((key: string, value: T) => [value, key]) as unknown as KObject<string>
  }

  reEntries<U>(callbackFunc: kObjectCallbackFunction<T, U>): KObject<U> {
    return KObject.fromEntries(this.map(callbackFunc) as [string, T][]) as KObject<U>
  }

  forEach<U>(func: kObjectCallbackFunction<T, U>) {
    this.entries.forEach(([key, value]) => func(key as string, value as T))
  }

  map<U>(func: kObjectCallbackFunction<T, U>): KArray<U> {
    return this.entries.map(([key, value]) => func(key as string, value as T))
  }

  filter(func: kObjectCallbackFunction<T, boolean>): KObject<any> {
    return KObject.fromEntries(this.entries.filter(([key, value]: any) => func(key, value)) as KArray<[string, T]>)
  }

  /**
   * Gets the value of one key, or an `KArray` of values for many keys.
   */
  get(...keys: string[] | [...string[], { isDeleteNull: boolean }] | [string[], { isDeleteNull: boolean }]): T | KArray<T> {
    const { isDeleteNull = false } = getOptions(keys),
      mLArrayKeys = initArray(keys as string[], { flatting: true }),
      process = (key: string) => this[key] as T
    if (mLArrayKeys.length > 1) {
      const result = mLArrayKeys.map(process) as unknown as KArray<T>
      return isDeleteNull
        ? result.deleteNull()
        : result
    }
    return process(mLArrayKeys[0]!)
  }

  getKeyByValue(...values: T[]): KArray<KString | undefined> | KString | undefined {
    const kArrayValues = initArray(values, { flatting: true }),
      result = kArrayValues.map(value => {
        let result: KString | string | undefined = this.reverse()[value as string]
        if (typeof result === 'string')
          result = initString(result)
        return result
      })
    return result.length > 1 ? result : result[0]
  }

  delete(...keys: string[]): this {
    initArray(keys, { flatting: true })
      .iterate((key: string) => {
        delete this.object[key]
        delete this[key]
      })
    return this.reset()
  }

  reset(): this {
    this.entriesVersion = null
    this.keysVersion = initArray()
    this.valuesVersion = initArray()
    return this
  }

  set(keys: string | string[] | Record<string, T> | KArray<string> | KObject<T>, values: T | T[] | KArray<T> | null = null): this {
    if (isObject(keys))
      initObject(keys as Record<string, T>).forEach((key, value) => this.object[key] = this[key] = value)
    else {
      const [keysWrapped, valuesWrapped] = [initArray(keys), initArray(values)]
      keysWrapped.iterate((data, no) => this.object[data as string] = this[data as string] = valuesWrapped[no] as T)
    }
    return this.reset()
  }

  convertValueAs(type: CustomKClass): KObject<any> {
    switch (type) {
      case kArray:
        return this.reEntries((key, value) => [key, initArray(value)])
      case kObject:
        return this.reEntries((key, value) => [key, initObject(value as Record<string, T>)])
      default:
        log(`Invalid type: ${type}`)
        return this
    }
  }

  add(otherObject: Record<string, T> | KObject<T>) {
    if (otherObject instanceof KObject)
      otherObject = otherObject.object
    this.object = otherObject
    this.reset()
    this.forEach((key, value) => {
      if (!(key in this))
        this[key] = value
    })
  }
}

/**
 * Creates an `KObject` from a plain object.
 *
 * @example
 * ```ts
 * initObject({ name: 'Jundi' }).get('name') // 'Jundi'
 * ```
 */
export function initObject<T>(object: Record<string, T> = {}): KObject<T> {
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