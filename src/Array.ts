import { localize } from './LanguageBase.ts'
/** Extended Array class and array helpers. */
import { Break, iterate } from './Iteration.ts'
import { sameWith } from './Comparison.ts'
import { isObject, KObject } from './Object.ts'
import { And, Ascending, Descending, Or } from './Type.ts'
import { log } from './Dynamic.ts'
import type { KArrayOptions, CallbackFunction, OrderBy, Logic, TypeOfResult, NestedArray, ArrayElement, DeepItem, FlattenItem, OrThis, Nested } from './Array.types.ts'
import type { ToKArray } from './Object.types.ts'
import type { DefaultValue, Plain } from './Collection.types.ts'
import { isString } from './String.ts'
import Big from 'big.js'
import { compare_, groupKey_, medianOf_, modeOf_, resolveDefault_, sliceRange_, testOf_, toBigInput_, toPlain_ } from './Collection.ts'

/**
 * Checks whether a value is an array (alias of `Array.isArray`).
 *
 * @param value - The value to check.
 */
export const isArray: (value: unknown) => value is unknown[] = Array.isArray

/**
 * An `Array` subclass with one-based index helpers (handy for spreadsheet data)
 * and chainable in-place operations (`change`, `unique`, `lazyFlat`, `flatPush`, ...).
 * Create an instance with `initArray`.
 *
 * @example
 * ```ts
 * const list = initArray([3, 1, 2])
 * list.get(1)   // 3
 * list.sort()   // KArray [1, 2, 3]
 * ```
 */
export class KArray<T> extends Array<T> {
    batchSize = 50000
    withLog = false

    /**
     * `Array.from` that returns a `KArray` (optionally mapping each value with `mapfn`).
     *
     * @param arrayLikeOrIterable - The source of the items: an array, another iterable, or an object with a `length`.
     * @param mapfn - Called with `(value, index)` (zero-based) for every item; its result becomes the item. Left out: the items are copied as they are.
     * @param thisArg - The `this` of `mapfn`. Only used together with `mapfn`.
     */
    static override from<T, U = T>(arrayLikeOrIterable: ArrayLike<T> | Iterable<T>, mapfn?: (value: T, index: number) => U, thisArg?: unknown): KArray<U> {
        // Array.from builds the result with `this` (KArray), so only the return type needs narrowing
        return (mapfn ? super.from(arrayLikeOrIterable, mapfn, thisArg) : super.from(arrayLikeOrIterable)) as KArray<U>
    }


    /**
     * Creates a `KArray` of `count` items (default 1): the value repeated, or, when the value is a function,
     * the results of calling it with `(undefined, index)` (zero-based).
     *
     * @param callback - Called once per item with `(undefined, index)` (zero-based); its result becomes the item.
     * @param value - The value of every item (the same reference, not a copy).
     * @param count - The number of items. Default `1`.
     */
    static repeat<T>(callback: (value: undefined, no: number) => T, count?: number): KArray<T>

    static repeat<T>(value: T, count?: number): KArray<T>

    static repeat<T>(valueOrFunction: T | ((value: undefined, no: number) => T), count = 1): KArray<T> {
        return super.from({ length: count }, typeof valueOrFunction === 'function' ? valueOrFunction as (value: undefined, no: number) => T : () => valueOrFunction as T) as KArray<T>
    }

    /**
     * Creates a `KArray` from an array or a single value (the implementation behind `initArray`).
     * A string is split by `', '` unless `notSplitString: true`; `flatting`, `deleteNull`, `unique` are applied in that order.
     *
     * @param array - The array to copy, or a single value to wrap. A string is split by `', '` unless `notSplitString: true`. Left out: an empty `KArray`.
     * @param options - What to do with the items after copying them, see `KArrayOptions`. Default: nothing.
     */
    static init<const T>(array: readonly T[], options?: KArrayOptions): KArray<T>

    static init<const T>(array?: T, options?: KArrayOptions): ToKArray<T>

    static init<const T>(array: T | readonly T[] = [], options: KArrayOptions = {}): KArray<T> | ToKArray<T> {
        const { flatting = false, deleteNull = false, unique = false, withLog = false, notSplitString = false } = options
        let result = this.from(typeof array === 'string' && !notSplitString ? array.split(', ') as T[] : lazyWrap(array as T | T[])) as KArray<T>
        if (flatting)
            result.lazyFlat()
        if (deleteNull)
            result.deleteNull()
        if (unique)
            result.unique()
        result.withLog = withLog
        return result
    }

    /**
     * The zero-based index of the `order`-th (default: first) item that equals the value (`===`) or passes the callback;
     * `undefined` if there is none.
     *
     * @param callback - Test called with `(value, index, array)`; an item matches when the result is truthy.
     * @param value - The value to look for (compared with `===`).
     * @param order - Which match to return, counting from 1. Default `1` (the first match).
     */
    findIndexInOrder(callback: CallbackFunction<T, unknown>, order?: number): number | undefined

    findIndexInOrder(value: T, order?: number): number | undefined

    findIndexInOrder(valueOrFunc: T | CallbackFunction<T, unknown>, order = 1): number | undefined {
        const isFunction = typeof valueOrFunc === 'function'
        let currentOrder = 0, result: number | undefined
        this.iterate((value: T, no: number, array: KArray<T>) => {
            if (isFunction ? (valueOrFunc as CallbackFunction<T, unknown>)(value, no, array) : value === valueOrFunc) {
                currentOrder++
                if (currentOrder === order) {
                    result = no
                    return Break
                }
            }
        })
        return result
    }

    /**
     * Maps the values, then converts the result into a `KObject` (see `toObject`).
     *
     * @param callbackFn - Called with `(value, index, array)`; returns a `[key, value]` pair, or an object to merge into the result.
     */
    mapToObject<U>(callbackFn: CallbackFunction<T, U>): KObject<U> {
        return this.map(callbackFn).toObject()
    }

    /**
     * A new array with every value converted to a string (with its `toString()`).
     */
    castToString(): KArray<string> {
        return this.map(data => typeof data !== 'string' ? (data as { toString(): string }).toString() : data) as unknown as KArray<string>
    }

    /**
     * Maps the values, casting nested plain arrays into `KArray` before passing them to the callback.
     *
     * @param callbackFunc - Called with `(value, index, array)`, where a nested array is passed as a `KArray`; its result becomes the new item.
     */
    mapCast<U>(callbackFunc: (value: KArray<ArrayElement<T>> | Exclude<T, readonly unknown[]>, no: number, array: KArray<T>) => U): KArray<U> {
        return this.map((data, no, array) => callbackFunc((isArray(data) ? initArray(data as ArrayElement<T>[]) : data as Exclude<T, readonly unknown[]>), no, array))
    }

    /**
     * One-based alternative to `indexOf()`. Returns `0` if the value is not found.
     *
     * @param value - The value to look for (compared with `===`).
     */
    position(value: T): number {
        return super.indexOf(value) + 1
    }

    /**
     * One-based `slice`: `start` / `end` count from 1, `end` is inclusive and `null` means to the end;
     * negative values work like the native `slice` (a negative `end` drops that many items from the end).
     * Throws if `start` or `end` is 0. `slice()` itself is the native, zero-based one.
     *
     * @param start - One-based position of the first item to keep. Negative: counted from the end. `0` throws.
     * @param end - One-based position of the last item to keep (inclusive). Negative: drops that many items from the end. Default `null`: up to the last item. `0` throws.
     */
    cut(start: number, end: number | null = null): KArray<T> {
        if (sameWith(0, start, end, { logic: Or, withLog: this.withLog }))
            throw Error(localize({ id: 'Start / end tidak boleh 0', en: 'Start / end must not be 0' }))
        if (start >= 1)
            start = start - 1
        return (end != null ? this.slice(start, end) : this.slice(start)) as KArray<T>
    }

    /**
     * Returns the values after the first occurrence of the given value (a copy of all values if it is not found).
     *
     * @param value - The value to cut after (compared with `===`); it is not part of the result.
     */
    cutAfter(value: T): KArray<T> {
        return this.cut(
            this.position(value) + 1,
            null
        )
    }

    /**
     * Returns the values before the first occurrence of the given value.
     * If it is not found, all values except the last are returned; if it is the first value, it throws.
     *
     * @param value - The value to cut before (compared with `===`); it is not part of the result.
     */
    cutBefore(value: T): KArray<T> {
        return this.cut(
            1,
            this.position(value) - 1
        )
    }

    /**
     * Returns the values after `fromAfter` and before `untilBefore`.
     *
     * @param fromAfter - The value before the wanted part; it is not part of the result.
     * @param untilBefore - The value after the wanted part, searched after `fromAfter`; it is not part of the result.
     */
    cutBetween(fromAfter: T, untilBefore: T): KArray<T> {
        return this.cutAfter(fromAfter).cutBefore(untilBefore)
    }

    /**
     * Joins the values into a readable list, with a conjunction before the last item
     * (`and`, default: `'dan'` / `'and'` depending on the language; `separator`, default: `', '`).
     *
     * @param options.and - The conjunction before the last item. Default: `'dan'` or `'and'`, depending on the language.
     * @param options.separator - The text between the items when there are three or more. Default `', '`.
     */
    readableJoin(options: { and?: string; separator?: string } = {}): string {
        switch (this.length) {
            case 0:
                return ''
            case 1:
                return String(this[0])
        }
        const { and = localize({ id: 'dan', en: 'and' }), separator = ', ' } = options
        if (this.length === 2)
            return `${this[0]} ${and} ${this[1]}`
        return `${this.cut(1, -1).join(separator)}${separator}${and} ${this.at(-1)}`
    }

    /**
     * Pushes values in batches and returns the array itself. Nested arrays are flattened.
     * With `many: true`, every argument is a list that is pushed as it is (one level, not flattened deeper).
     *
     * @param values - The values to push; nested arrays are flattened. The last one can be an options object.
     * @param options.many - `true`: every argument is a list whose items are pushed as they are (falsy arguments are skipped). Default `false`: everything is flattened.
     */
    flatPush(...values: Array<Nested<T>> | [...Array<Nested<T>>, { many?: boolean }]): KArray<T> {
        const { many = false } = getOptions<{ many?: boolean }>(values),
            /** Pushes the items onto the array in chunks of `batchSize`. */
            process = (items: T[]) => this.batch(items.length, (_, i) => super.push(...items.slice(i, i + this.batchSize)))
        if (many)
            (values as Array<T | T[]>).forEach(items => items && process(lazyWrap(items) as T[]))
        else
            process(values.lazyFlat() as T[])
        return this
    }

    /**
     * `map` typed to return a `KArray`.
     *
     * @param callbackfn - Called with `(value, index, array)`; its result becomes the new item.
     */
    override map<U>(callbackfn: CallbackFunction<T, U>): KArray<U> {
        return super.map(callbackfn as (value: T, index: number, array: T[]) => U) as KArray<U>
    }

    // `U[] | U` in this order: WebStorm's JSDoc engine reads `U | U[]` and `ReadonlyArray<U>` as the whole tuple.
    /**
     * `flatMap` typed to return a `KArray`.
     *
     * @param callbackfn - Called with `(value, index, array)`; returns a new item, or an array of new items (opened one level).
     */
    override flatMap<U>(callbackfn: CallbackFunction<T, U[] | U>): KArray<U> {
        return super.flatMap(callbackfn as (value: T, index: number, array: T[]) => U[] | U) as KArray<U>
    }

    /**
     * `filter` typed to return a `KArray`.
     *
     * @param predicate - Called with `(value, index, array)`; the item is kept when the result is truthy.
     */
    override filter(predicate: CallbackFunction<T, unknown>): KArray<T> {
        return super.filter(predicate as (value: T, index: number, array: T[]) => unknown) as KArray<T>
    }

    /**
     * In-place `filter`: keeps only the values that pass the predicate and returns the array itself.
     *
     * @param predicate - Called with `(value, index, array)`; the item is kept when the result is truthy and removed otherwise.
     */
    change(predicate: CallbackFunction<T, boolean>): KArray<T> {
        let writeIndex = 0
        this.iterate((data: T, no: number) => {
            if (predicate(data, no, this))
                this[writeIndex++] = data
        })
        this.length = writeIndex
        return this
    }

    /**
     * Removes the given values in-place. Nested arrays are kept.
     *
     * @param values - The values to remove (compared like `includes`); nested arrays of values are flattened. Items that are arrays are kept as they are.
     */
    override delete(...values: Array<T | T[]>): KArray<T> {
        const flattenValues = values.lazyFlat() as T[]
        return this.change(data => isArray(data) || data instanceof Array ? !!initArray(data).delete(flattenValues) : !flattenValues.includes(data))
    }

    /**
     * Calls the callback with the indexes from `from` up to `length`, stepping by `batchSize`.
     *
     * @param length - The last index to reach (inclusive).
     * @param callbackFunction - Called with `(value, index, array)`, where `index` is the start of the batch.
     * @param from - The first index. Default `0`.
     */
    batch<U>(length: number, callbackFunction: CallbackFunction<T, U>, from = 0) {
        iterate((i: number) => callbackFunction(this[i] as T, i, this), {
            until: length,
            addition: this.batchSize,
            from
        })
    }

    /**
     * Flattens nested arrays of any depth in-place and returns the array itself (unchanged if nothing is nested).
     */
    override lazyFlat(): KArray<T> {
        if (this.some(isArray)) {
            const flattened = (this.flat(Infinity) as Array<T>).asKArray() as KArray<T>
            this.length = 0
            flattened.iterate((data: T, i: number) => this[i] = data)
        }
        return this
    }

    /**
     * Gets the value at a one-based index (negative: from the end; `0` gives `undefined`).
     * With `{ defaultIndex: true }` positive indexes are zero-based. Several indexes give a `KArray` of values.
     *
     * @param at - The one-based index. Negative: from the end. `0` gives `undefined`.
     * @param options.defaultIndex - `true`: positive indexes are zero-based (`0` still gives `undefined`). Default `false`: one-based.
     * @param first - The first of several indexes, with the same rules as `at`.
     * @param second - The second index.
     * @param others - More indexes, or arrays of them. The last one can be the options object.
     */
    get(at: number): T | undefined

    get(at: number, options: { defaultIndex?: boolean }): T | undefined

    get(first: number, second: number, ...others: Array<number | number[]> | [...Array<number | number[]>, { defaultIndex?: boolean }]): KArray<T | undefined>

    get(...at: Array<number | number[]> | [...Array<number | number[]>, { defaultIndex?: boolean }]): T | KArray<T | undefined> | undefined

    get(...at: Array<number | number[]> | [...Array<number | number[]>, { defaultIndex?: boolean }]): T | KArray<T | undefined> | undefined {
        const { defaultIndex = false } = getOptions<{ defaultIndex?: boolean }>(at),
            // getOptions took the options away: only the indexes (and arrays of them) are left
            flattenAt = initArray<number>(at as number[], { flatting: true })

        /** The value at one index, following the rules above. */
        const process = (index: number): undefined | T => index === 0
            ? undefined
            : index > 0
                ? this[index - +!defaultIndex]
                : this.at(index)
        return flattenAt.length > 1 ? flattenAt.map(process) : process(flattenAt[0] as number)
    }

    /**
     * A shallow copy of the array (of the same class).
     */
    clone(): KArray<T> {
        return this.like_([...this])
    }

    /**
     * @internal
     * A new array of the same class as this one, with the given items: the constructor's `Symbol.species`,
     * like the native `map` / `filter` (a subclass of `KArray` gets its own class back; anything else gives a `KArray`).
     *
     * @param items - The items of the new array.
     */
    like_<U>(items: Iterable<U>): KArray<U> {
        // a subclass (or a user) can set `Symbol.species` to anything, so it is checked before use
        const species: unknown = (this.constructor as ArrayConstructor | undefined)?.[Symbol.species],
            Kind: typeof KArray = species === KArray || (species as { prototype?: unknown } | null | undefined)?.prototype instanceof KArray ? species as typeof KArray : KArray
        return Kind.from(items) as KArray<U>
    }

    /**
     * Immutable version of `push()`: returns a changed copy of the array.
     *
     * @param data - The values to add at the end of the copy, as they are.
     */
    add(...data: T[]): KArray<T> {
        const result = this.clone()
        result.push(...data)
        return result
    }

    /**
     * Inserts the values (nested arrays flattened) after the one-based position `at` (zero-based index `at`),
     * in-place, and returns the array itself.
     *
     * @param at - The one-based position to insert after; `0` inserts at the start.
     * @param data - The values to insert; nested arrays are flattened.
     */
    addAfter(at: number, ...data: T[]): this {
        data = data.lazyFlat()
        this.batch(data.length, (_, i) => this.splice(at + i, 0, ...data.slice(i, i + this.batchSize)))
        return this
    }

    /**
     * Removes every falsy value (`null`, `undefined`, `0`, `''`, `false`, `NaN`) in-place.
     */
    deleteNull(): KArray<T> {
        return this.change(data => !!data)
    }

    /**
     * Finds the runs of consecutive matching values (equal to one of the values, or passing the callback;
     * strings are trimmed first) and returns them as `[firstIndex, lastIndex]` pairs. Indexes are zero-based
     * plus `plus` (default `0`).
     *
     * @param callback - Test called with every value (strings trimmed); a value matches when the result is truthy.
     * @param values - The value, or the list of values, to look for. A string value of the array is trimmed before it is compared.
     * @param options.plus - Number added to every returned index, e.g. the row of the first value. Default `0`.
     */
    search(callback: (value: T) => unknown, options?: { plus?: number }): Array<[number, number]>

    search(values: T | readonly T[], options?: { plus?: number }): Array<[number, number]>

    search(search: unknown, options: {
        plus?: number
    } = {}): Array<[number, number]> {
        const { plus = 0 } = options
        let rows: Array<[number, number]> = [], firstRow: number | null = null, currentRow: number = 0
        if (this.withLog) {
            log(`Function Name: search`)
            log(`Search Value: ${JSON.stringify(search)}`)
            log(`Values: ${this}`)
            log(`Index Plus: ${plus}`)
        }
        const list = typeof search === 'function' ? [] : lazyWrap(search as T | T[]),
            /** Tests one value: the callback, or whether it is in the list. */
            matches = typeof search === 'function' ? search as (value: T) => unknown : (value: T) => list.includes(value)
        this.iterate((data, index) => {
            let value = data
            if (typeof value === 'string')
                value = value.trim() as T
            const isSame = matches(value)
            if (isSame || firstRow != null)
                currentRow = plus + index
            if (firstRow != null && !isSame) {
                rows.push([firstRow, currentRow - 1])
                firstRow = null
            } else if (isSame && firstRow == null)
                firstRow = currentRow
        })
        if (firstRow != null) rows.push([firstRow, currentRow])
        return rows
    }

    /**
     * The first item whose `key` is `val` (compared with `===`); `undefined` if there is none.
     *
     * @param key - The key of the items to compare.
     * @param val - The value the key must have (compared with `===`).
     */
    where<K extends keyof T>(key: K, val: T[K]): T | undefined {
        return this.find(k => k[key] === val)
    }

    /**
     * Removes the items whose `key` is `val` (compared with `===`) in-place and returns the array itself.
     *
     * @param key - The key of the items to compare.
     * @param val - The items whose key has this value (compared with `===`) are removed.
     */
    except<K extends keyof T>(key: K, val: T[K]): KArray<T> {
        return this.change(k => k[key] !== val)
    }

    /**
     * Wraps the whole array in `dimension` levels of arrays; the outer one is a `KArray`.
     *
     * @param dimension - The number of array levels to add. Default `1`.
     */
    wrap<Dimension extends number = 1>(dimension: Dimension = 1 as Dimension): KArray<ArrayElement<NestedArray<KArray<T>, Dimension>>> {
        return this.like_(wrap(this, dimension) as unknown as Iterable<ArrayElement<NestedArray<KArray<T>, Dimension>>>)
    }

    /**
     * A new array with each value wrapped in `dimension` levels of arrays.
     *
     * @param dimension - The number of array levels to add around each value. Default `1`.
     */
    wrapInside<Dimension extends number = 1>(dimension: Dimension = 1 as Dimension): KArray<NestedArray<T, Dimension>> {
        return this.map(value => wrap(value, dimension))
    }

    /**
     * Flattens nested arrays and removes duplicates (and falsy values) in-place.
     */
    unique(): KArray<T> {
        this.lazyFlat().deleteNull()
        const uniqueCollection = KArray.init([...new Set(this)])
        this.length = 0
        uniqueCollection.iterate((data, no) => this[no] = data as T)
        return this
    }

    /**
     * Transposes a 2D array (rows become columns), using the length of the first row.
     */
    toParam(): KArray<KArray<ArrayElement<T>>> {
        let result: KArray<KArray<ArrayElement<T>>> = this.like_<KArray<ArrayElement<T>>>([])
        for (let i = 0; i < (this[0] as unknown as readonly unknown[]).length; i++)
            result[i] = (this as unknown as KArray<readonly ArrayElement<T>[]>).map(content => content[i] as ArrayElement<T>)
        return result
    }

    /**
     * Extracts column(s) of a 2D array by one-based index.
     *
     * @param at - The one-based column index. Negative: from the end.
     * @param options.useWrap - The number of array levels to wrap each value in. Default `0`: not wrapped.
     * @param options.isZeroBasedIndex - `true`: the column indexes count from 0. Default `false`: from 1.
     * @param first - The first of several column indexes; every column becomes its own `KArray`.
     * @param second - The second column index.
     * @param others - More column indexes, or arrays of them. In the general form the last one can be the options object.
     */
    extract(at: number): KArray<ArrayElement<T> | undefined>

    extract(at: number, options: { useWrap?: 0; isZeroBasedIndex?: boolean }): KArray<ArrayElement<T> | undefined>

    extract(first: number, second: number, ...others: Array<number | number[]>): KArray<KArray<ArrayElement<T> | undefined>>

    extract(...at: Array<number | number[]> | [...Array<number | number[]>, { useWrap?: number; isZeroBasedIndex?: boolean }]): KArray<unknown> | undefined

    extract(...at: Array<number | number[]> | [...Array<number | number[]>, { useWrap?: number; isZeroBasedIndex?: boolean }]): KArray<unknown> | undefined {
        const { useWrap = 0, isZeroBasedIndex = false } = getOptions<{ useWrap?: number; isZeroBasedIndex?: boolean }>(at),
            /** Gets the column value of one row, wrapped when `useWrap` is set. */
            process = (content: KArray<T>, at: number) => {
                const result = content.get(at + +isZeroBasedIndex)
                return useWrap ? initArray(wrap(result, useWrap)) : result
            },
            result = initArray(at as number[], { flatting: true })
            .mapCast(at => this.mapCast(content => process(content as KArray<T>, at as number))) as KArray<KArray<unknown>>
        return result.length > 1 ? result : result[0]
    }

    /**
     * Sorts in-place: `Ascending` (default), `Descending`, or with a compare function.
     * Without a function, numbers are compared as numbers and anything else with `localeCompare`.
     *
     * @param orderBy - `Ascending` (default), `Descending`, or a compare function `(a, b)` that returns a negative number when `a` goes first.
     */
    override sort(orderBy?: OrderBy | ((a: T, b: T) => number)): this {
        if (!orderBy)
            orderBy = Ascending
        return super.sort((a, b) => {
            if (orderBy === Descending)
                [a, b] = [b, a]
            if (typeof orderBy === 'function')
                return orderBy(a, b)
            if (initArray([a, b]).isTypeOf('number'))
                return (a as number) - (b as number)
            else
                return (a as string).localeCompare(b as string)
        })
    }

    /**
     * Converts into a `KObject`: from `[key, value]` pairs when every item is an array, otherwise by merging the objects.
     */
    toObject(): KObject<T> {
        if (this.every(isArray))
            return KObject.fromEntries(this as unknown as KArray<[PropertyKey, T]>)
        return KObject.assign(this as unknown as KArray<Record<string, T>>)
    }

    /**
     * Calls the callback for every item; returning `Break` stops the loop.
     *
     * @param callbackFunc - Called with `(value, index, array)`; return `Break` to stop.
     */
    iterate(callbackFunc: CallbackFunction<T, void>) {
        iterate(i => callbackFunc(this[i] as T, i, this), { from: 0, until: this.length, untilBefore: true })
    }

    /**
     * Sums the values, nested arrays included (the array itself is not changed); `0` if empty.
     * `null` / `undefined` count as 0. With `{ needPrecision: true }` the sum is exact (big.js) and returned as a decimal string.
     *
     * @param options.needPrecision - `true`: an exact sum (big.js), returned as a decimal string. Default `false`: a number.
     */
    sum(): number

    sum(options: { needPrecision?: false }): number

    sum(options: { needPrecision: true }): string

    sum(options: { needPrecision?: boolean }): number | string

    sum(options: { needPrecision?: boolean } = {}): number | string {
        const { needPrecision = false } = options,
            values = flat(this as unknown[]) as unknown[]
        if (needPrecision)
            return values.reduce<Big>((total, value) => total.plus(toBigInput_(value)), new Big(0)).toFixed()
        if (values.every(isString)) {
            // Sum as integers to avoid floating point errors (0.1 + 0.2)
            const strings = values as string[],
                scale = 10 ** Math.max(0, ...strings.map(val => String(val).split('.')[1]?.length ?? 0))
            return strings.reduce((total, val) => total + Math.round(Number(val) * scale), 0) / scale
        }
        return values.reduce<number>((total, num) => total + Number(num ?? 0), 0)
    }

    /**
     * Subtracts the other values from the first one (flattening the array in-place first); `0` if empty.
     * `null` / `undefined` count as 0.
     * With `positive: true` (default) the absolute value is returned.
     * With `needPrecision: true` the result is exact (big.js) and returned as a decimal string.
     *
     * @param options.positive - `true` (default): the absolute value of the result. `false`: the result can be negative.
     * @param options.needPrecision - `true`: an exact result (big.js), returned as a decimal string. Default `false`: a number.
     */
    subtract(options?: { positive?: boolean, needPrecision?: false }): number

    subtract(options: { positive?: boolean, needPrecision: true }): string

    subtract(options: { positive?: boolean, needPrecision?: boolean }): number | string

    subtract(options: { positive?: boolean, needPrecision?: boolean } = {}): number | string {
        const { positive = true, needPrecision = false } = options,
            [first, ...rest] = this.lazyFlat()
        if (needPrecision) {
            const exact = rest.reduce<Big>((total, num) => total.minus(toBigInput_(num)), new Big(toBigInput_(first)))
            return (positive ? exact.abs() : exact).toFixed()
        }
        const result = rest.reduce<number>((total, num) => total - Number(num ?? 0), Number(first ?? 0))
        return positive ? Math.abs(result) : result
    }

    /**
     * The largest number.
     */
    max(): number {
        return Math.max(...(this as KArray<number>))
    }

    /**
     * The smallest number.
     */
    min(): number {
        return Math.min(...(this as KArray<number>))
    }

    /**
     * `[min, max]` of the numbers.
     */
    minMax(): number[] {
        return [this.min(), this.max()]
    }

    /**
     * Checks the `typeof` of all values at once, using `And` (default) or `Or` logic.
     *
     * @param type - The expected `typeof` result. `'string'` also accepts `String` / `KString` objects.
     * @param options.logic - `And` (default): every value must have the type. `Or`: at least one value.
     */
    isTypeOf(type: TypeOfResult, options: { logic?: Logic } = {}): boolean {
        const { logic = And } = options
        return logic === And
            ? this.every(val => type === 'string' ? isString(val) : typeof val === type)
            : this.some(val => type === 'string' ? isString(val) : typeof val === type)
    }

    // ---- Laravel Collection methods (notes/decisions/0011, 0015: only the array / value forms; field-based ones are in fluent-ts Collection) ----
    // Callbacks receive `(value, index)`.

    /**
     * `toSorted` that returns a `KArray` (the native one returns a plain `Array`).
     * Clones the array, then `sort`s it: without a callback numbers are sorted as numbers.
     *
     * @param compareFn - Compare function `(a, b)` that returns a negative number when `a` goes first. Left out: ascending, numbers as numbers and anything else with `localeCompare`.
     */
    override toSorted(compareFn?: (a: T, b: T) => number): KArray<T> {
        return this.clone().sort(compareFn)
    }

    /**
     * `toReversed` that returns a `KArray`; otherwise the same as the native one.
     */
    override toReversed(): KArray<T> {
        return this.like_(super.toReversed())
    }

    /**
     * `with` that returns a `KArray`; otherwise the same as the native one.
     *
     * @param index - The zero-based index to replace. Negative: from the end. Out of range throws.
     * @param value - The new value at that index.
     */
    override with(index: number, value: T): KArray<T> {
        return this.like_(super.with(index, value))
    }

    /**
     * `toSpliced` that returns a `KArray`; otherwise the same as the native one.
     *
     * @param start - The zero-based index to start at. Negative: from the end.
     * @param deleteCount - The number of items to remove from `start`. Left out: everything from `start`.
     * @param items - The values to insert at `start`.
     */
    override toSpliced(start: number, deleteCount?: number, ...items: T[]): KArray<T> {
        // `deleteCount` left out (not `undefined`) removes everything from `start`, so the argument count is kept
        return this.like_(arguments.length < 2 ? super.toSpliced(start) : super.toSpliced(start, deleteCount as number, ...items))
    }

    /**
     * @internal
     * `slice` typed as a `KArray` (at runtime it already is one).
     *
     * @param start - The zero-based index of the first item. Negative: from the end. Left out: the start.
     * @param end - The zero-based index to stop before. Negative: from the end. Left out: the end.
     */
    part_(start?: number, end?: number): KArray<T> {
        return this.slice(start, end) as KArray<T>
    }

    /**
     * The plain array copy of the items.
     */
    all(): T[] {
        return [...this]
    }

    /**
     * The number of items.
     */
    count(): number {
        return this.length
    }

    /**
     * Whether the array has no items.
     */
    isEmpty(): boolean {
        return this.length === 0
    }

    /**
     * Whether the array has at least one item.
     */
    isNotEmpty(): boolean {
        return this.length > 0
    }

    /**
     * Laravel `keys`: the indexes `[0, 1, ...]` (`keys()` is the native iterator).
     */
    indexes(): KArray<number> {
        return this.like_(Array.from(this, (_, index) => index))
    }

    /**
     * The first item (that passes the callback), or `defaultValue` (called if it is a function).
     *
     * @param callback - Test called with `(value, index)`. Left out: the first item is taken.
     * @param defaultValue - Returned when no item is found; a function is called and its result returned. Default `undefined`.
     */
    first<D = undefined>(callback?: (value: T, index: number) => boolean, defaultValue?: D): T | DefaultValue<D> {
        const at = callback ? this.findIndex(callback) : this.length ? 0 : -1
        return at >= 0 ? this[at] as T : resolveDefault_(defaultValue as D)
    }

    /**
     * The last item (that passes the callback), or `defaultValue` (called if it is a function).
     *
     * @param callback - Test called with `(value, index)`. Left out: the last item is taken.
     * @param defaultValue - Returned when no item is found; a function is called and its result returned. Default `undefined`.
     */
    last<D = undefined>(callback?: (value: T, index: number) => boolean, defaultValue?: D): T | DefaultValue<D> {
        const at = callback ? this.findLastIndex(callback) : this.length - 1
        return at >= 0 ? this[at] as T : resolveDefault_(defaultValue as D)
    }

    /**
     * Calls the callback for every item; returning `false` stops. Returns the array itself.
     *
     * @param callback - Called with `(value, index)`; return `false` to stop.
     */
    each(callback: (value: T, index: number) => unknown): this {
        for (let index = 0; index < this.length; index++)
            if (callback(this[index] as T, index) === false)
                break
        return this
    }

    /**
     * The items that fail the callback; a value that is not a function removes the items equal (`==`) to it.
     *
     * @param callback - Called with `(value, index)`; the item is removed when the result is truthy.
     * @param value - The items equal to this value (`==`) are removed.
     */
    reject(callback: (value: T, index: number) => unknown): KArray<T>
    reject(value: unknown): KArray<T>
    reject(callbackOrValue: unknown): KArray<T> {
        return typeof callbackOrValue === 'function'
            ? this.filter((value, index) => !(callbackOrValue as (value: T, index: number) => unknown)(value, index))
            : this.filter(value => value != callbackOrValue)
    }

    /**
     * Maps to `[key, value]` pairs (or small objects) and builds a `KObject` from them.
     *
     * @param callback - Called with `(value, index)`; returns a `[key, value]` pair, or an object whose keys are all added. A later key replaces an earlier one.
     */
    mapWithKeys<U>(callback: (value: T, index: number) => [PropertyKey, U] | Record<string, U>): KObject<U> {
        const result: Record<string, U> = {}
        this.forEach((value, index) => {
            const pair = callback(value, index)
            if (Array.isArray(pair))
                result[pair[0] as string] = pair[1]
            else
                Object.assign(result, pair)
        })
        return new KObject(result)
    }

    /**
     * The items that are an instance of the class (or one of the classes).
     *
     * @param types - The class, or an array of classes (an item needs to match only one).
     */
    whereInstanceOf(types: Function | Function[]): KArray<T> {
        const list = Array.isArray(types) ? types : [types]
        return this.filter(item => list.some(type => item instanceof type))
    }

    /**
     * A new array sorted from the largest to the smallest.
     */
    sortDesc(): KArray<T> {
        return this.toSorted((a, b) => compare_(b, a))
    }

    /**
     * Calls the callback with the array and returns its result.
     *
     * @param callback - Called with the array; its result is returned.
     */
    pipe<U>(callback: (array: this) => U): U {
        return callback(this)
    }

    /**
     * Calls the callback with the array and returns the array itself.
     *
     * @param callback - Called with the array; its result is ignored.
     */
    tap(callback: (array: this) => unknown): this {
        callback(this)
        return this
    }

    /**
     * Runs `callback(array, value)` when the value is truthy (a function value is called with the array first),
     * otherwise `fallback(array, value)`. Returns the callback result, or the array when it returns nothing.
     *
     * @param value - The condition. A function is called with the array and its result is the condition.
     * @param callback - Called with `(array, value)` when the condition is truthy. Left out: the array is returned.
     * @param fallback - Called with `(array, value)` when the condition is falsy. Left out: the array is returned.
     */
    when<V, R = undefined, F = undefined>(value: V | ((array: this) => V), callback?: (array: this, value: V) => R, fallback?: (array: this, value: V) => F): OrThis<R, this> | OrThis<F, this> {
        const resolved = typeof value === 'function' ? (value as (array: this) => V)(this) : value as V,
            run: ((array: this, value: V) => R | F) | undefined = resolved ? callback : fallback
        return (run ? run(this, resolved) ?? this : this) as OrThis<R, this> | OrThis<F, this>
    }

    /**
     * The opposite of `when`: `callback` runs when the value is falsy.
     *
     * @param value - The condition. A function is called with the array and its result is the condition.
     * @param callback - Called with `(array, value)` when the condition is falsy. Left out: the array is returned.
     * @param fallback - Called with `(array, value)` when the condition is truthy. Left out: the array is returned.
     */
    unless<V, R = undefined, F = undefined>(value: V | ((array: this) => V), callback?: (array: this, value: V) => R, fallback?: (array: this, value: V) => F): OrThis<R, this> | OrThis<F, this> {
        const resolved = typeof value === 'function' ? (value as (array: this) => V)(this) : value as V
        return this.when<boolean, R, F>(!resolved, callback && (array => callback(array, resolved)), fallback && (array => fallback(array, resolved)))
    }

    /**
     * `when` the array is empty: runs `callback(array)`, otherwise `fallback(array)`.
     *
     * @param callback - Called with the array when it is empty.
     * @param fallback - Called with the array when it is not empty. Left out: the array is returned.
     */
    whenEmpty<R, F = undefined>(callback: (array: this) => R, fallback?: (array: this) => F): OrThis<R, this> | OrThis<F, this> {
        return this.when<boolean, R, F>(this.isEmpty(), callback, fallback)
    }

    /**
     * `when` the array is not empty: runs `callback(array)`, otherwise `fallback(array)`.
     *
     * @param callback - Called with the array when it is not empty.
     * @param fallback - Called with the array when it is empty. Left out: the array is returned.
     */
    whenNotEmpty<R, F = undefined>(callback: (array: this) => R, fallback?: (array: this) => F): OrThis<R, this> | OrThis<F, this> {
        return this.when<boolean, R, F>(this.isNotEmpty(), callback, fallback)
    }

    /**
     * Whether an item equals the value (compared with `==`).
     *
     * @param value - The value to look for (compared with `==`, so `'1'` matches `1`).
     */
    contains(value: unknown): boolean {
        return this.some(item => item == value)
    }

    /**
     * Whether an item is the value (compared with `===`).
     *
     * @param value - The value to look for (compared with `===`).
     */
    containsStrict(value: unknown): boolean {
        return this.some(item => item === value)
    }

    /**
     * Whether no item equals the value (compared with `==`): the opposite of `contains`.
     *
     * @param value - The value that must not be there (compared with `==`).
     */
    doesntContain(value: unknown): boolean {
        return !this.contains(value)
    }

    /**
     * The average of the items; `null` / `undefined` items are ignored; `null` if there are none.
     */
    avg(): number | null {
        const values = [...this].filter(value => value != null)
        return values.length ? values.reduce((total: number, value) => total + Number(value), 0) / values.length : null
    }

    /**
     * Alias of `avg`.
     */
    average(): number | null {
        return this.avg()
    }

    /**
     * The median of the items; `null` / `undefined` items are ignored; `null` if there are none.
     */
    median(): number | null {
        return medianOf_([...this].filter(value => value != null).map(Number))
    }

    /**
     * The item(s) that appear most often (compared with `===`), as a `KArray`; `null` / `undefined` items are ignored;
     * `null` if there are none.
     */
    mode(): KArray<T> | null {
        const result = modeOf_([...this].filter(value => value != null))
        return result ? this.like_(result) : null
    }

    /**
     * Counts how often each item appears: a `KObject` keyed by the item (`true` / `false` become `'1'` / `'0'`,
     * `null` / `undefined` become `''`).
     */
    countBy(): KObject<number> {
        const result: Record<string, number> = {}
        this.forEach(item => {
            const key = groupKey_(item)
            result[key] = (result[key] ?? 0) + 1
        })
        return new KObject(result)
    }

    /**
     * The items that appeared before (every extra occurrence, compared with `===`), as a new array.
     */
    duplicates(): KArray<T> {
        const seen = new Set<unknown>()
        return this.filter(item => seen.has(item) ? true : !seen.add(item))
    }

    /**
     * Joins the items with `glue` (same as `join(glue)`).
     *
     * @param glue - The text between the items.
     */
    implode(glue: string): string {
        return this.join(glue)
    }

    /**
     * Laravel `join`: joins with `glue`, and with `finalGlue` before the last item (`joinWith(', ', ' and ')`).
     *
     * @param glue - The text between the items.
     * @param finalGlue - The text before the last item. Default `''`: `glue` is used there too.
     */
    joinWith(glue: string, finalGlue = ''): string {
        if (finalGlue === '' || this.length < 2)
            return this.join(glue)
        return `${this.part_(0, -1).join(glue)}${finalGlue}${this.at(-1)}`
    }

    /**
     * Splits into arrays of `size` items (the last one can be shorter).
     *
     * @param size - The number of items per array. Below 1 gives an empty result.
     */
    chunk(size: number): KArray<KArray<T>> {
        const result = this.like_<KArray<T>>([])
        for (let at = 0; size >= 1 && at < this.length; at += size)
            result.push(this.part_(at, at + size))
        return result
    }

    /**
     * `take(count)`: the first `count` items (negative: the last `|count|` items).
     * `take(offset, length)`: Laravel `slice`: `length` items from `offset` (negative: from the end;
     * `length` `null` / left out: to the end; negative `length`: stops that many items before the end).
     *
     * @param count - The number of items from the start. Negative: from the end.
     * @param offset - The zero-based index to start at, when `length` is given too. Negative: from the end.
     * @param length - The number of items to take. `null`: to the end. Negative: stops that many items before the end.
     */
    take(count: number): KArray<T>

    take(offset: number, length?: number | null): KArray<T>

    take(...args: [number] | [number, (number | null)?]): KArray<T> {
        if (args.length === 1)
            return args[0] < 0 ? this.part_(args[0]) : this.part_(0, args[0])
        const [start, end] = sliceRange_(this.length, args[0], args[1])
        return this.part_(start, end)
    }

    /**
     * Skips the first `count` items.
     *
     * @param count - The number of items to skip. Negative: only the last `|count|` items are kept.
     */
    skip(count: number): KArray<T> {
        return this.part_(count)
    }

    /**
     * One random item, or (with `count`) a `KArray` of `count` different random items in their original order.
     * Throws when there are not enough items.
     *
     * @param count - The number of items to take. Left out: one item, not in an array.
     */
    random(): T

    random(count: number): KArray<T>

    random(count?: number): T | KArray<T>

    random(count?: number): T | KArray<T> {
        const pick = count ?? 1
        if (pick > this.length)
            throw Error(localize({ id: `Tidak bisa mengambil ${pick} item dari ${this.length}`, en: `Cannot take ${pick} items from ${this.length}` }))
        const indexes = this.indexes().shuffleInPlace_(),
            chosen = indexes.slice(0, pick).sort((a, b) => a - b).map(index => this[index] as T)
        return count == null ? chosen[0] as T : this.like_(chosen)
    }

    /**
     * @internal
     * Fisher-Yates shuffle of the array itself.
     */
    shuffleInPlace_(): this {
        for (let i = this.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1))
            ;[this[i], this[j]] = [this[j] as T, this[i] as T]
        }
        return this
    }

    /**
     * A new array with the items in random order.
     */
    shuffle(): KArray<T> {
        return this.clone().shuffleInPlace_()
    }

    /**
     * Maps to `[key, value]` pairs and groups the values by key: a `KObject` of `KArray`s.
     *
     * @param callback - Called with `(value, index)`; returns `[key, value]`: the group and the value to add to it.
     */
    mapToGroups<U>(callback: (value: T, index: number) => [PropertyKey, U]): KObject<KArray<U>> {
        const groups: Record<string, KArray<U>> = {}
        this.forEach((item, index) => {
            const [key, value] = callback(item, index)
            ;(groups[groupKey_(key)] ??= this.like_<U>([])).push(value)
        })
        return new KObject(groups)
    }

    /**
     * Like `mapToGroups`, but the groups are plain arrays.
     *
     * @param callback - Called with `(value, index)`; returns `[key, value]`: the group and the value to add to it.
     */
    mapToDictionary<U>(callback: (value: T, index: number) => [PropertyKey, U]): KObject<U[]> {
        return this.mapToGroups(callback).map<U[]>((_, group) => [_, [...group]])
    }

    /**
     * The percentage (0-100) of the items that pass the callback, rounded to `precision` decimals; `null` if empty.
     *
     * @param callback - Test called with `(value, index)`; an item counts when the result is truthy.
     * @param precision - The number of decimals of the result. Default `2`.
     */
    percentage(callback: (value: T, index: number) => unknown, precision = 2): number | null {
        if (!this.length)
            return null
        return Number((this.filter(callback).length / this.length * 100).toFixed(precision))
    }

    /**
     * Removes `count` items from the end (in place) and returns them as a `KArray`, the last one first.
     *
     * @param count - The number of items to remove. More than the length removes everything.
     */
    popMany(count: number): KArray<T> {
        const removed = this.like_<T>([])
        for (let i = 0; i < count && this.length; i++)
            removed.push(super.pop() as T)
        return removed
    }

    /**
     * Removes `count` items from the start (in place) and returns them as a `KArray`.
     *
     * @param count - The number of items to remove. More than the length removes everything; a negative number removes nothing.
     */
    shiftMany(count: number): KArray<T> {
        return this.like_(this.splice(0, Math.max(count, 0)))
    }

    /**
     * Adds an item at the start (in place) and returns the array itself.
     *
     * @param value - The item to add, as it is (an array is not opened).
     */
    prepend(value: T): this {
        this.unshift(value)
        return this
    }

    /**
     * Pads to `size` items with `value`: at the end for a positive size, at the start for a negative one.
     *
     * @param size - The wanted length. Positive: filled at the end. Negative: filled at the start. Not longer than the array: nothing is added.
     * @param value - The value of every added item.
     */
    pad(size: number, value: T): KArray<T> {
        const missing = Math.abs(size) - this.length
        if (missing <= 0)
            return this.clone()
        const filler = Array.from({ length: missing }, () => value)
        return this.like_(size < 0 ? [...filler, ...this] : [...this, ...filler])
    }

    /**
     * Every `step`-th item, starting at `offset`.
     *
     * @param step - The distance between the taken items (`2` takes every second one).
     * @param offset - The zero-based index of the first item. Negative: from the end. Default `0`.
     */
    nth(step: number, offset = 0): KArray<T> {
        return this.part_(offset).filter((_, index) => index % step === 0)
    }

    /**
     * The items of a page (`page` counts from 1).
     *
     * @param page - The page number, from 1. Lower numbers give the first page.
     * @param perPage - The number of items per page.
     */
    forPage(page: number, perPage: number): KArray<T> {
        const start = (Math.max(page, 1) - 1) * perPage
        return this.part_(start, start + perPage)
    }

    /**
     * A sliding window: arrays of `size` items, each starting `step` items after the previous one.
     *
     * @param size - The number of items per window. Default `2`.
     * @param step - The distance between the starts of two windows; must be greater than 0. Default `1`.
     */
    sliding(size = 2, step = 1): KArray<KArray<T>> {
        const result = this.like_<KArray<T>>([])
        for (let at = 0; at + size <= this.length; at += step)
            result.push(this.part_(at, at + size))
        return result
    }

    /**
     * Splits into at most `groups` arrays that are as full as possible, in order (the last one can be shorter).
     *
     * @param groups - The maximum number of arrays.
     */
    split(groups: number): KArray<KArray<T>> {
        return this.length ? this.chunk(Math.ceil(this.length / groups)) : this.like_<KArray<T>>([])
    }

    /**
     * Same as `split`: at most `groups` arrays that are as full as possible (the last one can be shorter).
     *
     * @param groups - The maximum number of arrays.
     */
    splitIn(groups: number): KArray<KArray<T>> {
        return this.split(groups)
    }

    /**
     * Splits into arrays; a new one starts when the callback `(value, index, currentChunk)` returns `false`.
     *
     * @param callback - Called with `(value, index, currentChunk)` from the second item on; a falsy result starts a new array with this item.
     */
    chunkWhile(callback: (value: T, index: number, chunk: KArray<T>) => boolean): KArray<KArray<T>> {
        const result = this.like_<KArray<T>>([])
        let chunk = this.like_<T>([])
        this.forEach((item, index) => {
            if (index && !callback(item, index, chunk)) {
                result.push(chunk)
                chunk = this.like_<T>([])
            }
            chunk.push(item)
        })
        if (chunk.length)
            result.push(chunk)
        return result
    }

    /**
     * The items before the first one that equals the value (`==`) or passes the callback.
     *
     * @param callback - Test called with `(value, index)`; taking stops before the first item with a truthy result.
     * @param value - Taking stops before the first item equal to this value (`==`).
     */
    takeUntil(callback: (value: T, index: number) => unknown): KArray<T>
    takeUntil(value: unknown): KArray<T>
    takeUntil(valueOrCallback: unknown): KArray<T> {
        const test = testOf_<T>(valueOrCallback),
            at = this.findIndex((item, index) => !!test(item, index))
        return at < 0 ? this.clone() : this.part_(0, at)
    }

    /**
     * The items until the callback (or a value test) fails.
     *
     * @param callback - Test called with `(value, index)`; taking stops before the first item with a falsy result.
     * @param value - Taking stops before the first item that is not equal to this value (`==`).
     */
    takeWhile(callback: (value: T, index: number) => unknown): KArray<T>
    takeWhile(value: unknown): KArray<T>
    takeWhile(valueOrCallback: unknown): KArray<T> {
        const test = testOf_<T>(valueOrCallback),
            at = this.findIndex((item, index) => !test(item, index))
        return at < 0 ? this.clone() : this.part_(0, at)
    }

    /**
     * The items from the first one that equals the value (`==`) or passes the callback.
     *
     * @param callback - Test called with `(value, index)`; the result starts at the first item with a truthy result.
     * @param value - The result starts at the first item equal to this value (`==`).
     */
    skipUntil(callback: (value: T, index: number) => unknown): KArray<T>
    skipUntil(value: unknown): KArray<T>
    skipUntil(valueOrCallback: unknown): KArray<T> {
        const test = testOf_<T>(valueOrCallback),
            at = this.findIndex((item, index) => !!test(item, index))
        return at < 0 ? this.like_<T>([]) : this.part_(at)
    }

    /**
     * The items from the first one that fails the callback.
     *
     * @param callback - Test called with `(value, index)`; the result starts at the first item with a falsy result.
     * @param value - The result starts at the first item that is not equal to this value (`==`).
     */
    skipWhile(callback: (value: T, index: number) => unknown): KArray<T>
    skipWhile(value: unknown): KArray<T>
    skipWhile(valueOrCallback: unknown): KArray<T> {
        const test = testOf_<T>(valueOrCallback),
            at = this.findIndex((item, index) => !test(item, index))
        return at < 0 ? this.like_<T>([]) : this.part_(at)
    }

    /**
     * The item before the first one that equals the value (`==`, or `===` with `strict`) or passes the callback;
     * `undefined` if there is none.
     *
     * @param callback - Test called with `(value, index)`; the first item with a truthy result is the one looked for.
     * @param value - The value to look for.
     * @param strict - `true`: compares with `===`. Default `false`: with `==`. Not used with a callback.
     */
    before(callback: (value: T, index: number) => unknown): T | undefined
    before<S extends boolean = false>(value: S extends true ? T : unknown, strict?: S): T | undefined
    before(valueOrCallback: unknown, strict = false): T | undefined {
        const at = this.findIndex(testOf_<T>(valueOrCallback, strict))
        return at > 0 ? this[at - 1] : undefined
    }

    /**
     * The item after the first one that equals the value (`==`, or `===` with `strict`) or passes the callback;
     * `undefined` if there is none.
     *
     * @param callback - Test called with `(value, index)`; the first item with a truthy result is the one looked for.
     * @param value - The value to look for.
     * @param strict - `true`: compares with `===`. Default `false`: with `==`. Not used with a callback.
     */
    after(callback: (value: T, index: number) => unknown): T | undefined
    after<S extends boolean = false>(value: S extends true ? T : unknown, strict?: S): T | undefined
    after(valueOrCallback: unknown, strict = false): T | undefined {
        const at = this.findIndex(testOf_<T>(valueOrCallback, strict))
        return at >= 0 ? this[at + 1] : undefined
    }

    /**
     * Pairs the items with the items of the other arrays at the same index: `[[a1, b1], [a2, b2]]`
     * (`undefined` when an array is shorter).
     *
     * @param others - The arrays (or other iterables) to pair with. Items beyond the length of this array are dropped.
     */
    zip(...others: Iterable<unknown>[]): KArray<KArray<unknown>> {
        const lists = others.map(other => [...other])
        return this.map((item, index) => this.like_<unknown>([item, ...lists.map(list => list[index])]))
    }

    /**
     * Every combination of an item of this array with an item of each other array.
     *
     * @param others - The arrays (or other iterables) to combine with. An empty one gives an empty result.
     */
    crossJoin(...others: Iterable<unknown>[]): KArray<KArray<unknown>> {
        let result: unknown[][] = [...this].map(item => [item])
        for (const other of others) {
            const list = [...other]
            result = result.flatMap(row => list.map(item => [...row, item]))
        }
        return this.like_(result.map(row => this.like_(row)))
    }

    /**
     * Merges the items that are arrays into one array (one level); items that are not arrays are dropped.
     */
    collapse(): KArray<ArrayElement<T>> {
        const result = this.like_<ArrayElement<T>>([])
        this.forEach(item => Array.isArray(item) && (item as readonly ArrayElement<T>[]).forEach(inner => result.push(inner)))
        return result
    }

    /**
     * Flattens nested arrays up to `depth` levels (default: all).
     *
     * @param depth - The number of levels to flatten. Default: all of them.
     */
    flatten(): KArray<DeepItem<T>>

    flatten(depth: number): KArray<FlattenItem<T>>

    flatten(depth = Infinity): KArray<DeepItem<T>> | KArray<FlattenItem<T>> {
        return this.like_(this.flat(depth) as unknown as Iterable<FlattenItem<T>>)
    }

    /**
     * The items that are not in `other` (compared with `===`).
     *
     * @param other - The items to leave out (an array or another iterable).
     */
    diff(other: Iterable<unknown>): KArray<T> {
        const set = new Set(other)
        return this.filter(item => !set.has(item))
    }

    /**
     * The items that are also in `other` (compared with `===`).
     *
     * @param other - The items to keep (an array or another iterable).
     */
    intersect(other: Iterable<unknown>): KArray<T> {
        const set = new Set(other)
        return this.filter(item => set.has(item))
    }

    /**
     * The items repeated `times` times.
     *
     * @param times - How many times the items appear. `0` or less gives an empty array.
     */
    multiply(times: number): KArray<T> {
        const result = this.like_<T>([])
        for (let i = 0; i < times; i++)
            this.forEach(item => result.push(item))
        return result
    }

    /**
     * Whether exactly one item passes the callback (without callback: whether there is exactly one item).
     *
     * @param callback - Test called with `(value, index)`. Left out: every item counts.
     */
    containsOneItem(callback?: (value: T, index: number) => unknown): boolean {
        return (callback ? this.filter(callback) : this).length === 1
    }

    /**
     * Whether more than one item passes the callback (without callback: whether there is more than one item).
     *
     * @param callback - Test called with `(value, index)`. Left out: every item counts.
     */
    containsManyItems(callback?: (value: T, index: number) => unknown): boolean {
        return (callback ? this.filter(callback) : this).length > 1
    }

    /**
     * A `KObject` that uses the items as keys and `values` as the values.
     *
     * @param values - The values, matched with the keys by position. Missing ones become `undefined`, extra ones are dropped.
     */
    combine<V>(values: Iterable<V>): KObject<V | undefined> {
        const list = [...values]
        return new KObject(Object.fromEntries([...this].map((key, index) => [key, list[index]])))
    }

    /**
     * The nested `KArray` / `KObject` converted to plain arrays and objects.
     */
    toArray(): Plain<T>[] {
        return toPlain_(this) as unknown as Plain<T>[]
    }

    /**
     * The JSON text of the plain array; `space` indents it.
     *
     * @param space - The number of spaces to indent with. Left out: everything on one line.
     */
    toJson(space?: number): string {
        return JSON.stringify(toPlain_(this), null, space)
    }

    /**
     * `[from, from + step, ..., to]` (counting down when `from` is larger than `to`).
     *
     * @param from - The first number.
     * @param to - The last number (included when a step lands on it).
     * @param step - The distance between the numbers; its sign is ignored. Default `1`. `0` throws.
     */
    static range(from: number, to: number, step = 1): KArray<number> {
        const size = Math.abs(step),
            result: number[] = []
        if (!size)
            throw Error(localize({ id: 'step tidak boleh 0', en: 'step must not be 0' }))
        if (from <= to)
            for (let value = from; value <= to; value += size)
                result.push(value)
        else
            for (let value = from; value >= to; value -= size)
                result.push(value)
        return this.from(result)
    }

    /**
     * Calls the callback with `1` ... `count` and collects the results (without callback: the numbers).
     *
     * @param count - The number of items. `0` or less gives an empty array.
     * @param callback - Called with the number (from 1); its result becomes the item. Left out: the numbers themselves.
     */
    static times<U = number>(count: number, callback?: (number: number) => U): KArray<U> {
        return this.from(Array.from({ length: Math.max(count, 0) }, (_, index) => callback ? callback(index + 1) : (index + 1) as U))
    }

    /**
     * The items of a `KArray` / array as a plain array; any other value is returned as it is.
     *
     * @param value - The array to copy, or any other value.
     */
    static unwrap<T>(value: readonly T[]): T[]

    static unwrap<T>(value: T): T

    static unwrap<T>(value: T[] | T): T[] | T {
        return Array.isArray(value) ? [...value] : value
    }

    /**
     * Logs the array, or only the value at the given index.
     *
     * @param what - The zero-based index of the value to log. Default `null`: the whole array.
     */
    log(what: number | null = null) {
        if (what != null)
            log(this[what])
        else
            log(this)
    }
}

/**
 * Converts a plain array into a `KArray` (a copy).
 */
Array.prototype.asKArray = function() {
    return initArray(this)
}

/**
 * Flattens nested arrays of any depth; returns the same array if nothing is nested, otherwise a new one.
 */
Array.prototype.lazyFlat = function() {
    return flat(this)
}

/**
 * A new array without the given values (nested arrays are flattened in `values`; nested items are kept).
 *
 * @param values - The values to leave out; nested arrays are flattened. Items that are arrays are kept as they are.
 */
Array.prototype.delete = function(...values) {
    values = values.lazyFlat()
    return this.filter(data => isArray(data) || data instanceof Array ? data.delete(values) : !values.includes(data))
}

/**
 * Creates an `KArray` from an array or a single value.
 *
 * @param array - The array to copy, or a single value to wrap. A string is split by `', '` unless `notSplitString: true`. Left out: an empty `KArray`.
 * @param options - What to do with the items after copying them, see `KArrayOptions`. Default: nothing.
 */
export function initArray<const T>(array: readonly T[], options?: KArrayOptions): KArray<T>

export function initArray<const T>(array?: T, options?: KArrayOptions): ToKArray<T>

export function initArray<const T>(array: T | readonly T[] = [], options: KArrayOptions = {}): KArray<T> | ToKArray<T> {
    return KArray.init<T>(array as T, options)
}

/**
 * Creates an array that repeats a value (or the result of a function) `count` times.
 *
 * @param valueOrFunction - The value of every item (the same reference, not a copy), or a function called with `(undefined, index)` (zero-based) whose result becomes the item.
 * @param count - The number of items. Default `1`.
 */
export function repeat<T>(valueOrFunction: T | ((value: unknown, no: number) => T), count: number = 1): T[] {
    return Array.from({ length: count }, typeof valueOrFunction === 'function' ? valueOrFunction as (value: unknown, no: number) => T : () => valueOrFunction)
}

/**
 * Flattens nested arrays of any depth. Returns the same array if nothing is nested.
 *
 * @param array - The array to flatten; it is not changed.
 */
export function flat<T>(array: T[]): DeepItem<T>[] {
    return (array.some(isArray) ? array.flat(Infinity) : array) as DeepItem<T>[]
}

/**
 * Removes duplicates (and falsy values) from the given values. Nested arrays are flattened.
 *
 * @param array - The values, or arrays of values.
 */
export function unique<T>(...array: Array<T | T[]>): T[] {
    const values = (array.lazyFlat() as T[]).filter(data => data)
    return [...new Set(values)]
}

/**
 * @internal
 * Takes (and removes) the options object from the last element of an array. Returns `{}` if there is none.
 *
 * @param array - The arguments, with the options object as the last item. A `KObject` counts as an options object too. That item is removed from the array.
 */
export function getOptions<O extends object>(array: unknown[]): Partial<O> {
    return isObject(array.at(-1)) ? array.pop() as Partial<O> : {}
}

/**
 * Wraps a value in `dimension` levels of arrays.
 *
 * @param value - The value to wrap.
 * @param dimension - The number of array levels. Default `1`.
 *
 * @example
 * ```ts
 * wrap(1, 3) // [[[1]]]
 * ```
 */
export function wrap<T, Dimension extends number = 1>(value: T, dimension: Dimension = 1 as Dimension): NestedArray<T, Dimension> {
    iterate(() => value = [value] as T, { until: dimension })
    return value as NestedArray<T, Dimension>
}

/**
 * Wraps a value into an array only if it is not iterable yet (strings are always wrapped).
 *
 * @param value - The value to wrap. An iterable that is not a string is returned as it is.
 */
export function lazyWrap<T>(value: T | T[]): T[] {
    if (typeof value !== 'string' && !(value instanceof String) && isIterable(value)) return value as T[]
    return wrap(value) as T[]
}

/**
 * Checks whether all the given values are arrays.
 *
 * @param arg - The values to check.
 */
export function isAllArray(...arg: unknown[]): boolean {
    return arg.length > 1 ? arg.every(isArray) : isArray(arg[0])
}

/**
 * Checks whether a value is iterable (has `Symbol.iterator`).
 *
 * @param value - The value to check. `null` / `undefined` give `false`.
 */
export function isIterable(value: unknown): value is Iterable<unknown> {
    return typeof (value as { [Symbol.iterator]?: unknown } | null | undefined)?.[Symbol.iterator] === 'function'
}

/**
 * Merges arrays one level deep.
 *
 * @param arrays - The arrays to merge, in order. A value that is not an array is added as one item.
 */
export function merge<T>(...arrays: Array<T | readonly T[]>): T[] {
    return arrays.flat(1) as T[]
}
