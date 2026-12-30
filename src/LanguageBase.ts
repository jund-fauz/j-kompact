/**
 * The current language of the texts of j-kompact (month names, the conjunction of `KArray.readableJoin`,
 * error messages and logs) and `localize`. The default is Indonesian (`'id'`).
 * This file imports nothing, so every file can use `localize`. `setLanguage` is in Language.ts,
 * because it also switches the month names of Date.ts.
 */

declare var Session: { getActiveUserLocale(): string }

import type { Language } from './Language.types.ts'

/** Every supported language, the default first. */
export const languages: Language[] = ['id', 'en']

let currentLanguage: Language = 'id'

/**
 * @internal
 * Sets the language used by `localize` and `getLanguage`. Use `setLanguage`, which also switches the month names.
 *
 * @param language - The language to use; it is not checked.
 */
export function setCurrentLanguage_(language: Language) {
  currentLanguage = language
}

/**
 * Returns the current language of the texts.
 *
 * @return The language of the texts (`'id'` by default)
 */
export function getLanguage(): Language {
  return currentLanguage
}

/**
 * Picks the text of the current language.
 *
 * @param texts - The text (or any other value) per language: one for every supported language.
 *
 * @example
 * log(localize({ id: 'Menghapus proteksi', en: 'Deleting protection' }))
 */
export function localize<T>(texts: Record<Language, T>): T {
  return texts[currentLanguage]
}

/**
 * @internal
 * The supported language of the user's locale, or `'id'`.
 */
export function localeLanguage_(): Language {
  let locale = ''
  try {
    locale = typeof Session !== 'undefined' && typeof Session.getActiveUserLocale === 'function'
      ? Session.getActiveUserLocale()
      : Intl.DateTimeFormat().resolvedOptions().locale
  } catch {
    // no locale (e.g. a trigger without a user): the default language
  }
  const language = String(locale || '').slice(0, 2).toLowerCase() as Language
  return languages.includes(language) ? language : 'id'
}
