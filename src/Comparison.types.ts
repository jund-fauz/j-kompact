import type { Logic } from './Array.types.ts'

export type CompareNumber = '<' | '<=' | '<=<' | '<<='
export type CompareParam<T> = Array<T| { logic: Logic }>
