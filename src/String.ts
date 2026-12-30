import { And, Or } from './Type.ts'
import { getOptions, initArray } from './Array.ts'
import { formatDate } from './Dynamic.ts'
import type { NormalizeMode } from './String.types.ts'
import type { Logic } from './Array.types.ts'

/** Mode for `KString.normalizeFromCamelCase`: capitalize the first letter. */
export const Capitalize = 'capitalize'
/** Mode for `KString.normalizeFromCamelCase`: lowercase. */
export const LowerCase = 'lowercase'
/** Mode for `KString.normalizeFromCamelCase`: uppercase. */
export const UpperCase = 'uppercase'


/**
 * A `String` subclass with helpers such as `toCamelCase`, `capitalize`, and multi-value `includes`. Create an instance with `initString`.
 */
export class KString<T extends string = string> extends String {
  readonly _literalType!: T

  /** Serializes as the primitive string in `JSON.stringify`. */
  toJSON(): string {
    return this.toString()
  }

  /** Converts the text to camelCase (lowercased; non-alphanumeric separators removed and the next character uppercased). */
  toCamelCase(): KString {
    return initString(
      this
        .toLowerCase()
        .replace(/[^a-zA-Z0-9]+(.)/g, (_, char) => char.toUpperCase())
        .replace(/^[A-Z]/, (char) => char.toLowerCase())
        .replace(/\W+/, '')
    )
  }

  /**
   * Splits camelCase text into words (a space before every uppercase letter), then applies `mode`:
   * `Capitalize` (default, only the first letter uppercase), `LowerCase` or `UpperCase`.
   * Returns `''` for an empty text in `Capitalize` mode.
   *
   * @param mode - `Capitalize` (default): only the first letter is upper case. `LowerCase`: everything lower case. `UpperCase`: everything upper case.
   */
  normalizeFromCamelCase(mode: typeof LowerCase | typeof UpperCase): KString

  normalizeFromCamelCase(mode?: NormalizeMode): KString | ''

  normalizeFromCamelCase(mode: NormalizeMode = Capitalize): KString | '' {
    const result = this.replace(/[A-Z]/g, ' $&')
    switch (mode) {
      case Capitalize:
        return initString(result).capitalize()
      case LowerCase:
        return initString(result.toLowerCase())
      case UpperCase:
        return initString(result.toUpperCase())
    }
  }

  /** Uppercases the first letter and lowercases the rest; `''` for an empty text. */
  capitalize(): KString | '' {
    return this.length ? initString(this[0]!.toUpperCase() + this.slice(1).toLowerCase()) : ''
  }

  /**
   * Checks whether the text includes the given values, using `And` (default) or `Or` logic.
   *
   * @param searchValues - The texts to look for; numbers are searched as text and nested arrays are flattened. The last one can be an options object.
   * @param options.logic - `And` (default): every text must be there. `Or`: at least one.
   * @param searchString - The text to look for (the form of `String.includes`).
   * @param position - Not a start position, unlike `String.includes`: it is searched as text too.
   */
  override includes(...searchValues: (string | number | (string | number)[])[] | [...(string | number | (string | number)[])[], { logic?: Logic }]): boolean

  // Only so the override stays compatible with String.prototype.includes: `position` is not used, a number is searched as text
  override includes(searchString: string, position?: number): boolean

  override includes(...searchValues: (string | number | (string | number)[] | { logic?: Logic } | undefined)[]): boolean {
    const { logic = And } = getOptions<{ logic?: Logic }>(searchValues),
      /** Checks one search value (a number is searched as text). */
      process = (searchValue: string | number) => super.includes(String(searchValue))
    const flattenSearchValues = searchValues.lazyFlat() as (string | number)[]
    return logic === And
      ? flattenSearchValues.every(process)
      : flattenSearchValues.some(process)
  }

  /**
   * Checks whether the text ends with the given values, using `And` (default) or `Or` logic.
   * `caseInsensitive` (default `false`) ignores letter case.
   *
   * @param searchValues - The endings to check; nested arrays are flattened. The last one can be an options object.
   * @param options.logic - `And` (default): the text must end with every one of them. `Or`: with at least one.
   * @param options.caseInsensitive - `true`: upper and lower case are the same. Default `false`: they differ.
   */
  endWith(...searchValues: string[] | [{ logic?: Logic, caseInsensitive?: boolean }]): boolean {
    const { logic = And, caseInsensitive = false } = getOptions<{ logic?: Logic, caseInsensitive?: boolean }>(searchValues),
      /** Checks one search value. */
      process = (searchValue: string) => caseInsensitive ? this.toLowerCase().endsWith(searchValue.toLowerCase()) : this.endsWith(searchValue)
    const flattenSearchValues = searchValues.lazyFlat() as string[]
    return logic === And
      ? flattenSearchValues.every(process)
      : flattenSearchValues.some(process)
  }

  /**
   * Pads the text with leading zeros up to `digitCount` characters (default 2).
   *
   * @param digitCount - The minimum number of characters. A longer text is not cut. Default `2`.
   */
  formatNumber(digitCount: number = 2): string {
    return this.padStart(digitCount, '0')
  }

  /**
   * Parses the text as a date and formats it (see `KDate.format`).
   *
   * @param format - The date pattern, e.g. `'dd MMMM yyyy'`.
   * @param timezone - The timezone of the result. Default `'Asia/Jakarta'`.
   */
  formatDate(format: string, timezone = 'Asia/Jakarta'): string {
    return formatDate(new Date(this.toString()), format, timezone)
  }
}

/**
 * Creates an `KString` from a string or any value.
 *
 * @param value - The string, or any value to convert to a string.
 */
export function initString<const T = string>(value: T): KString<T extends string ? T : string> {
  return new KString(value)
}

/**
 * Converts a value into a JSON string (with `JSON.stringify`).
 *
 * @param param - The value to convert.
 */
export function toString(param: unknown): string {
  return JSON.stringify(param)
}

/**
 * Checks whether a value is a primitive string or a `String` / `KString` object.
 *
 * @param value - The value to check.
 */
export function isString(value: unknown): value is string | String {
  return typeof value === 'string' || value instanceof String
}

/**
 * Pads a number with leading zeros up to `digitCount` digits (default 2).
 *
 * @param number - The number to pad.
 * @param digitCount - The minimum number of digits. A longer number is not cut. Default `2`.
 *
 * @example
 * ```ts
 * formatNumber(7) // '07'
 * ```
 */
export function formatNumber(number: number, digitCount: number = 2): string {
  return initString(number).formatNumber(digitCount)
}

/**
 * Joins words (or arrays of words) into a sentence separated by spaces.
 *
 * @param words - The words, or arrays of words.
 *
 * @example
 * ```ts
 * sentence('never', ['say', 'never']) // 'never say never'
 * ```
 */
export function sentence(...words: Array<string | string[]>): string {
  return initArray(words, { flatting: true }).join(' ')
}
