import { localize } from './LanguageBase.ts'
import { iterate } from "./Iteration.ts";

/**
 * Creates an array of consecutive numbers from `from` to `until` (inclusive).
 *
 * @param from - The first number.
 * @param until - The last number (inclusive). Lower than `from` throws.
 */
export function range(from: number, until: number): number[] {
    if (until < from) {
        throw new Error(localize({ id: "'until' harus lebih besar atau sama dengan 'from'", en: "'until' should be greater than or equal to 'from'" }))
    }
    return iterate(i => i, { from, until, withReturnValue: true });
}
