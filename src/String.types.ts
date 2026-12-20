import type { Capitalize, LowerCase, UpperCase } from './String.ts'

export type NormalizeMode = typeof Capitalize | typeof LowerCase | typeof UpperCase
