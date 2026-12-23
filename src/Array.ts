import { localize } from './Language.ts'
/** Extended Array class and array helpers. */
import { Break, iterate } from './Iteration.ts'
import { sameWith } from './Comparison.ts'
import { isObject, KObject } from './Object.ts'
import { And, Ascending, Descending, Or } from './Type.ts'
import { log } from './Dynamic.ts'
import type { KArrayOptions, CallbackFunction, OrderBy, Logic, TypeOfResult, NestedArray, ArrayElement } from './Array.types.ts'
import { isString } from './String.ts'
import Big from 'big.js'
import {
    compare_, compareOperator_, dataGet_, filterArgs_, groupKey_, isPlain_, medianOf_, modeOf_, operatorFilter_,
    resolveDefault_, sliceRange_, testOf_, toBigInput_, toKArray_, toPlain_, valueRetriever_
} from './Collection.ts'

/**
 * Checks whether a value is an array (alias of `Array.isArray`).
 */
export const isArray = Array.isArray

/**
 * An `Array` subclass with one-based index helpers (handy for spreadsheet data)
 * and chainable in-place operations (`change`, `unique`, `lazyFlat`, `flatPush`, ...).
 * Create an instance with `initKArray`.
 *
 * @example
 * ```ts
 * const list = initKArray([3, 1, 2])
 * list.get(1)   // 3
 * list.sort()   // KArray [1, 2, 3]
 * ```
 */
export class KArray<T> extends Array<T> {
    batchSize = 50000
    withLog = false

    static override from<T, U = T>(arrayLikeOrIterable: ArrayLike<T> | Iterable<T>, mapfn?: (value: T, index: number) => U, thisArg?: unknown): KArray<U> {
        // Array.from builds the result with `this` (KArray), so only the return type needs narrowing
        return (mapfn ? super.from(arrayLikeOrIterable, mapfn, thisArg) : super.from(arrayLikeOrIterable)) as KArray<U>
    }


    static repeat<T>(valueOrFunction: T | ((value: T, no: number) => KArray<T>), count = 1): KArray<T> {
        return super.from({ length: count }, typeof valueOrFunction === 'function' ? valueOrFunction as (value: T, no: number) => T : (_: T, __: number) => valueOrFunction) as KArray<T>
    }

    static init<const T>(array: T | Array<T | {
        [s: string]: T
    }> = [], options: KArrayOptions = {}): KArray<T extends readonly any[] ? T[number] : T> {
        const { flatting = false, deleteNull = false, unique = false, withLog = false, notSplitString = false } = options
        let result = this.from(typeof array === 'string' && !notSplitString ? array.split(', ') as T[] : lazyWrap(array)) as KArray<T>
        if (flatting)
            result.lazyFlat()
        if (deleteNull)
            result.deleteNull()
        if (unique)
            result.unique()
        result.withLog = withLog
        return result as any
    }

    findIndexInOrder(valueOrFunc: CallbackFunction<T, boolean | T>, order = 1): number | undefined {
        const isFunction = typeof valueOrFunc === 'function'
        let currentOrder = 0, result: number | undefined
        this.iterate((value: T, no: number, array: KArray<T>) => {
            if (isFunction ? valueOrFunc(value, no, array) : value === valueOrFunc) {
                currentOrder++
                if (currentOrder === order) {
                    result = no
                    return Break
                }
            }
        })
        return result
    }

    mapToObject<U>(callbackFn: CallbackFunction<T, U>): KObject<U> {
        return this.map(callbackFn).toObject()
    }

    castToString(): KArray<string> {
        return this.map(data => typeof data !== 'string' ? (data as any).toString() : data) as unknown as KArray<string>
    }

    /**
     * Maps the values, casting nested plain arrays into `KArray` before passing them to the callback.
     */
    mapCast<U>(callbackFunc: CallbackFunction<Array<T> | T, U>): KArray<KArray<U> | U> {
        return this.map((data, no, array) => callbackFunc((isArray(data) ? initKArray(data) : data), no, array))
    }

    /**
     * One-based alternative to `indexOf()`. Returns `0` if the value is not found.
     */
    position(value: T): number {
        return super.indexOf(value) + 1
    }

    /**
     * One-based `slice`: `start` / `end` count from 1 (negative from the end) and must not be 0.
     * `slice()` itself is the native, zero-based one.
     */
    cut(start: number, end: number | null = null): KArray<T> {
        if (sameWith(0, start, end, { logic: Or, withLog: this.withLog }))
            throw Error(localize({ id: 'Start / end tidak boleh 0', en: 'Start / end must not be 0' }))
        if (start >= 1)
            start = start - 1
        return (end != null ? this.slice(start, end) : this.slice(start)) as KArray<T>
    }

    /**
     * Returns the values after the given value.
     */
    cutAfter(value: T): KArray<T> {
        return this.cut(
            this.position(value) + 1,
            null
        )
    }

    /**
     * Returns the values before the given value.
     */
    cutBefore(value: T): KArray<T> {
        return this.cut(
            1,
            this.position(value) - 1
        )
    }

    /**
     * Returns the values after `fromAfter` and before `untilBefore`.
     */
    cutBetween(fromAfter: T, untilBefore: T): KArray<T> {
        return this.cutAfter(fromAfter).cutBefore(untilBefore)
    }

    /**
     * Joins the values into a readable list, with a conjunction (default: `'dan'`) before the last item.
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
     */
    flatPush(...values: T[] | [T] | [{ many: boolean }]): KArray<T> {
        const { many = false } = getOptions(values),
            process = (items: T[]) => this.batch(items.length, (_, i) => super.push(...items.slice(i, i + this.batchSize)))
        if (many)
            (values as Array<T | T[]>).forEach(items => items && process(lazyWrap(items) as T[]))
        else
            process(values.lazyFlat() as T[])
        return this
    }

    override map<U>(callbackfn: CallbackFunction<T, U>): KArray<U> {
        return super.map(callbackfn as (value: T, index: number, array: T[]) => U) as KArray<U>
    }

    // `U[] | U` in this order: WebStorm's JSDoc engine reads `U | U[]` and `ReadonlyArray<U>` as the whole tuple.
    override flatMap<U>(callbackfn: CallbackFunction<T, U[] | U>): KArray<U> {
        return super.flatMap(callbackfn as (value: T, index: number, array: T[]) => U[] | U) as KArray<U>
    }

    /**
     * Like `Array.filter`, but without a callback the falsy values are dropped (Laravel `filter()`).
     */
    override filter(predicate?: CallbackFunction<T, unknown>): KArray<T> {
        return super.filter((predicate ?? ((value: T) => !!value)) as (value: T, index: number, array: T[]) => boolean) as KArray<T>
    }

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
     */
    override delete(...values: Array<T | T[]>): KArray<T> {
        const flattenValues = values.lazyFlat() as T[]
        return this.change(data => isArray(data) || data instanceof Array ? !!initKArray(data).delete(flattenValues) : !flattenValues.includes(data))
    }

    batch<U>(length: number, callbackFunction: CallbackFunction<T, U>, from = 0) {
        iterate((i: number) => callbackFunction(this[i] as T, i, this), {
            until: length,
            addition: this.batchSize,
            from
        })
    }

    override lazyFlat(): KArray<T> {
        if (this.some(isArray)) {
            const flattened = (this.flat(Infinity) as Array<T>).asKArray() as KArray<T>
            this.length = 0
            flattened.iterate((data: T, i: number) => this[i] = data)
        }
        return this
    }

    get(...at: number[]): T | KArray<T | undefined> | undefined {
        const { defaultIndex = false } = getOptions(at),
            flattenAt = initKArray(at, { flatting: true })

        const process = (index: number): undefined | T => index === 0
            ? undefined
            : index > 0
                ? this[index - +!defaultIndex]
                : this.at(index)
        return flattenAt.length > 1 ? flattenAt.map(process) : process(flattenAt[0] as number)
    }

    clone(): KArray<T> {
        return initKArray([...this]) as KArray<T>
    }

    /**
     * Immutable version of `push()`: returns a changed copy of the array.
     */
    add(...data: T[]): KArray<T> {
        const result = this.clone()
        result.push(...data)
        return result
    }

    addAfter(at: number, ...data: T[]): this {
        data = data.lazyFlat()
        this.batch(data.length, (_, i) => this.splice(at + i, 0, ...data.slice(i, i + this.batchSize)))
        return this
    }

    deleteNull(): KArray<T> {
        return this.change(data => !!data)
    }

    search(search: string | string[] | ((value: string) => boolean), options: {
        plus?: number
    } = {}): number[] | number[][] {
        const { plus = 0 } = options
        let rows: Array<Array<number>> = [], firstRow: number | null = null, currentRow: number = 0
        if (this.withLog) {
            log(`Function Name: search`)
            log(`Search Value: ${JSON.stringify(search)}`)
            log(`Values: ${this}`)
            log(`Index Plus: ${plus}`)
        }
        if (typeof search !== 'function')
            search = lazyWrap(search)
        this.iterate((data, index) => {
            let value = data
            if (typeof value === 'string')
                value = value.trim() as T
            const isSame = typeof search === 'function'
                ? search(value as string)
                : search.includes(value as string)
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
     * Laravel `where`: all the items that match, as a new `KArray`. See `firstWhere` for the first one only.
     */
    where(key: string): KArray<T>

    where(key: string, value: unknown): KArray<T>

    where(key: string, operator: string, value: unknown): KArray<T>

    where(...args: any[]): KArray<T> {
        const test = operatorFilter_(args)
        return this.filter(item => test(item))
    }

    except(key: string, val: T): KArray<T> {
        return this.change(k => (k as Record<string, T>)[key] !== val)
    }

    wrap<Dimension extends number = 1>(dimension: Dimension = 1 as Dimension): KArray<ArrayElement<NestedArray<KArray<T>, Dimension>>> {
        return KArray.from(wrap(this, dimension) as unknown as Iterable<ArrayElement<NestedArray<KArray<T>, Dimension>>>)
    }

    wrapInside<Dimension extends number = 1>(dimension: Dimension = 1 as Dimension): KArray<NestedArray<T, Dimension>> {
        return this.map(value => wrap(value, dimension))
    }

    /**
     * Without an argument: removes duplicates (and falsy values) in-place and returns the same array.
     * With a field name or callback: a new `KArray` with the first item of every distinct value; the original is not changed.
     */
    unique(retriever?: string | ((value: T, index: number) => unknown)): KArray<T> {
        if (retriever != null) {
            const get = valueRetriever_(retriever),
                seen = new Set<unknown>()
            return this.filter((item, index) => {
                const id = get(item, index)
                return seen.has(id) ? false : !!seen.add(id)
            })
        }
        this.lazyFlat().deleteNull()
        const uniqueCollection = KArray.init([...new Set(this)])
        this.length = 0
        uniqueCollection.iterate((data: T, no: number) => this[no] = data)
        return this
    }

    toParam(): KArray<KArray<T>> {
        let result: KArray<KArray<T>> = initKArray([])
        for (let i = 0; i < (this[0] as Array<T>).length; i++)
            result[i] = (this as KArray<Array<any>>).map(content => content[i])
        return result
    }

    /**
     * Extracts column(s) of a 2D array by one-based index.
     */
    extract(...at: number[] | [{ useWrap?: number; isZeroBasedIndex?: boolean }]): undefined | T | KArray<T> {
        const { useWrap = 0, isZeroBasedIndex = false } = getOptions(at),
            process = (content: KArray<T>, at: number) => {
                const result = content.get(at + isZeroBasedIndex)
                return useWrap ? initKArray(wrap(result, useWrap)) : result
            },
            result = initKArray(at as number[], { flatting: true })
            .mapCast(at => this.mapCast(content => process(content as KArray<T>, at as number))) as KArray<T>
        return result.length > 1 ? result : result[0]
    }

    override sort(orderBy?: OrderBy | ((a: T, b: T) => number)): this {
        if (!orderBy)
            orderBy = Ascending
        return super.sort((a, b) => {
            if (orderBy === Descending)
                [a, b] = [b, a]
            if (typeof orderBy === 'function')
                return orderBy(a, b)
            if (initKArray([a, b]).isTypeOf('number'))
                return (a as number) - (b as number)
            else
                return (a as string).localeCompare(b as string)
        })
    }

    toObject(): KObject<T> {
        if (this.every(isArray))
            return KObject.fromEntries(this as any) as KObject<T>
        return KObject.assign(this as unknown as KArray<Record<string, T>>)
    }

    iterate(callbackFunc: CallbackFunction<T, void>) {
        iterate(i => callbackFunc(this[i] as T, i, this), { from: 0, until: this.length, untilBefore: true })
    }

    /**
     * Sums the values: of the items, of a field (dotted path) of each item, or of the results of a callback.
     * With `{ needPrecision: true }` the sum is exact (big.js) and returned as a decimal string.
     */
    sum(): number

    sum(retriever: string | ((value: T, index: number) => unknown) | null | undefined): number

    sum(retriever: string | ((value: T, index: number) => unknown) | null | undefined, options: { needPrecision?: false }): number

    sum(retriever: string | ((value: T, index: number) => unknown) | null | undefined, options: { needPrecision: true }): string

    sum(options: { needPrecision: true }): string

    sum(retriever?: any, options?: { needPrecision?: boolean }): number | string {
        if (isPlain_(retriever) && typeof retriever !== 'function') {
            options = retriever
            retriever = undefined
        }
        const values = retriever == null ? this : this.map(valueRetriever_(retriever)).map(value => value ?? 0)
        if (options?.needPrecision)
            return values.reduce((total: any, value) => total.plus(toBigInput_(value)), new Big(0)).toFixed()
        if (values !== this)
            return values.sum()
        if (this.isTypeOf('string')) {
            // Sum as integers to avoid floating point errors (0.1 + 0.2)
            const strings = this as unknown as KArray<string>,
                scale = 10 ** Math.max(0, ...strings.map(val => String(val).split('.')[1]?.length ?? 0))
            return strings.reduce((total, val) => total + Math.round(Number(val) * scale), 0) / scale
        }
        return this.reduce((total, num) => total + Number(num), 0)
    }

    subtract(options: { positive?: boolean } = {}): number {
        const { positive = true } = options,
            flattenedArr = this.lazyFlat()
        if (!flattenedArr.length) return 0
        const result = flattenedArr.reduce((total, num) => total - (typeof num === 'number' ? num : Number(num)), 0) + ((flattenedArr[0] as number) * 2)
        return positive ? Math.abs(result) : result
    }

    /**
     * The largest value. With a field (dotted path) or a callback: the largest result, ignoring `null` / `undefined`
     * (`null` when there is none).
     */
    max(): number

    max(retriever: string | ((value: T, index: number) => unknown)): any

    max(retriever?: any): any {
        if (retriever == null)
            return Math.max(...(this as KArray<number>))
        const values = this.map(valueRetriever_(retriever)).filter(value => value != null)
        return values.length ? values.reduce((largest, value) => compare_(value, largest) > 0 ? value : largest) : null
    }

    /**
     * The smallest value. With a field (dotted path) or a callback: the smallest result, ignoring `null` / `undefined`
     * (`null` when there is none).
     */
    min(): number

    min(retriever: string | ((value: T, index: number) => unknown)): any

    min(retriever?: any): any {
        if (retriever == null)
            return Math.min(...(this as KArray<number>))
        const values = this.map(valueRetriever_(retriever)).filter(value => value != null)
        return values.length ? values.reduce((smallest, value) => compare_(value, smallest) < 0 ? value : smallest) : null
    }

    minMax(): number[] {
        return [this.min(), this.max()]
    }

    /**
     * Checks the `typeof` of all values at once, using `And` (default) or `Or` logic.
     */
    isTypeOf(type: TypeOfResult, options: { logic?: Logic } = {}): boolean {
        const { logic = And } = options
        return logic === And
            ? this.every(val => type === 'string' ? isString(val) : typeof val === type)
            : this.some(val => type === 'string' ? isString(val) : typeof val === type)
    }

    // ---- Laravel Collection methods (notes/decisions/0011-method-collection-laravel.md) ----
    // Callbacks receive `(value, index)`.

    /**
     * `toSorted` that returns a `KArray` (the native one returns a plain `Array`).
     * Clones the array, then `sort`s it: without a callback numbers are sorted as numbers.
     */
    override toSorted(compareFn?: (a: T, b: T) => number): KArray<T> {
        return this.clone().sort(compareFn)
    }

    /**
     * `toReversed` that returns a `KArray`; otherwise the same as the native one.
     */
    override toReversed(): KArray<T> {
        return toKArray_(super.toReversed())
    }

    /**
     * `with` that returns a `KArray`; otherwise the same as the native one.
     */
    override with(index: number, value: T): KArray<T> {
        return toKArray_(super.with(index, value))
    }

    /**
     * `toSpliced` that returns a `KArray`; otherwise the same as the native one.
     */
    override toSpliced(start: number, deleteCount?: number, ...items: T[]): KArray<T> {
        return toKArray_((super.toSpliced as any).apply(this, arguments.length < 2 ? [start] : [start, deleteCount, ...items]))
    }

    /**
     * @internal
     * `slice` typed as a `KArray` (at runtime it already is one).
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

    count(): number {
        return this.length
    }

    isEmpty(): boolean {
        return this.length === 0
    }

    isNotEmpty(): boolean {
        return this.length > 0
    }

    /**
     * Laravel `keys`: the indexes `[0, 1, ...]` (`keys()` is the native iterator).
     */
    indexes(): KArray<number> {
        return toKArray_(Array.from(this, (_, index) => index))
    }

    /**
     * The first item (that passes the callback), or `defaultValue` (called if it is a function).
     */
    first(callback?: (value: T, index: number) => boolean, defaultValue?: unknown): T | any {
        const at = callback ? this.findIndex(callback as any) : this.length ? 0 : -1
        return at >= 0 ? this[at] : resolveDefault_(defaultValue)
    }

    /**
     * The last item (that passes the callback), or `defaultValue` (called if it is a function).
     */
    last(callback?: (value: T, index: number) => boolean, defaultValue?: unknown): T | any {
        const at = callback ? this.findLastIndex(callback as any) : this.length - 1
        return at >= 0 ? this[at] : resolveDefault_(defaultValue)
    }

    /**
     * The first item that matches (callback, `(key)`, `(key, value)` or `(key, operator, value)`); throws if there is none.
     */
    firstOrFail(...args: any[]): T {
        const at = this.findIndex(filterArgs_(args) as any)
        if (at < 0)
            throw Error(localize({ id: 'Item tidak ditemukan', en: 'Item not found' }))
        return this[at] as T
    }

    /**
     * The only item that matches (same arguments as `firstOrFail`); throws if there is none or more than one.
     */
    sole(...args: any[]): T {
        const found = this.filter(filterArgs_(args) as any)
        if (!found.length)
            throw Error(localize({ id: 'Item tidak ditemukan', en: 'Item not found' }))
        if (found.length > 1)
            throw Error(localize({ id: `Ditemukan ${found.length} item`, en: `${found.length} items found` }))
        return found[0] as T
    }

    /**
     * The first item that matches, with the arguments of `where`.
     */
    firstWhere(...args: any[]): T | undefined {
        return this.find(operatorFilter_(args) as any)
    }

    /**
     * Whether an item matches: a value (compared with `==`), a callback, or `(key, value)` / `(key, operator, value)`.
     */
    contains(...args: any[]): boolean {
        if (args.length === 1 && typeof args[0] !== 'function')
            return this.some(item => item == args[0])
        return this.some(filterArgs_(args) as any)
    }

    /**
     * Like `contains`, but a value is compared with `===` (and `(key, value)` too).
     */
    containsStrict(...args: any[]): boolean {
        if (args.length === 1 && typeof args[0] !== 'function')
            return this.some(item => item === args[0])
        if (args.length === 2)
            return this.some(item => dataGet_(item, args[0]) === args[1])
        return this.some(filterArgs_(args) as any)
    }

    doesntContain(...args: any[]): boolean {
        return !this.contains(...args)
    }

    /**
     * Calls the callback for every item; returning `false` stops. Returns the array itself.
     */
    each(callback: (value: T, index: number) => unknown): this {
        for (let index = 0; index < this.length; index++)
            if (callback(this[index] as T, index) === false)
                break
        return this
    }

    /**
     * The items that fail the callback; a value that is not a function removes the items equal (`==`) to it.
     */
    reject(callbackOrValue: ((value: T, index: number) => unknown) | unknown): KArray<T> {
        return typeof callbackOrValue === 'function'
            ? this.filter((value, index) => !callbackOrValue(value, index))
            : this.filter(value => value != callbackOrValue)
    }

    /**
     * Maps to `[key, value]` pairs (or small objects) and builds a `KObject` from them.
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
     * The average of the values (field, callback or the items themselves); `null` values are ignored; `null` if empty.
     */
    avg(retriever?: string | ((value: T, index: number) => unknown)): number | null {
        const values = (retriever == null ? [...this] : [...this.map(valueRetriever_(retriever))]).filter(value => value != null)
        return values.length ? values.reduce((total: number, value) => total + Number(value), 0) / values.length : null
    }

    average(retriever?: string | ((value: T, index: number) => unknown)): number | null {
        return this.avg(retriever)
    }

    /**
     * The median of the values (field, callback or the items themselves); `null` if there are none.
     */
    median(retriever?: string | ((value: T, index: number) => unknown)): number | null {
        const values = (retriever == null ? [...this] : [...this.map(valueRetriever_(retriever))]).filter(value => value != null)
        return medianOf_(values.map(Number))
    }

    /**
     * The value(s) that appear most often, as a `KArray`; `null` if there are no values.
     */
    mode(retriever?: string | ((value: T, index: number) => unknown)): KArray<any> | null {
        const values = (retriever == null ? [...this] : [...this.map(valueRetriever_(retriever))]).filter(value => value != null),
            result = modeOf_(values)
        return result ? toKArray_(result) : null
    }

    /**
     * Groups the items by a field (dotted path) or a callback result: a `KObject` of `KArray`s.
     * With `{ preserveKeys: true }` each group is a `KObject` keyed by the item's original index.
     */
    groupBy(retriever: string | ((value: T, index: number) => unknown)): KObject<KArray<T>>

    groupBy(retriever: string | ((value: T, index: number) => unknown), options: { preserveKeys: true }): KObject<KObject<T>>

    groupBy(retriever: string | ((value: T, index: number) => unknown), options?: { preserveKeys?: boolean }): KObject<KArray<T>> | KObject<KObject<T>>

    groupBy(retriever: string | ((value: T, index: number) => unknown), options: { preserveKeys?: boolean } = {}): KObject<KArray<T>> | KObject<KObject<T>> {
        const get = valueRetriever_(retriever),
            groups: Record<string, KArray<T>> = {},
            keyed: Record<string, Record<string, T>> = {}
        this.forEach((item, index) => {
            const key = groupKey_(get(item, index))
            if (options.preserveKeys)
                (keyed[key] ??= {})[index] = item
            else
                (groups[key] ??= toKArray_<T>([])).push(item)
        })
        return options.preserveKeys
            ? new KObject(Object.fromEntries(Object.entries(keyed).map(([key, group]) => [key, new KObject(group)])))
            : new KObject(groups)
    }

    /**
     * Keys the items by a field (dotted path) or a callback result: a `KObject` (the last item wins).
     */
    keyBy(retriever: string | ((value: T, index: number) => unknown)): KObject<T> {
        const get = valueRetriever_(retriever),
            result: Record<string, T> = {}
        this.forEach((item, index) => result[groupKey_(get(item, index))] = item)
        return new KObject(result)
    }

    /**
     * The values of a field (dotted path) of each item. With `keyField` a `KObject` keyed by that field.
     */
    pluck(field: string): KArray<any>

    pluck(field: string, keyField: string): KObject<any>

    pluck(field: string, keyField?: string): KArray<any> | KObject<any> {
        if (keyField == null)
            return this.map(item => dataGet_(item, field))
        const result: Record<string, any> = {}
        this.forEach(item => result[groupKey_(dataGet_(item, keyField))] = dataGet_(item, field))
        return new KObject(result)
    }

    whereStrict(key: string, value: unknown): KArray<T> {
        return this.filter(item => dataGet_(item, key) === value)
    }

    whereIn(key: string, values: Iterable<unknown>, strict = false): KArray<T> {
        const list = [...values]
        return this.filter(item => list.some(value => strict ? dataGet_(item, key) === value : dataGet_(item, key) == value))
    }

    whereInStrict(key: string, values: Iterable<unknown>): KArray<T> {
        return this.whereIn(key, values, true)
    }

    whereNotIn(key: string, values: Iterable<unknown>, strict = false): KArray<T> {
        const list = [...values]
        return this.filter(item => !list.some(value => strict ? dataGet_(item, key) === value : dataGet_(item, key) == value))
    }

    whereNotInStrict(key: string, values: Iterable<unknown>): KArray<T> {
        return this.whereNotIn(key, values, true)
    }

    /**
     * The items whose field is between the two values (inclusive).
     */
    whereBetween(key: string, range: [unknown, unknown]): KArray<T> {
        return this.filter(item => dataGet_(item, key) >= (range[0] as any) && dataGet_(item, key) <= (range[1] as any))
    }

    whereNotBetween(key: string, range: [unknown, unknown]): KArray<T> {
        return this.filter(item => dataGet_(item, key) < (range[0] as any) || dataGet_(item, key) > (range[1] as any))
    }

    /**
     * The items whose field is `null` / `undefined` (without `key`: the items themselves).
     */
    whereNull(key?: string): KArray<T> {
        return this.filter(item => dataGet_(item, key) == null)
    }

    whereNotNull(key?: string): KArray<T> {
        return this.filter(item => dataGet_(item, key) != null)
    }

    /**
     * The items that are an instance of the class (or one of the classes).
     */
    whereInstanceOf(types: Function | Function[]): KArray<T> {
        const list = Array.isArray(types) ? types : [types]
        return this.filter(item => list.some(type => item instanceof (type as any)))
    }

    /**
     * Whether every item matches: `(key, value)`, `(key, operator, value)`, `(key)` (truthy) or a callback.
     * (`every(callback)` is the native one.)
     */
    everyWhere(...args: any[]): boolean {
        return this.every(filterArgs_(args) as any)
    }

    /**
     * A new array sorted by a field (dotted path), a callback result, or a list of `[field, 'asc' | 'desc']` pairs.
     * Values are compared with `<` / `>`; `null` goes first. The sort is stable.
     */
    sortBy(retriever: string | ((value: T, index: number) => unknown) | Array<[string, 'asc' | 'desc'] | string>, descending = false): KArray<T> {
        const rules: Array<[(value: T, index: number) => any, number]> = Array.isArray(retriever)
            ? retriever.map(rule => Array.isArray(rule) ? [valueRetriever_(rule[0]), rule[1] === 'desc' ? -1 : 1] : [valueRetriever_(rule), 1])
            : [[valueRetriever_(retriever), descending ? -1 : 1]],
            pairs = Array.from(this, (item, index) => ({ item, keys: rules.map(([get]) => get(item, index)) }))
        pairs.sort((a, b) => {
            for (let i = 0; i < rules.length; i++) {
                const result = compare_(a.keys[i], b.keys[i]) * rules[i]![1]
                if (result)
                    return result
            }
            return 0
        })
        return toKArray_(pairs.map(pair => pair.item))
    }

    sortByDesc(retriever: string | ((value: T, index: number) => unknown)): KArray<T> {
        return this.sortBy(retriever, true)
    }

    /**
     * A new array sorted from the largest to the smallest.
     */
    sortDesc(): KArray<T> {
        return this.toSorted((a, b) => compare_(b, a))
    }

    /**
     * Calls the callback with the array and returns its result.
     */
    pipe<U>(callback: (array: this) => U): U {
        return callback(this)
    }

    /**
     * Calls the callback with the array and returns the array itself.
     */
    tap(callback: (array: this) => unknown): this {
        callback(this)
        return this
    }

    /**
     * Runs `callback(array, value)` when the value is truthy (a function value is called with the array first),
     * otherwise `fallback(array, value)`. Returns the callback result, or the array when it returns nothing.
     */
    when(value: unknown, callback?: (array: this, value: any) => unknown, fallback?: (array: this, value: any) => unknown): any {
        const resolved = typeof value === 'function' ? value(this) : value,
            run = resolved ? callback : fallback
        return run ? run(this, resolved) ?? this : this
    }

    /**
     * The opposite of `when`: `callback` runs when the value is falsy.
     */
    unless(value: unknown, callback?: (array: this, value: any) => unknown, fallback?: (array: this, value: any) => unknown): any {
        const resolved = typeof value === 'function' ? value(this) : value
        return this.when(!resolved, callback && (array => callback(array, resolved)), fallback && (array => fallback(array, resolved)))
    }

    whenEmpty(callback: (array: this) => unknown, fallback?: (array: this) => unknown): any {
        return this.when(this.isEmpty(), callback, fallback)
    }

    whenNotEmpty(callback: (array: this) => unknown, fallback?: (array: this) => unknown): any {
        return this.when(this.isNotEmpty(), callback, fallback)
    }

    /**
     * Laravel `implode`: `implode(glue)` joins the items; `implode(field, glue)` joins a field (dotted path) or
     * callback result of each item. When the first item is an array or object the first argument is the field.
     */
    implode(fieldOrGlue: string | ((value: T, index: number) => unknown), glue = ''): string {
        const first = this[0]
        return first !== null && typeof first === 'object'
            ? this.map(valueRetriever_(fieldOrGlue)).join(glue)
            : this.join(fieldOrGlue as string)
    }

    /**
     * Laravel `join`: joins with `glue`, and with `finalGlue` before the last item (`joinWith(', ', ' and ')`).
     */
    joinWith(glue: string, finalGlue = ''): string {
        if (finalGlue === '' || this.length < 2)
            return this.join(glue)
        return `${this.part_(0, -1).join(glue)}${finalGlue}${this.at(-1)}`
    }

    /**
     * Two arrays: the items that pass the test and the items that do not (arguments of `firstOrFail`).
     */
    partition(...args: any[]): KArray<KArray<T>> {
        const test = filterArgs_(args),
            passed = toKArray_<T>([]),
            failed = toKArray_<T>([])
        this.forEach((item, index) => (test(item, index) ? passed : failed).push(item))
        return toKArray_([passed, failed])
    }

    /**
     * Counts how often each value (of a field, a callback result, or the item) appears: a `KObject`.
     */
    countBy(retriever?: string | ((value: T, index: number) => unknown)): KObject<number> {
        const get = retriever == null ? (value: T) => value : valueRetriever_(retriever),
            result: Record<string, number> = {}
        this.forEach((item, index) => {
            const key = groupKey_(get(item, index))
            result[key] = (result[key] ?? 0) + 1
        })
        return new KObject(result)
    }

    /**
     * The values that appear more than once (every extra occurrence), compared with `===`
     * (of a field or a callback result when given).
     */
    duplicates(retriever?: string | ((value: T, index: number) => unknown)): KArray<T> {
        const get = retriever == null ? (value: T) => value : valueRetriever_(retriever),
            seen = new Set<unknown>()
        return this.filter((item, index) => {
            const id = get(item, index)
            if (seen.has(id))
                return true
            seen.add(id)
            return false
        })
    }

    /**
     * Splits into arrays of `size` items (the last one can be shorter).
     */
    chunk(size: number): KArray<KArray<T>> {
        const result = toKArray_<KArray<T>>([])
        for (let at = 0; size >= 1 && at < this.length; at += size)
            result.push(this.part_(at, at + size))
        return result
    }

    /**
     * `take(count)`: the first `count` items (negative: the last `|count|` items).
     * `take(offset, length)`: Laravel `slice`: `length` items from `offset` (negative: from the end;
     * `length` `null` / left out: to the end; negative `length`: stops that many items before the end).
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
     */
    skip(count: number): KArray<T> {
        return this.part_(count)
    }

    /**
     * One random item, or (with `count`) a `KArray` of `count` different random items in their original order.
     * Throws when there are not enough items.
     */
    random(count?: number): T | KArray<T> {
        const pick = count ?? 1
        if (pick > this.length)
            throw Error(localize({ id: `Tidak bisa mengambil ${pick} item dari ${this.length}`, en: `Cannot take ${pick} items from ${this.length}` }))
        const indexes = this.indexes().shuffleInPlace_(),
            chosen = indexes.slice(0, pick).sort((a, b) => a - b).map(index => this[index] as T)
        return count == null ? chosen[0] as T : toKArray_(chosen)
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
     */
    mapToGroups<U>(callback: (value: T, index: number) => [PropertyKey, U]): KObject<KArray<U>> {
        const groups: Record<string, KArray<U>> = {}
        this.forEach((item, index) => {
            const [key, value] = callback(item, index)
            ;(groups[groupKey_(key)] ??= toKArray_<U>([])).push(value)
        })
        return new KObject(groups)
    }

    /**
     * Like `mapToGroups`, but the groups are plain arrays.
     */
    mapToDictionary<U>(callback: (value: T, index: number) => [PropertyKey, U]): KObject<U[]> {
        return this.mapToGroups(callback).map((_, group) => [_, [...group]]) as any
    }

    /**
     * The percentage (0-100) of the items that pass the callback, rounded to `precision` decimals; `null` if empty.
     */
    percentage(callback: (value: T, index: number) => unknown, precision = 2): number | null {
        if (!this.length)
            return null
        return Number((this.filter(callback as any).length / this.length * 100).toFixed(precision))
    }

    /**
     * Removes `count` items from the end (in place) and returns them as a `KArray`, the last one first.
     */
    popMany(count: number): KArray<T> {
        const removed = toKArray_<T>([])
        for (let i = 0; i < count && this.length; i++)
            removed.push(super.pop() as T)
        return removed
    }

    /**
     * Removes `count` items from the start (in place) and returns them as a `KArray`.
     */
    shiftMany(count: number): KArray<T> {
        return toKArray_(this.splice(0, Math.max(count, 0)))
    }

    /**
     * Adds an item at the start (in place) and returns the array itself.
     */
    prepend(value: T): this {
        this.unshift(value)
        return this
    }

    /**
     * Pads to `size` items with `value`: at the end for a positive size, at the start for a negative one.
     */
    pad(size: number, value: T): KArray<T> {
        const missing = Math.abs(size) - this.length
        if (missing <= 0)
            return this.clone()
        const filler = Array.from({ length: missing }, () => value)
        return toKArray_(size < 0 ? [...filler, ...this] : [...this, ...filler])
    }

    /**
     * Every `step`-th item, starting at `offset`.
     */
    nth(step: number, offset = 0): KArray<T> {
        return this.part_(offset).filter((_, index) => index % step === 0)
    }

    /**
     * The items of a page (`page` counts from 1).
     */
    forPage(page: number, perPage: number): KArray<T> {
        const start = (Math.max(page, 1) - 1) * perPage
        return this.part_(start, start + perPage)
    }

    /**
     * A sliding window: arrays of `size` items, each starting `step` items after the previous one.
     */
    sliding(size = 2, step = 1): KArray<KArray<T>> {
        const result = toKArray_<KArray<T>>([])
        for (let at = 0; at + size <= this.length; at += step)
            result.push(this.part_(at, at + size))
        return result
    }

    /**
     * Splits into at most `groups` arrays that are as full as possible, in order (the last one can be shorter).
     */
    split(groups: number): KArray<KArray<T>> {
        return this.length ? this.chunk(Math.ceil(this.length / groups)) : toKArray_<KArray<T>>([])
    }

    /**
     * Splits into `groups` arrays of (nearly) the same size; same as `split`.
     */
    splitIn(groups: number): KArray<KArray<T>> {
        return this.split(groups)
    }

    /**
     * Splits into arrays; a new one starts when the callback `(value, index, currentChunk)` returns `false`.
     */
    chunkWhile(callback: (value: T, index: number, chunk: KArray<T>) => boolean): KArray<KArray<T>> {
        const result = toKArray_<KArray<T>>([])
        let chunk = toKArray_<T>([])
        this.forEach((item, index) => {
            if (index && !callback(item, index, chunk)) {
                result.push(chunk)
                chunk = toKArray_<T>([])
            }
            chunk.push(item)
        })
        if (chunk.length)
            result.push(chunk)
        return result
    }

    /**
     * The items before the first one that equals the value (`==`) or passes the callback.
     */
    takeUntil(valueOrCallback: unknown): KArray<T> {
        const test = testOf_<T>(valueOrCallback),
            at = this.findIndex((item, index) => !!test(item, index))
        return at < 0 ? this.clone() : this.part_(0, at)
    }

    /**
     * The items until the callback (or a value test) fails.
     */
    takeWhile(valueOrCallback: unknown): KArray<T> {
        const test = testOf_<T>(valueOrCallback),
            at = this.findIndex((item, index) => !test(item, index))
        return at < 0 ? this.clone() : this.part_(0, at)
    }

    /**
     * The items from the first one that equals the value (`==`) or passes the callback.
     */
    skipUntil(valueOrCallback: unknown): KArray<T> {
        const test = testOf_<T>(valueOrCallback),
            at = this.findIndex((item, index) => !!test(item, index))
        return at < 0 ? toKArray_<T>([]) : this.part_(at)
    }

    /**
     * The items from the first one that fails the callback.
     */
    skipWhile(valueOrCallback: unknown): KArray<T> {
        const test = testOf_<T>(valueOrCallback),
            at = this.findIndex((item, index) => !test(item, index))
        return at < 0 ? toKArray_<T>([]) : this.part_(at)
    }

    /**
     * The item before the first one that equals the value (`==`, or `===` with `strict`) or passes the callback;
     * `undefined` if there is none.
     */
    before(valueOrCallback: unknown, strict = false): T | undefined {
        const at = this.findIndex(testOf_<T>(valueOrCallback, strict) as any)
        return at > 0 ? this[at - 1] : undefined
    }

    /**
     * The item after the first one that equals the value (`==`, or `===` with `strict`) or passes the callback;
     * `undefined` if there is none.
     */
    after(valueOrCallback: unknown, strict = false): T | undefined {
        const at = this.findIndex(testOf_<T>(valueOrCallback, strict) as any)
        return at >= 0 ? this[at + 1] : undefined
    }

    /**
     * Pairs the items with the items of the other arrays at the same index: `[[a1, b1], [a2, b2]]`
     * (`undefined` when an array is shorter).
     */
    zip(...others: Iterable<unknown>[]): KArray<KArray<unknown>> {
        const lists = others.map(other => [...other])
        return this.map((item, index) => toKArray_<unknown>([item, ...lists.map(list => list[index])]))
    }

    /**
     * Every combination of an item of this array with an item of each other array.
     */
    crossJoin(...others: Iterable<unknown>[]): KArray<KArray<unknown>> {
        let result: unknown[][] = [...this].map(item => [item])
        for (const other of others) {
            const list = [...other]
            result = result.flatMap(row => list.map(item => [...row, item]))
        }
        return toKArray_(result.map(row => toKArray_(row)))
    }

    /**
     * Merges the items that are arrays into one array (one level); items that are not arrays are dropped.
     */
    collapse(): KArray<any> {
        const result = toKArray_<any>([])
        this.forEach(item => Array.isArray(item) && item.forEach(inner => result.push(inner)))
        return result
    }

    /**
     * Flattens nested arrays up to `depth` levels (default: all).
     */
    flatten(depth = Infinity): KArray<any> {
        return toKArray_(this.flat(depth))
    }

    /**
     * The items that are not in `other` (compared with `===`).
     */
    diff(other: Iterable<unknown>): KArray<T> {
        const set = new Set(other)
        return this.filter(item => !set.has(item))
    }

    /**
     * The items that are also in `other` (compared with `===`).
     */
    intersect(other: Iterable<unknown>): KArray<T> {
        const set = new Set(other)
        return this.filter(item => set.has(item))
    }

    /**
     * The items repeated `times` times.
     */
    multiply(times: number): KArray<T> {
        const result = toKArray_<T>([])
        for (let i = 0; i < times; i++)
            this.forEach(item => result.push(item))
        return result
    }

    /**
     * Whether exactly one item passes the callback (without callback: whether there is exactly one item).
     */
    containsOneItem(callback?: (value: T, index: number) => unknown): boolean {
        return (callback ? this.filter(callback as any) : this).length === 1
    }

    /**
     * Whether more than one item passes the callback (without callback: whether there is more than one item).
     */
    containsManyItems(callback?: (value: T, index: number) => unknown): boolean {
        return (callback ? this.filter(callback as any) : this).length > 1
    }

    /**
     * Whether more than one item matches (arguments of `firstOrFail`).
     */
    hasMany(...args: any[]): boolean {
        return this.filter(filterArgs_(args) as any).length > 1
    }

    /**
     * Whether exactly one item matches (arguments of `firstOrFail`).
     */
    hasSole(...args: any[]): boolean {
        return this.filter(filterArgs_(args) as any).length === 1
    }

    /**
     * A `KObject` that uses the items as keys and `values` as the values.
     */
    combine(values: Iterable<unknown>): KObject<any> {
        const list = [...values]
        return new KObject(Object.fromEntries([...this].map((key, index) => [key, list[index]])))
    }

    /**
     * The nested `KArray` / `KObject` converted to plain arrays and objects.
     */
    toArray(): any[] {
        return toPlain_(this)
    }

    /**
     * The JSON text of the plain array; `space` indents it.
     */
    toJson(space?: number): string {
        return JSON.stringify(toPlain_(this), null, space)
    }

    /**
     * `[from, from + step, ..., to]` (counting down when `from` is larger than `to`).
     */
    static range(from: number, to: number, step = 1): KArray<number> {
        const size = Math.abs(step),
            result = toKArray_<number>([])
        if (!size)
            throw Error(localize({ id: 'step tidak boleh 0', en: 'step must not be 0' }))
        if (from <= to)
            for (let value = from; value <= to; value += size)
                result.push(value)
        else
            for (let value = from; value >= to; value -= size)
                result.push(value)
        return result
    }

    /**
     * Calls the callback with `1` ... `count` and collects the results (without callback: the numbers).
     */
    static times<U = number>(count: number, callback?: (number: number) => U): KArray<U> {
        return toKArray_(Array.from({ length: Math.max(count, 0) }, (_, index) => callback ? callback(index + 1) : (index + 1) as U))
    }

    /**
     * The items of a `KArray` / array as a plain array; any other value is returned as it is.
     */
    static unwrap<T>(value: T[] | T): T[] | T {
        return Array.isArray(value) ? [...value] : value
    }

    /**
     * Logs the array, or only the value at the given index.
     */
    log(what: number | null = null) {
        if (what != null)
            log(this[what])
        else
            log(this)
    }
}

Array.prototype.asKArray = function() {
    return initKArray(this)
}

Array.prototype.lazyFlat = function() {
    return flat(this)
}

Array.prototype.delete = function(...values) {
    values = values.lazyFlat()
    return this.filter(data => isArray(data) || data instanceof Array ? data.delete(values) : !values.includes(data))
}

/**
 * Creates an `KArray` from an array or a single value.
 *
 * @param array The array, or a value to wrap into an array. A string is split by `', '` unless `notSplitString: true`.
 * @param options `flatting`, `deleteNull`, `unique`, `notSplitString`, and `withLog` (default `false`).
 */
export function initKArray<const T>(array: Array<T | Record<string, T>> | T = [], options: KArrayOptions = {}): KArray<T extends readonly any[] ? T[number] : T> {
    return KArray.init(array, options) as KArray<T extends readonly any[] ? T[number] : T>
}

/**
 * Creates an array that repeats a value (or the result of a function) `count` times.
 */
export function repeat<T>(valueOrFunction: T | ((value: unknown, no: number) => T), count: number = 1): T[] {
    return Array.from({ length: count }, typeof valueOrFunction === 'function' ? valueOrFunction as (value: unknown, no: number) => T : () => valueOrFunction)
}

/**
 * Flattens nested arrays of any depth. Returns the same array if nothing is nested.
 */
export function flat<T>(array: T[]): any[] {
    return array.some(isArray) ? array.flat(Infinity) : array
}

/**
 * Removes duplicates (and falsy values) from the given values. Nested arrays are flattened.
 */
export function unique<T>(...array: Array<T | T[]>): T[] {
    const values = (array.lazyFlat() as T[]).filter(data => data)
    return [...new Set(values)]
}

/**
 * @internal
 * Takes (and removes) the options object from the last element of an array. Returns `{}` if there is none.
 */
export function getOptions(array: any[]): Record<string, any> {
    return isObject(array.at(-1)) ? array.pop() : {}
}

/**
 * Wraps a value in `dimension` levels of arrays.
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
 */
export function lazyWrap<T>(value: T | T[]): T[] {
    if (typeof value !== 'string' && !(value instanceof String) && isIterable(value)) return value as T[]
    return wrap(value) as T[]
}

/**
 * Checks whether all the given values are arrays.
 */
export function isAllArray(...arg: any[]): boolean {
    return arg.length > 1 ? arg.every(isArray) : isArray(arg[0])
}

/**
 * Checks whether a value is iterable (has `Symbol.iterator`).
 */
export function isIterable(value: any): boolean {
    return typeof value?.[Symbol.iterator] === 'function'
}

/**
 * Merges arrays one level deep.
 */
export function merge(...arrays: any[]): any[] {
    return arrays.flat(1)
}
