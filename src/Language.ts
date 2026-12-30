/**
 * Switching the language of the texts of j-kompact. The current language and `localize` are in LanguageBase.ts,
 * which imports nothing; this file imports Date.ts, because `setLanguage` also switches the month names.
 * Every call to another file is inside `setLanguage`, so the load order of the Apps Script files does not matter.
 */

import { switchMonths_ } from './Date.ts'
import { languages, localeLanguage_, localize, setCurrentLanguage_ } from './LanguageBase.ts'
import type { Language } from './Language.types.ts'

/**
 * Sets the language of the texts.
 * `'auto'` takes the language of the user (`Session.getActiveUserLocale()` in Google Apps Script,
 * the `Intl` locale elsewhere), or Indonesian when that language is not supported.
 * In Google Apps Script the language is reset at every execution: call it at the start.
 *
 * @param language - The language (`'id'` or `'en'`), or `'auto'` for the language of the user. Any other value throws.
 *
 * @return The language now used
 */
export function setLanguage(language: Language | 'auto'): Language {
  if (language === 'auto')
    language = localeLanguage_()
  if (!languages.includes(language))
    throw Error(localize({
      id: `Bahasa tidak didukung: ${language}. Pilih salah satu dari: ${languages.join(', ')}, auto`,
      en: `Unsupported language: ${language}. Choose one of: ${languages.join(', ')}, auto`
    }))
  setCurrentLanguage_(language)
  switchMonths_(language)
  return language
}
