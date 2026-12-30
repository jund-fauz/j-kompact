# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

> Versioning was restarted from `0.1.0`. The previously published `1.0.x` releases
> are superseded by this line and should be considered pre-release history.
> `1.0.0` on JSR was published by mistake and is yanked: its content is `0.4.0`.

## [Unreleased]

## [0.20.0] - 2026-12-30

### Changed

- **Breaking (types):** `initObject({ ... })` keeps the written keys in the type of `object`, so the editor goes from
  `const { name } = initObject({ name: 'Jundi' }).object` to the key and finds its usages
  ([0022](notes/decisions/0022-initobject-mengingat-key.md)). A variable that holds it no longer accepts an `initObject()` with other
  keys, unless it has a type (`KObject<string>`). Nothing changes at run time.
- `buildGas()` is almost three times as fast (69 s → 25 s here): ts-to-jsdoc no longer checks the types of the whole program for every
  file, and runs in up to 4 processes, depending on the free memory. The built files are the same.

### Tests

- `tests/Overload.test.ts`: the types of `initObject()`.

## [0.19.1] - 2026-12-30

The Apps Script build keeps the overloads of methods and the optional parameters, which 0.19.0 still lost
([0021](notes/decisions/0021-overload-gas-dari-sumber.md)). Nothing changes at run time or in the TypeScript package.

### Fixed

- Apps Script build: methods keep their overloads (`KArray.get()`, `random()`, `KObject.keyOf()`, ...). Only the ones of functions were
  kept, so the result types of 0.19.0 that follow the options did not reach the projects that use the library.
- Apps Script build: a rest parameter of an overload accepts many values again.
- Apps Script build: optional parameters without a default stay optional (`[orderBy]`). TypeScript 7 took them for required, and
  therefore rejected a `KArray` where an array is expected.
- Apps Script build: the optional items of a rest tuple (`[string, string?]`) no longer make the parameter `any` in TypeScript 5.9.
- `test:gas` compares arrays by their items only, because comparing all methods can be too deep for TypeScript 7
  (`Instantiations of type 'DotValue' appear infinitely circular`).

### Documentation

- Every parameter and every `options` key of the functions and methods is described in the JSDoc.

### Tests

- `test:gas` also compares the number of overloads in the built files with the source (`checkGas({ srcDir })`).

## [0.19.0] - 2026-12-30

The types of the Apps Script build are the ones of the source again, in OpenIDEA with TypeScript 7 and 5.9
([0020](notes/decisions/0020-jsdoc-gas-terbaca-openidea.md)), and the result types follow the options.

### Added

- `bun run test:gas` (`scripts/check-gas.ts`): checks that no function, method, field, or variable of the built Apps Script files became
  `any`, with TypeScript 7 and 5.9. On GitHub Actions the problems are warnings and a table in the summary of the run. Other projects
  can import `checkGas()` / `reportGas()` for their own build.

### Changed

- **Breaking (types):** the result type now follows the options and the number of values (overloads); nothing changes at run time.
  - `iterate()` with `withReturnValue: true` gives `T[]`, with `false` `undefined`; a returned `Break` is no longer part of `T`.
  - `retry()` with `withReturnValue: true` gives the result or the fallback, without it `void`.
  - `KArray.get()`, `KArray.extract()`, `KObject.get()`, `KObject.keyOf()`: one value gives one result, several give a `KArray`.
    `extract()` is now typed with the cells of the rows, and accepts an index together with its options.
  - `KArray.random()` / `KObject.random()`: one item without `count`, a `KArray` / `KObject` with it.
  - `KArray.unwrap()`, `reverseBoolean()`, `KString.normalizeFromCamelCase(LowerCase | UpperCase)` follow the type of their argument.
  - `templateLogError()` gives `never`, unless `withThrow` is `false` or only known at run time (`void`).

### Fixed

- Apps Script build: the `@template` tags of overloaded functions (`initArray`, ...) are above `@overload`, so TypeScript reads
  their types; `initArray(...)` was `any` in the projects that use the library.
- Apps Script build: class fields keep the type of their declaration (`@type` at `this.x = ...`); in TypeScript 7 every field of a
  class such as `SpreadsheetManipulation` was `any`.
- Apps Script build: optional parameters of overloaded functions stay optional (`[options]`), so `initArray([1])` is no longer
  reported as missing an argument.
- Apps Script build: generic types keep their type parameters and types with only an index signature keep it, so `KObject.undot()`
  is no longer `KObject<any>`.

### Tests

- `tests/gas-jsdoc.test.ts` (the JSDoc of the Apps Script build) and `tests/Overload.test.ts` (the overloads).

## [0.18.0] - 2026-12-29

`sum` and `subtract`, as functions and as `KArray` methods, now take the same values and both have `needPrecision`
([0019](notes/decisions/0019-sum-dan-subtract-konsisten.md)).

### Added

- `needPrecision` (default `false`) for `KArray.subtract()` and the functions `subtract(...values)` and `sum(...values)`: `true` calculates
  exactly with big.js and returns a decimal string (`subtract(0.3, 0.1, { needPrecision: true })` → `'0.2'`). `KArray.sum()` already had it.

### Changed

- `subtract(...values)` calls `KArray.subtract()`; the result is the same.

### Fixed

- `KArray.sum()`, `KObject.sum()` and `sum(...values)` count `undefined` as `0`; it gave `NaN`.
- `KArray.sum()` and `KObject.sum()` include nested arrays, like the function `sum`: `initArray([1, [2, 3]]).sum()` → `6`; it gave `NaN`.
  The array itself is not changed.
- `KArray.subtract()` counts `undefined` as `0`, like the function `subtract`; it gave `NaN`. The first item is now the start value
  (it was added twice afterwards), so decimals give the same result as the function: `initArray([0.3, 0.1]).subtract()` equals `subtract(0.3, 0.1)`.
- Types: `sum(...values)` and `subtract(...values)` accept what they handle at run time: `null`, `undefined`, readonly arrays and deeper nested arrays.
  `needPrecision` can be a `boolean` that is only known at run time (the result is `number | string`).

### Tests

- `sum` and `subtract` (functions and methods) with `null` / `undefined`, nested arrays and `needPrecision`; their types.

## [0.17.1] - 2026-12-29

### Fixed

- `sameWith` no longer sorts the compared arrays in place: it compares sorted copies, so the arrays you pass keep their order.
- `subtract(...values)` counts `undefined` as `0`, like `null`; it gave `NaN`.

### Documentation

- README: `subtract` with one value returns a number (it said a string stays a string with `positive: false`).

### Tests

- `sameWith` keeps the order of both arrays; `subtract` with `null` / `undefined`.

## [0.17.0] - 2026-12-29

`min` and `diff` are new, and `match` (`@experimental`) takes a list of `[key, value]` pairs, with callback keys,
callback values and a `fallback`. The math functions are in one file, and the language code is split so that the files
no longer import each other in a circle ([0018](notes/decisions/0018-operation-ke-math-dan-language-base.md)).

### Added

- `min(...values)`: the smallest number, nested arrays flattened (`min()` gives `Infinity`).
- `diff(aNumber, anotherNumber)`: the distance between two numbers (`Math.abs(aNumber - anotherNumber)`).

### Changed

- **Breaking (`@experimental`):** `match(what, keyAndValue, fallback)` takes an array of `[key, value]` pairs instead of an object:
  `match('b', [['a', 1], ['b', 2]])` → `2`. A key matches when it is `===` `what` (keys can be of any type), or, when it is
  a function, when it returns a truthy value for `what`. A value that is a function is called with `what` for the matching pair
  only (use `() => fn` to return a function). `fallback` (default `undefined`, a function is called with `what`) is returned only
  when no key matches; a matching `null` / `undefined` value is returned as it is.
- `sum`, `subtract` and `max` moved from `Operation.ts` to `Math.ts`; their names and behavior are the same.
  In Google Apps Script `Operation.js` is gone: remove it from a project that copies `dist/gas` (its functions are in `Math.js`).
- `setLanguage` moved from `Date.ts` to `Language.ts`. `languages`, `getLanguage` and `localize` are in the new `LanguageBase.ts`,
  which imports nothing. The exports of the package are the same. In Google Apps Script add `LanguageBase.js` to a project that copies `dist/gas`.

### Documentation

- Every function and method has a JSDoc description, and the descriptions that did not match the code were corrected
  (`cut`, `cutAfter`, `cutBefore`, `readableJoin`, `unique`, `splitIn`, `initObject`, `toJSObject`, `diffMonthWith`,
  `createDatesUntil`, `isDate`, `isYear`, `sum`, `trim`, ...).
- README: `initObject` copies the keys of the object (it said the object was not copied); `diffMonthWith` documents its formula
  (a negative result is not a count of full months).

### Tests

- `match`: pairs, `===` keys, callback keys and values, `fallback` (also as a function, and not used for a matching `null`).
- `min` and `diff`; the tests of `Operation.test.ts` moved to `Math.test.ts`.

## [0.16.0] - 2026-12-29

No `any` is left in the types: they follow what the code does at run time ([0017](notes/decisions/0017-tanpa-any.md)).
Code that relied on `any` may need a type or a narrowing now, so this release is breaking for TypeScript users.

### Changed

- **Breaking (types):** results that were `any` are now typed after the input:
  `first()` / `last()` (`KArray` and `KObject`) and `KObject.pull()` give `T | DefaultValue<D>` (a default that is a function gives its return value),
  `mode()` gives `KArray<T> | null`, `collapse()` gives `KArray<ArrayElement<T>>`, `flatten()` the item type at that depth,
  `combine(values)` gives `KObject<V | undefined>` (a missing value is `undefined`, extra values are ignored),
  `toArray()` gives plain values (`Plain<T>[]` / `Record<string, Plain<T>>`), `dot()`, `undot()`, `collapseWithKeys()`,
  `mergeRecursive()` and `replaceRecursive()` give their value types, and `when` / `unless` / `whenEmpty` / `whenNotEmpty`
  give the callback result or the array / object itself.
- **Breaking (types):** `initArray([{ a: 'x' }])` is a `KArray<{ a: 'x' }>` (it was `KArray<'x'>`), and `initArray(value)` for
  a non-array is typed after the runtime: a string is split into strings, another iterable gives its items, any other value is wrapped.
- **Breaking (types):** `KArray.where(key, value)` / `except(key, value)`: `key` must be a key of the item and `value` must have
  the type of `item[key]` (both are compared with `===`). `before(value, true)` / `after(value, true)` need a value of the item type.
- Parameters that accept anything at run time are `unknown` (`isArray`, `isString`, `isDate`, `isObject`, `isYear`, `toString`,
  `log`, `containOneOf`, `isSame`, `notSameWith`, `isTruthy`, `isFalsy`, and the value form of `reject`, `takeUntil`, `takeWhile`,
  `skipUntil`, `skipWhile`, `before`, `after`). `isTypeOf(type)` takes a `TypeOfResult` instead of any string.
- `reject`, `takeUntil`, `takeWhile`, `skipUntil`, `skipWhile`, `before`, `after`, `findIndexInOrder`, `search` and `KArray.repeat`
  have a callback overload and a value overload, so the callback parameters are typed.
- `get(...at)` is typed with its `{ defaultIndex }` option and array indexes, `search` with values of any item type
  (it returns `Array<[number, number]>`), `between` with `null` / `undefined` (counted as `0`), `keyOf` with arrays,
  `flatPush` with nested arrays and the `{ many }` option, `KArray.repeat(fn)` with `(undefined, index) => T`,
  and `retry` with the type of its `fallback`.
- `subtract` converts every item with `Number`: `subtract('5', { positive: false })` gives the number `5`
  (it gave the string `'5'`).

### Fixed

- Apps Script build: the JSDoc of overloaded methods and functions (such as `sum` and `take`) is kept in `dist/gas`.

## [0.15.0] - 2026-12-25

### Changed

- **Breaking:** the factories are back to the master-library names: `initKArray()`, `initKObject()`, `initKDate()`
  and `initKString()` are renamed to `initArray()`, `initObject()`, `initDate()` and `initString()`
  ([0016](notes/decisions/0016-factory-init-tanpa-k.md)). There is no alias for the `initK*` names.

## [0.14.0] - 2026-12-23

`KArray` and `KObject` keep only the methods that work on the items / values themselves. The field-based Laravel methods move to the `Collection` class of fluent-ts, which extends `KArray` ([0015](notes/decisions/0015-karray-hanya-array.md)).

### Changed

- **Breaking:** `KArray.where(key, val)` is back to its `0.10.0` form: the **first** item whose `item[key] === val` (a plain key, strict comparison), or `undefined`. `where(key)` and `where(key, operator, value)` are removed.
- **Breaking:** `KArray.filter(predicate)` needs the callback again (`0.10.0`); `filter()` without a callback no longer drops the falsy items.
- **Breaking:** `KArray.unique()`, `max()` and `min()` take no argument again (`0.10.0`); `unique(retriever)`, `max(retriever)` and `min(retriever)` are removed.
- **Breaking:** `KArray.sum()` is back to `sum(): number` (`0.10.0`); `sum(retriever)` and `sum(retriever, options)` are removed. **Deliberate exception:** `sum({ needPrecision: true })` (exact big.js sum of the items, a decimal string) stays, and so do the `big.js` dependency and `dist/gas/0_Big.js`. `sum({ needPrecision: false })` is the same as `sum()`.
- **Breaking:** `avg`/`average`, `median`, `mode`, `countBy`, `duplicates`, `contains`, `containsStrict`, `doesntContain` and `implode` of `KArray` and `KObject` keep only their value form (deliberate exception): `avg()`, `average()`, `median()`, `mode()`, `countBy()`, `duplicates()`, `contains(value)`, `containsStrict(value)`, `doesntContain(value)`, `implode(glue)`. The field / callback forms are removed (`contains(callback)`, `contains(key, value)`, `contains(key, operator, value)`, `implode(field, glue)`, `avg('field')`, ...); a function given to `contains` is now compared as a value.
- **Breaking:** `KObject.sum` keeps only `sum()` and `sum({ needPrecision })` of the values; `sum(retriever, ...)` is removed.
- Methods that build a new array (`clone`, `add`, `toSorted`, `toReversed`, `with`, `toSpliced`, `wrap`, `toParam`, `indexes`, `chunk`, `zip`, `crossJoin`, `sliding`, `split`, `splitIn`, `chunkWhile`, `collapse`, `flatten`, `multiply`, `pad`, `random(count)`, `popMany`, `shiftMany`, `mode`, the groups of `mapToGroups`, ...) create it with the class of the array (`Symbol.species`), so a subclass of `KArray` gets its own class back. `KArray.range` / `KArray.times` use the class they are called on. Nothing changes for `KArray` itself.

### Removed

- **Breaking:** from `KArray`: `whereStrict`, `whereIn`, `whereInStrict`, `whereNotIn`, `whereNotInStrict`, `whereBetween`, `whereNotBetween`, `whereNull`, `whereNotNull`, `pluck`, `firstWhere`, `groupBy`, `keyBy`, `sortBy`, `sortByDesc`, `partition`, `firstOrFail`, `sole`, `hasMany`, `hasSole`, `everyWhere`. Use the fluent-ts `Collection`, or the native `find` / `filter` / `map` / `every`.
- **Breaking:** from `KObject`: `whereStrict`, `whereIn`, `whereInStrict`, `whereNotIn`, `whereNotInStrict`, `whereBetween`, `whereNotBetween`, `whereNull`, `whereNotNull`, `pluck`, `firstWhere`, `groupBy`, `keyBy`, `sortBy`, `sortByDesc`, `max`, `min`, `unique`, `partition`, `firstOrFail`, `sole`, `everyWhere`.
- The Apps Script build (`dist/gas/Array.js`, `Object.js`) loses the same methods.

## [0.13.0] - 2026-12-23

### Changed

- **Breaking:** `KObject.keys` / `values` / `entries` are no longer cached: each read builds a new `KArray` from `object`, so it follows direct changes to `object`, and changing the returned `KArray` no longer changes later reads. The public fields `entriesVersion`, `keysVersion` and `valuesVersion` are removed. `reset()` stays but does nothing (returns the `KObject`).
- `_init` and `add` merge into `object` in place instead of replacing it with a spread copy, so references to `object` see the change and large merges no longer copy the whole object. The constructor still copies the object it is given. A `__proto__` key stays a plain key.

## [0.12.0] - 2026-12-23

### Changed

- **Breaking:** `KObject` no longer copies its keys to properties: `initKObject({ name: 'Jundi' }).name` is `undefined`. Read every value with `get('name')`. `_init`, `add`, `set`, `put` and `delete` only change `object`, and the `[key: string]: any` index signature is removed from the `KObject` type.

## [0.11.0] - 2026-12-23

### Added

- Laravel Collection methods for `KArray` (list) and `KObject` (associative data), see "Collection methods" in the README. `KArray` callbacks receive `(value, index)`, `KObject` callbacks `(key, value)`. New names: `indexes()`, `popMany(count)`, `shiftMany(count)`, `joinWith(glue, finalGlue)`, `everyWhere(...)`, `take(count)` / `take(offset, length)`, plus the Laravel names that were free (`first`, `last`, `firstWhere`, `groupBy`, `pluck`, `sortBy`, `chunk`, `zip`, `avg`, `median`, `when`, ...). `KObject` also gets `has`, `put`, `forget`, `pull`, `getOrPut`, `only`, `except`, `merge`, `dot`, `undot`, and more.
- `groupBy(retriever, { preserveKeys: true })` on `KArray` and `KObject`: each group is a `KObject` that keeps the original keys (indexes for `KArray`).
- `KObject.default(valueOrCallback)`: a clone whose `get()` falls back to the default for `null` / `undefined` / missing keys (a function is called with `(key, value)`).
- `KArray.sum(retriever?, { needPrecision })`: sums a field or callback result; `needPrecision: true` sums exactly with big.js and returns a decimal string. `KArray.unique`, `max` and `min` accept a field name or callback too (`unique(retriever)` returns a new `KArray`; `unique()` without an argument still changes the array in place).
- `build:gas` copies the browser build of big.js to `dist/gas/0_Big.js` (new `copyFiles` option of `buildGas`).
- Dependency: `big.js` (dev: `@types/big.js`).

### Changed

- **Breaking:** `KArray.where` is now Laravel's `where`: it returns a `KArray` of **all** matching items and accepts an operator (`where(key, operator, value)`). The old behaviour (the first matching item) is `firstWhere(key, value)`.
- `KArray.filter()` without a callback drops the falsy items; with a callback it is the native `filter`.
- `KArray.toSorted`, `toReversed`, `with` and `toSpliced` return a `KArray` (the native ones return a plain `Array`). `toSorted()` without a callback sorts numbers as numbers.
- `KObject.get()` reads `object[key]` instead of the property, so keys named like `KObject` members still work.

## [0.10.0] - 2026-12-22

### Added

- `KArray.flatMap()` is typed to return a `KArray` (like `map()` and `filter()`), and its callback gets the
  `KArray` as its third argument.

### Changed

- **Breaking:** `initObject()`, `initDate()` and `initString()` are renamed to `initKObject()`, `initKDate()`
  and `initKString()`, matching `initKArray()`.

## [0.9.2] - 2026-12-22

### Fixed

- Apps Script build: the JSDoc of `dist/gas` is read by WebStorm. Conditional types in `@typedef` are kept whole,
  `typeof X` is kept, generic classes get their `@template` tags, and cut inferred `@type` tags are dropped.
- `NestedArray` (the type of `wrap`) is written level by level up to 10 levels (a deeper or unknown depth gives
  `T | unknown[]`), and `ShortMonth` / `LongMonth` list the month names of every language, so WebStorm reads them too.
  `DateObject.month` accepts the month names of every language.

## [0.9.1] - 2026-12-22

### Changed

- CI: a new tag (`v*`) creates an Apps Script version (described by the tag name) and sets the Google Apps Script badge of the READMEs to it.
  The code is the same as `0.9.0`.

## [0.9.0] - 2026-12-22

### Changed

- Types: `KArray.from` has one signature (`from(arrayLikeOrIterable, mapfn?, thisArg?)`) and returns a `KArray`;
  `lazyFlat()` returns a `KArray`; `wrap(dimension)` / `wrapInside(dimension)` are typed with the depth;
  `extract()` returns `undefined | T | KArray<T>` instead of `any`; `KObject.fromEntries`, `map`, `filter`, `reverse`
  and `convertValueAs` are typed after their values.
- Types: `KString.includes` accepts numbers and arrays of values, with the `{ logic }` option last
  (numbers are searched as text).

## [0.8.0] - 2026-12-21

### Changed

- The `callbackFunction` type is renamed to `CallbackFunction` in the source; it is still exported as `callbackFunction`.
- Types: `map` and `filter` of `KArray` always return a `KArray`, `cut()` always returns a `KArray`,
  `mapToObject(callback)` returns `KObject<U>`, `mapCast(callback)` and `toObject()` are typed after the items.
- CI: pushing to Apps Script no longer creates an Apps Script version; versions and the badge are made by hand.

## [0.7.0] - 2026-12-20

### Added

- `KObject.toJSON()`: a copy of the plain `object`, so `JSON.stringify(kObject)` gives the object's keys
  instead of the `KObject` fields (`entriesVersion`, `keysVersion`, ...).

## [0.6.0] - 2026-12-20

> Same content as `0.5.1`, which is removed from JSR: a new feature is a MINOR release while the version is `0.x`.

### Added

- `buildGas()` puts a `<name>.types.ts` file (type declarations only) into `<name>.js`, before its code,
  so the Apps Script build keeps one file per code file. It fails if a types file has no code file.

### Changed

- Type declarations are moved to `src/<name>.types.ts` files. The public types (`callbackFunction`, `OrderBy`,
  `Logic`, `TypeOfResult`, `StringBoolean`, `DateObject`, `Language`, `CallableKArray`) are still exported.
- The TypeScript `target` and `lib` are `ES2025` (no `dom`), the APIs the Apps Script runtime supports.

## [0.5.0] - 2026-12-20

### Changed

- **Breaking:** `initArray()` is renamed to `initKArray()`, so the name tells what it returns.

## [0.4.1] - 2026-12-20

### Changed

- The README, JSDoc and build comments no longer refer to the internal library j-kompact was split from.

## [0.4.0] - 2026-12-20

### Added

- The Apps Script build (`scripts/build-gas.ts`, `scripts/gas-jsdoc.ts`) is published to JSR
  with the source, so another project (kompact-auto) can download the build of the same version.
- Languages (`'id'` by default, `'en'`): `setLanguage` (also `'auto'`, from the user's
  locale), `getLanguage`, `localize`, `languages` and `monthNames`. The month names,
  the conjunction of `readableJoin`, error messages and logs follow the language.
- `initDate` and the `month` setter read month names of every language.
- `build:gas` script that builds the library into plain Google Apps Script files
  (`dist/gas/*.js`, one per source file) without a bundler: `tsc` output with the
  `import` / `export` lines removed, so every function and constant is a global.
  Plus a "Using with Google Apps Script" guide in the README.
- `MLArray`: `sliceAfter`, `sliceBefore`, `sliceByValue`, `delete`, `clone`, `add`,
  and `log`. `Array.prototype.delete` for native arrays.
- Array helpers `repeat`, `unique`, and `merge`.
- Comparison helpers `containOneOf`, `isTruthy`, and `isFalsy`.
- `sum`, `subtract`, and `max` for many values (nested arrays are flattened).
- `roundup` and `rounddown`.
- `match` (experimental): returns the value of the matching key.
- `sentence`, and the `Capitalize`, `LowerCase`, and `UpperCase` modes are now exported.
- `MLDate.diffMonthWith` and `MLDate.createDatesUntil`, with the `Monthly` constant.
- `MLString.formatDate`: parses the text as a date and formats it.
- `notSplitString` option for `initArray`.
- `formatDate(date, format, timezone)`: formats a date with `Utilities.formatDate`
  in Google Apps Script, or `dayjs` elsewhere (used by `MLDate.format`).
- `TypeOfResult` type for `MLArray.isTypeOf`.
- `shortMonths` and `longMonths` (Indonesian month names) are now exported.
- `KObject.keys` / `values` / `entries` can also be called as methods
  (`object.keys()`), next to the property form (`object.keys`).
- `buildGas()` is exported by `scripts/build-gas.ts`, so another project can build its
  own `src/` into Apps Script files the same way.

### Changed

- **Breaking:** renamed methods:
  - `KArray`: the one-based `slice` -> `cut`, `sliceAfter` -> `cutAfter`,
    `sliceBefore` -> `cutBefore`, `sliceByValue` -> `cutBetween`,
    `getValueWhere` -> `where`, `getValuesExcept` -> `except`.
    `KArray.slice` is the native, zero-based `slice` again (it still returns a `KArray`).
  - `KObject`: `getKeyByValue` -> `keyOf`, `map` (to a `KArray`) -> `mapToArray`,
    `reEntries` (to a `KObject`) -> `map`.
- `getOptions` is marked `@internal`.
- **Breaking:** the classes are renamed from the `ML` prefix to the `K` prefix:
  `MLArray` → `KArray`, `MLObject` → `KObject`, `MLString` → `KString`, and
  `MLDate` → `KDate`. The other names follow: `asMLArray()` → `asKArray()`,
  `toMLDate()` → `toKDate()`, the `mlArray` / `mlObject` constants → `kArray` /
  `kObject` (now holding `'KArray'` / `'KObject'`), and the `MLArrayOptions` type →
  `KArrayOptions`.
- **Breaking:** `initDate(year, month, ...)` now takes a one-based month
  (`initDate(2026, 7, 1)` is July) and also accepts a month name
  (`initDate(2026, 'JUL', 1)`). Month names are case-insensitive.
- **Breaking:** `initArray` splits a string by `', '`
  (`initArray('a, b')` is `['a', 'b']`). Pass `notSplitString: true` to keep it whole.
- **Breaking:** `MLArray.locationOf` is renamed to `position`.
- **Breaking:** `isDate` returns `false` for date strings outside the years 1999 - 2099.
- **Breaking:** `KObject.add` only adds new keys: `add(otherObject)` or `add(key, value)`,
  and throws when a key already exists (use `set` to change a value). It returns the `KObject`.
- `KObject._init(otherObject)` merges another object into this one
  (`{ ...object, ...otherObject }`), and the properties now get the latest value of every key.
- `KObject.keys` / `values` / `entries` read as a property now give a callable wrapper
  of the `KArray` (`instanceof KArray` is still `true`); deep-equality checks should
  compare the called form (`object.keys()`).
- `withLog` now defaults to `false` in `initArray` / `MLArray` and `sameWith`:
  no debug logs unless `withLog: true`.
- `sameWith` compares arrays by their sorted values, and reads the last value as
  options only if it has `withLog` or `logic`.
- `retry` logs every failed attempt, including the last one, with the stack trace.
- `toString` is a function (`toString(param)`) instead of an alias of `JSON.stringify`,
  so it takes only the value to convert.
- `MLObject` keeps its caches in public properties (`entriesVersion`, `keysVersion`,
  `valuesVersion`) with a public `reset()`, instead of private fields (`#`), because
  Google Apps Script does not support private fields. `reverse()` returns a new
  `MLObject` every time (no cache).

### Fixed

- Error messages are in Indonesian by default (`slice`,
  `reverseBoolean`, `toKDate`); the English ones are given with `setLanguage('en')`.
- `containOneOf` with an array as `value` crashed (`value.trim is not a function`).
  Now it is `true` when one of the items contains one of the values.
- The Apps Script build no longer starts the files with `'use strict'`, and a `#` inside a comment is no longer taken for a private field.
- `log` in Google Apps Script writes arrays as JSON (`[1,[2]]`),
  instead of `1,2`.
- `MLArray.flatPush(..., { many: true })` pushed every value again for each item
  of the array. Now every argument is pushed once, one level deep.

### Removed

- Unreachable `MLDate` / `Date` cases in `initDate` (they are handled by the
  general case).

## [0.3.3] - 2026-11-12

No changes to the library code. This release updates the README shown on JSR.

### Added

- Issue forms on GitHub for bug reports, feature requests, and documentation,
  plus a "Reporting issues" section in the README.
- `typecheck` script (`tsc --noEmit`) that checks `src/` and `tests/`. The publish
  workflow now runs it before the tests.

### Changed

- The README now uses JSR as the main installation source (Deno, Bun, npm, pnpm,
  and Yarn), imports every example from `@jund-fauz/j-kompact`, and notes that
  the `j-kompact` package on npm is no longer maintained.
- The README development section is now aimed at contributors and documents the
  release flow.

## [0.3.2] - 2026-11-12

### Changed

- Error and log messages are now in English:
  - `MLArray.slice`: `Start / end must not be 0`
  - `reverseBoolean`: `Invalid boolean string: <value>. Expected 'TRUE' or 'FALSE'`
  - `toMLDate`: `<value> is not a valid spreadsheet date number`
  - `MLObject.convertValueAs`: logs `Invalid type: <type>`
- The debug log of `MLArray.search` now shows `Function Name: search` (was `getIndexes`).

## [0.3.1] - 2026-11-12

### Added

- JSDoc for every exported symbol and a module doc with an example, so the
  documentation on JSR is complete.
- GitHub Actions workflow that tests and publishes to JSR on every `v*` tag,
  with provenance.

### Fixed

- All public APIs now have explicit types, so JSR no longer reports slow types.
  Node.js users installing from JSR now get `.d.ts` files, and type checking is
  faster.
- More accurate return types: `MLArray.repeat` returns `MLArray<T>` (was `T[]`),
  `MLArray.findIndexInOrder` returns `number | undefined` (was `undefined`),
  `MLDate.format` returns `string` (was `any`), and `MLArray.mapToObject` returns
  `MLObject<any>` (was `any`).

## [0.3.0] - 2026-11-12

### Added

- Published on JSR as [`@jund-fauz/j-kompact`](https://jsr.io/@jund-fauz/j-kompact)
  (`jsr.json`). Releases `0.1.0` and `0.2.0` were published there as well.

### Changed

- **Breaking:** `MLArray.readableJoin` now puts the separator before the last
  conjunction when there are three or more items (`'a, b, dan c'` instead of
  `'a, b dan c'`). Two items are still joined without a separator (`'a dan b'`).

## [0.2.0] - 2026-11-12

### Added

- **Number** — `range(from, until)` returns an inclusive sequence of numbers and
  throws if `until` is lower than `from`.
- `MLArray.flatPush` — flattens the given values, pushes them in batches, and
  returns the `MLArray` itself for chaining (the behavior `push` had in 0.1.0).
- `MLArray.change` — filters the array in-place and returns the same `MLArray`
  (the behavior `filter` had in 0.1.0).

### Changed

- **Breaking:** `MLArray.push` is no longer overridden. It behaves like the native
  `push` and returns the new length. Use `flatPush` for the old chainable,
  flattening behavior.
- **Breaking:** `MLArray.filter` now behaves like the native `filter`: it returns a
  new `MLArray` and leaves the original untouched. Use `change` to filter in-place.

### Removed

- **Breaking:** `MLArray.immutableFilter`. Use `filter` instead.

### Fixed

- `MLObject.filter` works again after the `immutableFilter` removal.
- `flatPush` now flattens nested values, so `flatPush([2, [3]], 4)` pushes
  `2, 3, 4`. Before this fix the nested arrays were pushed as they were.

## [0.1.0] - 2026-11-12

First release of the restarted version line.

### Added

- **Array** — `MLArray` (extends `Array`) with one-based helpers and chainable,
  in-place operations: `init`, `repeat`, `findIndexInOrder`, `mapToObject`,
  `castToString`, `mapCast`, `locationOf`, one-based `slice` and `get`,
  `readableJoin`, chainable `push`, in-place `filter` plus `immutableFilter`,
  `batch`, `lazyFlat`, `addAfter`, `deleteNull`, `search`, `getValueWhere`,
  `getValuesExcept`, `wrap`, `wrapInside`, `unique`, `toParam`, `extract`,
  `sort` (`Ascending` / `Descending` / compare function), `toObject`, `iterate`,
  `sum`, `subtract`, `max`, `min`, `minMax`, `isTypeOf`.
- Array helpers: `initArray`, `isArray`, `isAllArray`, `isIterable`, `flat`,
  `wrap`, `lazyWrap`, `getOptions`, and the `Array.prototype.asMLArray` /
  `Array.prototype.lazyFlat` extensions (typed through `global.d.ts`).
- **Object** — `MLObject` with cached `entries` / `keys` / `values`, `reverse`,
  `reEntries`, `forEach`, `map`, `filter`, multi-key `get`, `getKeyByValue`,
  `delete`, `set` (single key, key/value lists, or a record), `convertValueAs`,
  `add`; helpers `initObject`, `isObject`, `isEmpty`, `parse`, `toJSObject`.
- **String** — `MLString` with `toCamelCase`, `normalizeFromCamelCase`,
  `capitalize`, multi-value `includes`, `endWith` (logic and case-insensitive
  options), `formatNumber`, JSON-safe `toJSON`; helpers `initString`,
  `isString`, `toString`, `formatNumber`.
- **Date** — `MLDate` (extends `Date`) with getters (`miliseconds`, `seconds`,
  `minutes`, `hours`, `date`, `lastDate`, one-based `month`, `shortMonth`,
  `longMonth`, `year`), setters (`date`, `month` by number or Indonesian month
  name, `year`), chainable `setHours` / `setDate` / `setMonth`, `lastMonth`,
  `nextMonth`, and timezone-aware `format` (uses `Utilities.formatDate` in Google
  Apps Script, `dayjs` elsewhere); helpers `initDate`, `isDate`.
- **Comparison** — `isSame`, `sameWith`, `notSameWith`, `between`, `lowerThan`,
  `isTypeOf`, all supporting `And` / `Or` logic.
- **Boolean** — `reverseBoolean` (also for `'TRUE'` / `'FALSE'` strings), `ifTrue`.
- **Iteration** — `iterate` (a configurable `for` loop with `Break`), `retry`
  (attempts, delay, fallback).
- **Manipulation** — deep `trim` for strings, arrays, and objects.
- **Dynamic** — environment-aware `log` and `wait` for Node.js / Bun and
  Google Apps Script.
- **Error** — `templateLogError`.
- **Google Spreadsheet** — `toMLDate` (spreadsheet serial number to `MLDate`),
  `isYear`.
- Type constants: `Ascending`, `Descending`, `And`, `Or`, `mlArray`, `mlObject`,
  `array`, `object`.
- Test suite covering every module (274 tests at release time).
- English and Indonesian READMEs.

### Fixed

- `iterate` no longer calls the function once when the range is empty (for
  example `initArray([]).iterate(fn)`), no longer prepends `true` to the result
  when `withReturnValue: true`, no longer includes `Break` in the result, and
  collects return values even when the first one is falsy (such as `0`).
- `wrap(value, 0)` now returns the value unwrapped instead of wrapping it once.
- `MLArray.get` with exactly two indexes now returns both values instead of only
  the first one.
- `MLArray.search` now records a match range that starts at index `0` and runs
  to the end of the array.
- `MLArray.sum` on numeric strings with different decimal lengths (for example
  `['1.5', '2.25']`) now returns the correct total.

[Unreleased]: https://github.com/jund-fauz/j-kompact/compare/v0.20.0...HEAD
[0.20.0]: https://github.com/jund-fauz/j-kompact/compare/v0.19.1...v0.20.0
[0.19.1]: https://github.com/jund-fauz/j-kompact/compare/v0.19.0...v0.19.1
[0.19.0]: https://github.com/jund-fauz/j-kompact/compare/v0.18.0...v0.19.0
[0.18.0]: https://github.com/jund-fauz/j-kompact/compare/v0.17.1...v0.18.0
[0.17.1]: https://github.com/jund-fauz/j-kompact/compare/v0.17.0...v0.17.1
[0.17.0]: https://github.com/jund-fauz/j-kompact/compare/v0.16.0...v0.17.0
[0.16.0]: https://github.com/jund-fauz/j-kompact/compare/v0.15.0...v0.16.0
[0.15.0]: https://github.com/jund-fauz/j-kompact/compare/v0.14.0...v0.15.0
[0.14.0]: https://github.com/jund-fauz/j-kompact/compare/v0.13.0...v0.14.0
[0.13.0]: https://github.com/jund-fauz/j-kompact/compare/v0.12.0...v0.13.0
[0.12.0]: https://github.com/jund-fauz/j-kompact/compare/v0.11.0...v0.12.0
[0.11.0]: https://github.com/jund-fauz/j-kompact/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/jund-fauz/j-kompact/compare/v0.9.2...v0.10.0
[0.9.2]: https://github.com/jund-fauz/j-kompact/compare/v0.9.1...v0.9.2
[0.9.1]: https://github.com/jund-fauz/j-kompact/compare/v0.9.0...v0.9.1
[0.9.0]: https://github.com/jund-fauz/j-kompact/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/jund-fauz/j-kompact/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/jund-fauz/j-kompact/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/jund-fauz/j-kompact/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/jund-fauz/j-kompact/compare/v0.4.1...v0.5.0
[0.4.1]: https://github.com/jund-fauz/j-kompact/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/jund-fauz/j-kompact/compare/v0.3.3...v0.4.0
[0.3.3]: https://github.com/jund-fauz/j-kompact/compare/v0.3.2...v0.3.3
[0.3.2]: https://github.com/jund-fauz/j-kompact/compare/v0.3.1...v0.3.2
[0.3.1]: https://github.com/jund-fauz/j-kompact/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/jund-fauz/j-kompact/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/jund-fauz/j-kompact/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/jund-fauz/j-kompact/releases/tag/v0.1.0
