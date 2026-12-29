import type { KArray } from './src'

declare global {
  interface Array<T> {
    asKArray(): KArray<T>
    lazyFlat(): Array<T>
    delete(...values: Array<T | T[]>): Array<T>
  }
}

export {}