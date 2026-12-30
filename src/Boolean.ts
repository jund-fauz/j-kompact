import { localize } from './LanguageBase.ts'
import type { StringBoolean } from './Boolean.types.ts'

const stringBoolean: StringBoolean[] = ['TRUE', 'FALSE'],
  reservedBoolean: StringBoolean[] = ['FALSE', 'TRUE']

/**
 * Negates a primitive boolean or a string boolean.
 * Example: 'TRUE' -> 'FALSE'
 */
export function reverseBoolean(value: boolean): boolean

export function reverseBoolean(value: StringBoolean): StringBoolean

export function reverseBoolean(value: StringBoolean | boolean): StringBoolean | boolean

export function reverseBoolean(value: StringBoolean | boolean): StringBoolean | boolean | undefined {
  switch (typeof value) {
    case 'boolean':
      return !value
    case 'string':
      if (!stringBoolean.includes(value))
        throw Error(localize({ id: 'Value tidak valid.', en: `Invalid boolean string: ${value}. Expected 'TRUE' or 'FALSE'` }))
      return reservedBoolean[stringBoolean.indexOf(value)]
  }
}

/**
 * Returns `value` if `condition` is `true`, otherwise an empty string.
 */
export function ifTrue<T>(condition: boolean, value: T): T | '' {
  return condition ? value : ''
}