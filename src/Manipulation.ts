import { isArray } from "./Array.ts";
import { initObject, isObject, KObject } from "./Object.ts";
import { isString } from "./String.ts";

/**
 * Deeply trims strings: a plain string, an array of strings, or an object with string values.
 * Mixed arrays / objects are supported; only the strings are trimmed. The input is not mutated.
 * Objects (plain or `KObject`, nested ones included) are returned as a `KObject`, or as plain objects with
 * `useJsObject: true`.
 *
 * @param value - The value to trim. A value that is not a string, an array or an object is returned as it is.
 * @param options.useJsObject - `true`: objects are returned as plain objects. Default `false`: as `KObject`s.
 */
export function trim<T>(value: T, options: { useJsObject?: boolean } = {}): T {
  const { useJsObject = false } = options
  if (isArray(value)) return value.map(val => trim(val, options)) as T
  if (isObject(value)) {
    const result = initObject((value instanceof KObject ? value.object : value) as Record<string, unknown>).map((key: string, value: unknown) => [key, trim(value, options)])
    if (useJsObject) return result.object as T
    return result as T
  }
  return isString(value) ? value.trim() as T: value
}