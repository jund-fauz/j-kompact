# j-kompact

[![JSR](https://jsr.io/badges/@jund-fauz/j-kompact)](https://jsr.io/@jund-fauz/j-kompact)
[![JSR Score](https://jsr.io/badges/@jund-fauz/j-kompact/score)](https://jsr.io/@jund-fauz/j-kompact/score)
[![License](https://img.shields.io/badge/license-MPL--2.0-blue)](LICENSE)
[![Google Apps Script](https://img.shields.io/badge/Google%20Apps%20Script-v25-4285F4?logo=googleappsscript&logoColor=white)](https://script.google.com/d/1Whe0lZlplCNBUSvow-9gF1BO3cnC3FaEu_8YSCFwW3fxo5yG5-WUALDW/edit)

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

j-kompact was split out of an internal Google Apps Script utility library I maintain for spreadsheet automation. Much of its logic (array, object, string and date handling) never needed the Apps Script environment, so I extracted that part into a standalone package that runs natively in JavaScript. Spreadsheet work is one-based (row 1, column 1), so the helpers keep one-based indexing. The package still runs inside Apps Script, where logging, sleeping and date formatting go through `Logger` and `Utilities`, as well as in Node.js, Bun and Deno, which is why `log`, `wait` and `KDate.format` detect the environment.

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
list.cut(2, 3)           // KArray [1, 2] (one-based start and end)
list.slice(2, 3)         // KArray [2]    (the native, zero-based slice)
list.sort(Descending)    // KArray [4, 3, 2, 1]
list.sum()               // 10
list.minMax()            // [1, 4]

initArray(['a', 'b', 'c']).readableJoin()                // 'a, b, dan c'
initArray(['a', 'b', 'c']).readableJoin({ and: 'and' })  // 'a, b, and c'
initArray([1, 1, 2, null]).unique()                      // KArray [1, 2]
initArray([1, 2, 3, 4]).change(n => n % 2 === 0)         // in place: [2, 4]
initArray([1, 2, 3, 4]).delete(2, [4])                   // in place: [1, 3]
initArray([1]).flatPush([2, [3]], 4)                     // in place: [1, 2, 3, 4]
initArray([1]).add(2, 3)                                 // new KArray: [1, 2, 3]
initArray(['0.1', '0.2']).sum()                          // 0.3

const numbers = initArray([1, 2, 3, 4, 5])
numbers.cutAfter(2)        // KArray [3, 4, 5]
numbers.cutBefore(4)       // KArray [1, 2, 3]
numbers.cutBetween(1, 5)   // KArray [2, 3, 4]

// 2D arrays, e.g. the values of a sheet
const rows = initArray([[1, 'a'], [2, 'b']])
rows.extract(1)    // KArray [1, 2]   (first column)
rows.toParam()     // [[1, 2], ['a', 'b']] (transpose)
rows.toObject()    // KObject { 1: 'a', 2: 'b' }

initArray(['x', 'a', 'a', 'y', 'a']).search('a') // [[1, 2], [4, 4]] (zero-based ranges)
```

A method or function that takes options reads them from an object passed as the **last** argument (`get(1, 2, { defaultIndex: true })`). A plain object in the last position is always taken as the options.

### Creating: `initArray(array = [], options = {})`

| Input | Result |
|---|---|
| An array, a `Set`, a `Map` or another iterable | A `KArray` of its items (a one-level copy) |
| A string | Split by `', '` (comma **and** space): `initArray('a, b,c')` → `['a', 'b,c']`. With `notSplitString: true` the string is one item |
| `undefined` / no argument | An empty `KArray` |
| Any other value (`5`, `null`, an object) | A `KArray` with that one item: `initArray(5)` → `[5]`, `initArray(null)` → `[null]` |

| Option | Default | Effect |
|---|---|---|
| `flatting` | `false` | Flattens every nesting level (`lazyFlat()`): `[1, [2, [3]]]` → `[1, 2, 3]` |
| `deleteNull` | `false` | Removes the falsy items (`0`, `''`, `false`, `null`, `undefined`, `NaN`) with `deleteNull()` |
| `unique` | `false` | Flattens, removes the falsy items, then the duplicates (`unique()`) |
| `notSplitString` | `false` | Keeps a string as one item: `initArray('a, b', { notSplitString: true })` → `['a, b']` |
| `withLog` | `false` | Stored on the array (`array.withLog`): `search()` logs its inputs and `cut()` logs the check of `start` / `end` |

The options run in this order: `flatting`, `deleteNull`, `unique`. `KArray.init(array, options)` is the same function.

### Reading items

| Method | Result |
|---|---|
| `get(...at)` | The item at a **one-based** index; a negative index counts from the end (`-1` is the last item). `0` and an index past the end give `undefined`. Several indexes, or arrays of indexes, give a `KArray` of the items in that order: `get(1, [3], -1)`. Option `defaultIndex` (default `false`): `true` makes the positive indexes zero-based (`get(1, { defaultIndex: true })` is the 2nd item), but `0` still gives `undefined` |
| `position(value)` | The one-based index of the first item that is `===` the value, `0` if there is none |
| `findIndexInOrder(valueOrFunction, order = 1)` | The **zero-based** index of the `order`-th item that is `===` the value, or for which the callback `(value, index, array)` returns a truthy value; `undefined` when there are fewer matches: `initArray(['a', 'b', 'a']).findIndexInOrder('a', 2)` → `2` |
| `where(key, value)` | The **first** item (an object) whose `item[key]` is `===` `value`, or `undefined` when there is none. `key` is a plain key (a dot is part of the key, not a path); `value` is compared strictly, so `where('id', '2')` does not find `{ id: 2 }`. In TypeScript, `key` must be a key of the item type and `value` must have the type of `item[key]`. The array is not changed. (Back to this form in `0.14.0`: Laravel's `where` that returns all the matches is in the fluent-ts `Collection`) |
| `search(values, { plus = 0 })` | The ranges of **consecutive** matching items as zero-based `[first, last]` pairs: `initArray(['x', 'a', 'a', 'y', 'a']).search('a')` → `[[1, 2], [4, 4]]`. `values` is one value, an array of values (an item matches when it is one of them) or a callback `(item) => boolean`. String items are trimmed before they are compared. Option `plus` (default `0`) is added to every index, e.g. to turn the indexes into row numbers. No match gives `[]`. With `withLog`, the function name, the values, the array and `plus` are logged first |

### Cutting: `cut()` and `slice()`

`slice()` is the **native**, zero-based `Array.prototype.slice()` (it returns a `KArray`). `cut()` is the one-based version, counted like the rows of a spreadsheet:

| Method | Result |
|---|---|
| `cut(start, end = null)` | A new `KArray` from the `start`-th item to the `end`-th item, **both included** and one-based: `initArray([1, 2, 3, 4]).cut(2, 3)` → `[2, 3]`. A negative `start` / `end` counts from the end like `slice()`: `cut(-2)` → the last two items, `cut(2, -1)` → from the 2nd item to the one before the last. Without `end` (or `null`), until the last item. Throws `Start / end tidak boleh 0` (`Start / end must not be 0` in English) when `start` or `end` is `0`. The array is not changed |
| `cutAfter(value)` | A new `KArray` of the items after the first `value`. A value that is not found gives the whole array (a copy); the last item gives an empty `KArray` |
| `cutBefore(value)` | A new `KArray` of the items before the first `value`. A value that is not found gives every item except the last one; the first item throws (it becomes `cut(1, 0)`) |
| `cutBetween(fromAfter, untilBefore)` | `cutAfter(fromAfter).cutBefore(untilBefore)`: the items between the two values, both excluded: `initArray([1, 2, 3, 4, 5]).cutBetween(1, 5)` → `[2, 3, 4]` |

### Joining and converting

| Method | Result |
|---|---|
| `readableJoin({ and, separator = ', ' })` | A readable list. No item → `''`; one item → the item as a string; two items → `'a dan b'` (no separator); more → `'a, b, dan c'` (the separator also comes before the conjunction). Options: `and`, the conjunction (`'dan'` by default, `'and'` with [`setLanguage('en')`](#language)); `separator`, put between the items: `readableJoin({ separator: '; ', and: 'or' })` → `'1; 2; or 3'` |
| `castToString()` | A new `KArray` with every item as a string: strings stay, other items get `.toString()` (`true` → `'true'`, an object → `'[object Object]'`). A `null` / `undefined` item throws |
| `toObject()` | A new `KObject`. When every item is an array, they are `[key, value]` entries (`Object.fromEntries`); otherwise every item is an object and they are merged from first to last (a later key wins): `[{ a: 1 }, { a: 3 }]` → `{ a: 3 }` |
| `mapToObject(callback)` | `map(callback)` then `toObject()`, so the callback returns `[key, value]` entries (or objects to merge): `initArray(['a', 'b']).mapToObject((v, i) => [v, i])` → `{ a: 0, b: 1 }` |
| `toParam()` | Rows and columns swapped (transpose), as a new `KArray` of `KArray`s. The number of columns comes from the first row; a missing cell is `undefined` |
| `wrap(dimension = 1)` | A new `KArray` with the whole array wrapped `dimension` times: `initArray([1, 2]).wrap()` → `[[1, 2]]` (one row for `setValues()`) |
| `wrapInside(dimension = 1)` | A new `KArray` with every item wrapped `dimension` times: `initArray([1, 2]).wrapInside()` → `[[1], [2]]` (one column for `setValues()`) |
| `extract(...at)` | The column(s) of a 2D array (an array of rows). `at` is one or more column indexes, or arrays of them, **one-based** by default; a negative index counts from the end of the row. One column gives a `KArray` of its cells (one per row); several columns give a `KArray` of those columns in that order: `extract(1, 3)` → `[[cells of column 1], [cells of column 3]]`. A cell past the end of a row is `undefined`; every row must be an array. Options: `isZeroBasedIndex` (default `false`: `true` counts the columns from `0`, so `extract(0, { isZeroBasedIndex: true })` is the first column); `useWrap` (default `0`: a number of levels, every cell is wrapped that many times in arrays: `extract(1, { useWrap: 1 })` → `[[1], [2]]`, a column ready for `setValues()`) |

### Mapping, filtering and adding

`map()`, `flatMap()`, `filter()` and `push()` are the **native** methods (since `0.2.0`); `map()`, `flatMap()` and `filter()` return a new `KArray`.

| Method | Result |
|---|---|
| `map(callback)` | The native `map()`, returning a new `KArray` |
| `flatMap(callback)` | The native `flatMap()`, returning a new `KArray`: the callback `(value, index, array)` returns an item or an array of items, and a returned array is flattened **one level** into the result (an array inside it stays an array): `initArray([1, 2]).flatMap(v => [v, [v * 10]])` → `[1, [10], 2, [20]]`. The array is not changed |
| `mapCast(callback)` | `map()`, but an item that is a plain array is passed to the callback as a `KArray`, so the callback can use the `KArray` methods on it |
| `filter(predicate)` | The native `filter()`: a **new** `KArray` (of the same class as the array) of the items for which `predicate(value, index, array)` returns a truthy value; the array is not changed. `predicate` is required, as in the native method |
| `change(predicate)` | The **in-place** `filter()`: the items for which the callback `(value, index, array)` does not return a truthy value are removed from this array, and the array itself is returned (chainable) |
| `push(...values)` | The native `push()`, in place: every argument becomes one item as it is (an array stays one nested item), and it returns the **new length** |
| `flatPush(...values)` | Also in place, but different from `push()` in three ways: (1) the arguments are **flattened** to every level first, so `flatPush([2, [3, [4]]], 5)` adds `2, 3, 4, 5`; (2) the items are added in batches of `batchSize` (`50000`), so a very large list does not hit the argument limit of `push(...list)`; (3) it returns the **array itself**, so it can be chained. Option `many` (default `false`): with `true`, every argument is a list added **one level only** (nested arrays inside it stay arrays): `initArray([1]).flatPush([2, [3]], 4, { many: true })` → `[1, 2, [3], 4]`; an argument that is not iterable is added as one item, a string as one item, and a falsy argument (`0`, `''`, `null`) is skipped |
| `add(...values)` | `push()` on a **copy**: returns a new `KArray` with the values added (not flattened); this array is not changed |
| `addAfter(at, ...values)` | Inserts the values in place at the zero-based index `at`, that is after the `at`-th item: `initArray([1, 4]).addAfter(1, 2, 3)` → `[1, 2, 3, 4]`; `addAfter(0, x)` inserts at the start. The values are flattened to every level and inserted in batches. Returns the array itself |
| `clone()` | A shallow copy as a new `KArray` (the items themselves are not copied, and `withLog` is not kept). A subclass of `KArray` gets a copy of its own class (see "Subclasses" below) |

### Removing items (in place)

Every method here changes the array itself and returns it.

| Method | Result |
|---|---|
| `delete(...values)` | Removes the items that are `===` one of the values; the values can also be given in arrays (flattened): `delete(2, [4])`. An item that is an array is always kept as it is (its content is not changed) |
| `deleteNull()` | Removes the falsy items: `0`, `''`, `false`, `null`, `undefined`, `NaN` |
| `unique()` | Flattens every level, removes the falsy items, then keeps only the first of each duplicate (`===`, so `2` and `'2'` both stay). Takes no argument and returns the same array |
| `lazyFlat()` | Flattens every level; nothing happens when no item is an array |
| `except(key, value)` | Removes the items (objects) whose `item[key] === value`. In TypeScript, `key` must be a key of the item type and `value` must have the type of `item[key]` |

### Order and numbers

| Method | Result |
|---|---|
| `sort(orderBy = Ascending)` | The native in-place sort, returning the array. `orderBy`: `Ascending`, `Descending` or a compare function `(a, b) => number`. Without a compare function, two numbers are compared by value and anything else as strings with `localeCompare()` (`['10', '9']` stays in that order). `Descending` reverses the order, also of a compare function |
| `sum()` | The total, nested arrays included (unlike `subtract()`, the array itself is not changed). When **every** item is a string (numeric strings), they are summed as integers so there is no floating point error (`['0.1', '0.2']` → `0.3`); otherwise every item goes through `Number()` (`[1, '0.1', '0.2']` → `1.3`), and `null` / `undefined` count as `0`. A non-numeric item gives `NaN`, an empty array `0`. Takes no argument and returns a `number` |
| `sum({ needPrecision })` | `needPrecision` (default `false`): `true` sums the items exactly with [big.js](https://github.com/MikeMcl/big.js) and returns a decimal **string** (`initArray([0.1, 0.2]).sum({ needPrecision: true })` → `'0.3'`, `['1.10', 2.2, null]` → `'3.3'`: `null` / `undefined` count as `0`, a number or a numeric string is used as it is, any other value goes through `Number()`; a non-numeric value throws an error; an empty array gives `'0'`); TypeScript types that result as `string`. `false` is the same as `sum()` (a `number`). This option stays in `0.14.0` as a deliberate exception to "`sum` is back to its `0.10.0` form"; summing a field or callback result is in the fluent-ts `Collection` |
| `subtract({ positive = true, needPrecision = false })` | Flattens the array **in place**, then returns the first item minus all the others (strings go through `Number()`). Option `positive` (default `true`): the result goes through `Math.abs()`; `false` keeps the sign. Option `needPrecision` (default `false`: the result is a `number`, with the usual floating point errors): `true` subtracts exactly with [big.js](https://github.com/MikeMcl/big.js) and returns a decimal **string** (`initArray([0.3, 0.1]).subtract({ needPrecision: true })` → `'0.2'`); a non-numeric value then throws an error instead of giving `NaN`. `null` / `undefined` count as `0`. An empty array gives `0` (`'0'` with `needPrecision: true`) |
| `max()` / `min()` / `minMax()` | `Math.max()` / `Math.min()` of the items / `[min, max]`. Numeric strings are converted; an empty array gives `-Infinity` / `Infinity`. They take no argument |
| `isTypeOf(type, { logic = And })` | Whether every item (`And`) or at least one item (`Or`) has the `typeof` `type`. For `'string'`, `String` objects and `KString`s count too. An empty array gives `true` with `And` |

### Collection methods (Laravel)

Since `0.11.0` `KArray` also has the methods of the [Laravel Collection](https://laravel.com/docs/collections) that fit a plain list. They never replace the native `Array` methods or the j-kompact methods above, except the ones listed in "Changed behaviour" below. **Callbacks receive `(value, index)`.** Methods that give a "collection" return a new `KArray` (the array is not changed) unless it says "in place".

Since `0.14.0` `KArray` only has the methods that work on the items themselves ([0015](notes/decisions/0015-karray-hanya-array.md)). The methods that read a **field** of every item, or take a field name or a callback (`whereIn`, `pluck`, `groupBy`, `keyBy`, `sortBy`, `firstWhere`, `partition`, `sum('field')`, ...), are in the `Collection` class of fluent-ts, which extends `KArray`. `avg`, `median`, `mode`, `countBy`, `duplicates`, `contains`, `containsStrict`, `doesntContain` and `implode` keep their value form (no argument, or a value) as a deliberate exception: their field / callback form is in fluent-ts.

**Subclasses.** Every method that builds a new array (`clone`, `add`, `toSorted`, `toReversed`, `with`, `toSpliced`, `wrap`, `toParam`, `indexes`, `chunk`, `zip`, `crossJoin`, `sliding`, `split`, `chunkWhile`, `collapse`, `flatten`, `multiply`, `pad`, `random(count)`, `popMany`, `shiftMany`, `mode`, the groups of `mapToGroups`, ...) creates it with the class of the array (its `Symbol.species`, like the native `map` / `filter`), so a subclass of `KArray` gets its own class back, also for the inner arrays of `chunk` / `zip` / ... A species that is not a `KArray` class gives a `KArray`. `KArray.range` / `KArray.times` use the class they are called on (`MyArray.range(1, 3)` is a `MyArray`).

#### Changed behaviour

| Method | Result |
|---|---|
| `toSorted(compareFn?)` | Like the native one, but returns a **`KArray`** (the native one always creates a plain `Array`). It clones the array and sorts the clone with `sort()`: without `compareFn` numbers are sorted as numbers (`[3, 1, 10, 2]` → `[1, 2, 3, 10]`, unlike the native text order), other values as text. `compareFn`: `(a, b) => number` |
| `toReversed()` / `with(index, value)` / `toSpliced(start, deleteCount?, ...items)` | Exactly like the native methods, but they return a **`KArray`** instead of a plain `Array`. `index`, `value`, `start`, `deleteCount` and `items` are the native arguments |

#### New names (not in Laravel under the same name)

| Method | Result |
|---|---|
| `indexes()` | Laravel `keys()`: a `KArray` of the indexes `[0, 1, ...]` (`keys()` stays the native iterator) |
| `popMany(count)` | Removes `count` items from the **end** in place and returns them as a `KArray`, the last item first (Laravel `pop($count)`). `count`: how many; fewer are taken when the array is shorter. `pop()` stays native |
| `shiftMany(count)` | Removes `count` items from the **start** in place and returns them as a `KArray` (Laravel `shift($count)`). `shift()` stays native |
| `joinWith(glue, finalGlue = '')` | Laravel `join()`: the items joined with `glue`; when `finalGlue` is given it goes before the last item (`['a', 'b', 'c']` → `joinWith(', ', ' and ')` → `'a, b and c'`, and two items give `'a and b'`). `join()` stays native |
| `take(count)` | The first `count` items; a negative `count` gives the last `\|count\|` items |
| `take(offset, length?)` | Laravel `slice()`: `length` items from `offset`. A negative `offset` counts from the end. `length` left out or `null`: until the end; a negative `length` stops that many items before the end. The number of arguments decides which form is used |

#### Reading and checking

| Method | Result |
|---|---|
| `all()` | A plain array copy |
| `count()` / `isEmpty()` / `isNotEmpty()` | The length / whether it is 0 / whether it is more than 0 |
| `first(callback?, defaultValue?)` / `last(callback?, defaultValue?)` | The first / last item, or of the items for which `callback(value, index)` is truthy. `defaultValue` is returned when there is none (called first if it is a function) |
| `contains(value)` | Whether some item is `==` `value` (loose: `contains(2)` finds `'2'`). `value` is always a value: a function is compared too, it is not called |
| `containsStrict(value)` | Whether some item is `===` `value` |
| `doesntContain(value)` | The opposite of `contains(value)` |
| `containsOneItem(callback?)` / `containsManyItems(callback?)` | Whether exactly one / more than one item (that passes the `callback`) exists |
| `whereInstanceOf(class)` | The items that are an `instanceof` the class, or of one of the classes when an array is given |

#### Statistics, grouping and sorting

| Method | Result |
|---|---|
| `avg()` / `average()` | The average of the items (each goes through `Number()`); `null` and `undefined` items are ignored; `null` when there are none. `average` is an alias |
| `median()` | The median of the items (through `Number()`; the mean of the two middle values when the count is even); `null` and `undefined` are ignored; `null` when there are none |
| `mode()` | A `KArray` of the item(s) that appear most often (compared with `===`, in the order they first appear); `null` and `undefined` are ignored; `null` when there are none |
| `percentage(callback, precision = 2)` | The percentage (0-100) of the items for which `callback(value, index)` is truthy, rounded to `precision` decimals; `null` for an empty array |
| `countBy()` | A `KObject` with how many times every item appears, keyed by the item (`true` / `false` become `'1'` / `'0'`, `null` / `undefined` become `''`) |
| `sortDesc()` | A new `KArray` sorted from the largest to the smallest |
| `duplicates()` | A new `KArray` of every extra occurrence of an item that was already seen (`===`): `[1, 2, 1, 3, 2, 1]` → `[1, 2, 1]`. (Laravel keeps the keys: here the result is a list) |
| `mapWithKeys(callback)` | A `KObject` built from what `callback(value, index)` returns: a `[key, value]` pair, or an object that is merged in |
| `mapToGroups(callback)` | `callback(value, index)` returns `[key, value]`; the result is a `KObject` of `KArray`s of the values per key |
| `mapToDictionary(callback)` | Like `mapToGroups`, but the groups are plain arrays |
| `implode(glue)` | The items joined with `glue`, the same as `join(glue)` (`null` / `undefined` become empty text) |
| `combine(values)` | A `KObject` that uses the items as keys and the `values` (any iterable) as values, by position. A key with no value at its position (`values` is shorter) gets `undefined`; extra values are ignored |

#### Slicing, paging and shaping

| Method | Result |
|---|---|
| `skip(count)` | Without the first `count` items |
| `chunk(size)` | A `KArray` of `KArray`s of `size` items (the last can be shorter); `size` below 1 gives an empty array |
| `split(groups)` / `splitIn(groups)` | At most `groups` consecutive `KArray`s that are as full as possible, in order (the last can be shorter). Both do the same |
| `chunkWhile(callback)` | Consecutive chunks: a new chunk starts when `callback(value, index, currentChunk)` returns `false` for an item |
| `sliding(size = 2, step = 1)` | Windows of `size` items, each starting `step` items after the previous one |
| `nth(step, offset = 0)` | Every `step`-th item, after skipping `offset` items |
| `forPage(page, perPage)` | The items of a page; `page` counts from 1 |
| `takeUntil(valueOrCallback)` / `takeWhile(valueOrCallback)` | The items before the first one that equals (`==`) the value or passes the callback / the items while the callback (or value test) passes |
| `skipUntil(valueOrCallback)` / `skipWhile(valueOrCallback)` | The items from the first one that equals the value or passes the callback / from the first one that fails |
| `before(valueOrCallback, strict = false)` / `after(valueOrCallback, strict = false)` | The item before / after the first one that equals the value (`==`, or `===` when `strict`) or passes the callback; `undefined` when there is none. In TypeScript, the value can be of any type, but with `strict: true` it must have the item type |
| `pad(size, value)` | Padded with `value` to `size` items: at the end when `size` is positive, at the start when negative; a copy when it is long enough |
| `zip(...others)` | Every item paired with the items of the other iterables at the same index: `[[a1, b1], ...]` (`undefined` when one is shorter) |
| `crossJoin(...others)` | Every combination of an item of this array with an item of each iterable (the Cartesian product) |
| `collapse()` | One level flattened: the items that are arrays are merged, other items are dropped |
| `flatten(depth = Infinity)` | `flat(depth)` as a `KArray` |
| `diff(other)` / `intersect(other)` | The items that are not in / that are also in `other` (any iterable; compared with `===`) |
| `multiply(times)` | The items repeated `times` times |
| `prepend(value)` | Adds `value` at the start **in place** and returns the array (`unshift()` returns the length) |
| `random(count?)` | One random item; with `count` a `KArray` of that many **different** random items in their original order. Throws when there are not enough items |
| `shuffle()` | A new `KArray` in random order |
| `each(callback)` | Calls `callback(value, index)` for every item; returning `false` stops. Returns the array |
| `reject(callbackOrValue)` | The items for which the callback `(value, index)` is falsy; when a value (not a function) is given, the items that are not `==` to it |
| `pipe(callback)` / `tap(callback)` | `callback(array)`: `pipe` returns its result, `tap` returns the array |
| `when(value, callback?, fallback?)` / `unless(value, callback?, fallback?)` | `value` (called with the array first when it is a function): when truthy (`unless`: falsy) `callback(array, value)` runs, otherwise `fallback(array, value)`. Returns the result of what ran, or the array when it returns nothing |
| `whenEmpty(callback, fallback?)` / `whenNotEmpty(callback, fallback?)` | `when(isEmpty(), ...)` / `when(isNotEmpty(), ...)`, with `callback(array)` |
| `toArray()` | A plain array in which every nested `KArray` / `KObject` is converted too (a deep copy) |
| `toJson(space?)` | The JSON text of `toArray()`; `space` is the indentation of `JSON.stringify` |
| `KArray.range(from, to, step = 1)` | `[from, from + step, ..., to]`; counts down when `from` is larger than `to`. `step` is always used as a positive size; `0` throws |
| `KArray.times(count, callback?)` | `callback(1)` ... `callback(count)` as a `KArray` (the numbers when there is no callback); a `count` below 1 gives an empty array |
| `KArray.unwrap(value)` | A plain copy when `value` is an array, otherwise `value` as it is |


### Iterating and logging

| Method | Result |
|---|---|
| `iterate(callback)` | Like `forEach()` with `(value, index, array)`, but returning [`Break`](#iteration) from the callback stops the loop |
| `batch(length, callback, from = 0)` | Calls `callback(item, index, array)` for `index = from, from + batchSize, …` up to and **including** `length` (`batchSize` is `50000`). Used by `flatPush()` and `addAfter()` |
| `log(what = null)` | Logs the array with [`log()`](#other-helpers), or only the item at the **zero-based** index `what` |
| `KArray.repeat(valueOrFunction, count = 1)` | A `KArray` of `count` items: the value, or the result of `(undefined, index) => …` for every index |
| `KArray.from(...)` / `KArray.init(array, options)` | `Array.from()` returning a `KArray` / the same as `initArray()` |

Importing the package also adds three methods to **every** array (`Array.prototype`):

| Method | Result |
|---|---|
| `asKArray()` | `initArray(array)`: a `KArray` copy |
| `lazyFlat()` | A **new** array flattened to every level, or the same array when nothing is nested. Unlike `KArray.lazyFlat()`, the array is not changed |
| `delete(...values)` | A **new** array without the values (flattened); items that are arrays are kept. Unlike `KArray.delete()`, the array is not changed |

In TypeScript code, prefer `initArray(array)`, which is fully typed.

### Array helpers

| Function | Result |
|---|---|
| `repeat(valueOrFunction, count = 1)` | A plain array of `count` items: the value, or the result of `(undefined, index) => …`: `repeat('-', 3)` → `['-', '-', '-']` |
| `unique(...values)` | A new plain array of the values (arrays flattened to every level) without the falsy ones and without duplicates (`===`): `unique([1, 0, 2], 2, [[3]])` → `[1, 2, 3]` |
| `merge(...values)` | The values joined one level deep (`flat(1)`): `merge([1, [2]], 3)` → `[1, [2], 3]` |
| `flat(array)` | A new array flattened to every level, or the same array when nothing is nested: `flat([1, [2, [3]]])` → `[1, 2, 3]` |
| `wrap(value, dimension = 1)` | The value wrapped in `dimension` arrays: `wrap(1, 2)` → `[[1]]`; `dimension` `0` returns the value |
| `lazyWrap(value)` | The value as it is when it is iterable (an array, a `Set`, …), otherwise `[value]`. A string (also a `String` object) is always wrapped: `lazyWrap('ab')` → `['ab']`, `lazyWrap([1])` → `[1]`, `lazyWrap(null)` → `[null]` |
| `isArray(value)` | `Array.isArray()` |
| `isAllArray(...values)` | With one value, whether it is an array; with several, whether every one is an array. No value gives `false` |
| `isIterable(value)` | Whether `value[Symbol.iterator]` is a function (strings too) |

## KObject

`initObject()` creates a `KObject`. The plain object is in `object`, and values are read with `get()` only (since `0.12.0` keys are not copied to properties):

```ts
import { initObject, toJSObject, parse, isObject, isEmpty } from '@jund-fauz/j-kompact'

const user = initObject({ name: 'Jundi', city: 'Bandung' })

user.get('name')                // 'Jundi'
user.get('name', 'city')        // KArray ['Jundi', 'Bandung']
user.keys                       // KArray ['name', 'city']
user.keyOf('Bandung')           // KString 'city'
user.reverse()                  // KObject { Jundi: 'name', Bandung: 'city' }
user.filter((key, value) => key === 'city')          // KObject { city: 'Bandung' }
user.map((key, value) => [key.toUpperCase(), value]) // KObject { NAME: 'Jundi', CITY: 'Bandung' }
user.mapToArray((key, value) => `${key}=${value}`)   // KArray ['name=Jundi', 'city=Bandung']
user.set('age', 25).delete('city')
user.object                     // { name: 'Jundi', age: 25 }

toJSObject(user)                // { name: 'Jundi', age: 25 }
parse([['a', 1], ['b', 2]])     // { a: 1, b: 2 }
parse('{"a":1}')                // { a: 1 }
isObject({}), isEmpty({})       // true, true
```

Since `0.12.0` a key is **not** a property (`user.name` is `undefined`): read every value with `get()`, so keys named like a member (`keys`, `map`, `count`, ...) work the same as any other key. To work with the plain object directly, use `user.object` (`user.object.name`, `Object.keys(user.object)`).

| Method | Result |
|---|---|
| `get(...keys)` | The value of one key, or a `KArray` of the values of several keys (also given as arrays), in that order. A missing key gives `undefined`. Option `isDeleteNull` (default `false`): with several keys, `true` removes the falsy values from the result. The value is read from the property, so for a key with the name of a member (see above) read `object[key]` |
| `keyOf(...values)` | The key that has the value, as a `KString`, or `undefined` when no key has it. Several values (also given as arrays) give a `KArray` of keys. The values are compared as property names (strings), and when several keys have the same value, the **last** one is returned |
| `set(keys, values = null)` | Sets values in `object`, then returns the `KObject`. `keys` can be an object or a `KObject` (`set({ b: 2 })`: every entry is set), one key with its value (`set('a', 1)`), or a list of keys with a list of values in the same order (`set(['a', 'b'], [1, 2])`). Keys and values go through [`initArray()`](#karray), so a string of keys is split by `', '` (`set('a, b', [1, 2])` sets two keys) and an array value for one key only gives its **first** item (`set('tags', ['x', 'y'])` sets `'x'`; write `set({ tags: ['x', 'y'] })`). |
| `delete(...keys)` | Removes the keys (also given as arrays) from `object`, then returns the `KObject` |
| `_init(otherObject)` | Merges another object (plain or `KObject`) into this one: the keys are written into `object` itself (the other object wins, existing keys are overwritten), so `object` stays the same object and every reference to it sees the change. A `__proto__` key stays a plain key. Returns nothing. The constructor uses it, starting from an empty object, so the object given to `initObject` is copied, not shared |
| `add(otherObject)` / `add(key, value)` | Adds **new** keys: an object, a `KObject`, or one key and its value. Throws an error (and adds nothing) when one of the keys is already in the object: use `set` to change a value. Merges in place like `_init`. Returns the `KObject`, so it can be chained |
| `keys` / `values` / `entries` | `Object.keys()` / `Object.values()` / `Object.entries()` of `object` as a `KArray`, read as a property (`user.keys`) or called (`user.keys()`). Each read builds a new `KArray` from `object`, so it always shows the current keys, also after changing `object` directly; changing the returned `KArray` does not change the `KObject`. The property form is a callable wrapper: `instanceof KArray` is `true`, but compare `user.keys()` (a real array) in deep-equality checks |
| `forEach((key, value) => …)` | Calls the callback for every entry, in the order of `Object.entries()` |
| `map((key, value) => [newKey, newValue])` | A **new** `KObject` made of the `[key, value]` entries the callback returns (a key returned twice keeps the last value) |
| `mapToArray((key, value) => …)` | A `KArray` of whatever the callback returns, one item per entry |
| `filter((key, value) => …)` | A new `KObject` of the entries for which the callback returns a truthy value |
| `reverse()` | A new `KObject` with keys and values swapped: `{ a: 1 }` → `{ 1: 'a' }`. The values become string keys; when two keys have the same value, the last one wins |
| `convertValueAs(type)` | A new `KObject` with every value converted: `kArray` → `initArray(value)` (a string is split by `', '`), `kObject` → `initObject(value)`. Another `type` logs `Tipe tidak valid: …` (`Invalid type: …`) and returns this `KObject` unchanged |
| `reset()` | Does nothing and returns the `KObject`. `keys` / `values` / `entries` are no longer cached (since 0.13.0), so there is nothing to clear; it stays so existing calls keep working |
| `toJSON()` | A **copy** of `object` (changing it does not change the `KObject`). `JSON.stringify` calls it, so `JSON.stringify(user)` gives `'{"name":"Jundi","city":"Bandung"}'`, without the `KObject`'s own fields. A `KObject` inside another object or array is written the same way |
| `KObject.fromEntries(entries)` | A `KObject` of `[key, value]` entries |
| `KObject.assign(objects)` | A `KObject` of a **`KArray`** of objects merged from first to last (a plain array throws) |

### Collection methods (Laravel)

Since `0.11.0` `KObject` has the [Laravel Collection](https://laravel.com/docs/collections) methods that fit associative data. **Callbacks receive `(key, value)`.** Methods that work on "the items" work on the **values**; the ones that give an object return a **new `KObject`** (the object is not changed) unless it says "in place". `KObject` has no `where` ([0011](notes/decisions/0011-method-collection-laravel.md)). Since `0.14.0` the methods that read a field of every value or take a field / callback (`where*`, `pluck`, `groupBy`, `keyBy`, `sortBy`, `max`, `min`, `unique`, `firstWhere`, `partition`, ...) are no longer in `KObject`; `sum`, `avg`, `median`, `mode`, `countBy`, `duplicates`, `contains`, `containsStrict`, `doesntContain` and `implode` keep their value form ([0015](notes/decisions/0015-karray-hanya-array.md)).

| Method | Result |
|---|---|
| `default(valueOrCallback)` | A **clone** (the original is not changed) in which `get()` returns the default for a key whose value is `null`, `undefined` or missing (checked with `??`, per key when several keys are asked, before `isDeleteNull` removes empty values). A function is **called** for every empty key with `(key, value)` and its result is used (to use a function itself as the default, give `() => fn`). A second `default()` replaces the first one. The default is **not** carried to the results of `map`, `filter`, `only`, ... and never becomes a key: `initObject({ a: 1 }).default(0).get('b')` → `0` |
| `all()` | A plain copy of `object` |
| `count()` / `isEmpty()` / `isNotEmpty()` | The number of keys / whether there are none / whether there is at least one |
| `first(callback?, defaultValue?)` / `last(callback?, defaultValue?)` | The first / last value, or of the entries for which `callback(key, value)` is truthy. `defaultValue` is returned when there is none (called first if it is a function) |
| `contains(value)` / `containsStrict(value)` / `doesntContain(value)` | Whether some value is `==` `value` / `===` `value` / whether no value is `==` `value`. `value` is always a value (a function is compared, not called) |
| `each(callback)` | Calls `callback(key, value)` for every entry; returning `false` stops. Returns the `KObject` |
| `reject(callbackOrValue)` | A new `KObject` without the entries for which `callback(key, value)` is truthy; a value that is not a function removes the entries whose value is `==` to it |
| `mapWithKeys(callback)` | A new `KObject` from what `callback(key, value)` returns: a `[key, value]` pair, or an object that is merged in |
| `sum()` / `sum({ needPrecision })` | `KArray.sum` of the values (nested arrays included, `null` / `undefined` count as `0`): `sum()` returns a `number` (only strings are summed without floating point errors). `needPrecision` (default `false`): `true` sums exactly with big.js and returns a decimal **string** (`initObject({ a: 0.1, b: 0.2 }).sum({ needPrecision: true })` → `'0.3'`); `false` is the same as `sum()` |
| `avg()` / `average()` / `median()` / `mode()` | Average / average (alias) / median / the most frequent value(s) as a `KArray`, of the values, as in `KArray`; `null` and `undefined` are ignored; `null` when there are none |
| `percentage(callback, precision = 2)` | The percentage (0-100) of the entries for which `callback(key, value)` is truthy, rounded to `precision` decimals; `null` when empty |
| `countBy()` | A `KObject` with how many times each value appears, keyed by the value (as in `KArray.countBy`) |
| `duplicates()` | A new `KObject` with the entries whose value was already seen (`===`): `{ a: 1, b: 1, c: 2 }` → `{ b: 1 }` |
| `whereInstanceOf(class)` | A new `KObject` of the entries whose value is an `instanceof` the class, or of one of the classes when an array is given |
| `chunk(size)` | A `KArray` of `KObject`s of `size` entries each (the last can be smaller) |
| `take(count)` / `take(offset, length?)` / `skip(count)` | A new `KObject` of the first `count` entries (negative: the last ones) / of `length` entries from `offset` (negative `offset` from the end, `length` left out: until the end, negative `length`: stops that many before the end) / without the first `count` entries |
| `random(count?)` / `shuffle()` | One random value, or a `KObject` of `count` different random entries (throws when there are not enough) / a new `KObject` in random order (integer-like keys stay in numeric order) |
| `flatMap(callback)` | `callback(key, value)` returns an object (or `KObject`); the results are merged into one `KObject` |
| `mapToGroups(callback)` / `mapToDictionary(callback)` | `callback(key, value)` returns `[key, value]`; a `KObject` of `KArray`s (plain arrays for `mapToDictionary`) of the values per key |
| `implode(glue)` | The values joined with `glue` (like `join`) |
| `reduce(callback, initial?)` / `reduceWithKeys(callback, initial?)` | `callback(carry, key, value)` for every entry, starting with `initial`; both do the same |
| `pipe(callback)` / `tap(callback)` / `when(...)` / `unless(...)` / `whenEmpty(...)` / `whenNotEmpty(...)` | As in `KArray`, with the `KObject` as the argument of the callbacks |
| `toArray()` / `toJson(space?)` | A plain object in which nested `KArray` / `KObject`s are converted too (a deep copy) / its JSON text (`space`: indentation) |
| `has(...keys)` / `hasAny(...keys)` | Whether the object has all / at least one of the keys (keys can also be given as arrays) |
| `put(key, value)` | Sets one key in place (adds or replaces), returns the `KObject`. Like `set`, without the splitting of keys |
| `forget(...keys)` | Removes the keys in place (same as `delete`) |
| `pull(key, defaultValue?)` | Removes the key in place and returns its value; `defaultValue` (called if it is a function) when the key is not there |
| `getOrPut(key, valueOrCallback)` | The value of the key; when missing it is first set to the value (a function is called with the key) |
| `only(...keys)` / `select(...keys)` / `except(...keys)` | A new `KObject` with only / without the keys (keys can also be given as arrays). `select` is the same as `only` |
| `flip()` | The same as `reverse()` |
| `merge(other)` / `replace(other)` | A new `KObject` with the keys of both (`other`, a plain object or `KObject`, wins) |
| `mergeRecursive(other)` | Like `merge`, but objects with the same key are merged key by key, and other values with the same key become one array (`{ a: 1 }` + `{ a: 2 }` → `{ a: [1, 2] }`) |
| `replaceRecursive(other)` | Like `merge`, but objects with the same key are merged key by key and the other value wins |
| `union(other)` | A new `KObject` with the keys of this object plus the keys of `other` that it does not have |
| `combine(values)` | A new `KObject` that uses **the values** of this object as keys and `values` (any iterable) as values, by position. A key with no value at its position (`values` is shorter) gets `undefined`; extra values are ignored |
| `sortKeys()` / `sortKeysDesc()` / `sortKeysUsing(callback)` | A new `KObject` with the keys sorted ascending / descending / by `callback(keyA, keyB) => number` (integer-like keys always stay first, in numeric order) |
| `diffKeys(other)` / `intersectByKeys(other)` | The entries whose key is not in / is also in `other` |
| `diffAssoc(other)` / `intersectAssoc(other)` | The entries that are not in / are also in `other` with the same key **and** the same value (`===`) |
| `dot()` / `undot()` | `{ a: { b: 1 } }` ↔ `{ 'a.b': 1 }`. `dot()` also flattens arrays (`'a.c.0'`) and keeps empty objects / arrays; `undot()` builds plain nested objects |
| `collapseWithKeys()` | One `KObject` merged from the values that are objects (or `KObject`s); other values are dropped |

| Function | Result |
|---|---|
| `initObject(object = {})` | A new `KObject` of a plain object. The keys are **copied** (shallow) into a new object, so adding or removing keys on one does not change the other; values that are objects are still shared. The type of its `object` keeps the keys that were written, so the editor finds the usages of `const { name } = initObject({ name: 'Jundi' }).object` |
| `isObject(...values)` | `true` when every value is a plain object (made with `{}` / `Object`) or a `KObject`. Arrays, `null`, `Date`s and instances of other classes give `false`. No value gives `true` |
| `isEmpty(object)` | Whether a plain object has no own key. A `KObject` is never empty: use `isEmpty(k.object)` |
| `parse(value)` | An object from a JSON string (`JSON.parse`, throws for invalid JSON), from an array whose items are all arrays (`[key, value]` entries, `Object.fromEntries`), or from an array of objects (merged from first to last). An empty array gives `{}` |
| `toJSObject(value)` | Removes the `KObject` wrappers. A `KObject` gives its `object` (the same object, not a copy); an array gives a new array with every item converted the same way (nested arrays too; a `KArray` stays a `KArray`); any other value is returned as it is. A `KObject` **inside** a `KObject` is not converted |

## KString

`initString()` creates a `KString`, which extends `String`, so the native string methods still work (they return plain strings). `JSON.stringify()` writes a `KString` as a string:

```ts
import { initString, formatNumber, sentence, toString, Or } from '@jund-fauz/j-kompact'

initString('nama lengkap').toCamelCase()              // 'namaLengkap'
initString('namaLengkap').normalizeFromCamelCase()    // 'Nama lengkap'
initString('hELLO').capitalize()                      // 'Hello'
initString('report.XLSX').endWith('.xlsx', '.csv', { logic: Or, caseInsensitive: true }) // true
initString('never say never').includes('say', 'xyz', { logic: Or })   // true
initString('2026-07-01').formatDate('dd MMMM yyyy')   // '01 July 2026'
formatNumber(7)                                       // '07'
sentence('nama', ['lengkap', 'user'])                 // 'nama lengkap user'
toString({ a: 1 })                                    // '{"a":1}'
```

| Method | Result |
|---|---|
| `toCamelCase()` | A new `KString` in camelCase, in four steps: (1) the whole text becomes lower case; (2) every run of characters other than `a-z`, `A-Z` and `0-9` (spaces, `_`, `-`, `.`, accented letters, …) is removed and the character after it becomes upper case; (3) an upper case first character becomes lower case; (4) the first run of non-word characters left (e.g. a trailing `!`) is removed. `'nama lengkap'` → `'namaLengkap'`, `'Nama_Lengkap-user!'` → `'namaLengkapUser'`, `' total  harga 2026 '` → `'totalHarga2026'`, `'a.b.c'` → `'aBC'` |
| `normalizeFromCamelCase(mode = Capitalize)` | Splits camelCase into words: a space is put before **every** upper case letter `A-Z`, then `mode` is applied to the whole text. `Capitalize`: the first character upper case and the rest lower case (`'namaLengkap'` → `'Nama lengkap'`); `LowerCase`: everything lower case (`'nama lengkap'`); `UpperCase`: everything upper case (`'NAMA LENGKAP'`). Returns a `KString` (`''` for an empty text with `Capitalize`, `undefined` for another `mode`). Since every capital gets a space, `'userID'` → `'User i d'`, and a text that starts with a capital (`'NamaLengkap'`) starts with a space |
| `capitalize()` | A new `KString` with the first character upper case and the rest lower case: `'hELLO'` → `'Hello'`. An empty text gives `''` |
| `includes(...values)` | Whether the text contains the values (case-sensitive), given one by one or in arrays. Option `logic` (default `And`): `And` = contains **every** value, `Or` = contains **at least one**. Unlike the native `includes(text, position)` there is no `position`: a number is another value to look for |
| `endWith(...values)` | Whether the text ends with the values, given one by one or in arrays. Options: `logic` (default `And`: ends with **every** value, which is only `true` when the values are suffixes of each other, so use `Or` for "ends with one of them"); `caseInsensitive` (default `false`; `true` compares in lower case) |
| `formatNumber(digitCount = 2)` | The text padded on the left with `'0'` up to `digitCount` characters (`padStart`); a longer text is unchanged: `initString('7').formatNumber(3)` → `'007'`. A minus sign counts as a character (`'-5'` with 3 → `'0-5'`) |
| `formatDate(format, timezone = 'Asia/Jakarta')` | Reads the text with `new Date(text)` and formats it like [`KDate.format()`](#kdate). An unreadable text gives `'Invalid Date'` outside Apps Script and throws in Apps Script |

| Function | Result |
|---|---|
| `initString(value)` | A new `KString` of `String(value)` |
| `isString(value)` | Whether the value is a primitive string, a `String` object or a `KString` |
| `toString(value)` | `JSON.stringify(value)`, with all of its rules: a string gets quotes (`'x'` → `'"x"'`); a number or a boolean becomes its text; `NaN` and `Infinity` become `null`; a `Date` becomes its ISO string in quotes; a `KString` becomes a string and a `KArray` an array; `undefined`, a function and a symbol give **`undefined`** (not a string), become `null` inside an array and are skipped inside an object; a `Map` / `Set` gives `'{}'`; a `KObject` gives its plain `object` (through `toJSON()`); a `BigInt` or a circular object throws |
| `formatNumber(number, digitCount = 2)` | `initString(number).formatNumber(digitCount)`: `formatNumber(7)` → `'07'` |
| `sentence(...words)` | The words, and arrays of words (flattened to every level), joined with one space: `sentence('a', ['b', ['c']])` → `'a b c'`. Empty strings are kept, so they give double or trailing spaces |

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

`initDate(...value)` takes:

| Input | Result |
|---|---|
| No argument | Now |
| `year, month, date?, hours?, …` | Like `new Date(...)`, but the month is **one-based** and can be a number, a numeric string (`'7'`) or a month name (short when it has 3 letters, long otherwise; any letter case; in [any language](#language)). A missing day is `1`. A name that is not a month gives month `0`, which is December of the year before |
| One number | A **timestamp** in milliseconds, like `new Date(number)`: `initDate(2026)` is in 1970, not the year 2026 |
| A date string | `new Date(string)` |
| A `Date` / `KDate` | A new `KDate` of the same time |
| `{ year, month, date }` | Missing parts are taken from today; `month` is one-based and can be a name. A day past the end of the month rolls over (`{ year: 2026, month: 2, date: 31 }` → 3 March) |

| Member | Result |
|---|---|
| `year` / `month` / `date` | Get or set the full year, the **one-based** month and the day of the month. Setting `month` takes a number (`13` rolls over to January of the next year) or a month name of any language; here the name is **case-sensitive** (`'JULI'`; `'juli'` gives month `0`) |
| `hours` / `minutes` / `seconds` / `miliseconds` | The time parts (read only) |
| `lastDate` | The number of days in the month |
| `shortMonth` / `longMonth` | The month name in the current language as a `KString`: `'JUL'` / `'JULI'` |
| `setDate(date)` | Sets the day of the month and returns the `KDate` (the native one returns a timestamp) |
| `setMonth(month)` | Sets the one-based month (a number or a name, like the `month` setter) and returns the `KDate` |
| `setHours(hours, min?, sec?, ms?)` | The native `setHours()` with the parts given, returning the `KDate` |
| `lastMonth()` / `nextMonth()` | A **new** `KDate` on the 1st of the previous / next month, at the same time of day; this date is not changed |
| `format(format, timezone = 'Asia/Jakarta')` | The date as text. In Apps Script with `Utilities.formatDate()` and its [`SimpleDateFormat` patterns](https://docs.oracle.com/javase/8/docs/api/java/text/SimpleDateFormat.html); elsewhere with `dayjs`, after every `y` is replaced with `Y` and every `d` with `D`. So `dd MMMM yyyy` works in both, but patterns such as `EEEE` only work in Apps Script, and outside it month names are in English |
| `diffMonthWith(another)` | The month difference from this date to `another` (a `Date` or a `KDate`): `(year difference × 12) + month difference`, then one less when the day of `another` is lower than the day of this date. Negative when `another` is earlier; then it is not a count of full months (15 March to 20 January gives `-2`): `initDate(2026, 1, 31).diffMonthWith(new Date(2026, 2, 28))` → `1` |
| `createDatesUntil(until, type = Monthly)` | Sets **this** date to the 1st of its month, then returns a `KArray` of this same `KDate` and a new `KDate` on the 1st of every following month, until the month of `until`, included. An `until` before this month gives an empty `KArray`. `Monthly` is the only `type` |

| Function | Result |
|---|---|
| `initDate(...value)` | A new `KDate` (see above) |
| `isDate(value)` | For a `Date`: whether it is a valid date (any year). For a string: `false` when it looks like a code such as `'INV-12'` (letters, then `-` or `_`, then digits), otherwise whether `new Date(value)` is valid **and** its year is between 1999 and 2099, **both excluded** (2000 – 2098). Any other value gives `false` |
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

The functions that compare several values take the options object as the **last** argument. `logic: And` (every value must match) is the default; `logic: Or` passes when one value matches:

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
| `isSame(...values)` | Whether all the values (arrays flattened) are the same value with `===`. Two different objects are not the same; no value gives `false` |
| `sameWith(value, ...others)` | Whether `value` equals the others; the others are flattened unless every one of them is an array. Two objects are equal when every key of the **other** object has the same value (`===`) in `value`, so `sameWith({ a: 1, b: 2 }, { a: 1 })` is `true`. Two arrays are equal when their sorted contents give the same JSON; the arrays themselves are not changed (before `0.17.1` both were sorted in place). Anything else is compared with `===`. The last argument is taken as options only when it is an object with `logic` or `withLog`. Options: `logic` (default `And`); `withLog` (default `false`; `true` logs the value and the others) |
| `notSameWith(value, ...others)` | Whether `value` is none of the others (arrays flattened), with `===` |
| `between(start, value, until, compare = '<')` | Whether `value` is between `start` and `until`. `compare`: `'<'` (both ends excluded), `'<='` (both included), `'<=<'` (`start` included), `'<<='` (`until` included). `null` / `undefined` count as `0`. With an array of values and an array of compares, the n-th value is checked with the n-th compare. With an array of values and **one** compare, only the **first** value is checked |
| `lowerThan(value, ...others)` | Whether `value` is lower (`<`) than every other value (`And`) or than one of them (`Or`); arrays are flattened. Option `logic` |
| `isTypeOf(type, ...values)` | Whether every value (`And`) or one (`Or`) has the `typeof` `type`; arrays are flattened. For `'string'`, `String` objects and `KString`s count too. Option `logic` |
| `containOneOf(value, ...others)` | When `value` and all the others are strings: whether `value` (trimmed) **contains** one of the others, ignoring letter case unless the option `caseSensitive` is `true` (default `false`). When any of them is not a string: whether one of the others is `===` `value` (`containOneOf(1, '1')` is `false`, `containOneOf('abc', 'b', 1)` is `false`). When `value` is an array: whether one of its items contains one of the others (same rules). The others are flattened |
| `isTruthy(...values)` / `isFalsy(...values)` | Whether every value (`And`) or one (`Or`) is truthy / falsy; arrays are flattened. Option `logic`. No value gives `true` |

## Math and operations

```ts
import { roundup, rounddown, diff, sum, subtract, max, min, range } from '@jund-fauz/j-kompact'

roundup(1.2)                          // 2
rounddown(1.8)                        // 1
diff(3, 10)                           // 7
sum(1, '2', [3])                      // 6
subtract(10, 3, [2])                  // 5
subtract(3, 10)                       // 7
subtract(3, 10, { positive: false })  // -7
sum(0.1, 0.2, { needPrecision: true })       // '0.3'
subtract(0.3, 0.1, { needPrecision: true })  // '0.2'
max(1, [5, 3])                        // 5
min(4, [5, 1])                        // 1
range(1, 5)                           // [1, 2, 3, 4, 5]
```

| Function | Result |
|---|---|
| `roundup(number)` / `rounddown(number)` | `Math.ceil()` / `Math.floor()` (`roundup(-1.5)` → `-1`) |
| `sum(...values)` | The total of the values, nested arrays flattened, with the rules of [`KArray.sum()`](#order-and-numbers): only strings are summed without floating point errors (`sum('0.1', ['0.2'])` → `0.3`), a mix goes through `Number()`, `null` / `undefined` count as `0`, a non-numeric value gives `NaN`, no value gives `0`. Option `needPrecision` (default `false`: a `number`): `true` sums exactly with big.js and returns a decimal **string** (`sum(0.1, 0.2, { needPrecision: true })` → `'0.3'`; a non-numeric value throws an error, no value gives `'0'`). A last argument that is an object is always taken as the options |
| `subtract(...values)` | The first value minus the rest, nested arrays flattened (strings go through `Number()`). Option `positive` (default `true`: the result goes through `Math.abs()`; `false` keeps the sign). Option `needPrecision` (default `false`: a `number`): `true` subtracts exactly with big.js and returns a decimal **string** (`subtract(0.3, 0.1, { needPrecision: true })` → `'0.2'`; a non-numeric value throws an error, no value gives `'0'`). `null` / `undefined` count as `0`. No value gives `0`; one value is returned as a number (through `Math.abs()` unless `positive: false`). The arrays you pass are not changed. A last argument that is an object is always taken as the options |
| `diff(aNumber, anotherNumber)` | The distance between the two numbers, `Math.abs(aNumber - anotherNumber)`, so the order does not matter: `diff(3, 10)` and `diff(10, 3)` → `7` |
| `max(...values)` | `Math.max()` of the values, nested arrays flattened (numeric strings are converted). No value gives `-Infinity` |
| `min(...values)` | `Math.min()` of the values, nested arrays flattened (numeric strings are converted). No value gives `Infinity` |
| `range(from, until)` | The integers from `from` to `until`, both included: `range(3, 3)` → `[3]`. Throws `'until' harus lebih besar atau sama dengan 'from'` (`'until' should be greater than or equal to 'from'`) when `until` is lower |

## Logic

| Function | Result |
|---|---|
| `match(what, keyAndValue, fallback = undefined)` | Like a `switch` written as a list. `keyAndValue` is an array of `[key, value]` pairs: the value of the **first** pair whose key matches `what` is returned (`match('b', [['a', 1], ['b', 2]])` → `2`). A key matches when it is `===` `what` (any type: `1` and `'1'` are different keys, an object matches only itself), or, when the key is a **function**, when it returns a truthy value for `what`: `match(15, [[(n) => n > 10, 'big'], [0, 'zero']])` → `'big'`. A function key is always called, so to match a function itself use `(value) => value === fn`. A **value** that is a function is called with `what`, only for the matching pair (the other values are not run, like the branches of a `switch`), and its result is returned: `match(15, [[(n) => n > 10, (n) => n * 2]])` → `30`; to return a function as the value, give `() => fn`. `fallback` (default `undefined`) is returned **only when no key matches**; a matching value that is `null` / `undefined` is returned as it is (`match('a', [['a', null]], 0)` → `null`, `match('c', [['a', 1]], 0)` → `0`). A function `fallback` is called with `what` and its result is returned, only when no key matches (`match('x', [['a', 1]], (what) => 'no ' + what)` → `'no x'`); to return a function, give `() => fn`. Until `0.16.0` `keyAndValue` was an object (`match('b', { a: 1, b: 2 })`). `@experimental` |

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

`iterate(callback, options)` is a `for` loop from `from` to `until` that calls `callback(number)`. Returning `Break` (`'BREAK'`) stops it, and the `Break` is not collected:

| Option | Default | Effect |
|---|---|---|
| `from` | `1` | The first number |
| `until` | `1` | The last number, included. When `from` is greater and `until` is left at `1`, `until` becomes `from` (one call). When `from` is greater than an `until` you set, the callback is not called |
| `untilBefore` | `false` | `true` excludes `until` |
| `addition` | `1` | The step added after every call |
| `withReturnValue` | – | `true`: returns an array of everything the callback returned (also `undefined`). `false`: returns `undefined`. Not set: decided by the **first** call, the results are collected when it returns something other than `undefined` |

`retry(func, options)` calls `func()` and calls it again when it throws, logging `Retry n/attempts:` with the message and the stack of every failure:

| Option | Default | Effect |
|---|---|---|
| `attempts` | `3` | The total number of calls |
| `waitingInSec` | `2` | After the n-th failure, waits `n * waitingInSec` seconds ([`wait()`](#other-helpers)) before the next call |
| `withReturnValue` | `false` | `true`: returns what `func()` returns. `false`: returns `undefined` |
| `fallback` | `null` | Used after the last failure. A function is called: with `withReturnValue: true` its result is returned, otherwise the last error is thrown after the call. Another value is returned with `withReturnValue: true`; otherwise the last error is thrown |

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
| `trim(value, { useJsObject = false })` | Trims every string, nested ones included, into new values: a string (or a `String` object) → a trimmed primitive string; an array → a new array; a plain object or a `KObject` → a new `KObject`, or a plain object with the option `useJsObject: true`; any other value as it is |
| `reverseBoolean(value)` | A boolean → `!value`. The string `'TRUE'` → `'FALSE'` and `'FALSE'` → `'TRUE'` (upper case only); another string throws `Value tidak valid.` (`Invalid boolean string: … Expected 'TRUE' or 'FALSE'`). Any other type → `undefined` |
| `ifTrue(condition, value)` | `value` when the condition is truthy, otherwise `''` |
| `log(...args)` | In Apps Script: one `Logger.log()` line with the arguments separated by spaces; a `KObject` is written as its `object`, objects and arrays as JSON ([`toString()`](#kstring)), anything else with `String()`. Elsewhere: `console.log(...args)` |
| `wait(seconds)` | Blocks for the seconds: `Utilities.sleep()` in Apps Script, `Atomics.wait()` elsewhere |
| `formatDate(date, format, timezone = 'Asia/Jakarta')` | A `Date` as text, with the rules of [`KDate.format()`](#kdate) |
| `templateLogError(e, functionName = '', options = {})` | Logs one message: the prefix (when given), `Function: <name>` (when given), `Error: <message>` and the stack; then throws `e` again. Options: `withThrow` (default `true`; `false` only logs), `prefixMessage` (default `''`; a first line) |

## Google Spreadsheet

| Function | Result |
|---|---|
| `toKDate(value)` | A `KDate` (midnight UTC) from a date serial number of a spreadsheet (days since 30 December 1899): `toKDate(46204)` → 2026-07-01. Throws `… bukanlah angka tanggal yang valid` (`… is not a valid spreadsheet date number`) when the result is not a valid date |
| `isYear(value)` | Whether `Number(value)` is a year between 1999 and 2099, **both excluded** (2000 – 2098): `isYear('2026')` → `true` |

## Constants

| Constant | Value | Used by |
|---|---|---|
| `And` / `Or` | `'&&'` / `'\|\|'` | The `logic` option of the comparisons, `includes()`, `endWith()` and `isTypeOf()` |
| `Ascending` / `Descending` | `'ASC'` / `'DESC'` | `KArray.sort()` |
| `Capitalize` / `LowerCase` / `UpperCase` | `'capitalize'` / `'lowercase'` / `'uppercase'` | `KString.normalizeFromCamelCase()` |
| `Break` | `'BREAK'` | Returned from an [`iterate()`](#iteration) or `KArray.iterate()` callback to stop it |
| `Monthly` | `'MONTHLY'` | `KDate.createDatesUntil()` |
| `kArray` / `kObject` | `'KArray'` / `'KObject'` | `KObject.convertValueAs()` |
| `array` / `object` | `'ARRAY'` / `'OBJECT'` | A storage type (used by projects built on j-kompact) |

## Google Apps Script

Apps Script has no module system, so `import` does not work there. There are two ways to use j-kompact in Apps Script.

### As a library

The built files are kept in an Apps Script project: [j-kompact on Apps Script](https://script.google.com/d/1Whe0lZlplCNBUSvow-9gF1BO3cnC3FaEu_8YSCFwW3fxo5yG5-WUALDW/edit). A GitHub Action (`.github/workflows/push-gas.yml`) pushes the `main` branch there, and creates a new Apps Script version for every new tag (`v*`); the badge above shows the latest one.

1. In your Apps Script project, click `+` next to **Libraries** in the editor.
2. Paste the script ID:

   ```
   1Whe0lZlplCNBUSvow-9gF1BO3cnC3FaEu_8YSCFwW3fxo5yG5-WUALDW
   ```

3. Click **Look up**, choose a version and set an identifier, e.g. `K`.

**Pick a numbered version, not `HEAD (Development mode)`.** Every numbered Apps Script version is a release: its description is the tag (for example `v0.16.0`), and its changes are in the [CHANGELOG](CHANGELOG.md) and the [GitHub releases](https://github.com/jund-fauz/j-kompact/releases). `HEAD` is the latest push to `main`, which can hold changes that are not released yet, including breaking ones, and it changes without notice. Only the owners and editors of the library project can use `HEAD` anyway. To update, choose a higher version in the **Libraries** dialog after reading the CHANGELOG.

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
bun run build:gas   # creates dist/gas/*.js (Array.js, Date.js, String.js, ... and 0_Big.js)
```

The build uses no bundler: one `.js` file per source file, without the `import` / `export` lines, with the TypeScript types written as JSDoc (`@param`, `@return`), class fields compiled to ES2020, and the code formatted without semicolons, with 2 spaces and single quotes.

Copy `dist/gas/*.js` into your [clasp](https://github.com/google/clasp) project and run `clasp push`, or create one script file per built file (e.g. `Array.gs`) in the online editor and paste its content. Every function, constant and class becomes a global of the project: `initArray(values).extract(1)`. Rebuild and replace the files whenever you update j-kompact.

### Notes

- The project must use the **V8 runtime** (`"runtimeVersion": "V8"` in `appsscript.json`, the default for new projects).
- `log`, `wait`, `KDate.format` and `KString.formatDate` use `Logger.log`, `Utilities.sleep` and `Utilities.formatDate`.
- `Array.js` must be loaded before `Date.js`, which builds its month lists with `initArray` while it loads. The alphabetical order that clasp uses works.
- `0_Big.js` (a copy of the browser build of [big.js](https://github.com/MikeMcl/big.js), which defines the global `Big`) is needed by `sum` and `subtract` with `{ needPrecision: true }`. Its name makes it load before `Array.js`; the script only calls `Big` when they run, so any order works as long as the file is in the project.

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
bun run test:gas   # after build:gas: no type in dist/gas became any (TypeScript 7 and 5.9)
```

JSR publishes the TypeScript source in `src/` directly, so there is no build step for JSR.

| GitHub Action | Runs |
|---|---|
| `publish.yml` | Publishes to JSR when a `v*` tag is pushed |
| `push-gas.yml` | On a push to `main` that changes the source: the checks, `build:gas`, `clasp push` to the [Apps Script project](https://script.google.com/d/1Whe0lZlplCNBUSvow-9gF1BO3cnC3FaEu_8YSCFwW3fxo5yG5-WUALDW/edit) . On a `v*` tag it also creates an Apps Script version (described by the tag) and commits the new number of the Google Apps Script badge to `main`. Needs the `GAS_SCRIPT_ID` and `CLASPRC_JSON` (a `.clasprc.json` from `clasp login`) secrets |

## AI-assisted development

This package is developed with AI assistance (for tests, documentation and some bug fixes). All changes are reviewed and maintained by the author, and the package is released under the [MPL-2.0](LICENSE) license.
