# j-kompact

[![JSR](https://jsr.io/badges/@jund-fauz/j-kompact)](https://jsr.io/@jund-fauz/j-kompact)
[![JSR Score](https://jsr.io/badges/@jund-fauz/j-kompact/score)](https://jsr.io/@jund-fauz/j-kompact/score)
[![License](https://img.shields.io/badge/license-MPL--2.0-blue)](LICENSE)
[![Google Apps Script](https://img.shields.io/badge/Google%20Apps%20Script-v3-4285F4?logo=googleappsscript&logoColor=white)](https://script.google.com/d/1Whe0lZlplCNBUSvow-9gF1BO3cnC3FaEu_8YSCFwW3fxo5yG5-WUALDW/edit)

English | [Bahasa Indonesia](README.id.md)

A utility library for manipulating data in JavaScript / TypeScript applications, with richer `Array`, `Object`, `String` and `Date` classes and small helpers for comparison, math, iteration and logging.

```bash
npx jsr add @jund-fauz/j-kompact    # npm
bunx jsr add @jund-fauz/j-kompact   # Bun
deno add jsr:@jund-fauz/j-kompact   # Deno
pnpm add jsr:@jund-fauz/j-kompact   # pnpm (10.9+)
yarn add jsr:@jund-fauz/j-kompact   # Yarn (4.9+)
```

Runs on Node.js, Bun, Deno and Google Apps Script (V8 runtime), also as a ready-to-use [Apps Script library](#google-apps-script). The package is ESM-only and published to [JSR](https://jsr.io/@jund-fauz/j-kompact) with its type declarations; the `j-kompact` package on npm (`1.0.x`) is no longer maintained.

## Why

Spreadsheet data is a list of rows, and the same small jobs keep coming back: take a column, drop the duplicates and the blanks, join the names into a sentence, move to the next month.

Before, with plain JavaScript:

```js
const rows = [['Ana', 'Bandung'], ['Budi', 'Jakarta'], ['Ana', 'Bandung'], ['', 'Bogor']]

const names = [...new Set(rows.map(row => row[0]))].filter(Boolean)
const text = names.length > 2
  ? `${names.slice(0, -1).join(', ')}, dan ${names.at(-1)}`
  : names.join(' dan ')                                    // 'Ana dan Budi'

const months = ['JANUARI', 'FEBRUARI', 'MARET', /* ... */ 'DESEMBER']
const date = new Date(2026, 6, 15)                         // month 6 is July
months[new Date(date.getFullYear(), date.getMonth() + 1, 1).getMonth()] // 'AGUSTUS'
```

After, with j-kompact:

```js
import { initArray, initDate } from '@jund-fauz/j-kompact'

initArray(rows).extract(1).unique().readableJoin()  // 'Ana dan Budi'
initDate(2026, 7, 15).nextMonth().longMonth         // 'AGUSTUS' (the month is one-based)
```

Indexes are one-based like a spreadsheet (`get(1)` is the first item, `extract(1)` the first column), and `log`, `wait` and `format` use `Logger`, `Utilities.sleep` and `Utilities.formatDate` in Apps Script and `console`, `Atomics.wait` and `dayjs` elsewhere.

- [Background](#background)
- [Versioning](#versioning)
- [KArray](#karray)
- [KObject](#kobject)
- [KString](#kstring)
- [KDate](#kdate)
- [Comparison](#comparison)
- [Math and operations](#math-and-operations)
- [Logic](#logic)
- [Iteration](#iteration)
- [Other helpers](#other-helpers)
- [Google Spreadsheet](#google-spreadsheet)
- [Constants](#constants)
- [Google Apps Script](#google-apps-script)
- [Reporting issues](#reporting-issues)
- [Development](#development)
- [AI-assisted development](#ai-assisted-development)

## Background

j-kompact was split out of `master-library`, an internal Google Apps Script utility library I maintain for spreadsheet automation. Much of its logic (array, object, string and date handling) never needed the Apps Script environment, so I extracted that part into a standalone package that runs natively in JavaScript. Spreadsheet work is one-based (row 1, column 1), so the helpers keep one-based indexing. The package still runs inside Apps Script, where logging, sleeping and date formatting go through `Logger` and `Utilities`, as well as in Node.js, Bun and Deno, which is why `log`, `wait` and `KDate.format` detect the environment.

Design decisions:

- **One codebase, four runtimes.** Node.js, Bun, Deno and Google Apps Script, with a dedicated [Apps Script build](#google-apps-script).
- **Typed and ESM-only.** Written in TypeScript and published to [JSR](https://jsr.io/@jund-fauz/j-kompact) with type declarations.
- **Extend, don't replace.** `KArray` extends the native `Array`, so existing array code keeps working.

Scope: this package contains generic tooling only. It holds no business rules, data or credentials from any project that uses it.

Timeline (from the git history): repository created on 2026-07-02, `0.3.3` released on JSR on 2026-11-11. See [CHANGELOG.md](CHANGELOG.md) for every release.

## Versioning

This package follows [Semantic Versioning](https://semver.org). It is still in `0.x`, where a minor release (`0.x.0`) may contain breaking changes and a patch release (`0.x.y`) only fixes; the breaking changes are listed in the [CHANGELOG](CHANGELOG.md).

Functions marked `@experimental` (for now [`match()`](#logic)) are not covered by this promise and may change in any release.

## KArray

`initArray()` creates a `KArray`, which extends the native `Array`, so every native method still works:

```ts
import { initArray, KArray, Descending } from '@jund-fauz/j-kompact'

const list = initArray([3, 1, [2, [4]]], { flatting: true }) // KArray [3, 1, 2, 4]

list.get(1)              // 3            (one-based)
list.get(-1)             // 4
list.get(1, 2)           // KArray [3, 1]
list.position(2)         // 3            (one-based indexOf, 0 if not found)
list.slice(2, 3)         // KArray [1, 2] (one-based start)
list.sort(Descending)    // KArray [4, 3, 2, 1]
list.sum()               // 10
list.minMax()            // [1, 4]

initArray(['a', 'b', 'c']).readableJoin()                // 'a, b, dan c'
initArray(['a', 'b', 'c']).readableJoin({ and: 'and' })  // 'a, b, and c'
initArray([1, 1, 2, null]).unique()                      // KArray [1, 2]
initArray([1, 2, 3, 4]).change(n => n % 2 === 0)         // in-place: [2, 4]
initArray([1, 2, 3, 4]).delete(2, [4])                   // in-place: [1, 3]
initArray([1]).flatPush([2, [3]], 4)                     // in-place: [1, 2, 3, 4]
initArray([1]).add(2, 3)                                 // new KArray: [1, 2, 3]
initArray(['0.1', '0.2']).sum()                          // 0.3

const numbers = initArray([1, 2, 3, 4, 5])
numbers.sliceAfter(2)        // KArray [3, 4, 5]
numbers.sliceBefore(4)       // KArray [1, 2, 3]
numbers.sliceByValue(1, 5)   // KArray [2, 3, 4]

// 2D arrays, e.g. the values of a sheet
const rows = initArray([[1, 'a'], [2, 'b']])
rows.extract(1)    // KArray [1, 2]   (first column)
rows.toParam()     // [[1, 2], ['a', 'b']] (transpose)
rows.toObject()    // KObject { 1: 'a', 2: 'b' }

initArray(['x', 'a', 'a', 'y', 'a']).search('a') // [[1, 2], [4, 4]] (zero-based ranges)
```

`initArray(array = [], options = {})` wraps a value that is not an array yet. A string is split by `', '`: `initArray('a, b')` → `['a', 'b']`. The options:

| Option | Default | Result |
|---|---|---|
| `flatting` | `false` | Nested arrays are flattened (`lazyFlat()`) |
| `deleteNull` | `false` | Falsy values are removed (`deleteNull()`) |
| `unique` | `false` | Duplicates and falsy values are removed (`unique()`) |
| `notSplitString` | `false` | A string is kept as one item: `initArray('a, b', { notSplitString: true })` → `['a, b']` |
| `withLog` | `false` | `search()` and `slice()` log their debug messages |

| Method | Result |
|---|---|
| `get(...at)` | The item at a one-based index (negative from the end), or a `KArray` of items for several indexes; `undefined` for `0`. With `{ defaultIndex: true }` last, the indexes are zero-based |
| `position(value)` | One-based `indexOf()`, `0` if not found |
| `findIndexInOrder(valueOrFunction, order = 1)` | Zero-based index of the `order`-th match of a value or a callback: `initArray(['a', 'b', 'a']).findIndexInOrder('a', 2)` → `2` |
| `slice(start, end = null)` | `slice()` with a one-based `start`; throws for `0` |
| `sliceAfter(value)` / `sliceBefore(value)` | The items after / before the value |
| `sliceByValue(fromAfter, untilBefore)` | The items between the two values |
| `readableJoin({ and = 'dan' / 'and', separator = ', ' })` | `'a, b, dan c'`, `'a dan b'` |
| `flatPush(...values)` | Pushes the values in batches, flattened, and returns the array itself. With `{ many: true }` last, every argument is a list pushed one level deep: `flatPush([2, [3]], [4], { many: true })` → `[1, 2, [3], 4]` |
| `addAfter(at, ...data)` | Inserts the values after the zero-based index, in place: `initArray([1, 4]).addAfter(1, 2, 3)` → `[1, 2, 3, 4]` |
| `add(...data)` | `push()` on a copy, the array itself is not changed |
| `clone()` | A copy as a new `KArray` |
| `change(predicate)` | `filter()` in place, returning the array itself |
| `delete(...values)` | Removes the values in place, also inside nested arrays |
| `deleteNull()` | Removes the falsy values in place |
| `unique()` | Removes the duplicates and the falsy values in place, after flattening |
| `lazyFlat()` | Flattens every level in place |
| `getValueWhere(key, value)` | The first object whose `key` is the value |
| `getValuesExcept(key, value)` | Removes the objects whose `key` is the value, in place |
| `search(search, { plus = 0 })` | Zero-based `[first, last]` ranges of consecutive items equal to one of the values, or passing a callback; strings are trimmed first. `plus` is added to every index |
| `extract(...at)` | The column(s) of a 2D array by one-based index: one column as a `KArray`, several as a `KArray` of columns. Options `{ useWrap, isZeroBasedIndex }` |
| `toParam()` | Rows and columns swapped (transpose) |
| `toObject()` | A `KObject` of `[key, value]` pairs, or of a list of objects merged |
| `mapToObject(callback)` | `map()` then `toObject()`: `initArray(['a', 'b']).mapToObject((v, i) => [v, i])` → `{ a: 0, b: 1 }` |
| `mapCast(callback)` | `map()` with the nested arrays passed as `KArray` |
| `castToString()` | Every item as a string |
| `wrap(dimension = 1)` / `wrapInside(dimension = 1)` | The array / every item wrapped in arrays: `[[1, 2]]` / `[[1], [2]]` |
| `sort(orderBy = Ascending)` | `Ascending`, `Descending` or a compare function; numbers by value, strings with `localeCompare()` |
| `sum()` | The total; numeric strings are summed without floating point errors |
| `subtract({ positive = true })` | The first item minus the rest, absolute unless `positive: false` |
| `max()` / `min()` / `minMax()` | The largest / smallest / `[smallest, largest]` |
| `isTypeOf(type, { logic = And })` | Whether every (`And`) or one (`Or`) item has the `typeof` |
| `iterate(callback)` | `forEach()` that stops when the callback returns [`Break`](#iteration) |
| `batch(length, callback, from = 0)` | Calls the callback every `batchSize` (`50000`) items |
| `log(what = null)` | Logs the array, or the item at a zero-based index |
| `KArray.repeat(valueOrFunction, count = 1)` | A `KArray` of the value, or of the results of `(_, index) => …`, `count` times |
| `KArray.from(...)` / `KArray.init(array, options)` | `Array.from()` as a `KArray` / `initArray()` |

`filter()`, `map()` and `push()` behave like the native methods (since `0.2.0`); use `change()` and `flatPush()` for the in-place versions.

Importing the package also adds three methods to `Array.prototype`: `asKArray()` (the array as a `KArray`), `lazyFlat()` and `delete()` (like the `KArray` methods). In TypeScript code, prefer `initArray(array)`, which is fully typed.

### Array helpers

| Function | Result |
|---|---|
| `repeat(valueOrFunction, count = 1)` | A plain array of the value, or of the results of `(_, index) => …`: `repeat('-', 3)` → `['-', '-', '-']` |
| `unique(...arrays)` | The values without duplicates and falsy values, flattened: `unique([1, 2], [2, 3])` → `[1, 2, 3]` |
| `merge(...arrays)` | The arrays merged one level deep: `merge([1], [2, 3])` → `[1, 2, 3]` |
| `flat(array)` | Every level flattened: `flat([1, [2, [3]]])` → `[1, 2, 3]` |
| `wrap(value, dimension = 1)` | The value wrapped in `dimension` arrays: `wrap(1, 2)` → `[[1]]` |
| `lazyWrap(value)` | The value wrapped only when it is not iterable; a string is always wrapped: `lazyWrap('ab')` → `['ab']`, `lazyWrap([1])` → `[1]` |
| `isArray(value)` / `isAllArray(...values)` | `Array.isArray()` / whether every value is an array |
| `isIterable(value)` | Whether the value has `Symbol.iterator` |
| `getOptions(array)` | Takes the options object from the end of the array and returns it, or `{}` |

## KObject

`initObject()` creates a `KObject`. The plain object is in `object`, and every key is also a property:

```ts
import { initObject, toJSObject, parse, isObject, isEmpty } from '@jund-fauz/j-kompact'

const user = initObject({ name: 'Jundi', city: 'Bandung' })

user.name                       // 'Jundi'
user.get('name', 'city')        // KArray ['Jundi', 'Bandung']
user.keys                       // KArray ['name', 'city']
user.getKeyByValue('Bandung')   // KString 'city'
user.reverse()                  // KObject { Jundi: 'name', Bandung: 'city' }
user.filter((key, value) => key === 'city') // KObject { city: 'Bandung' }
user.set('age', 25).delete('city')
user.object                     // { name: 'Jundi', age: 25 }

toJSObject(user)                // plain object
parse([['a', 1], ['b', 2]])     // { a: 1, b: 2 }
parse('{"a":1}')                // { a: 1 }
isObject({}), isEmpty({})       // true, true
```

| Method | Result |
|---|---|
| `get(...keys)` | The value of one key, or a `KArray` of values for several keys. With `{ isDeleteNull: true }` last, the falsy values are removed |
| `getKeyByValue(...values)` | The key of a value as a `KString`, or a `KArray` of keys for several values |
| `set(keys, values = null)` | Sets a key, a list of keys with a list of values (`set(['a', 'b'], [1, 2])`) or an object (`set({ b: 2 })`), and returns the `KObject` |
| `delete(...keys)` | Removes the keys and returns the `KObject` |
| `_init(otherObject)` | Merges the other object (plain or `KObject`) into `object`: `{ ...object, ...otherObject }` |
| `keys` / `values` / `entries` | `Object.keys()` / `values()` / `entries()` as a `KArray`, read as a property (`object.keys`) or called (`object.keys()`). The property form is a callable wrapper: `instanceof KArray` is `true`, but compare `object.keys()` (a real array) in deep-equality checks |
| `forEach((key, value) => …)` | Calls the callback for every entry |
| `map((key, value) => …)` | A `KArray` of the results |
| `filter((key, value) => …)` | A new `KObject` of the entries that pass |
| `reEntries((key, value) => [newKey, newValue])` | A new `KObject` of the returned entries |
| `reverse()` | A new `KObject` with keys and values swapped |
| `convertValueAs(type)` | A new `KObject` with every value as a `KArray` (`kArray`) or a `KObject` (`kObject`) |
| `reset()` | Clears the cached `keys`, `values` and `entries` |
| `KObject.fromEntries(entries)` / `KObject.assign(objects)` | A `KObject` of entries / of a `KArray` of objects merged |

| Function | Result |
|---|---|
| `initObject(object = {})` | A new `KObject` |
| `isObject(...values)` | Whether every value is a plain object or a `KObject`, not an array or `null` |
| `isEmpty(object)` | Whether the object has no key |
| `parse(value)` | An object from a JSON string, a list of entries or a list of objects |
| `toJSObject(value)` | A `KObject`, or a list of them, as plain objects |

## KString

`initString()` creates a `KString`, which extends `String`:

```ts
import { initString, formatNumber, sentence, toString, Or } from '@jund-fauz/j-kompact'

initString('nama lengkap').toCamelCase()              // 'namaLengkap'
initString('namaLengkap').normalizeFromCamelCase()    // 'Nama lengkap'
initString('hELLO').capitalize()                      // 'Hello'
initString('report.XLSX').endWith('.xlsx', { caseInsensitive: true }) // true
initString('never say never').includes('say', 'xyz', { logic: Or })   // true
initString('2026-07-01').formatDate('dd MMMM yyyy')   // '01 July 2026'
formatNumber(7)                                       // '07'
sentence('nama', ['lengkap', 'user'])                 // 'nama lengkap user'
toString({ a: 1 })                                    // '{"a":1}'
```

| Method | Result |
|---|---|
| `toCamelCase()` | `'nama lengkap'` → `'namaLengkap'` |
| `normalizeFromCamelCase(mode = Capitalize)` | `'namaLengkap'` → `'Nama lengkap'`; `LowerCase` → `'nama lengkap'`, `UpperCase` → `'NAMA LENGKAP'` |
| `capitalize()` | The first letter upper case, the rest lower case |
| `includes(...values)` | Whether the text includes every value (`And`, default) or one of them (`{ logic: Or }` last) |
| `endWith(...values)` | `endsWith()` for several values, with `{ logic, caseInsensitive }` last |
| `formatNumber(digitCount = 2)` | The text padded with zeros: `initString('7').formatNumber(3)` → `'007'` |
| `formatDate(format, timezone = 'Asia/Jakarta')` | The text read as a date and formatted like [`KDate.format()`](#kdate) |

| Function | Result |
|---|---|
| `initString(value)` | A new `KString` |
| `isString(value)` | Whether the value is a string, a `String` or a `KString` |
| `toString(param)` | `JSON.stringify(param)` |
| `formatNumber(number, digitCount = 2)` | The number padded with zeros: `formatNumber(7)` → `'07'` |
| `sentence(...words)` | The words, or arrays of words, joined with a space |

## KDate

`initDate()` creates a `KDate`, which extends `Date`. The month is **one-based** and can be a name:

```ts
import { initDate, isDate, shortMonths, longMonths } from '@jund-fauz/j-kompact'

const date = initDate({ year: 2026, month: 'JULI', date: 1 }) // also 'JUL' or 7
initDate(2026, 7, 1)      // 1 July 2026
initDate(2026, 'JUL', 1)  // 1 July 2026

date.month       // 7
date.longMonth   // 'JULI'
date.shortMonth  // 'JUL'
date.lastDate    // 31
date.nextMonth() // new KDate, 1 August 2026

date.setDate(20).setMonth('SEPTEMBER').setHours(8, 30) // chainable
date.format('dd MMMM yyyy HH:mm')                      // timezone defaults to 'Asia/Jakarta'
date.format('yyyy-MM-dd', 'UTC')

initDate(2026, 10, 1).diffMonthWith(initDate(2026, 7, 1)) // -3
shortMonths.get(1)           // 'JAN'
longMonths.position('JULI')  // 7
isDate('1 Jul 2026')         // true
```

`initDate(...value)` takes the arguments of `new Date(...)` with a one-based month, a `Date` / `KDate`, a date string, or a `{ year, month, date }` object whose missing parts are filled from today. Without an argument it is now.

| Member | Result |
|---|---|
| `year` / `month` / `date` | Get or set the year, the one-based month (a number or a name like `'AGS'` / `'AGUSTUS'`) and the day of the month |
| `hours` / `minutes` / `seconds` / `miliseconds` | The time parts |
| `lastDate` | The last day of the month |
| `shortMonth` / `longMonth` | The month name as a `KString`: `'JUL'` / `'JULI'` |
| `setDate(date)` / `setMonth(month)` / `setHours(hours, min, sec, ms)` | The native setters, returning the `KDate` so they can be chained; `setMonth()` is one-based and takes a name |
| `lastMonth()` / `nextMonth()` | A new `KDate` on the 1st of the previous / next month |
| `format(format, timezone = 'Asia/Jakarta')` | `Utilities.formatDate()` in Apps Script, `dayjs` elsewhere |
| `diffMonthWith(another)` | The full months from this date to another one |
| `createDatesUntil(until, type = Monthly)` | A `KArray` of a `KDate` for the 1st of every month until `until`, inclusive. Sets this date to the 1st of its month |

| Function | Result |
|---|---|
| `initDate(...value)` | A new `KDate` |
| `isDate(value)` | Whether a string or a `Date` is a valid date with a year from 1999 to 2099 |
| `shortMonths` / `longMonths` | `KArray` of the month names of the current language (see [Language](#language)): `'JAN'` … `'DES'` / `'JANUARI'` … `'DESEMBER'` by default |

## Language

The texts of j-kompact (month names, the conjunction of `readableJoin`, error messages and logs) are in Indonesian by default. Supported languages: `'id'` and `'en'`.

```ts
import { setLanguage, getLanguage, localize, shortMonths, initArray } from '@jund-fauz/j-kompact'

setLanguage('en')
shortMonths.get(5)                              // 'MAY'
initArray(['a', 'b', 'c']).readableJoin()       // 'a, b, and c'
localize({ id: 'Selesai', en: 'Done' })         // 'Done'
setLanguage('auto')                             // the language of the user, or 'id'
```

| Function | Result |
|---|---|
| `setLanguage(language)` | Sets `'id'` or `'en'`; `'auto'` takes the language of the user's locale (`Session.getActiveUserLocale()` in Apps Script, `Intl` elsewhere), or `'id'` when it is empty or not supported. Returns the language used. Throws for another language |
| `getLanguage()` | The current language (`'id'` by default) |
| `localize({ id, en })` | The value of the current language |
| `languages` | `['id', 'en']` |
| `monthNames` | The short and long month names of every language |

- `shortMonths` / `longMonths` keep the same arrays: their content changes, so every reference to them sees the new names.
- Month names of every language are read (`initDate(2026, 'AUG', 1)` works in Indonesian too). The current language is tried first.
- In Google Apps Script the language goes back to `'id'` at every execution: call `setLanguage` at the start of it.
- Keep `'id'` when month names are used as names of sheets or files: with `'auto'` a user with another locale gets other names.

## Comparison

The functions that compare several values take `{ logic: Or }` as the last argument to pass when one value matches; `And` (every value) is the default:

```ts
import { isSame, sameWith, notSameWith, between, lowerThan, isTypeOf, containOneOf, isTruthy, isFalsy, Or } from '@jund-fauz/j-kompact'

isSame(1, 1, 1)                        // true
sameWith('a', 'a', 'b', { logic: Or }) // true
sameWith([1, 2], [2, 1])               // true
notSameWith('a', 'b', 'c')             // true
between(1, 2, 3)                       // true  (1 < 2 < 3)
between(1, 3, 3, '<<=')                // true  (1 < 3 <= 3)
lowerThan(1, 2, 3)                     // true
isTypeOf('string', 'a', 1, { logic: Or }) // true
containOneOf('Laporan Juli', 'juli', 'agustus') // true
isTruthy(1, 'a', true)                 // true
isFalsy(0, '', null)                   // true
```

| Function | Result |
|---|---|
| `isSame(...values)` | Whether every value is `===` |
| `sameWith(value, ...others)` | Whether the value equals the others: objects key by key, arrays by their sorted values. The last argument is read as options only when it has `logic` or `withLog` |
| `notSameWith(value, ...others)` | Whether the value differs from every other value |
| `between(start, value, until, compare = '<')` | Whether the value (or every value of an array) is between `start` and `until`: `'<'`, `'<='`, `'<=<'` or `'<<='` |
| `lowerThan(value, ...others)` | Whether the value is lower than the others |
| `isTypeOf(type, ...values)` | Whether the values have the `typeof` |
| `containOneOf(value, ...others)` | Whether the value contains, or equals, one of the others; strings are compared case-insensitively unless `{ caseSensitive: true }` last |
| `isTruthy(...values)` / `isFalsy(...values)` | Whether the values are truthy / falsy |

## Math and operations

```ts
import { roundup, rounddown, sum, subtract, max, range } from '@jund-fauz/j-kompact'

roundup(1.2)                          // 2
rounddown(1.8)                        // 1
sum(1, '2', [3])                      // 6
subtract(10, 3, [2])                  // 5
subtract(3, 10)                       // 7
subtract(3, 10, { positive: false })  // -7
max(1, [5, 3])                        // 5
range(1, 5)                           // [1, 2, 3, 4, 5]
```

| Function | Result |
|---|---|
| `roundup(number)` / `rounddown(number)` | `Math.ceil()` / `Math.floor()` |
| `sum(...values)` | The total of numbers and numeric strings, nested arrays flattened; strings are summed without floating point errors (`sum('0.1', '0.2')` → `0.3`) |
| `subtract(...values)` | The first value minus the rest, nested arrays flattened; absolute unless `{ positive: false }` last |
| `max(...values)` | The largest number, nested arrays flattened |
| `range(from, until)` | The numbers from `from` to `until`, inclusive; throws when `until` is lower |

## Logic

| Function | Result |
|---|---|
| `match(what, keyAndValue)` | The value of the key `what`, like a `switch` written as an object: `match('b', { a: 1, b: 2 })` → `2`. `@experimental` |

## Iteration

```ts
import { iterate, retry, Break, log } from '@jund-fauz/j-kompact'

iterate(i => i * 2, { from: 1, until: 3 })        // [2, 4, 6]
iterate(i => (i === 3 ? Break : i), { until: 5 }) // [1, 2]
iterate(i => { sheet.appendRow([i]) }, { until: 3 }) // undefined, appends rows 1, 2, 3

const data = retry(() => fetchSomething(), {
  attempts: 3,
  waitingInSec: 2,
  withReturnValue: true,
  fallback: []
})
```

`iterate(callback, options)` is a `for` loop that calls the callback with the number. Returning `Break` stops it:

| Option | Default | Result |
|---|---|---|
| `from` | `1` | The first number |
| `until` | `1` | The last number |
| `untilBefore` | `false` | Stops before `until` |
| `addition` | `1` | The step |
| `withReturnValue` | – | Returns the list of results. When it is not set, it is decided by the **first** call: the results are collected if it returns something other than `undefined` |

`retry(func, options)` calls the function again when it throws, logging every failure:

| Option | Default | Result |
|---|---|---|
| `attempts` | `3` | The number of calls |
| `waitingInSec` | `2` | Waits `attempt * waitingInSec` seconds between the calls |
| `withReturnValue` | `false` | Returns what the function returns |
| `fallback` | `null` | A value, or a function that is called, after the last failure. With `withReturnValue: true` it is returned; otherwise the last error is thrown again |

## Other helpers

```ts
import { trim, reverseBoolean, ifTrue, log, wait, templateLogError } from '@jund-fauz/j-kompact'

trim({ name: ' Jundi ', tags: [' a '] }, { useJsObject: true }) // { name: 'Jundi', tags: ['a'] }
reverseBoolean('TRUE')   // 'FALSE'
ifTrue(false, 'shown')   // ''

try {
  doWork()
} catch (e) {
  templateLogError(e as Error, 'doWork', { prefixMessage: 'Sync failed', withThrow: false })
}
```

| Function | Result |
|---|---|
| `trim(value, { useJsObject = false })` | Trims every string of a string, an array or an object, nested ones included. With `useJsObject: true` an object comes back as a plain object |
| `reverseBoolean(value)` | `!value` for a boolean, `'TRUE'` ↔ `'FALSE'` for a string; throws for another string |
| `ifTrue(condition, value)` | The value, or `''` if the condition is not `true` |
| `log(...args)` | `Logger.log()` in Apps Script, `console.log()` elsewhere |
| `wait(seconds)` | Blocks for the seconds: `Utilities.sleep()` in Apps Script, `Atomics.wait()` elsewhere |
| `formatDate(date, format, timezone = 'Asia/Jakarta')` | A `Date` formatted with `Utilities.formatDate()` in Apps Script, `dayjs` elsewhere |
| `templateLogError(e, functionName = '', { withThrow = true, prefixMessage = '' })` | Logs the prefix, the function name, the message and the stack, then throws the error again unless `withThrow: false` |

## Google Spreadsheet

| Function | Result |
|---|---|
| `toKDate(value)` | A `KDate` (UTC) from a date serial number of a spreadsheet: `toKDate(46204)` → 2026-07-01 |
| `isYear(value)` | Whether the value is a year from 1999 to 2099: `isYear('2026')` → `true` |

## Constants

| Constant | Value | Used by |
|---|---|---|
| `And` / `Or` | `'&&'` / `'\|\|'` | The `logic` option of the comparisons |
| `Ascending` / `Descending` | `'ASC'` / `'DESC'` | `KArray.sort()` |
| `Capitalize` / `LowerCase` / `UpperCase` | `'capitalize'` / `'lowercase'` / `'uppercase'` | `KString.normalizeFromCamelCase()` |
| `Break` | `'BREAK'` | Returned from an [`iterate()`](#iteration) callback to stop it |
| `Monthly` | `'MONTHLY'` | `KDate.createDatesUntil()` |
| `kArray` / `kObject` | `'KArray'` / `'KObject'` | `KObject.convertValueAs()` |
| `array` / `object` | `'ARRAY'` / `'OBJECT'` | A storage type |

## Google Apps Script

Apps Script has no module system, so `import` does not work there. There are two ways to use j-kompact in Apps Script.

### As a library

The built files are kept in an Apps Script project: [j-kompact on Apps Script](https://script.google.com/d/1Whe0lZlplCNBUSvow-9gF1BO3cnC3FaEu_8YSCFwW3fxo5yG5-WUALDW/edit). A GitHub Action (`.github/workflows/push-gas.yml`) pushes the `main` branch there and creates a new version each time.

1. In your Apps Script project, click `+` next to **Libraries** in the editor.
2. Paste the script ID:

   ```
   1Whe0lZlplCNBUSvow-9gF1BO3cnC3FaEu_8YSCFwW3fxo5yG5-WUALDW
   ```

3. Click **Look up**, choose a version and set an identifier, e.g. `K`.

```js
function main() {
  const values = SpreadsheetApp.getActiveSheet().getDataRange().getValues()
  const names = K.initArray(values).extract(1)  // first column
  K.log(names.readableJoin())
  K.log(K.initDate().format('dd MMMM yyyy'))    // uses Utilities.formatDate
}
```

A library only exposes its top-level functions and `var`s, not its classes: use the `init*` functions (`K.initArray(...)`), not `KArray`, `KObject`, `KString` or `KDate` (`K.KArray.init(...)` does not work).

### Copying the files

```bash
git clone https://github.com/jund-fauz/j-kompact.git
cd j-kompact
bun install
bun run build:gas   # creates dist/gas/*.js (Array.js, Date.js, String.js, ...)
```

The build uses no bundler: one `.js` file per source file, without the `import` / `export` lines, with the TypeScript types written as JSDoc (`@param`, `@return`), class fields compiled to ES2020, and the code formatted without semicolons, with 2 spaces and single quotes.

Copy `dist/gas/*.js` into your [clasp](https://github.com/google/clasp) project and run `clasp push`, or create one script file per built file (e.g. `Array.gs`) in the online editor and paste its content. Every function, constant and class becomes a global of the project: `initArray(values).extract(1)`. Rebuild and replace the files whenever you update j-kompact.

### Notes

- The project must use the **V8 runtime** (`"runtimeVersion": "V8"` in `appsscript.json`, the default for new projects).
- `log`, `wait`, `KDate.format` and `KString.formatDate` use `Logger.log`, `Utilities.sleep` and `Utilities.formatDate`.
- `Array.js` must be loaded before `Date.js`, which builds its month lists with `initArray` while it loads. The alphabetical order that clasp uses works.

## Reporting issues

Found a bug, have an idea, or spotted a mistake in the docs? [Open an issue](https://github.com/jund-fauz/j-kompact/issues/new/choose) and pick the matching form: **Bug report**, **Feature request** or **Documentation**.

Before opening one:

1. Search the [existing issues](https://github.com/jund-fauz/j-kompact/issues?q=is%3Aissue) to avoid duplicates.
2. Check that the problem still happens with the [latest version on JSR](https://jsr.io/@jund-fauz/j-kompact).
3. For a bug, include the smallest code snippet that reproduces it, the runtime (Node.js, Bun, Deno or Google Apps Script) and the full error message.

Issues can be written in English or Bahasa Indonesia.

## Development

This section is for working on j-kompact itself.

```bash
git clone https://github.com/jund-fauz/j-kompact.git
cd j-kompact
bun install
bun run test       # the test suite (Vitest)
bun run typecheck  # the types of src/ and tests/
bun run coverage   # test coverage (V8, needs Node.js)
bun run build:gas  # the Apps Script files in dist/gas
```

JSR publishes the TypeScript source in `src/` directly, so there is no build step for JSR.

| GitHub Action | Runs |
|---|---|
| `publish.yml` | Publishes to JSR when a `v*` tag is pushed |
| `push-gas.yml` | On a push to `main` that changes the source: the checks, `build:gas`, `clasp push` to the [Apps Script project](https://script.google.com/d/1Whe0lZlplCNBUSvow-9gF1BO3cnC3FaEu_8YSCFwW3fxo5yG5-WUALDW/edit), then a new version. Needs the `GAS_SCRIPT_ID` and `CLASPRC_JSON` (a `.clasprc.json` from `clasp login`) secrets |

## AI-assisted development

This package is developed with AI assistance (for tests, documentation and some bug fixes). All changes are reviewed and maintained by the author, and the package is released under the [MPL-2.0](LICENSE) license.
