# j-kompact

**English** | [Bahasa Indonesia](./README.id.md)

[![JSR](https://jsr.io/badges/@jund-fauz/j-kompact)](https://jsr.io/@jund-fauz/j-kompact)
[![JSR Score](https://jsr.io/badges/@jund-fauz/j-kompact/score)](https://jsr.io/@jund-fauz/j-kompact/score)

A utility library for manipulating data in JavaScript / TypeScript applications.
It adds richer `Array`, `Object`, `String`, and `Date` classes plus small helpers
for comparison, iteration, and logging, and it runs on **Node.js**, **Bun**, **Deno**,
and **Google Apps Script**.

- One-based indexing helpers (`get(1)` is the first item), which fit spreadsheet work.
- Chainable, in-place operations on `KArray` (`change`, `unique`, `lazyFlat`, `flatPush`, ...).
- Environment-aware `log`, `wait`, and `KDate.format`: they use `Logger`,
  `Utilities.sleep`, and `Utilities.formatDate` in Google Apps Script, and
  `console`, `Atomics.wait`, and `dayjs` elsewhere.
- Written in TypeScript and shipped with type declarations.

## Background

j-kompact was split out of `master-library`, an internal Google Apps Script utility library I maintain for spreadsheet automation. Much of its logic (array, object, string and date handling) never needed the Apps Script environment, so I extracted that part into a standalone package that runs natively in JavaScript. Spreadsheet work is one-based (row 1, column 1), so the helpers keep one-based indexing. The package still runs inside Apps Script, where logging, sleeping and date formatting go through `Logger` and `Utilities`, as well as in Node.js, Bun and Deno, which is why `log`, `wait` and `MLDate.format` detect the environment.

Design decisions:

- **One codebase, four runtimes.** Node.js, Bun, Deno and Google Apps Script, with a dedicated [Apps Script build](#using-with-google-apps-script).
- **Typed and ESM-only.** Written in TypeScript and published to [JSR](https://jsr.io/@jund-fauz/j-kompact) with type declarations; the older `1.0.x` npm package is no longer maintained.
- **Extend, don't replace.** `MLArray` extends the native `Array`, so existing array code keeps working.

Scope: this package contains generic tooling only. It holds no business rules, data or credentials from any project that uses it.

Timeline (from the git history): repository created on 2026-07-02, `0.3.3` released on JSR on 2026-11-11.

## Installation

Install from [JSR](https://jsr.io/@jund-fauz/j-kompact):

```bash
deno add jsr:@jund-fauz/j-kompact   # Deno
bunx jsr add @jund-fauz/j-kompact   # Bun
npx jsr add @jund-fauz/j-kompact    # npm
pnpm add jsr:@jund-fauz/j-kompact   # pnpm (10.9+)
yarn add jsr:@jund-fauz/j-kompact   # Yarn (4.9+)
```

```ts
import { initArray, initObject, initString, initDate } from '@jund-fauz/j-kompact'
```

> The `j-kompact` package on npm (`1.0.x`) is no longer maintained. New releases
> are published to JSR only.

The package is ESM-only.

Importing the package also adds two methods to `Array.prototype` at runtime:
`asKArray()` and `lazyFlat()`. In TypeScript code, prefer `initArray(array)`,
which is fully typed.

## Usage

### Array (`KArray`)

`KArray` extends the native `Array`, so every native method still works.

```ts
import { initArray, KArray, Descending } from '@jund-fauz/j-kompact'

const list = initArray([3, 1, [2, [4]]], { flatting: true }) // KArray [3, 1, 2, 4]

list.get(1)              // 3            (one-based)
list.get(-1)             // 4
list.get(1, 2)           // KArray [3, 1]
list.position(2)       // 3            (one-based indexOf, 0 if not found)
list.slice(2, 3)         // KArray [1, 2] (one-based start)
list.sort(Descending)    // KArray [4, 3, 2, 1]
list.sum()               // 10
list.minMax()            // [1, 4]

initArray(['a', 'b', 'c']).readableJoin()                // 'a, b, dan c'
initArray(['a', 'b', 'c']).readableJoin({ and: 'and' })  // 'a, b, and c'
initArray(['a', 'b']).readableJoin()                     // 'a dan b'

initArray([1, 1, 2, null]).unique()                      // KArray [1, 2]
initArray([1, 2, 3, 4]).filter(n => n % 2 === 0)         // new KArray: [2, 4] (native behavior)
initArray([1, 2, 3, 4]).change(n => n % 2 === 0)         // in-place: [2, 4]
initArray([1]).flatPush([2, [3]], 4)                     // in-place and chainable: [1, 2, 3, 4]
initArray(['0.1', '0.2']).sum()                          // 0.3

// 2D arrays (for example, spreadsheet values)
const rows = initArray([[1, 'a'], [2, 'b']])
rows.extract(1)    // KArray [1, 2]   (first column)
rows.toParam()     // [[1, 2], ['a', 'b']] (transpose)
rows.toObject()    // KObject { 1: 'a', 2: 'b' }

// Find ranges of consecutive matches (zero-based)
initArray(['x', 'a', 'a', 'y', 'a'], { withLog: false }).search('a') // [[1, 2], [4, 4]]

KArray.repeat('-', 3)  // KArray ['-', '-', '-']
;[1, 2].asKArray()     // KArray [1, 2]
```

`initArray` options: `flatting`, `deleteNull`, `unique`, `notSplitString`, `withLog`
(default `false`; set it to `true` to see the debug logs of `search` and `slice`).

> Since 0.2.0, `push` and `filter` behave like the native methods. Use `flatPush`
> and `change` for the chainable, in-place versions. See the
> [CHANGELOG](./CHANGELOG.md#020---2026-11-12).

### Object (`KObject`)

```ts
import { initObject, toJSObject, parse, isObject, isEmpty } from '@jund-fauz/j-kompact'

const user = initObject({ name: 'Jundi', city: 'Bandung' })

user.name                       // 'Jundi' (keys are also exposed as properties)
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

### String (`KString`)

```ts
import { initString, formatNumber, Or } from '@jund-fauz/j-kompact'

initString('nama lengkap').toCamelCase()              // 'namaLengkap'
initString('namaLengkap').normalizeFromCamelCase()    // 'Nama lengkap'
initString('hELLO').capitalize()                      // 'Hello'
initString('report.XLSX').endWith('.xlsx', { caseInsensitive: true }) // true
initString('never say never').includes('say', 'xyz', { logic: Or })   // true
formatNumber(7)                                       // '07'
```

### Date (`KDate`)

```ts
import { initDate, isDate } from '@jund-fauz/j-kompact'

const date = initDate({ year: 2026, month: 'JULI', date: 1 }) // also 'JUL' or 7

date.month       // 7 (one-based)
date.longMonth   // 'JULI'
date.shortMonth  // 'JUL'
date.lastDate    // 31
date.nextMonth() // new KDate, 1 August 2026
date.lastMonth() // new KDate, 1 June 2026

date.setDate(20).setMonth('SEPTEMBER').setHours(8, 30) // chainable
date.format('dd MMMM yyyy HH:mm')                      // timezone defaults to 'Asia/Jakarta'
date.format('yyyy-MM-dd', 'UTC')

isDate('1 Jul 2026')  // true
```

`initDate` accepts the same arguments as `new Date(...)`, a `Date` / `KDate`, or
a `{ year, month, date }` object whose missing parts are filled from today.

### Number

```ts
import { range } from '@jund-fauz/j-kompact'

range(1, 5)   // [1, 2, 3, 4, 5] (inclusive)
range(-1, 1)  // [-1, 0, 1]
range(5, 1)   // throws: 'until' should be greater than or equal to 'from'
```

### Comparison

```ts
import { isSame, sameWith, notSameWith, between, lowerThan, isTypeOf, Or } from '@jund-fauz/j-kompact'

isSame(1, 1, 1)                        // true
sameWith('a', 'a', 'b', { logic: Or }) // true
notSameWith('a', 'b', 'c')             // true
between(1, 2, 3)                       // true  (1 < 2 < 3)
between(1, 3, 3, '<<=')                // true  (1 < 3 <= 3); also '<=' and '<=<'
lowerThan(1, 2, 3)                     // true
isTypeOf('string', 'a', 1, { logic: Or }) // true
```

### Iteration

```ts
import { iterate, retry, Break, log } from '@jund-fauz/j-kompact'

// Callbacks that return a value: the values are collected
iterate(i => i * 2, { from: 1, until: 3 })   // [2, 4, 6]
iterate(i => (i === 3 ? Break : i), { until: 5 }) // [1, 2]

// Void callbacks: nothing is collected and iterate() returns undefined
iterate(i => { sheet.appendRow([i]) }, { until: 3 }) // appends rows 1, 2, 3
iterate(i => {
  if (i === 3) return Break  // Break still stops the loop
  log(i)
}, { until: 5 })             // logs 1, 2

const data = retry(() => fetchSomething(), {
  attempts: 3,         // default 3
  waitingInSec: 2,     // waits attempt * waitingInSec seconds between tries
  withReturnValue: true,
  fallback: []         // a value or a function, used after the last failure
})

// Void function: withReturnValue is false by default, so retry() returns undefined
retry(() => sendReport(), {
  attempts: 5,
  fallback: () => log('Report not sent') // called after the last failure, then the error is rethrown
})
```

When `withReturnValue` is not set, `iterate()` decides from the **first** call: it collects the results only if that call returns something other than `undefined`. Pass `withReturnValue: true` or `false` to choose explicitly. Without `withReturnValue: true`, `retry()` returns nothing and rethrows the last error after running a fallback function; with it, it returns the fallback (or its result) instead.

### Other helpers

```ts
import { trim, reverseBoolean, ifTrue, log, wait, templateLogError } from '@jund-fauz/j-kompact'

trim({ name: ' Jundi ', tags: [' a '] }, { useJsObject: true }) // { name: 'Jundi', tags: ['a'] }
reverseBoolean('TRUE')   // 'FALSE'
ifTrue(false, 'shown')   // ''
log('message', { a: 1 }) // Logger.log in Apps Script, console.log elsewhere
wait(1)                  // blocks for 1 second

try {
  doWork()
} catch (e) {
  templateLogError(e as Error, 'doWork', { prefixMessage: 'Sync failed', withThrow: false })
}
```

### Google Spreadsheet

```ts
import { toKDate, isYear } from '@jund-fauz/j-kompact'

toKDate(46204)  // KDate for 2026-07-01 (UTC) from a spreadsheet serial number
isYear('2026')   // true (valid range: 1999 - 2099)
```

## Using with Google Apps Script

Apps Script has no module system, so `import` does not work there. Instead, build
the library into plain Apps Script files (no bundler: `tsc` output with the
`import` / `export` lines removed):

```bash
git clone https://github.com/jund-fauz/j-kompact.git
cd j-kompact
bun install
bun run build:gas   # creates dist/gas/*.js (Array.js, Date.js, String.js, ...)
```

Then add the files to your Apps Script project:

- **With [clasp](https://github.com/google/clasp):** copy `dist/gas/*.js` into your
  clasp project folder and run `clasp push`.
- **In the online editor:** create one script file per built file (for example
  `Array.gs`) and paste its content.

Every function and constant becomes a global, so you can call it directly from
any other file in the project:

```js
function main() {
  const values = SpreadsheetApp.getActiveSheet().getDataRange().getValues()
  const names = initArray(values).extract(1)  // first column
  log(names.readableJoin())
  log(initDate().format('dd MMMM yyyy'))      // uses Utilities.formatDate
}
```

Notes:

- The project must use the **V8 runtime** (`"runtimeVersion": "V8"` in
  `appsscript.json`, the default for new projects).
- `log`, `wait`, and `KDate.format` automatically use `Logger.log`,
  `Utilities.sleep`, and `Utilities.formatDate`.
- `Array.js` must be loaded before `Date.js` (`Date.js` builds its month lists with
  `initArray` while it loads). The alphabetical order that clasp uses works.
- If the project is used as an **Apps Script library**, the other projects can call
  the functions and the constants (for example `MyLib.initArray(...)`), but not the
  classes: Apps Script does not expose a top-level `class` to library users. Use
  the `init*` functions instead of `KArray`, `KObject`, `KString`, and `KDate`.
- Rebuild and replace the files whenever you update j-kompact.

## Reporting issues

Found a bug, have an idea, or spotted a mistake in the docs?
[Open an issue](https://github.com/jund-fauz/j-kompact/issues/new/choose) and pick
the matching form:

- **Bug report**: something doesn't work as expected.
- **Feature request**: a new helper or an improvement to an existing one.
- **Documentation**: the README or the API docs are wrong, missing, or unclear.

Before opening one:

1. Search the [existing issues](https://github.com/jund-fauz/j-kompact/issues?q=is%3Aissue)
   to avoid duplicates.
2. Check that the problem still happens with the
   [latest version on JSR](https://jsr.io/@jund-fauz/j-kompact).
3. For a bug, include the smallest code snippet that reproduces it, the runtime
   (Node.js, Bun, Deno, or Google Apps Script), and the full error message.

Issues can be written in English or Bahasa Indonesia.

## Development (for contributors)

This section is for working on j-kompact itself. You don't need it to use the
library.

```bash
git clone https://github.com/jund-fauz/j-kompact.git
cd j-kompact
bun install      # install dependencies
bun run test       # run the test suite (Vitest)
bun run typecheck  # check types in src/ and tests/
```

JSR publishes the TypeScript source in `src/` directly, so there is no build step.

See [CHANGELOG.md](./CHANGELOG.md) for the release history.

## AI assistance

This project is developed with the help of AI tools (for tests, documentation, and
some bug fixes). All changes are reviewed and maintained by the author.

## License

[MPL-2.0](./LICENSE)
