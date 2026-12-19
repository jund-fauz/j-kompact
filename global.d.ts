import type { KArray } from './src'

declare global {
  interface Array<T> {
    asKArray<T>(): KArray<T>
    lazyFlat(): Array<T>
    delete(...values: any[]): Array<T>
  }
}

export {}