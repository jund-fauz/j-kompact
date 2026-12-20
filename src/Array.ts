import { localize } from './Language.ts'
/** Extended Array class and array helpers. */
import {Break, iterate} from './Iteration.ts'
import {sameWith} from './Comparison.ts'
import {isObject, KObject} from './Object.ts'
import {And, Ascending, Descending, Or} from './Type.ts'
import {log} from './Dynamic.ts'
import {isString} from './String.ts'

/**
 * Checks whether a value is an array (alias of `Array.isArray`).
 */
export const isArray = Array.isArray
type KArrayOptions = { flatting?: boolean, deleteNull?: boolean, unique?: boolean, withLog?: boolean, notSplitString?: boolean }
/**
 * Callback for `KArray` methods: receives the value, its index, and the array.
 */
export type callbackFunction<T, U> = (value: T, no: number, array: KArray<T>) => U
/**
 * Sort direction for `KArray.sort`: `Ascending` or `Descending`.
 */
export type OrderBy = typeof Ascending | typeof Descending
/**
 * Logic for comparing many values: `And` (all of them) or `Or` (any of them).
 */
export type Logic = typeof And | typeof Or
/**
 * The possible results of the `typeof` operator.
 */
export type TypeOfResult = 'string' | 'number' | 'bigint' | 'boolean' | 'symbol' | 'undefined' | 'object' | 'function'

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

    // 1. Overload for iterables (Array, Set, Map, etc.)
    static override from<T>(iterable: Iterable<T> | Array<T>): KArray<T>

    // 2. Overload for array-likes (objects with a .length property, e.g. { length: 5 })
    static override from<T>(arrayLike: ArrayLike<T>): KArray<T>

    // 3. Overload that supports the native map function
    static override from<T, U>(arrayLike: ArrayLike<T> | Iterable<T>, mapfn: (v: T, k: number) => U, thisArg?: any): KArray<U>

    // 4. Implementation: covers every overload above
    static override from(arrayLikeOrIterable: any, mapfn?: any, thisArg?: any): KArray<any> {
        // 'as any' lets the return value pass the strict check of the custom constructor
        return super.from(arrayLikeOrIterable, mapfn, thisArg) as any
    }


    static repeat<T>(valueOrFunction: T | ((value: T, no: number) => KArray<T>), count = 1): KArray<T> {
        return super.from({length: count}, typeof valueOrFunction === 'function' ? valueOrFunction as (value: T, no: number) => T : (_: T, __: number) => valueOrFunction) as KArray<T>
    }

    static init<const T>(array: T | Array<T | {
        [s: string]: T
    }> = [], options: KArrayOptions = {}): KArray<T extends readonly any[] ? T[number] : T> {
        const {flatting = false, deleteNull = false, unique = false, withLog = false, notSplitString = false} = options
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

    findIndexInOrder(valueOrFunc: callbackFunction<T, boolean | T>, order = 1): number | undefined {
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

    override map<U>(callbackFunc: callbackFunction<T, U>): KArray<U>

    override map(callbackFunc: (arg0: any, arg1: any, arg2: any) => any, thisArg?: any): any

    // Type bridge for IntelliSense (IDE)
    override map<U>(callbackFn: callbackFunction<T, U>): KArray<U> {
        return (super.map as any)(callbackFn) as unknown as KArray<U>
    }

    mapToObject(callbackFn: (value: T, no: number, array: KArray<T>) => unknown): KObject<any> {
        return (this.map as any)(callbackFn).toObject()
    }

    castToString(): KArray<string> {
        return this.map(data => typeof data !== 'string' ? (data as any).toString() : data) as unknown as KArray<string>
    }

    /**
     * Maps the values, casting nested plain arrays into `KArray` before passing them to the callback.
     */
    mapCast(callbackFunc: callbackFunction<T, any>): KArray<any> {
        return this.map((data, no, array) => callbackFunc((isArray(data) ? initKArray(data) : data) as any, no, array))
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
    cut(start: number, end: number | null): KArray<T>

    cut(start?: number, end?: number): T[]

    cut(start: number, end: number | null = null): KArray<T> | T[] {
        if (sameWith(0, start, end, {logic: Or, withLog: this.withLog}))
            throw Error(localize({ id: 'Start / end tidak boleh 0', en: 'Start / end must not be 0' }))
        if (start >= 1)
            start = start - 1
        return (end != null ? super.slice(start, end) : super.slice(start))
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
    readableJoin(options: { and?: string; separator?: string; } = {}): string {
        switch (this.length) {
            case 0:
                return ''
            case 1:
                return String(this[0])
        }
        const {and = localize({ id: 'dan', en: 'and' }), separator = ', '} = options
        if (this.length === 2)
            return `${this[0]} ${and} ${this[1]}`
        return `${this.cut(1, -1).join(separator)}${separator}${and} ${this.at(-1)}`
    }

    /**
     * Pushes values in batches and returns the array itself. Nested arrays are flattened.
     * With `many: true`, every argument is a list that is pushed as it is (one level, not flattened deeper).
     */
    flatPush(...values: T[] | [{ many: boolean }]): KArray<T> {
        const {many = false} = getOptions(values),
            process = (items: T[]) => this.batch(items.length, (_, i) => super.push(...items.slice(i, i + this.batchSize)))
        if (many)
            (values as Array<T | T[]>).forEach(items => items && process(lazyWrap(items) as T[]))
        else
            process(values.lazyFlat() as T[])
        return this
    }

    override filter(predicate: callbackFunction<T, boolean>): KArray<T>

    override filter(predicate: (arg0: any, arg1: any, arg2: any) => boolean): T[]

    override filter(predicate: callbackFunction<T, boolean>): KArray<T> | T[] {
        return super.filter(predicate as (value: T, index: number, array: T[]) => boolean)
    }

    change(predicate: callbackFunction<T, boolean>): KArray<T> {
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

    batch<U>(length: number, callbackFunction: callbackFunction<T, U>, from = 0) {
        iterate((i: number) => callbackFunction(this[i] as T, i, this), {
            until: length,
            addition: this.batchSize,
            from
        })
    }

    override lazyFlat(): KArray<T>

    override lazyFlat(): Array<T>

    override lazyFlat(): KArray<T> | Array<T> {
        if (this.some(isArray)) {
            const flattened = (this.flat(Infinity) as Array<T>).asKArray() as KArray<T>
            this.length = 0
            flattened.iterate((data: T, i: number) => this[i] = data)
        }
        return this
    }

    get(...at: number[]): T | KArray<T | undefined> | undefined {
        const {defaultIndex = false} = getOptions(at),
            flattenAt = initKArray(at, {flatting: true})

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
        const {plus = 0} = options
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

    where(key: string, val: T): T | undefined {
        return this.find(k => (k as Record<string, T>)[key] === val)
    }

    except(key: string, val: T): KArray<T> {
        return this.change(k => (k as Record<string, T>)[key] !== val)
    }

    wrap(dimension = 1): KArray<any> {
        return KArray.from(wrap(this, dimension))
    }

    wrapInside(dimension: number = 1): KArray<any[]> {
        return this.map(value => wrap(value, dimension))
    }

    /**
     * Removes duplicates (and falsy values) in-place.
     */
    unique(): KArray<T> {
        this.lazyFlat().deleteNull()
        const uniqueCollection = KArray.init([...new Set(this)])
        this.length = 0
        uniqueCollection.iterate((data: T, no: number) => this[no] = data)
        return this
    }

    toParam(): KArray<KArray<T>> {
        let result: KArray<KArray<T>> = initKArray([])
        for (let i = 0; i < (this[0] as Array<T>).length; i++)
            result[i] = this.map((content: KArray<T>) => content[i])
        return result
    }

    /**
     * Extracts column(s) of a 2D array by one-based index.
     */
    extract(...at: number[] | [{ useWrap?: number; isZeroBasedIndex?: boolean }]): any {
        const {useWrap = 0, isZeroBasedIndex = false} = getOptions(at),
            /**
             * @param {KArray} content
             * @param {number} at
             * @return {KArray|*}
             */
            process = (content: KArray<T>, at: number) => {
                const result = content.get(at + isZeroBasedIndex)
                return useWrap ? wrap(result, useWrap).asKArray() : result
            },
            result = initKArray(at as number[], {flatting: true}).mapCast(at => this.mapCast(content => process(content as KArray<T>, at)))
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

    toObject(): KObject<unknown> {
        if (this.every(isArray))
            return KObject.fromEntries(this as any) as KObject<T>
        return KObject.assign(this as unknown as KArray<Record<string, unknown>>)
    }

    iterate(callbackFunc: callbackFunction<T, void>) {
        iterate(i => callbackFunc(this[i] as T, i, this), {from: 0, until: this.length, untilBefore: true})
    }

    sum(): number {
        if (this.isTypeOf('string')) {
            // Sum as integers to avoid floating point errors (0.1 + 0.2)
            const strings = this as unknown as KArray<string>,
                scale = 10 ** Math.max(0, ...strings.map(val => String(val).split('.')[1]?.length ?? 0))
            return strings.reduce((total, val) => total + Math.round(Number(val) * scale), 0) / scale
        }
        return this.reduce((total, num) => total + Number(num), 0)
    }

    subtract(options: { positive?: boolean } = {}): number {
        const {positive = true} = options,
            flattenedArr = this.lazyFlat()
        if (!flattenedArr.length) return 0
        const result = flattenedArr.reduce((total, num) => total - (typeof num === 'number' ? num : Number(num)), 0) + ((flattenedArr[0] as number) * 2)
        return positive ? Math.abs(result) : result
    }

    max(): number {
        return Math.max(...(this as KArray<number>))
    }

    min(): number {
        return Math.min(...(this as KArray<number>))
    }

    minMax(): number[] {
        return [this.min(), this.max()]
    }

    /**
     * Checks the `typeof` of all values at once, using `And` (default) or `Or` logic.
     */
    isTypeOf(type: TypeOfResult, options: { logic?: Logic } = {}): boolean {
        const {logic = And} = options
        return logic === And
            ? this.every(val => type === 'string' ? isString(val) : typeof val === type)
            : this.some(val => type === 'string' ? isString(val) : typeof val === type)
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

Array.prototype.asKArray = function () {
    return initKArray(this)
}

Array.prototype.lazyFlat = function () {
    return flat(this)
}

Array.prototype.delete = function (...values) {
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
    return Array.from({length: count}, typeof valueOrFunction === 'function' ? valueOrFunction as (value: unknown, no: number) => T : () => valueOrFunction)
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

type SwitchDimension<T, Dimension extends number> = {
    1: T[];
    2: T[][];
    3: T[][][];
    4: T[][][][];
    5: T[][][][][];
}[Dimension extends keyof 1 | 2 | 3 | 4 | 5 ? Dimension : never]

type NestedArray<T, Dimension extends number> =
    Dimension extends 1 | 2 | 3 | 4 | 5 ? SwitchDimension<T, Dimension> : any[]

/**
 * Wraps a value in `dimension` levels of arrays.
 *
 * @example
 * ```ts
 * wrap(1, 3) // [[[1]]]
 * ```
 */
export function wrap<T, Dimension extends number = 1>(value: T, dimension: Dimension = 1 as Dimension): NestedArray<T, Dimension> {
    iterate(() => value = [value] as T, {until: dimension})
    return value as any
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
