# j-kompact

[![JSR](https://jsr.io/badges/@jund-fauz/j-kompact)](https://jsr.io/@jund-fauz/j-kompact)
[![JSR Score](https://jsr.io/badges/@jund-fauz/j-kompact/score)](https://jsr.io/@jund-fauz/j-kompact/score)
[![License](https://img.shields.io/badge/license-MPL--2.0-blue)](LICENSE)
[![Google Apps Script](https://img.shields.io/badge/Google%20Apps%20Script-v2-4285F4?logo=googleappsscript&logoColor=white)](https://script.google.com/d/1Whe0lZlplCNBUSvow-9gF1BO3cnC3FaEu_8YSCFwW3fxo5yG5-WUALDW/edit)

[English](README.md) | Bahasa Indonesia

Library utilitas untuk memanipulasi data di aplikasi JavaScript / TypeScript, dengan class `Array`, `Object`, `String`, dan `Date` yang lebih lengkap serta helper kecil untuk perbandingan, matematika, perulangan, dan logging.

```bash
npx jsr add @jund-fauz/j-kompact    # npm
bunx jsr add @jund-fauz/j-kompact   # Bun
deno add jsr:@jund-fauz/j-kompact   # Deno
pnpm add jsr:@jund-fauz/j-kompact   # pnpm (10.9+)
yarn add jsr:@jund-fauz/j-kompact   # Yarn (4.9+)
```

Berjalan di Node.js, Bun, Deno, dan Google Apps Script (runtime V8), juga sebagai [library Apps Script](#google-apps-script) yang siap dipakai. Package ini hanya mendukung ESM dan dipublikasikan ke [JSR](https://jsr.io/@jund-fauz/j-kompact) lengkap dengan deklarasi tipenya; package `j-kompact` di npm (`1.0.x`) sudah tidak dirawat.

## Kenapa

Data spreadsheet adalah daftar baris, dan pekerjaan kecil yang sama terus berulang: ambil satu kolom, buang data ganda dan yang kosong, gabungkan nama jadi satu kalimat, pindah ke bulan berikutnya.

Sebelumnya, dengan JavaScript biasa:

```js
const rows = [['Ana', 'Bandung'], ['Budi', 'Jakarta'], ['Ana', 'Bandung'], ['', 'Bogor']]

const names = [...new Set(rows.map(row => row[0]))].filter(Boolean)
const text = names.length > 2
  ? `${names.slice(0, -1).join(', ')}, dan ${names.at(-1)}`
  : names.join(' dan ')                                    // 'Ana dan Budi'

const months = ['JANUARI', 'FEBRUARI', 'MARET', /* ... */ 'DESEMBER']
const date = new Date(2026, 6, 15)                         // bulan 6 adalah Juli
months[new Date(date.getFullYear(), date.getMonth() + 1, 1).getMonth()] // 'AGUSTUS'
```

Sesudahnya, dengan j-kompact:

```js
import { initArray, initDate } from '@jund-fauz/j-kompact'

initArray(rows).extract(1).unique().readableJoin()  // 'Ana dan Budi'
initDate(2026, 7, 15).nextMonth().longMonth         // 'AGUSTUS' (bulan mulai dari 1)
```

Indeks mulai dari 1 seperti spreadsheet (`get(1)` adalah item pertama, `extract(1)` kolom pertama), dan `log`, `wait`, serta `format` memakai `Logger`, `Utilities.sleep`, dan `Utilities.formatDate` di Apps Script, serta `console`, `Atomics.wait`, dan `dayjs` di luar itu.

- [Latar belakang](#latar-belakang)
- [Versi](#versi)
- [KArray](#karray)
- [KObject](#kobject)
- [KString](#kstring)
- [KDate](#kdate)
- [Perbandingan](#perbandingan)
- [Matematika dan operasi](#matematika-dan-operasi)
- [Logika](#logika)
- [Perulangan](#perulangan)
- [Helper lainnya](#helper-lainnya)
- [Google Spreadsheet](#google-spreadsheet)
- [Konstanta](#konstanta)
- [Google Apps Script](#google-apps-script)
- [Melaporkan issue](#melaporkan-issue)
- [Pengembangan](#pengembangan)
- [Pengembangan dengan bantuan AI](#pengembangan-dengan-bantuan-ai)

## Latar belakang

j-kompact adalah pecahan dari `master-library`, library utilitas Google Apps Script internal yang saya kelola untuk otomatisasi spreadsheet. Sebagian besar logikanya (pengolahan array, object, string, dan tanggal) sebenarnya tidak butuh environment Apps Script, jadi bagian itu saya ekstrak menjadi package mandiri yang berjalan native di JavaScript. Data spreadsheet berbasis indeks 1 (baris 1, kolom 1), jadi helper di sini tetap memakai indeks mulai dari 1. Package ini tetap bisa berjalan di Apps Script, yang memakai `Logger` dan `Utilities` untuk logging, jeda, dan format tanggal, maupun di Node.js, Bun, dan Deno. Karena itu `log`, `wait`, dan `KDate.format` menyesuaikan environment.

Keputusan desain:

- **Satu codebase, empat runtime.** Node.js, Bun, Deno, dan Google Apps Script, dengan [build khusus Apps Script](#google-apps-script).
- **Bertipe dan ESM-only.** Ditulis dengan TypeScript dan dipublikasikan ke [JSR](https://jsr.io/@jund-fauz/j-kompact) lengkap dengan deklarasi tipe.
- **Memperluas, bukan mengganti.** `KArray` adalah turunan `Array` bawaan, jadi kode array yang sudah ada tetap jalan.

Cakupan: package ini hanya berisi tooling generik. Tidak ada aturan bisnis, data, atau kredensial dari project mana pun yang memakainya.

Linimasa (dari riwayat git): repository dibuat 2026-07-02, `0.3.3` dirilis di JSR pada 2026-11-11. Lihat [CHANGELOG.md](CHANGELOG.md) untuk setiap rilis.

## Versi

Package ini mengikuti [Semantic Versioning](https://semver.org). Versinya masih `0.x`: rilis minor (`0.x.0`) bisa berisi perubahan yang tidak kompatibel, dan rilis patch (`0.x.y`) hanya berisi perbaikan. Perubahan yang tidak kompatibel dicatat di [CHANGELOG](CHANGELOG.md).

Fungsi bertanda `@experimental` (saat ini [`match()`](#logika)) tidak termasuk janji ini dan bisa berubah di rilis mana pun.

## KArray

`initArray()` membuat `KArray`, turunan `Array` bawaan, jadi semua method bawaan tetap bisa dipakai:

```ts
import { initArray, KArray, Descending } from '@jund-fauz/j-kompact'

const list = initArray([3, 1, [2, [4]]], { flatting: true }) // KArray [3, 1, 2, 4]

list.get(1)              // 3            (indeks mulai dari 1)
list.get(-1)             // 4
list.get(1, 2)           // KArray [3, 1]
list.position(2)         // 3            (indexOf mulai dari 1, 0 jika tidak ada)
list.slice(2, 3)         // KArray [1, 2] (start mulai dari 1)
list.sort(Descending)    // KArray [4, 3, 2, 1]
list.sum()               // 10
list.minMax()            // [1, 4]

initArray(['a', 'b', 'c']).readableJoin()                // 'a, b, dan c'
initArray(['a', 'b', 'c']).readableJoin({ and: 'atau' }) // 'a, b, atau c'
initArray([1, 1, 2, null]).unique()                      // KArray [1, 2]
initArray([1, 2, 3, 4]).change(n => n % 2 === 0)         // in-place: [2, 4]
initArray([1, 2, 3, 4]).delete(2, [4])                   // in-place: [1, 3]
initArray([1]).flatPush([2, [3]], 4)                     // in-place: [1, 2, 3, 4]
initArray([1]).add(2, 3)                                 // KArray baru: [1, 2, 3]
initArray(['0.1', '0.2']).sum()                          // 0.3

const numbers = initArray([1, 2, 3, 4, 5])
numbers.sliceAfter(2)        // KArray [3, 4, 5]
numbers.sliceBefore(4)       // KArray [1, 2, 3]
numbers.sliceByValue(1, 5)   // KArray [2, 3, 4]

// Array 2 dimensi, misalnya nilai dari sheet
const rows = initArray([[1, 'a'], [2, 'b']])
rows.extract(1)    // KArray [1, 2]   (kolom pertama)
rows.toParam()     // [[1, 2], ['a', 'b']] (transpose)
rows.toObject()    // KObject { 1: 'a', 2: 'b' }

initArray(['x', 'a', 'a', 'y', 'a']).search('a') // [[1, 2], [4, 4]] (rentang, indeks mulai dari 0)
```

`initArray(array = [], options = {})` membungkus nilai yang belum berupa array. String dipecah dengan `', '`: `initArray('a, b')` → `['a', 'b']`. Opsinya:

| Opsi | Default | Hasil |
|---|---|---|
| `flatting` | `false` | Array bersarang diratakan (`lazyFlat()`) |
| `deleteNull` | `false` | Nilai falsy dihapus (`deleteNull()`) |
| `unique` | `false` | Data ganda dan nilai falsy dihapus (`unique()`) |
| `notSplitString` | `false` | String tetap jadi satu item: `initArray('a, b', { notSplitString: true })` → `['a, b']` |
| `withLog` | `false` | `search()` dan `slice()` mencetak log debug |

| Method | Hasil |
|---|---|
| `get(...at)` | Item di indeks mulai dari 1 (negatif dari belakang), atau `KArray` berisi item untuk beberapa indeks; `undefined` untuk `0`. Dengan `{ defaultIndex: true }` di akhir, indeksnya mulai dari 0 |
| `position(value)` | `indexOf()` mulai dari 1, `0` jika tidak ada |
| `findIndexInOrder(valueOrFunction, order = 1)` | Indeks (mulai dari 0) dari kecocokan ke-`order` sebuah nilai atau callback: `initArray(['a', 'b', 'a']).findIndexInOrder('a', 2)` → `2` |
| `slice(start, end = null)` | `slice()` dengan `start` mulai dari 1; error untuk `0` |
| `sliceAfter(value)` / `sliceBefore(value)` | Item sesudah / sebelum nilai itu |
| `sliceByValue(fromAfter, untilBefore)` | Item di antara kedua nilai |
| `readableJoin({ and = 'dan' / 'and', separator = ', ' })` | `'a, b, dan c'`, `'a dan b'` |
| `flatPush(...values)` | Push nilai per batch, diratakan, lalu mengembalikan array itu sendiri. Dengan `{ many: true }` di akhir, tiap argumen adalah daftar yang di-push satu level: `flatPush([2, [3]], [4], { many: true })` → `[1, 2, [3], 4]` |
| `addAfter(at, ...data)` | Menyisipkan nilai sesudah indeks (mulai dari 0), in-place: `initArray([1, 4]).addAfter(1, 2, 3)` → `[1, 2, 3, 4]` |
| `add(...data)` | `push()` pada salinan, array aslinya tidak berubah |
| `clone()` | Salinan sebagai `KArray` baru |
| `change(predicate)` | `filter()` in-place, mengembalikan array itu sendiri |
| `delete(...values)` | Menghapus nilai in-place, juga di dalam array bersarang |
| `deleteNull()` | Menghapus nilai falsy in-place |
| `unique()` | Menghapus data ganda dan nilai falsy in-place, setelah diratakan |
| `lazyFlat()` | Meratakan semua level in-place |
| `getValueWhere(key, value)` | Object pertama yang `key`-nya bernilai itu |
| `getValuesExcept(key, value)` | Menghapus object yang `key`-nya bernilai itu, in-place |
| `search(search, { plus = 0 })` | Rentang `[awal, akhir]` (mulai dari 0) dari item berurutan yang sama dengan salah satu nilai, atau lolos callback; string di-trim dulu. `plus` ditambahkan ke tiap indeks |
| `extract(...at)` | Kolom dari array 2 dimensi berdasarkan indeks mulai dari 1: satu kolom sebagai `KArray`, beberapa kolom sebagai `KArray` berisi kolom. Opsi `{ useWrap, isZeroBasedIndex }` |
| `toParam()` | Baris dan kolom ditukar (transpose) |
| `toObject()` | `KObject` dari pasangan `[key, value]`, atau dari daftar object yang digabung |
| `mapToObject(callback)` | `map()` lalu `toObject()`: `initArray(['a', 'b']).mapToObject((v, i) => [v, i])` → `{ a: 0, b: 1 }` |
| `mapCast(callback)` | `map()` dengan array bersarang dikirim sebagai `KArray` |
| `castToString()` | Semua item sebagai string |
| `wrap(dimension = 1)` / `wrapInside(dimension = 1)` | Array / setiap item dibungkus array: `[[1, 2]]` / `[[1], [2]]` |
| `sort(orderBy = Ascending)` | `Ascending`, `Descending`, atau fungsi pembanding; angka berdasarkan nilai, string dengan `localeCompare()` |
| `sum()` | Totalnya; string angka dijumlahkan tanpa error floating point |
| `subtract({ positive = true })` | Item pertama dikurangi sisanya, selalu positif kecuali `positive: false` |
| `max()` / `min()` / `minMax()` | Terbesar / terkecil / `[terkecil, terbesar]` |
| `isTypeOf(type, { logic = And })` | Apakah semua (`And`) atau salah satu (`Or`) item ber-`typeof` itu |
| `iterate(callback)` | `forEach()` yang berhenti saat callback mengembalikan [`Break`](#perulangan) |
| `batch(length, callback, from = 0)` | Memanggil callback tiap `batchSize` (`50000`) item |
| `log(what = null)` | Mencetak array, atau item di indeks (mulai dari 0) |
| `KArray.repeat(valueOrFunction, count = 1)` | `KArray` berisi nilai itu, atau hasil `(_, index) => …`, sebanyak `count` |
| `KArray.from(...)` / `KArray.init(array, options)` | `Array.from()` sebagai `KArray` / `initArray()` |

`filter()`, `map()`, dan `push()` berperilaku seperti method bawaan (sejak `0.2.0`); pakai `change()` dan `flatPush()` untuk versi in-place.

Saat package di-import, tiga method juga ditambahkan ke `Array.prototype`: `asKArray()` (array sebagai `KArray`), `lazyFlat()`, dan `delete()` (sama seperti method `KArray`). Di kode TypeScript, sebaiknya pakai `initArray(array)` yang tipenya lengkap.

### Helper array

| Fungsi | Hasil |
|---|---|
| `repeat(valueOrFunction, count = 1)` | Array biasa berisi nilai itu, atau hasil `(_, index) => …`: `repeat('-', 3)` → `['-', '-', '-']` |
| `unique(...arrays)` | Nilai tanpa data ganda dan nilai falsy, diratakan: `unique([1, 2], [2, 3])` → `[1, 2, 3]` |
| `merge(...arrays)` | Array digabung satu level: `merge([1], [2, 3])` → `[1, 2, 3]` |
| `flat(array)` | Semua level diratakan: `flat([1, [2, [3]]])` → `[1, 2, 3]` |
| `wrap(value, dimension = 1)` | Nilai dibungkus `dimension` array: `wrap(1, 2)` → `[[1]]` |
| `lazyWrap(value)` | Nilai dibungkus hanya jika belum iterable; string selalu dibungkus: `lazyWrap('ab')` → `['ab']`, `lazyWrap([1])` → `[1]` |
| `isArray(value)` / `isAllArray(...values)` | `Array.isArray()` / apakah semua nilai berupa array |
| `isIterable(value)` | Apakah nilai punya `Symbol.iterator` |
| `getOptions(array)` | Mengambil object opsi dari akhir array dan mengembalikannya, atau `{}` |

## KObject

`initObject()` membuat `KObject`. Object aslinya ada di `object`, dan setiap key juga jadi properti:

```ts
import { initObject, toJSObject, parse, isObject, isEmpty } from '@jund-fauz/j-kompact'

const user = initObject({ name: 'Jundi', city: 'Bandung' })

user.name                       // 'Jundi'
user.get('name', 'city')        // KArray ['Jundi', 'Bandung']
user.keys                       // KArray ['name', 'city']
user.getKeyByValue('Bandung')   // KString 'city'
user.reverse()                  // KObject { Jundi: 'name', Bandung: 'city' }
user.filter((key, value) => key === 'city') // KObject { city: 'Bandung' }
user.set('age', 25).delete('city')
user.object                     // { name: 'Jundi', age: 25 }

toJSObject(user)                // object JavaScript biasa
parse([['a', 1], ['b', 2]])     // { a: 1, b: 2 }
parse('{"a":1}')                // { a: 1 }
isObject({}), isEmpty({})       // true, true
```

| Method | Hasil |
|---|---|
| `get(...keys)` | Nilai satu key, atau `KArray` berisi nilai untuk beberapa key. Dengan `{ isDeleteNull: true }` di akhir, nilai falsy dihapus |
| `getKeyByValue(...values)` | Key dari sebuah nilai sebagai `KString`, atau `KArray` berisi key untuk beberapa nilai |
| `set(keys, values = null)` | Mengisi satu key, daftar key dengan daftar nilai (`set(['a', 'b'], [1, 2])`), atau sebuah object (`set({ b: 2 })`), lalu mengembalikan `KObject` |
| `delete(...keys)` | Menghapus key lalu mengembalikan `KObject` |
| `_init(otherObject)` | Menggabungkan object lain (biasa atau `KObject`) ke `object`: `{ ...object, ...otherObject }` |
| `keys` / `values` / `entries` | `Object.keys()` / `values()` / `entries()` sebagai `KArray`, bisa dibaca sebagai properti (`object.keys`) atau dipanggil (`object.keys()`). Bentuk properti adalah pembungkus yang bisa dipanggil: `instanceof KArray` tetap `true`, tapi pakai `object.keys()` (array asli) untuk perbandingan deep-equal |
| `forEach((key, value) => …)` | Memanggil callback untuk setiap entry |
| `map((key, value) => …)` | `KArray` berisi hasilnya |
| `filter((key, value) => …)` | `KObject` baru berisi entry yang lolos |
| `reEntries((key, value) => [newKey, newValue])` | `KObject` baru dari entry yang dikembalikan |
| `reverse()` | `KObject` baru dengan key dan nilai ditukar |
| `convertValueAs(type)` | `KObject` baru dengan setiap nilai sebagai `KArray` (`kArray`) atau `KObject` (`kObject`) |
| `reset()` | Mengosongkan cache `keys`, `values`, dan `entries` |
| `KObject.fromEntries(entries)` / `KObject.assign(objects)` | `KObject` dari entry / dari `KArray` berisi object yang digabung |

| Fungsi | Hasil |
|---|---|
| `initObject(object = {})` | `KObject` baru |
| `isObject(...values)` | Apakah semua nilai berupa object biasa atau `KObject`, bukan array atau `null` |
| `isEmpty(object)` | Apakah object tidak punya key |
| `parse(value)` | Object dari string JSON, daftar entry, atau daftar object |
| `toJSObject(value)` | `KObject`, atau daftar `KObject`, sebagai object biasa |

## KString

`initString()` membuat `KString`, turunan `String`:

```ts
import { initString, formatNumber, sentence, toString, Or } from '@jund-fauz/j-kompact'

initString('nama lengkap').toCamelCase()              // 'namaLengkap'
initString('namaLengkap').normalizeFromCamelCase()    // 'Nama lengkap'
initString('hELLO').capitalize()                      // 'Hello'
initString('laporan.XLSX').endWith('.xlsx', { caseInsensitive: true }) // true
initString('never say never').includes('say', 'xyz', { logic: Or })   // true
initString('2026-07-01').formatDate('dd MMMM yyyy')   // '01 July 2026'
formatNumber(7)                                       // '07'
sentence('nama', ['lengkap', 'user'])                 // 'nama lengkap user'
toString({ a: 1 })                                    // '{"a":1}'
```

| Method | Hasil |
|---|---|
| `toCamelCase()` | `'nama lengkap'` → `'namaLengkap'` |
| `normalizeFromCamelCase(mode = Capitalize)` | `'namaLengkap'` → `'Nama lengkap'`; `LowerCase` → `'nama lengkap'`, `UpperCase` → `'NAMA LENGKAP'` |
| `capitalize()` | Huruf pertama besar, sisanya kecil |
| `includes(...values)` | Apakah teks memuat semua nilai (`And`, default) atau salah satunya (`{ logic: Or }` di akhir) |
| `endWith(...values)` | `endsWith()` untuk beberapa nilai, dengan `{ logic, caseInsensitive }` di akhir |
| `formatNumber(digitCount = 2)` | Teks diberi nol di depan: `initString('7').formatNumber(3)` → `'007'` |
| `formatDate(format, timezone = 'Asia/Jakarta')` | Teks dibaca sebagai tanggal lalu diformat seperti [`KDate.format()`](#kdate) |

| Fungsi | Hasil |
|---|---|
| `initString(value)` | `KString` baru |
| `isString(value)` | Apakah nilai berupa string, `String`, atau `KString` |
| `toString(param)` | `JSON.stringify(param)` |
| `formatNumber(number, digitCount = 2)` | Angka diberi nol di depan: `formatNumber(7)` → `'07'` |
| `sentence(...words)` | Kata, atau array kata, digabung dengan spasi |

## KDate

`initDate()` membuat `KDate`, turunan `Date`. Bulannya **mulai dari 1** dan bisa berupa nama:

```ts
import { initDate, isDate, shortMonths, longMonths } from '@jund-fauz/j-kompact'

const date = initDate({ year: 2026, month: 'JULI', date: 1 }) // bisa juga 'JUL' atau 7
initDate(2026, 7, 1)      // 1 Juli 2026
initDate(2026, 'JUL', 1)  // 1 Juli 2026

date.month       // 7
date.longMonth   // 'JULI'
date.shortMonth  // 'JUL'
date.lastDate    // 31
date.nextMonth() // KDate baru, 1 Agustus 2026

date.setDate(20).setMonth('SEPTEMBER').setHours(8, 30) // bisa dirantai
date.format('dd MMMM yyyy HH:mm')                      // timezone default 'Asia/Jakarta'
date.format('yyyy-MM-dd', 'UTC')

initDate(2026, 10, 1).diffMonthWith(initDate(2026, 7, 1)) // -3
shortMonths.get(1)           // 'JAN'
longMonths.position('JULI')  // 7
isDate('1 Jul 2026')         // true
```

`initDate(...value)` menerima argumen `new Date(...)` dengan bulan mulai dari 1, objek `Date` / `KDate`, string tanggal, atau objek `{ year, month, date }` yang bagian kosongnya diisi dengan tanggal hari ini. Tanpa argumen hasilnya waktu sekarang.

| Member | Hasil |
|---|---|
| `year` / `month` / `date` | Membaca atau mengisi tahun, bulan mulai dari 1 (angka atau nama seperti `'AGS'` / `'AGUSTUS'`), dan tanggal |
| `hours` / `minutes` / `seconds` / `miliseconds` | Bagian waktunya |
| `lastDate` | Tanggal terakhir di bulan itu |
| `shortMonth` / `longMonth` | Nama bulan sebagai `KString`: `'JUL'` / `'JULI'` |
| `setDate(date)` / `setMonth(month)` / `setHours(hours, min, sec, ms)` | Setter bawaan yang mengembalikan `KDate` supaya bisa dirantai; `setMonth()` mulai dari 1 dan menerima nama |
| `lastMonth()` / `nextMonth()` | `KDate` baru di tanggal 1 bulan sebelum / sesudahnya |
| `format(format, timezone = 'Asia/Jakarta')` | `Utilities.formatDate()` di Apps Script, `dayjs` di luar itu |
| `diffMonthWith(another)` | Jumlah bulan penuh dari tanggal ini ke tanggal lain |
| `createDatesUntil(until, type = Monthly)` | `KArray` berisi `KDate` tanggal 1 setiap bulan sampai `until` (inklusif). Tanggal ini ikut diubah jadi tanggal 1 di bulannya |

| Fungsi | Hasil |
|---|---|
| `initDate(...value)` | `KDate` baru |
| `isDate(value)` | Apakah string atau `Date` adalah tanggal valid dengan tahun 1999 sampai 2099 |
| `shortMonths` / `longMonths` | `KArray` berisi nama bulan dalam bahasa yang dipakai (lihat [Bahasa](#bahasa)): `'JAN'` … `'DES'` / `'JANUARI'` … `'DESEMBER'` secara default |

## Bahasa

Teks j-kompact (nama bulan, kata penghubung `readableJoin`, pesan error dan log) secara default berbahasa Indonesia. Bahasa yang didukung: `'id'` dan `'en'`.

```ts
import { setLanguage, getLanguage, localize, shortMonths, initArray } from '@jund-fauz/j-kompact'

setLanguage('en')
shortMonths.get(5)                              // 'MAY'
initArray(['a', 'b', 'c']).readableJoin()       // 'a, b, and c'
localize({ id: 'Selesai', en: 'Done' })         // 'Done'
setLanguage('auto')                             // bahasa user, atau 'id'
```

| Fungsi | Hasil |
|---|---|
| `setLanguage(language)` | Memakai `'id'` atau `'en'`; `'auto'` mengambil bahasa dari locale user (`Session.getActiveUserLocale()` di Apps Script, `Intl` di luar itu), atau `'id'` kalau kosong / tidak didukung. Mengembalikan bahasa yang dipakai. Error untuk bahasa lain |
| `getLanguage()` | Bahasa yang sedang dipakai (`'id'` secara default) |
| `localize({ id, en })` | Nilai untuk bahasa yang sedang dipakai |
| `languages` | `['id', 'en']` |
| `monthNames` | Nama bulan pendek dan panjang untuk setiap bahasa |

- `shortMonths` / `longMonths` tetap array yang sama: isinya yang berganti, jadi setiap referensi ke sana ikut melihat nama baru.
- Nama bulan dari semua bahasa tetap terbaca (`initDate(2026, 'AUG', 1)` juga jalan di bahasa Indonesia). Bahasa yang sedang dipakai dicoba lebih dulu.
- Di Google Apps Script bahasanya kembali ke `'id'` setiap eksekusi: panggil `setLanguage` di awal.
- Tetap pakai `'id'` kalau nama bulan dipakai sebagai nama sheet atau file: dengan `'auto'`, user dengan locale lain mendapat nama yang berbeda.

## Perbandingan

Fungsi yang membandingkan beberapa nilai menerima `{ logic: Or }` sebagai argumen terakhir supaya lolos jika salah satu nilai cocok; default-nya `And` (semua nilai):

```ts
import { isSame, sameWith, notSameWith, between, lowerThan, isTypeOf, containOneOf, isTruthy, isFalsy, Or } from '@jund-fauz/j-kompact'

isSame(1, 1, 1)                        // true
sameWith('a', 'a', 'b', { logic: Or }) // true
sameWith([1, 2], [2, 1])               // true
notSameWith('a', 'b', 'c')             // true
between(1, 2, 3)                       // true  (1 < 2 < 3)
between(1, 3, 3, '<<=')                // true  (1 < 3 <= 3)
lowerThan(1, 2, 3)                     // true
isTypeOf('string', 'a', 1, { logic: Or }) // true
containOneOf('Laporan Juli', 'juli', 'agustus') // true
isTruthy(1, 'a', true)                 // true
isFalsy(0, '', null)                   // true
```

| Fungsi | Hasil |
|---|---|
| `isSame(...values)` | Apakah semua nilai `===` |
| `sameWith(value, ...others)` | Apakah nilai sama dengan nilai lain: object dibandingkan per key, array dari nilainya yang sudah diurutkan. Argumen terakhir baru dibaca sebagai opsi jika punya `logic` atau `withLog` |
| `notSameWith(value, ...others)` | Apakah nilai berbeda dari semua nilai lain |
| `between(start, value, until, compare = '<')` | Apakah nilai (atau semua nilai dalam array) berada di antara `start` dan `until`: `'<'`, `'<='`, `'<=<'`, atau `'<<='` |
| `lowerThan(value, ...others)` | Apakah nilai lebih kecil dari nilai lain |
| `isTypeOf(type, ...values)` | Apakah nilai ber-`typeof` itu |
| `containOneOf(value, ...others)` | Apakah nilai memuat, atau sama dengan, salah satu nilai lain; string dibandingkan tanpa peduli huruf besar/kecil kecuali `{ caseSensitive: true }` di akhir |
| `isTruthy(...values)` / `isFalsy(...values)` | Apakah nilai truthy / falsy |

## Matematika dan operasi

```ts
import { roundup, rounddown, sum, subtract, max, range } from '@jund-fauz/j-kompact'

roundup(1.2)                          // 2
rounddown(1.8)                        // 1
sum(1, '2', [3])                      // 6
subtract(10, 3, [2])                  // 5
subtract(3, 10)                       // 7
subtract(3, 10, { positive: false })  // -7
max(1, [5, 3])                        // 5
range(1, 5)                           // [1, 2, 3, 4, 5]
```

| Fungsi | Hasil |
|---|---|
| `roundup(number)` / `rounddown(number)` | `Math.ceil()` / `Math.floor()` |
| `sum(...values)` | Total angka dan string angka, array bersarang diratakan; string dijumlahkan tanpa error floating point (`sum('0.1', '0.2')` → `0.3`) |
| `subtract(...values)` | Nilai pertama dikurangi sisanya, array bersarang diratakan; selalu positif kecuali `{ positive: false }` di akhir |
| `max(...values)` | Angka terbesar, array bersarang diratakan |
| `range(from, until)` | Angka dari `from` sampai `until` (inklusif); error jika `until` lebih kecil |

## Logika

| Fungsi | Hasil |
|---|---|
| `match(what, keyAndValue)` | Nilai dari key `what`, seperti `switch` yang ditulis sebagai object: `match('b', { a: 1, b: 2 })` → `2`. `@experimental` |

## Perulangan

```ts
import { iterate, retry, Break, log } from '@jund-fauz/j-kompact'

iterate(i => i * 2, { from: 1, until: 3 })        // [2, 4, 6]
iterate(i => (i === 3 ? Break : i), { until: 5 }) // [1, 2]
iterate(i => { sheet.appendRow([i]) }, { until: 3 }) // undefined, menambah baris 1, 2, 3

const data = retry(() => ambilData(), {
  attempts: 3,
  waitingInSec: 2,
  withReturnValue: true,
  fallback: []
})
```

`iterate(callback, options)` adalah perulangan `for` yang memanggil callback dengan nomornya. Mengembalikan `Break` akan menghentikannya:

| Opsi | Default | Hasil |
|---|---|---|
| `from` | `1` | Nomor pertama |
| `until` | `1` | Nomor terakhir |
| `untilBefore` | `false` | Berhenti sebelum `until` |
| `addition` | `1` | Langkahnya |
| `withReturnValue` | – | Mengembalikan daftar hasil. Jika tidak diisi, ditentukan dari panggilan **pertama**: hasil dikumpulkan jika panggilan itu mengembalikan nilai selain `undefined` |

`retry(func, options)` memanggil ulang fungsi saat terjadi error, dan mencatat setiap kegagalan ke log:

| Opsi | Default | Hasil |
|---|---|---|
| `attempts` | `3` | Jumlah percobaan |
| `waitingInSec` | `2` | Jeda `percobaan * waitingInSec` detik antar percobaan |
| `withReturnValue` | `false` | Mengembalikan hasil fungsi |
| `fallback` | `null` | Nilai, atau fungsi yang dipanggil, setelah percobaan terakhir gagal. Dengan `withReturnValue: true` nilainya dikembalikan; jika tidak, error terakhir dilempar ulang |

## Helper lainnya

```ts
import { trim, reverseBoolean, ifTrue, log, wait, templateLogError } from '@jund-fauz/j-kompact'

trim({ name: ' Jundi ', tags: [' a '] }, { useJsObject: true }) // { name: 'Jundi', tags: ['a'] }
reverseBoolean('TRUE')   // 'FALSE'
ifTrue(false, 'tampil')  // ''

try {
  prosesData()
} catch (e) {
  templateLogError(e as Error, 'prosesData', { prefixMessage: 'Sinkronisasi gagal', withThrow: false })
}
```

| Fungsi | Hasil |
|---|---|
| `trim(value, { useJsObject = false })` | Men-trim setiap string di dalam string, array, atau object, termasuk yang bersarang. Dengan `useJsObject: true`, object dikembalikan sebagai object biasa |
| `reverseBoolean(value)` | `!value` untuk boolean, `'TRUE'` ↔ `'FALSE'` untuk string; error untuk string lain |
| `ifTrue(condition, value)` | Nilainya, atau `''` jika kondisinya bukan `true` |
| `log(...args)` | `Logger.log()` di Apps Script, `console.log()` di luar itu |
| `wait(seconds)` | Berhenti selama sekian detik: `Utilities.sleep()` di Apps Script, `Atomics.wait()` di luar itu |
| `formatDate(date, format, timezone = 'Asia/Jakarta')` | `Date` yang diformat dengan `Utilities.formatDate()` di Apps Script, `dayjs` di luar itu |
| `templateLogError(e, functionName = '', { withThrow = true, prefixMessage = '' })` | Mencetak prefix, nama fungsi, pesan, dan stack, lalu melempar ulang error kecuali `withThrow: false` |

## Google Spreadsheet

| Fungsi | Hasil |
|---|---|
| `toKDate(value)` | `KDate` (UTC) dari angka serial tanggal spreadsheet: `toKDate(46204)` → 2026-07-01 |
| `isYear(value)` | Apakah nilai adalah tahun 1999 sampai 2099: `isYear('2026')` → `true` |

## Konstanta

| Konstanta | Nilai | Dipakai oleh |
|---|---|---|
| `And` / `Or` | `'&&'` / `'\|\|'` | Opsi `logic` di fungsi perbandingan |
| `Ascending` / `Descending` | `'ASC'` / `'DESC'` | `KArray.sort()` |
| `Capitalize` / `LowerCase` / `UpperCase` | `'capitalize'` / `'lowercase'` / `'uppercase'` | `KString.normalizeFromCamelCase()` |
| `Break` | `'BREAK'` | Dikembalikan dari callback [`iterate()`](#perulangan) untuk menghentikannya |
| `Monthly` | `'MONTHLY'` | `KDate.createDatesUntil()` |
| `kArray` / `kObject` | `'KArray'` / `'KObject'` | `KObject.convertValueAs()` |
| `array` / `object` | `'ARRAY'` / `'OBJECT'` | Tipe penyimpanan |

## Google Apps Script

Apps Script tidak punya sistem module, jadi `import` tidak bisa dipakai di sana. Ada dua cara memakai j-kompact di Apps Script.

### Sebagai library

File hasil build disimpan di sebuah project Apps Script: [j-kompact di Apps Script](https://script.google.com/d/1Whe0lZlplCNBUSvow-9gF1BO3cnC3FaEu_8YSCFwW3fxo5yG5-WUALDW/edit). GitHub Action (`.github/workflows/push-gas.yml`) mem-push branch `main` ke sana dan membuat versi baru setiap kali.

1. Di project Apps Script kamu, klik `+` di sebelah **Libraries** di editor.
2. Tempel script ID berikut:

   ```
   1Whe0lZlplCNBUSvow-9gF1BO3cnC3FaEu_8YSCFwW3fxo5yG5-WUALDW
   ```

3. Klik **Look up**, pilih versi, lalu isi identifier, misalnya `K`.

```js
function main() {
  const values = SpreadsheetApp.getActiveSheet().getDataRange().getValues()
  const names = K.initArray(values).extract(1)  // kolom pertama
  K.log(names.readableJoin())
  K.log(K.initDate().format('dd MMMM yyyy'))    // memakai Utilities.formatDate
}
```

Library hanya mengekspos fungsi dan `var` di level teratas, bukan class: pakai fungsi `init*` (`K.initArray(...)`), bukan `KArray`, `KObject`, `KString`, atau `KDate` (`K.KArray.init(...)` tidak bisa).

### Menyalin file

```bash
git clone https://github.com/jund-fauz/j-kompact.git
cd j-kompact
bun install
bun run build:gas   # menghasilkan dist/gas/*.js (Array.js, Date.js, String.js, ...)
```

Build ini tidak memakai bundler: satu file `.js` untuk setiap file source, tanpa baris `import` / `export`, dengan tipe TypeScript ditulis sebagai JSDoc (`@param`, `@return`), class field dikompilasi ke ES2020, dan kode diformat tanpa titik koma, dengan 2 spasi dan kutip tunggal.

Salin `dist/gas/*.js` ke project [clasp](https://github.com/google/clasp) kamu lalu jalankan `clasp push`, atau buat satu file script untuk setiap file hasil build (misalnya `Array.gs`) di editor online lalu tempel isinya. Semua fungsi, konstanta, dan class menjadi global di project itu: `initArray(values).extract(1)`. Build ulang dan ganti file-file tersebut setiap kali j-kompact diperbarui.

### Catatan

- Project harus memakai **runtime V8** (`"runtimeVersion": "V8"` di `appsscript.json`, default untuk project baru).
- `log`, `wait`, `KDate.format`, dan `KString.formatDate` memakai `Logger.log`, `Utilities.sleep`, dan `Utilities.formatDate`.
- `Array.js` harus dimuat sebelum `Date.js`, yang membuat daftar bulan dengan `initArray` saat dimuat. Urutan alfabetis yang dipakai clasp sudah benar.

## Melaporkan issue

Menemukan bug, punya ide, atau melihat kesalahan di dokumentasi? [Buat issue](https://github.com/jund-fauz/j-kompact/issues/new/choose) dan pilih form yang sesuai: **Bug report**, **Feature request**, atau **Documentation**.

Sebelum membuat issue:

1. Cari di [daftar issue](https://github.com/jund-fauz/j-kompact/issues?q=is%3Aissue) supaya tidak duplikat.
2. Pastikan masalahnya masih terjadi di [versi terbaru di JSR](https://jsr.io/@jund-fauz/j-kompact).
3. Untuk bug, sertakan potongan kode terkecil yang bisa mereproduksinya, runtime yang dipakai (Node.js, Bun, Deno, atau Google Apps Script), dan pesan error lengkapnya.

Issue boleh ditulis dalam bahasa Inggris atau Bahasa Indonesia.

## Pengembangan

Bagian ini untuk yang ingin mengembangkan j-kompact itu sendiri.

```bash
git clone https://github.com/jund-fauz/j-kompact.git
cd j-kompact
bun install
bun run test       # tes (Vitest)
bun run typecheck  # cek tipe di src/ dan tests/
bun run coverage   # coverage tes (V8, butuh Node.js)
bun run build:gas  # file Apps Script di dist/gas
```

JSR mempublikasikan source TypeScript di `src/` secara langsung, jadi tidak ada langkah build untuk JSR.

| GitHub Action | Menjalankan |
|---|---|
| `publish.yml` | Publish ke JSR saat tag `v*` di-push |
| `push-gas.yml` | Saat push ke `main` yang mengubah source: pengecekan, `build:gas`, `clasp push` ke [project Apps Script](https://script.google.com/d/1Whe0lZlplCNBUSvow-9gF1BO3cnC3FaEu_8YSCFwW3fxo5yG5-WUALDW/edit), lalu membuat versi baru. Butuh secret `GAS_SCRIPT_ID` dan `CLASPRC_JSON` (`.clasprc.json` dari `clasp login`) |

## Pengembangan dengan bantuan AI

Package ini dikembangkan dengan bantuan AI (untuk tes, dokumentasi, dan beberapa perbaikan bug). Semua perubahan ditinjau dan dikelola oleh penulis, dan package ini dirilis dengan lisensi [MPL-2.0](LICENSE).
