# j-kompact

[![JSR](https://jsr.io/badges/@jund-fauz/j-kompact)](https://jsr.io/@jund-fauz/j-kompact)
[![JSR Score](https://jsr.io/badges/@jund-fauz/j-kompact/score)](https://jsr.io/@jund-fauz/j-kompact/score)
[![License](https://img.shields.io/badge/license-MPL--2.0-blue)](LICENSE)
[![Google Apps Script](https://img.shields.io/badge/Google%20Apps%20Script-v25-4285F4?logo=googleappsscript&logoColor=white)](https://script.google.com/d/1Whe0lZlplCNBUSvow-9gF1BO3cnC3FaEu_8YSCFwW3fxo5yG5-WUALDW/edit)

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

j-kompact adalah pecahan dari library utilitas Google Apps Script internal yang saya kelola untuk otomatisasi spreadsheet. Sebagian besar logikanya (pengolahan array, object, string, dan tanggal) sebenarnya tidak butuh environment Apps Script, jadi bagian itu saya ekstrak menjadi package mandiri yang berjalan native di JavaScript. Data spreadsheet berbasis indeks 1 (baris 1, kolom 1), jadi helper di sini tetap memakai indeks mulai dari 1. Package ini tetap bisa berjalan di Apps Script, yang memakai `Logger` dan `Utilities` untuk logging, jeda, dan format tanggal, maupun di Node.js, Bun, dan Deno. Karena itu `log`, `wait`, dan `KDate.format` menyesuaikan environment.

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
list.position(2)         // 3            (indexOf mulai dari 1, 0 kalau tidak ada)
list.cut(2, 3)           // KArray [1, 2] (awal dan akhir mulai dari 1)
list.slice(2, 3)         // KArray [2]    (slice bawaan, indeks mulai dari 0)
list.sort(Descending)    // KArray [4, 3, 2, 1]
list.sum()               // 10
list.minMax()            // [1, 4]

initArray(['a', 'b', 'c']).readableJoin()                // 'a, b, dan c'
initArray(['a', 'b', 'c']).readableJoin({ and: 'atau' }) // 'a, b, atau c'
initArray([1, 1, 2, null]).unique()                      // KArray [1, 2]
initArray([1, 2, 3, 4]).change(n => n % 2 === 0)         // in place: [2, 4]
initArray([1, 2, 3, 4]).delete(2, [4])                   // in place: [1, 3]
initArray([1]).flatPush([2, [3]], 4)                     // in place: [1, 2, 3, 4]
initArray([1]).add(2, 3)                                 // KArray baru: [1, 2, 3]
initArray(['0.1', '0.2']).sum()                          // 0.3

const numbers = initArray([1, 2, 3, 4, 5])
numbers.cutAfter(2)        // KArray [3, 4, 5]
numbers.cutBefore(4)       // KArray [1, 2, 3]
numbers.cutBetween(1, 5)   // KArray [2, 3, 4]

// Array 2D, misalnya isi sebuah sheet
const rows = initArray([[1, 'a'], [2, 'b']])
rows.extract(1)    // KArray [1, 2]   (kolom pertama)
rows.toParam()     // [[1, 2], ['a', 'b']] (transpose)
rows.toObject()    // KObject { 1: 'a', 2: 'b' }

initArray(['x', 'a', 'a', 'y', 'a']).search('a') // [[1, 2], [4, 4]] (rentang, indeks mulai dari 0)
```

Method atau fungsi yang punya opsi membacanya dari object yang dikirim sebagai argumen **terakhir** (`get(1, 2, { defaultIndex: true })`). Object biasa di posisi terakhir selalu dianggap opsi.

### Membuat: `initArray(array = [], options = {})`

| Input | Hasil |
|---|---|
| Array, `Set`, `Map`, atau iterable lain | `KArray` berisi item-itemnya (salinan satu tingkat) |
| String | Dipecah dengan `', '` (koma **dan** spasi): `initArray('a, b,c')` → `['a', 'b,c']`. Dengan `notSplitString: true` string jadi satu item |
| `undefined` / tanpa argumen | `KArray` kosong |
| Nilai lain (`5`, `null`, object) | `KArray` berisi satu item itu: `initArray(5)` → `[5]`, `initArray(null)` → `[null]` |

| Opsi | Default | Efek |
|---|---|---|
| `flatting` | `false` | Meratakan semua tingkat (`lazyFlat()`): `[1, [2, [3]]]` → `[1, 2, 3]` |
| `deleteNull` | `false` | Menghapus item falsy (`0`, `''`, `false`, `null`, `undefined`, `NaN`) dengan `deleteNull()` |
| `unique` | `false` | Meratakan, menghapus item falsy, lalu data ganda (`unique()`) |
| `notSplitString` | `false` | String tetap jadi satu item: `initArray('a, b', { notSplitString: true })` → `['a, b']` |
| `withLog` | `false` | Disimpan di array (`array.withLog`): `search()` mencetak input-nya dan `cut()` mencetak pengecekan `start` / `end` |

Urutan opsinya: `flatting`, `deleteNull`, `unique`. `KArray.init(array, options)` adalah fungsi yang sama.

### Membaca item

| Method | Hasil |
|---|---|
| `get(...at)` | Item di indeks yang **mulai dari 1**; indeks negatif dihitung dari belakang (`-1` = item terakhir). `0` dan indeks yang melewati panjang array menghasilkan `undefined`. Beberapa indeks, atau array indeks, menghasilkan `KArray` berisi item-item itu sesuai urutan: `get(1, [3], -1)`. Opsi `defaultIndex` (default `false`): `true` membuat indeks positif mulai dari 0 (`get(1, { defaultIndex: true })` = item ke-2), tapi `0` tetap `undefined` |
| `position(value)` | Indeks (mulai dari 1) item pertama yang `===` nilai itu, `0` kalau tidak ada |
| `findIndexInOrder(valueOrFunction, order = 1)` | Indeks (**mulai dari 0**) item ke-`order` yang `===` nilai itu, atau yang membuat callback `(value, index, array)` mengembalikan nilai truthy; `undefined` kalau kecocokannya kurang: `initArray(['a', 'b', 'a']).findIndexInOrder('a', 2)` → `2` |
| `where(key, value)` | Item (object) **pertama** yang `item[key]`-nya `===` `value`, atau `undefined` kalau tidak ada. `key` adalah key biasa (titik termasuk bagian key, bukan path); `value` dibandingkan ketat, jadi `where('id', '2')` tidak menemukan `{ id: 2 }`. Di TypeScript, `key` harus key dari type item dan `value` harus se-type dengan `item[key]`. Array tidak berubah. (Kembali ke bentuk ini di `0.14.0`: `where` Laravel yang mengembalikan semua yang cocok ada di `Collection` fluent-ts) |
| `search(values, { plus = 0 })` | Rentang item **berurutan** yang cocok, sebagai pasangan `[awal, akhir]` (mulai dari 0): `initArray(['x', 'a', 'a', 'y', 'a']).search('a')` → `[[1, 2], [4, 4]]`. `values` berupa satu nilai, array nilai (item cocok kalau sama dengan salah satunya), atau callback `(item) => boolean`. Item string di-trim dulu sebelum dibandingkan. Opsi `plus` (default `0`) ditambahkan ke setiap indeks, misalnya untuk mengubahnya jadi nomor baris. Tidak ada yang cocok → `[]`. Dengan `withLog`, nama fungsi, nilai yang dicari, isi array, dan `plus` dicetak dulu |

### Memotong: `cut()` dan `slice()`

`slice()` adalah `Array.prototype.slice()` **bawaan** dengan indeks mulai dari 0 (hasilnya `KArray`). `cut()` adalah versi yang mulai dari 1, dihitung seperti baris di spreadsheet:

| Method | Hasil |
|---|---|
| `cut(start, end = null)` | `KArray` baru dari item ke-`start` sampai item ke-`end`, **keduanya ikut** dan mulai dari 1: `initArray([1, 2, 3, 4]).cut(2, 3)` → `[2, 3]`. `start` / `end` negatif dihitung dari belakang seperti `slice()`: `cut(-2)` → dua item terakhir, `cut(2, -1)` → dari item ke-2 sampai item sebelum yang terakhir. Tanpa `end` (atau `null`), sampai item terakhir. Error `Start / end tidak boleh 0` (`Start / end must not be 0` dalam bahasa Inggris) kalau `start` atau `end` bernilai `0`. Array tidak berubah |
| `cutAfter(value)` | `KArray` baru berisi item setelah `value` pertama. Nilai yang tidak ada menghasilkan seluruh array (salinan); item terakhir menghasilkan `KArray` kosong |
| `cutBefore(value)` | `KArray` baru berisi item sebelum `value` pertama. Nilai yang tidak ada menghasilkan semua item kecuali yang terakhir; item pertama menghasilkan error (jadi `cut(1, 0)`) |
| `cutBetween(fromAfter, untilBefore)` | `cutAfter(fromAfter).cutBefore(untilBefore)`: item di antara dua nilai itu, keduanya tidak ikut: `initArray([1, 2, 3, 4, 5]).cutBetween(1, 5)` → `[2, 3, 4]` |

### Menggabungkan dan mengubah bentuk

| Method | Hasil |
|---|---|
| `readableJoin({ and, separator = ', ' })` | Daftar yang enak dibaca. Tanpa item → `''`; satu item → item itu sebagai string; dua item → `'a dan b'` (tanpa separator); lebih → `'a, b, dan c'` (separator juga ada sebelum kata penghubung). Opsi: `and`, kata penghubung (default `'dan'`, `'and'` dengan [`setLanguage('en')`](#bahasa)); `separator`, pemisah antar-item: `readableJoin({ separator: '; ', and: 'atau' })` → `'1; 2; atau 3'` |
| `castToString()` | `KArray` baru dengan setiap item jadi string: string tetap, item lain diubah dengan `.toString()` (`true` → `'true'`, object → `'[object Object]'`). Item `null` / `undefined` menghasilkan error |
| `toObject()` | `KObject` baru. Kalau semua item berupa array, item dianggap entry `[key, value]` (`Object.fromEntries`); kalau tidak, setiap item adalah object dan digabung dari yang pertama sampai terakhir (key yang belakangan menang): `[{ a: 1 }, { a: 3 }]` → `{ a: 3 }` |
| `mapToObject(callback)` | `map(callback)` lalu `toObject()`, jadi callback mengembalikan entry `[key, value]` (atau object untuk digabung): `initArray(['a', 'b']).mapToObject((v, i) => [v, i])` → `{ a: 0, b: 1 }` |
| `toParam()` | Baris dan kolom ditukar (transpose), sebagai `KArray` baru berisi `KArray`. Jumlah kolom diambil dari baris pertama; sel yang tidak ada bernilai `undefined` |
| `wrap(dimension = 1)` | `KArray` baru: seluruh array dibungkus `dimension` kali: `initArray([1, 2]).wrap()` → `[[1, 2]]` (satu baris untuk `setValues()`) |
| `wrapInside(dimension = 1)` | `KArray` baru: setiap item dibungkus `dimension` kali: `initArray([1, 2]).wrapInside()` → `[[1], [2]]` (satu kolom untuk `setValues()`) |
| `extract(...at)` | Kolom dari array 2D (array berisi baris). `at` berisi satu atau beberapa indeks kolom, atau array indeks, **mulai dari 1** secara default; indeks negatif dihitung dari ujung baris. Satu kolom menghasilkan `KArray` berisi selnya (satu per baris); beberapa kolom menghasilkan `KArray` berisi kolom-kolom itu sesuai urutan: `extract(1, 3)` → `[[sel kolom 1], [sel kolom 3]]`. Sel di luar panjang baris bernilai `undefined`; setiap baris harus berupa array. Opsi: `isZeroBasedIndex` (default `false`; `true` menghitung kolom dari `0`, jadi `extract(0, { isZeroBasedIndex: true })` = kolom pertama); `useWrap` (default `0`; berupa angka tingkat, setiap sel dibungkus array sebanyak itu: `extract(1, { useWrap: 1 })` → `[[1], [2]]`, kolom yang siap untuk `setValues()`) |

### Map, filter, dan menambah item

`map()`, `flatMap()`, `filter()`, dan `push()` adalah method **bawaan** (sejak `0.2.0`); `map()`, `flatMap()`, dan `filter()` mengembalikan `KArray` baru.

| Method | Hasil |
|---|---|
| `map(callback)` | `map()` bawaan, mengembalikan `KArray` baru |
| `flatMap(callback)` | `flatMap()` bawaan, mengembalikan `KArray` baru: callback `(value, index, array)` mengembalikan satu item atau array berisi item, dan array yang dikembalikan diratakan **satu level** ke hasilnya (array di dalamnya tetap array): `initArray([1, 2]).flatMap(v => [v, [v * 10]])` → `[1, [10], 2, [20]]`. Array asal tidak berubah |
| `mapCast(callback)` | `map()`, tapi item yang berupa array biasa dikirim ke callback sebagai `KArray`, jadi callback bisa memakai method `KArray` padanya |
| `filter(predicate)` | `filter()` bawaan: `KArray` **baru** (class-nya sama dengan array itu) berisi item yang `predicate(value, index, array)`-nya mengembalikan nilai truthy; array tidak berubah. `predicate` wajib, seperti method bawaan |
| `change(predicate)` | `filter()` versi **in place**: item yang tidak membuat callback `(value, index, array)` mengembalikan nilai truthy dihapus dari array ini, lalu array itu sendiri dikembalikan (bisa di-chain) |
| `push(...values)` | `push()` bawaan, in place: setiap argumen jadi satu item apa adanya (array tetap jadi satu item bersarang), dan mengembalikan **panjang baru** |
| `flatPush(...values)` | Juga in place, tapi beda dengan `push()` dalam tiga hal: (1) argumen **diratakan** sampai semua tingkat dulu, jadi `flatPush([2, [3, [4]]], 5)` menambah `2, 3, 4, 5`; (2) item ditambahkan per batch sebanyak `batchSize` (`50000`), jadi list yang sangat besar tidak kena batas jumlah argumen `push(...list)`; (3) mengembalikan **array itu sendiri**, jadi bisa di-chain. Opsi `many` (default `false`): dengan `true`, setiap argumen adalah list yang ditambahkan **satu tingkat saja** (array bersarang di dalamnya tetap array): `initArray([1]).flatPush([2, [3]], 4, { many: true })` → `[1, 2, [3], 4]`; argumen yang bukan iterable ditambahkan sebagai satu item, string sebagai satu item, dan argumen falsy (`0`, `''`, `null`) dilewati |
| `add(...values)` | `push()` pada **salinan**: mengembalikan `KArray` baru dengan nilai yang ditambahkan (tidak diratakan); array ini tidak berubah |
| `addAfter(at, ...values)` | Menyisipkan nilai secara in place di indeks `at` (mulai dari 0), yaitu setelah item ke-`at`: `initArray([1, 4]).addAfter(1, 2, 3)` → `[1, 2, 3, 4]`; `addAfter(0, x)` menyisipkan di awal. Nilai diratakan sampai semua tingkat dan disisipkan per batch. Mengembalikan array itu sendiri |
| `clone()` | Salinan dangkal sebagai `KArray` baru (item-nya sendiri tidak disalin, dan `withLog` tidak ikut). Turunan `KArray` mendapat salinan dengan class-nya sendiri (lihat "Turunan" di bawah) |

### Menghapus item (in place)

Semua method di sini mengubah array itu sendiri dan mengembalikannya.

| Method | Hasil |
|---|---|
| `delete(...values)` | Menghapus item yang `===` salah satu nilai; nilai juga boleh dikirim dalam array (diratakan): `delete(2, [4])`. Item yang berupa array selalu dibiarkan apa adanya (isinya tidak diubah) |
| `deleteNull()` | Menghapus item falsy: `0`, `''`, `false`, `null`, `undefined`, `NaN` |
| `unique()` | Meratakan semua tingkat, menghapus item falsy, lalu menyisakan hanya yang pertama dari setiap data ganda (`===`, jadi `2` dan `'2'` dua-duanya tetap ada). Tanpa argumen, mengembalikan array yang sama |
| `lazyFlat()` | Meratakan semua tingkat; tidak terjadi apa-apa kalau tidak ada item yang berupa array |
| `except(key, value)` | Menghapus item (object) yang `item[key] === value`. Di TypeScript, `key` harus key dari type item dan `value` harus se-type dengan `item[key]` |

### Urutan dan angka

| Method | Hasil |
|---|---|
| `sort(orderBy = Ascending)` | Sort bawaan yang in place, mengembalikan array itu. `orderBy`: `Ascending`, `Descending`, atau fungsi pembanding `(a, b) => number`. Tanpa fungsi pembanding, dua angka dibandingkan nilainya, selain itu dibandingkan sebagai string dengan `localeCompare()` (`['10', '9']` tetap dengan urutan itu). `Descending` membalik urutan, juga untuk fungsi pembanding |
| `sum()` | Totalnya, termasuk isi array bersarang (beda dengan `subtract()`, array-nya sendiri tidak berubah). Kalau **semua** item berupa string (string angka), dijumlahkan sebagai bilangan bulat supaya tidak ada error floating point (`['0.1', '0.2']` → `0.3`); kalau tidak, setiap item diubah dengan `Number()` (`[1, '0.1', '0.2']` → `1.3`), dan `null` / `undefined` dihitung `0`. Item yang bukan angka menghasilkan `NaN`, array kosong `0`. Tanpa argumen, mengembalikan `number` |
| `sum({ needPrecision })` | `needPrecision` (default `false`): `true` menjumlah item dengan tepat memakai [big.js](https://github.com/MikeMcl/big.js) dan mengembalikan **string** desimal (`initArray([0.1, 0.2]).sum({ needPrecision: true })` → `'0.3'`, `['1.10', 2.2, null]` → `'3.3'`: `null` / `undefined` dihitung `0`, angka atau string angka dipakai apa adanya, nilai lain lewat `Number()`; nilai yang bukan angka melempar error; array kosong menghasilkan `'0'`); TypeScript mengetik hasil itu `string`. `false` sama dengan `sum()` (`number`). Opsi ini sengaja tetap ada di `0.14.0` sebagai pengecualian dari "`sum` kembali ke bentuk `0.10.0`"; menjumlah field atau hasil callback ada di `Collection` fluent-ts |
| `subtract({ positive = true, needPrecision = false })` | Meratakan array **in place**, lalu mengembalikan item pertama dikurangi semua item lain (string diubah dengan `Number()`). Opsi `positive` (default `true`): hasilnya lewat `Math.abs()`; `false` mempertahankan tanda minus. Opsi `needPrecision` (default `false`: hasilnya `number`, dengan error floating point seperti biasa): `true` mengurangi dengan tepat memakai [big.js](https://github.com/MikeMcl/big.js) dan mengembalikan **string** desimal (`initArray([0.3, 0.1]).subtract({ needPrecision: true })` → `'0.2'`); nilai yang bukan angka lalu melempar error, bukan menghasilkan `NaN`. `null` / `undefined` dihitung `0`. Array kosong menghasilkan `0` (`'0'` dengan `needPrecision: true`) |
| `max()` / `min()` / `minMax()` | `Math.max()` / `Math.min()` dari item-nya / `[min, max]`. String angka diubah jadi angka; array kosong menghasilkan `-Infinity` / `Infinity`. Tanpa argumen |
| `isTypeOf(type, { logic = And })` | Apakah semua item (`And`) atau minimal satu item (`Or`) punya `typeof` `type`. Untuk `'string'`, object `String` dan `KString` juga dihitung. Array kosong menghasilkan `true` dengan `And` |

### Method Collection (Laravel)

Sejak `0.11.0` `KArray` juga punya method [Laravel Collection](https://laravel.com/docs/collections) yang cocok untuk list biasa. Method itu tidak menggantikan method `Array` bawaan maupun method j-kompact di atas, kecuali yang tercantum di "Perilaku yang berubah". **Callback menerima `(value, index)`.** Method yang menghasilkan "collection" mengembalikan `KArray` baru (array tidak berubah) kecuali tertulis "in place".

Sejak `0.14.0` `KArray` hanya punya method yang bekerja pada item-nya sendiri ([0015](notes/decisions/0015-karray-hanya-array.md)). Method yang membaca **field** setiap item, atau menerima nama field atau callback (`whereIn`, `pluck`, `groupBy`, `keyBy`, `sortBy`, `firstWhere`, `partition`, `sum('field')`, ...), ada di class `Collection` fluent-ts, turunan `KArray`. `avg`, `median`, `mode`, `countBy`, `duplicates`, `contains`, `containsStrict`, `doesntContain`, dan `implode` sengaja tetap punya bentuk nilainya (tanpa argumen, atau satu nilai) sebagai pengecualian: bentuk field / callback-nya ada di fluent-ts.

**Turunan.** Setiap method yang membuat array baru (`clone`, `add`, `toSorted`, `toReversed`, `with`, `toSpliced`, `wrap`, `toParam`, `indexes`, `chunk`, `zip`, `crossJoin`, `sliding`, `split`, `chunkWhile`, `collapse`, `flatten`, `multiply`, `pad`, `random(count)`, `popMany`, `shiftMany`, `mode`, grup `mapToGroups`, ...) membuatnya dengan class array itu (`Symbol.species`-nya, seperti `map` / `filter` bawaan), jadi turunan `KArray` mendapat class-nya sendiri, juga untuk array di dalam hasil `chunk` / `zip` / ... Species yang bukan class `KArray` menghasilkan `KArray`. `KArray.range` / `KArray.times` memakai class tempat ia dipanggil (`MyArray.range(1, 3)` berupa `MyArray`).

#### Perilaku yang berubah

| Method | Hasil |
|---|---|
| `toSorted(compareFn?)` | Seperti yang bawaan, tapi mengembalikan **`KArray`** (yang bawaan selalu membuat `Array` biasa). Array di-clone lalu clone-nya di-`sort()`: tanpa `compareFn` angka diurutkan sebagai angka (`[3, 1, 10, 2]` → `[1, 2, 3, 10]`, beda dari urutan teks bawaan), nilai lain sebagai teks. `compareFn`: `(a, b) => number` |
| `toReversed()` / `with(index, value)` / `toSpliced(start, deleteCount?, ...items)` | Persis method bawaan, tetapi mengembalikan **`KArray`**, bukan `Array` biasa. `index`, `value`, `start`, `deleteCount`, `items` adalah argumen bawaannya |

#### Nama baru (tidak sama dengan nama di Laravel)

| Method | Hasil |
|---|---|
| `indexes()` | `keys()` Laravel: `KArray` indeks `[0, 1, ...]` (`keys()` tetap iterator bawaan) |
| `popMany(count)` | Menghapus `count` item dari **belakang** secara in place dan mengembalikannya sebagai `KArray`, item terakhir lebih dulu (`pop($count)` Laravel). `count`: jumlahnya; kalau array lebih pendek, yang ada saja yang diambil. `pop()` tetap bawaan |
| `shiftMany(count)` | Menghapus `count` item dari **depan** secara in place dan mengembalikannya sebagai `KArray` (`shift($count)` Laravel). `shift()` tetap bawaan |
| `joinWith(glue, finalGlue = '')` | `join()` Laravel: item digabung dengan `glue`; kalau `finalGlue` diberikan, ia dipasang sebelum item terakhir (`['a', 'b', 'c']` → `joinWith(', ', ' dan ')` → `'a, b dan c'`, dan dua item menghasilkan `'a dan b'`). `join()` tetap bawaan |
| `take(count)` | `count` item pertama; `count` negatif menghasilkan `\|count\|` item terakhir |
| `take(offset, length?)` | `slice()` Laravel: `length` item mulai dari `offset`. `offset` negatif dihitung dari belakang. `length` dikosongkan atau `null`: sampai akhir; `length` negatif berhenti sejumlah itu sebelum akhir. Jumlah argumen menentukan bentuk yang dipakai |

#### Membaca dan memeriksa

| Method | Hasil |
|---|---|
| `all()` | Salinan array biasa |
| `count()` / `isEmpty()` / `isNotEmpty()` | Panjangnya / apakah 0 / apakah lebih dari 0 |
| `first(callback?, defaultValue?)` / `last(callback?, defaultValue?)` | Item pertama / terakhir, atau dari item yang `callback(value, index)`-nya truthy. `defaultValue` dikembalikan kalau tidak ada (dipanggil dulu kalau berupa fungsi) |
| `contains(value)` | Apakah ada item yang `==` `value` (longgar: `contains(2)` menemukan `'2'`). `value` selalu dianggap nilai: fungsi juga dibandingkan, tidak dipanggil |
| `containsStrict(value)` | Apakah ada item yang `===` `value` |
| `doesntContain(value)` | Kebalikan `contains(value)` |
| `containsOneItem(callback?)` / `containsManyItems(callback?)` | Apakah ada tepat satu / lebih dari satu item (yang lolos `callback`) |
| `whereInstanceOf(class)` | Item yang `instanceof` class itu, atau salah satu class kalau diberi array |

#### Statistik, pengelompokan, dan pengurutan

| Method | Hasil |
|---|---|
| `avg()` / `average()` | Rata-rata item (masing-masing lewat `Number()`); item `null` dan `undefined` diabaikan; `null` kalau tidak ada. `average` adalah alias |
| `median()` | Median item (lewat `Number()`; rata-rata dua nilai tengah kalau jumlahnya genap); `null` dan `undefined` diabaikan; `null` kalau tidak ada |
| `mode()` | `KArray` item yang paling sering muncul (dibandingkan dengan `===`, urut menurut kemunculan pertama); `null` dan `undefined` diabaikan; `null` kalau tidak ada |
| `percentage(callback, precision = 2)` | Persentase (0-100) item yang `callback(value, index)`-nya truthy, dibulatkan ke `precision` desimal; `null` untuk array kosong |
| `countBy()` | `KObject` jumlah kemunculan setiap item, dengan item sebagai key (`true` / `false` menjadi `'1'` / `'0'`, `null` / `undefined` menjadi `''`) |
| `sortDesc()` | `KArray` baru yang diurutkan dari terbesar ke terkecil |
| `duplicates()` | `KArray` baru berisi setiap kemunculan tambahan dari item yang sudah pernah muncul (`===`): `[1, 2, 1, 3, 2, 1]` → `[1, 2, 1]`. (Laravel mempertahankan key-nya: di sini hasilnya list) |
| `mapWithKeys(callback)` | `KObject` dari hasil `callback(value, index)`: pasangan `[key, value]`, atau objek yang digabungkan |
| `mapToGroups(callback)` | `callback(value, index)` mengembalikan `[key, value]`; hasilnya `KObject` berisi `KArray` nilai per key |
| `mapToDictionary(callback)` | Seperti `mapToGroups`, tapi grupnya array biasa |
| `implode(glue)` | Item digabung dengan `glue`, sama dengan `join(glue)` (`null` / `undefined` jadi teks kosong) |
| `combine(values)` | `KObject` yang memakai item sebagai key dan `values` (iterable apa pun) sebagai nilai, sesuai posisi. Key yang tidak punya nilai di posisinya (`values` lebih pendek) mendapat `undefined`; nilai yang berlebih diabaikan |

#### Memotong, paging, dan membentuk

| Method | Hasil |
|---|---|
| `skip(count)` | Tanpa `count` item pertama |
| `chunk(size)` | `KArray` berisi `KArray` masing-masing `size` item (yang terakhir bisa lebih pendek); `size` di bawah 1 menghasilkan array kosong |
| `split(groups)` / `splitIn(groups)` | Paling banyak `groups` `KArray` berurutan yang seisi mungkin (yang terakhir bisa lebih pendek). Keduanya sama |
| `chunkWhile(callback)` | Potongan berurutan: potongan baru dimulai ketika `callback(value, index, currentChunk)` mengembalikan `false` untuk suatu item |
| `sliding(size = 2, step = 1)` | Jendela berisi `size` item, tiap jendela mulai `step` item setelah yang sebelumnya |
| `nth(step, offset = 0)` | Setiap item ke-`step`, setelah melewati `offset` item |
| `forPage(page, perPage)` | Item satu halaman; `page` dihitung dari 1 |
| `takeUntil(valueOrCallback)` / `takeWhile(valueOrCallback)` | Item sebelum yang pertama sama dengan (`==`) nilai itu atau lolos callback / item selama callback (atau uji nilai) lolos |
| `skipUntil(valueOrCallback)` / `skipWhile(valueOrCallback)` | Item mulai dari yang pertama sama dengan nilai atau lolos callback / mulai dari yang pertama gagal |
| `before(valueOrCallback, strict = false)` / `after(valueOrCallback, strict = false)` | Item sebelum / sesudah yang pertama sama dengan nilai (`==`, atau `===` kalau `strict`) atau lolos callback; `undefined` kalau tidak ada. Di TypeScript, nilainya boleh type apa saja, tapi dengan `strict: true` harus se-type dengan item |
| `pad(size, value)` | Diisi `value` sampai `size` item: di belakang kalau `size` positif, di depan kalau negatif; salinan kalau sudah cukup panjang |
| `zip(...others)` | Setiap item dipasangkan dengan item iterable lain di indeks yang sama: `[[a1, b1], ...]` (`undefined` kalau ada yang lebih pendek) |
| `crossJoin(...others)` | Semua kombinasi item array ini dengan satu item dari setiap iterable (hasil kali Cartesian) |
| `collapse()` | Diratakan satu tingkat: item yang berupa array digabung, item lain dibuang |
| `flatten(depth = Infinity)` | `flat(depth)` sebagai `KArray` |
| `diff(other)` / `intersect(other)` | Item yang tidak ada di / yang juga ada di `other` (iterable apa pun; dibandingkan dengan `===`) |
| `multiply(times)` | Item diulang `times` kali |
| `prepend(value)` | Menambah `value` di depan **in place** dan mengembalikan array (`unshift()` mengembalikan panjangnya) |
| `random(count?)` | Satu item acak; dengan `count`, `KArray` berisi sejumlah itu item acak yang **berbeda** menurut urutan aslinya. Error kalau itemnya kurang |
| `shuffle()` | `KArray` baru dengan urutan acak |
| `each(callback)` | Memanggil `callback(value, index)` untuk setiap item; mengembalikan `false` menghentikan. Mengembalikan array-nya |
| `reject(callbackOrValue)` | Item yang callback `(value, index)`-nya falsy; kalau diberi nilai (bukan fungsi), item yang tidak `==` nilai itu |
| `pipe(callback)` / `tap(callback)` | `callback(array)`: `pipe` mengembalikan hasilnya, `tap` mengembalikan array |
| `when(value, callback?, fallback?)` / `unless(value, callback?, fallback?)` | `value` (dipanggil dengan array kalau berupa fungsi): kalau truthy (`unless`: falsy) `callback(array, value)` jalan, kalau tidak `fallback(array, value)`. Mengembalikan hasil yang dijalankan, atau array kalau tidak mengembalikan apa-apa |
| `whenEmpty(callback, fallback?)` / `whenNotEmpty(callback, fallback?)` | `when(isEmpty(), ...)` / `when(isNotEmpty(), ...)`, dengan `callback(array)` |
| `toArray()` | Array biasa yang `KArray` / `KObject` bersarangnya ikut diubah (salinan dalam) |
| `toJson(space?)` | Teks JSON dari `toArray()`; `space` adalah indentasi `JSON.stringify` |
| `KArray.range(from, to, step = 1)` | `[from, from + step, ..., to]`; menghitung mundur kalau `from` lebih besar dari `to`. `step` selalu dipakai sebagai ukuran positif; `0` error |
| `KArray.times(count, callback?)` | `callback(1)` ... `callback(count)` sebagai `KArray` (angkanya kalau tanpa callback); `count` di bawah 1 menghasilkan array kosong |
| `KArray.unwrap(value)` | Salinan biasa kalau `value` array, kalau bukan `value` apa adanya |


### Perulangan dan log

| Method | Hasil |
|---|---|
| `iterate(callback)` | Seperti `forEach()` dengan `(value, index, array)`, tapi mengembalikan [`Break`](#perulangan) dari callback akan menghentikan perulangan |
| `batch(length, callback, from = 0)` | Memanggil `callback(item, index, array)` untuk `index = from, from + batchSize, …` sampai **dan termasuk** `length` (`batchSize` = `50000`). Dipakai oleh `flatPush()` dan `addAfter()` |
| `log(what = null)` | Mencetak array dengan [`log()`](#helper-lainnya), atau hanya item di indeks `what` (**mulai dari 0**) |
| `KArray.repeat(valueOrFunction, count = 1)` | `KArray` berisi `count` item: nilai itu, atau hasil `(undefined, index) => …` untuk setiap indeks |
| `KArray.from(...)` / `KArray.init(array, options)` | `Array.from()` yang menghasilkan `KArray` / sama dengan `initArray()` |

Meng-import package ini juga menambah tiga method ke **semua** array (`Array.prototype`):

| Method | Hasil |
|---|---|
| `asKArray()` | `initArray(array)`: salinan berupa `KArray` |
| `lazyFlat()` | Array **baru** yang diratakan sampai semua tingkat, atau array yang sama kalau tidak ada yang bersarang. Beda dengan `KArray.lazyFlat()`, array-nya tidak berubah |
| `delete(...values)` | Array **baru** tanpa nilai-nilai itu (diratakan); item yang berupa array tetap ada. Beda dengan `KArray.delete()`, array-nya tidak berubah |

Di kode TypeScript, lebih baik pakai `initArray(array)` yang tipenya lengkap.

### Helper array

| Fungsi | Hasil |
|---|---|
| `repeat(valueOrFunction, count = 1)` | Array biasa berisi `count` item: nilai itu, atau hasil `(undefined, index) => …`: `repeat('-', 3)` → `['-', '-', '-']` |
| `unique(...values)` | Array biasa baru dari nilai-nilai itu (array diratakan sampai semua tingkat) tanpa nilai falsy dan tanpa data ganda (`===`): `unique([1, 0, 2], 2, [[3]])` → `[1, 2, 3]` |
| `merge(...values)` | Nilai-nilai digabung satu tingkat (`flat(1)`): `merge([1, [2]], 3)` → `[1, [2], 3]` |
| `flat(array)` | Array baru yang diratakan sampai semua tingkat, atau array yang sama kalau tidak ada yang bersarang: `flat([1, [2, [3]]])` → `[1, 2, 3]` |
| `wrap(value, dimension = 1)` | Nilai dibungkus `dimension` array: `wrap(1, 2)` → `[[1]]`; `dimension` `0` mengembalikan nilainya |
| `lazyWrap(value)` | Nilai apa adanya kalau iterable (array, `Set`, …), kalau tidak `[value]`. String (juga object `String`) selalu dibungkus: `lazyWrap('ab')` → `['ab']`, `lazyWrap([1])` → `[1]`, `lazyWrap(null)` → `[null]` |
| `isArray(value)` | `Array.isArray()` |
| `isAllArray(...values)` | Dengan satu nilai, apakah nilai itu array; dengan beberapa, apakah semuanya array. Tanpa nilai menghasilkan `false` |
| `isIterable(value)` | Apakah `value[Symbol.iterator]` berupa fungsi (string juga) |

## KObject

`initObject()` membuat `KObject`. Object biasanya ada di `object`, dan nilainya hanya dibaca lewat `get()` (sejak `0.12.0` key tidak disalin jadi properti):

```ts
import { initObject, toJSObject, parse, isObject, isEmpty } from '@jund-fauz/j-kompact'

const user = initObject({ name: 'Jundi', city: 'Bandung' })

user.get('name')                // 'Jundi'
user.get('name', 'city')        // KArray ['Jundi', 'Bandung']
user.keys                       // KArray ['name', 'city']
user.keyOf('Bandung')           // KString 'city'
user.reverse()                  // KObject { Jundi: 'name', Bandung: 'city' }
user.filter((key, value) => key === 'city')          // KObject { city: 'Bandung' }
user.map((key, value) => [key.toUpperCase(), value]) // KObject { NAME: 'Jundi', CITY: 'Bandung' }
user.mapToArray((key, value) => `${key}=${value}`)   // KArray ['name=Jundi', 'city=Bandung']
user.set('age', 25).delete('city')
user.object                     // { name: 'Jundi', age: 25 }

toJSObject(user)                // { name: 'Jundi', age: 25 }
parse([['a', 1], ['b', 2]])     // { a: 1, b: 2 }
parse('{"a":1}')                // { a: 1 }
isObject({}), isEmpty({})       // true, true
```

Sejak `0.12.0` key **tidak** jadi properti (`user.name` hasilnya `undefined`): baca semua nilai lewat `get()`, jadi key yang namanya sama dengan member (`keys`, `map`, `count`, ...) bisa dibaca seperti key lain. Untuk memakai object biasanya langsung, pakai `user.object` (`user.object.name`, `Object.keys(user.object)`).

| Method | Hasil |
|---|---|
| `get(...keys)` | Nilai satu key, atau `KArray` berisi nilai beberapa key (juga boleh dalam array), sesuai urutan. Key yang tidak ada menghasilkan `undefined`. Opsi `isDeleteNull` (default `false`): dengan beberapa key, `true` menghapus nilai falsy dari hasilnya. Nilai dibaca dari propertinya, jadi untuk key yang namanya sama dengan member (lihat di atas) baca `object[key]` |
| `keyOf(...values)` | Key yang punya nilai itu, sebagai `KString`, atau `undefined` kalau tidak ada. Beberapa nilai (juga boleh dalam array) menghasilkan `KArray` berisi key. Nilai dibandingkan sebagai nama properti (string), dan kalau beberapa key punya nilai yang sama, yang **terakhir** yang dikembalikan |
| `set(keys, values = null)` | Mengisi nilai di `object`, lalu mengembalikan `KObject`. `keys` bisa berupa object atau `KObject` (`set({ b: 2 })`: setiap entry diisi), satu key dengan nilainya (`set('a', 1)`), atau list key dengan list nilai dengan urutan yang sama (`set(['a', 'b'], [1, 2])`). Key dan nilai lewat [`initArray()`](#karray), jadi string key dipecah dengan `', '` (`set('a, b', [1, 2])` mengisi dua key) dan nilai array untuk satu key hanya diambil item **pertamanya** (`set('tags', ['x', 'y'])` mengisi `'x'`; tulis `set({ tags: ['x', 'y'] })`). |
| `delete(...keys)` | Menghapus key (juga boleh dalam array) dari `object`, lalu mengembalikan `KObject` |
| `_init(otherObject)` | Menggabungkan object lain (biasa atau `KObject`) ke object ini: key-nya ditulis langsung ke `object` (object lain menang, key yang sudah ada ditimpa), jadi `object` tetap object yang sama dan semua referensi ke sana ikut melihat perubahannya. Key `__proto__` tetap jadi key biasa. Tidak mengembalikan apa pun. Dipakai oleh constructor, yang mulai dari object kosong, jadi object yang diberikan ke `initObject` disalin, bukan dipakai bersama |
| `add(otherObject)` / `add(key, value)` | Menambah key **baru**: dari object, `KObject`, atau satu key beserta nilainya. Error (dan tidak menambah apa pun) kalau salah satu key sudah ada di object: pakai `set` untuk mengubah nilai. Digabung di tempat seperti `_init`. Mengembalikan `KObject`-nya, jadi bisa di-chain |
| `keys` / `values` / `entries` | `Object.keys()` / `Object.values()` / `Object.entries()` dari `object` sebagai `KArray`, dibaca sebagai properti (`user.keys`) atau dipanggil (`user.keys()`). Setiap kali dibaca, `KArray` baru dibuat dari `object`, jadi isinya selalu terbaru, termasuk setelah `object` diubah langsung; mengubah `KArray` hasilnya tidak mengubah `KObject`. Bentuk properti adalah pembungkus yang bisa dipanggil: `instanceof KArray` tetap `true`, tapi bandingkan `user.keys()` (array asli) di pengecekan kesamaan mendalam |
| `forEach((key, value) => …)` | Memanggil callback untuk setiap entry, sesuai urutan `Object.entries()` |
| `map((key, value) => [newKey, newValue])` | `KObject` **baru** dari entry `[key, value]` yang dikembalikan callback (key yang dikembalikan dua kali memakai nilai terakhir) |
| `mapToArray((key, value) => …)` | `KArray` berisi apa pun yang dikembalikan callback, satu item per entry |
| `filter((key, value) => …)` | `KObject` baru berisi entry yang membuat callback mengembalikan nilai truthy |
| `reverse()` | `KObject` baru dengan key dan nilai ditukar: `{ a: 1 }` → `{ 1: 'a' }`. Nilai jadi key berupa string; kalau dua key punya nilai yang sama, yang terakhir menang |
| `convertValueAs(type)` | `KObject` baru dengan setiap nilai diubah: `kArray` → `initArray(value)` (string dipecah dengan `', '`), `kObject` → `initObject(value)`. `type` lain mencetak log `Tipe tidak valid: …` (`Invalid type: …`) dan mengembalikan `KObject` ini tanpa perubahan |
| `reset()` | Tidak melakukan apa-apa dan mengembalikan `KObject`. `keys` / `values` / `entries` tidak di-cache lagi (sejak 0.13.0), jadi tidak ada yang perlu dikosongkan; method ini tetap ada supaya pemanggilan lama tetap jalan |
| `toJSON()` | **Salinan** `object` (mengubahnya tidak mengubah `KObject`). `JSON.stringify` memanggilnya, jadi `JSON.stringify(user)` menghasilkan `'{"name":"Jundi","city":"Bandung"}'`, tanpa field milik `KObject` sendiri. `KObject` di dalam object atau array lain ditulis dengan cara yang sama |
| `KObject.fromEntries(entries)` | `KObject` dari entry `[key, value]` |
| `KObject.assign(objects)` | `KObject` dari **`KArray`** berisi object yang digabung dari pertama sampai terakhir (array biasa menghasilkan error) |

### Method Collection (Laravel)

Sejak `0.11.0` `KObject` punya method [Laravel Collection](https://laravel.com/docs/collections) yang cocok untuk data asosiatif. **Callback menerima `(key, value)`.** Method yang bekerja pada "item" bekerja pada **value**; yang menghasilkan objek mengembalikan **`KObject` baru** (objek tidak berubah) kecuali tertulis "in place". `KObject` tidak punya `where` ([0011](notes/decisions/0011-method-collection-laravel.md)). Sejak `0.14.0` method yang membaca field setiap value atau menerima field / callback (`where*`, `pluck`, `groupBy`, `keyBy`, `sortBy`, `max`, `min`, `unique`, `firstWhere`, `partition`, ...) tidak ada lagi di `KObject`; `sum`, `avg`, `median`, `mode`, `countBy`, `duplicates`, `contains`, `containsStrict`, `doesntContain`, dan `implode` tetap punya bentuk nilainya ([0015](notes/decisions/0015-karray-hanya-array.md)).

| Method | Hasil |
|---|---|
| `default(valueOrCallback)` | **Clone** (aslinya tidak berubah) yang `get()`-nya mengembalikan default untuk key yang nilainya `null`, `undefined`, atau tidak ada (dicek dengan `??`, per key kalau beberapa key diminta, sebelum `isDeleteNull` membuang nilai kosong). Fungsi **dipanggil** untuk setiap key kosong dengan `(key, value)` dan hasilnya dipakai (untuk memakai fungsi itu sendiri sebagai default, berikan `() => fn`). `default()` kedua menimpa yang pertama. Default **tidak** ikut ke hasil `map`, `filter`, `only`, ... dan tidak pernah menjadi key: `initObject({ a: 1 }).default(0).get('b')` → `0` |
| `all()` | Salinan biasa dari `object` |
| `count()` / `isEmpty()` / `isNotEmpty()` | Jumlah key / apakah tidak ada / apakah ada minimal satu |
| `first(callback?, defaultValue?)` / `last(callback?, defaultValue?)` | Value pertama / terakhir, atau dari entri yang `callback(key, value)`-nya truthy. `defaultValue` dikembalikan kalau tidak ada (dipanggil dulu kalau berupa fungsi) |
| `contains(value)` / `containsStrict(value)` / `doesntContain(value)` | Apakah ada value yang `==` `value` / `===` `value` / apakah tidak ada value yang `==` `value`. `value` selalu dianggap nilai (fungsi dibandingkan, tidak dipanggil) |
| `each(callback)` | Memanggil `callback(key, value)` untuk setiap entri; mengembalikan `false` menghentikan. Mengembalikan `KObject` |
| `reject(callbackOrValue)` | `KObject` baru tanpa entri yang `callback(key, value)`-nya truthy; value yang bukan fungsi membuang entri yang value-nya `==` value itu |
| `mapWithKeys(callback)` | `KObject` baru dari hasil `callback(key, value)`: pasangan `[key, value]`, atau objek yang digabungkan |
| `sum()` / `sum({ needPrecision })` | `KArray.sum` dari value-nya (termasuk isi array bersarang, `null` / `undefined` dihitung `0`): `sum()` mengembalikan `number` (hanya string yang dijumlah tanpa error floating point). `needPrecision` (default `false`): `true` menjumlah dengan tepat memakai big.js dan mengembalikan **string** desimal (`initObject({ a: 0.1, b: 0.2 }).sum({ needPrecision: true })` → `'0.3'`); `false` sama dengan `sum()` |
| `avg()` / `average()` / `median()` / `mode()` | Rata-rata / rata-rata (alias) / median / value yang paling sering muncul sebagai `KArray`, dari value-nya, seperti di `KArray`; `null` dan `undefined` diabaikan; `null` kalau tidak ada |
| `percentage(callback, precision = 2)` | Persentase (0-100) entri yang `callback(key, value)`-nya truthy, dibulatkan ke `precision` desimal; `null` kalau kosong |
| `countBy()` | `KObject` jumlah kemunculan setiap value, dengan value sebagai key (seperti `KArray.countBy`) |
| `duplicates()` | `KObject` baru berisi entri yang value-nya sudah pernah muncul (`===`): `{ a: 1, b: 1, c: 2 }` → `{ b: 1 }` |
| `whereInstanceOf(class)` | `KObject` baru berisi entri yang value-nya `instanceof` class itu, atau salah satu class kalau diberi array |
| `chunk(size)` | `KArray` berisi `KObject` masing-masing `size` entri (yang terakhir bisa lebih kecil) |
| `take(count)` / `take(offset, length?)` / `skip(count)` | `KObject` baru berisi `count` entri pertama (negatif: yang terakhir) / `length` entri mulai dari `offset` (`offset` negatif dari belakang, `length` dikosongkan: sampai akhir, `length` negatif: berhenti sejumlah itu sebelum akhir) / tanpa `count` entri pertama |
| `random(count?)` / `shuffle()` | Satu value acak, atau `KObject` berisi `count` entri acak yang berbeda (error kalau kurang) / `KObject` baru dengan urutan acak (key berbentuk bilangan bulat tetap urut angka) |
| `flatMap(callback)` | `callback(key, value)` mengembalikan objek (atau `KObject`); hasilnya digabung jadi satu `KObject` |
| `mapToGroups(callback)` / `mapToDictionary(callback)` | `callback(key, value)` mengembalikan `[key, value]`; `KObject` berisi `KArray` (array biasa untuk `mapToDictionary`) value per key |
| `implode(glue)` | Value digabung dengan `glue` (seperti `join`) |
| `reduce(callback, initial?)` / `reduceWithKeys(callback, initial?)` | `callback(carry, key, value)` untuk setiap entri, dimulai dari `initial`; keduanya sama |
| `pipe(callback)` / `tap(callback)` / `when(...)` / `unless(...)` / `whenEmpty(...)` / `whenNotEmpty(...)` | Seperti di `KArray`, dengan `KObject` sebagai argumen callback |
| `toArray()` / `toJson(space?)` | Objek biasa yang `KArray` / `KObject` bersarangnya ikut diubah (salinan dalam) / teks JSON-nya (`space`: indentasi) |
| `has(...keys)` / `hasAny(...keys)` | Apakah objek punya semua / minimal salah satu key (key juga boleh berupa array) |
| `put(key, value)` | Mengisi satu key in place (menambah atau mengganti), mengembalikan `KObject`. Seperti `set`, tanpa pemecahan key |
| `forget(...keys)` | Menghapus key in place (sama dengan `delete`) |
| `pull(key, defaultValue?)` | Menghapus key in place dan mengembalikan nilainya; `defaultValue` (dipanggil kalau fungsi) kalau key tidak ada |
| `getOrPut(key, valueOrCallback)` | Nilai key itu; kalau belum ada, diisi dulu dengan nilainya (fungsi dipanggil dengan key) |
| `only(...keys)` / `select(...keys)` / `except(...keys)` | `KObject` baru dengan hanya / tanpa key itu (key juga boleh berupa array). `select` sama dengan `only` |
| `flip()` | Sama dengan `reverse()` |
| `merge(other)` / `replace(other)` | `KObject` baru dengan key keduanya (`other`, objek biasa atau `KObject`, menang) |
| `mergeRecursive(other)` | Seperti `merge`, tapi objek dengan key sama digabung per key, dan nilai lain dengan key sama menjadi satu array (`{ a: 1 }` + `{ a: 2 }` → `{ a: [1, 2] }`) |
| `replaceRecursive(other)` | Seperti `merge`, tapi objek dengan key sama digabung per key dan nilai lain dari `other` menang |
| `union(other)` | `KObject` baru dengan key objek ini ditambah key `other` yang belum dimilikinya |
| `combine(values)` | `KObject` baru yang memakai **value** objek ini sebagai key dan `values` (iterable apa pun) sebagai nilai, sesuai posisi. Key yang tidak punya nilai di posisinya (`values` lebih pendek) mendapat `undefined`; nilai yang berlebih diabaikan |
| `sortKeys()` / `sortKeysDesc()` / `sortKeysUsing(callback)` | `KObject` baru dengan key diurutkan naik / turun / menurut `callback(keyA, keyB) => number` (key bilangan bulat selalu di depan menurut urutan angka) |
| `diffKeys(other)` / `intersectByKeys(other)` | Entri yang key-nya tidak ada di / juga ada di `other` |
| `diffAssoc(other)` / `intersectAssoc(other)` | Entri yang tidak ada di / juga ada di `other` dengan key **dan** value yang sama (`===`) |
| `dot()` / `undot()` | `{ a: { b: 1 } }` ↔ `{ 'a.b': 1 }`. `dot()` juga meratakan array (`'a.c.0'`) dan mempertahankan objek / array kosong; `undot()` membuat objek bersarang biasa |
| `collapseWithKeys()` | Satu `KObject` gabungan dari value yang berupa objek (atau `KObject`); value lain dibuang |

| Fungsi | Hasil |
|---|---|
| `initObject(object = {})` | `KObject` baru dari object biasa. Key-nya **disalin** (dangkal) ke object baru, jadi menambah atau menghapus key di salah satunya tidak mengubah yang lain; value berupa object tetap dipakai bersama. Type `object`-nya mengingat key yang ditulis, jadi editor bisa menemukan pemakaian `const { name } = initObject({ name: 'Jundi' }).object` |
| `isObject(...values)` | `true` kalau semua nilai adalah object biasa (dibuat dengan `{}` / `Object`) atau `KObject`. Array, `null`, `Date`, dan instance class lain menghasilkan `false`. Tanpa nilai menghasilkan `true` |
| `isEmpty(object)` | Apakah object biasa tidak punya key sendiri. `KObject` tidak pernah kosong: pakai `isEmpty(k.object)` |
| `parse(value)` | Object dari string JSON (`JSON.parse`, error kalau JSON-nya tidak valid), dari array yang semua item-nya array (entry `[key, value]`, `Object.fromEntries`), atau dari array berisi object (digabung dari pertama sampai terakhir). Array kosong menghasilkan `{}` |
| `toJSObject(value)` | Melepas pembungkus `KObject`. `KObject` menghasilkan `object`-nya (object yang sama, bukan salinan); array menghasilkan array baru yang setiap item-nya diubah dengan cara yang sama (array bersarang juga; `KArray` tetap `KArray`); nilai lain dikembalikan apa adanya. `KObject` **di dalam** `KObject` tidak diubah |

## KString

`initString()` membuat `KString`, turunan `String`, jadi method string bawaan tetap bisa dipakai (hasilnya string biasa). `JSON.stringify()` menulis `KString` sebagai string:

```ts
import { initString, formatNumber, sentence, toString, Or } from '@jund-fauz/j-kompact'

initString('nama lengkap').toCamelCase()              // 'namaLengkap'
initString('namaLengkap').normalizeFromCamelCase()    // 'Nama lengkap'
initString('hELLO').capitalize()                      // 'Hello'
initString('report.XLSX').endWith('.xlsx', '.csv', { logic: Or, caseInsensitive: true }) // true
initString('never say never').includes('say', 'xyz', { logic: Or })   // true
initString('2026-07-01').formatDate('dd MMMM yyyy')   // '01 July 2026'
formatNumber(7)                                       // '07'
sentence('nama', ['lengkap', 'user'])                 // 'nama lengkap user'
toString({ a: 1 })                                    // '{"a":1}'
```

| Method | Hasil |
|---|---|
| `toCamelCase()` | `KString` baru dalam camelCase, lewat empat langkah: (1) seluruh teks jadi huruf kecil; (2) setiap deretan karakter selain `a-z`, `A-Z`, dan `0-9` (spasi, `_`, `-`, `.`, huruf beraksen, …) dihapus dan karakter sesudahnya jadi huruf besar; (3) karakter pertama yang huruf besar jadi huruf kecil; (4) deretan karakter non-kata pertama yang tersisa (misalnya `!` di akhir) dihapus. `'nama lengkap'` → `'namaLengkap'`, `'Nama_Lengkap-user!'` → `'namaLengkapUser'`, `' total  harga 2026 '` → `'totalHarga2026'`, `'a.b.c'` → `'aBC'` |
| `normalizeFromCamelCase(mode = Capitalize)` | Memecah camelCase jadi kata: spasi disisipkan sebelum **setiap** huruf besar `A-Z`, lalu `mode` diterapkan ke seluruh teks. `Capitalize`: karakter pertama huruf besar, sisanya huruf kecil (`'namaLengkap'` → `'Nama lengkap'`); `LowerCase`: semuanya huruf kecil (`'nama lengkap'`); `UpperCase`: semuanya huruf besar (`'NAMA LENGKAP'`). Mengembalikan `KString` (`''` untuk teks kosong dengan `Capitalize`, `undefined` untuk `mode` lain). Karena setiap huruf besar diberi spasi, `'userID'` → `'User i d'`, dan teks yang diawali huruf besar (`'NamaLengkap'`) diawali spasi |
| `capitalize()` | `KString` baru dengan karakter pertama huruf besar dan sisanya huruf kecil: `'hELLO'` → `'Hello'`. Teks kosong menghasilkan `''` |
| `includes(...values)` | Apakah teks mengandung nilai-nilai itu (huruf besar/kecil dibedakan), dikirim satu per satu atau dalam array. Opsi `logic` (default `And`): `And` = mengandung **semua** nilai, `Or` = mengandung **minimal satu**. Beda dengan `includes(text, position)` bawaan, tidak ada `position`: angka dianggap nilai lain yang dicari |
| `endWith(...values)` | Apakah teks diakhiri nilai-nilai itu, dikirim satu per satu atau dalam array. Opsi: `logic` (default `And`: diakhiri **semua** nilai, yang hanya `true` kalau nilai-nilai itu akhiran satu sama lain, jadi pakai `Or` untuk "diakhiri salah satunya"); `caseInsensitive` (default `false`; `true` membandingkan dalam huruf kecil) |
| `formatNumber(digitCount = 2)` | Teks diberi `'0'` di kiri sampai `digitCount` karakter (`padStart`); teks yang lebih panjang tidak berubah: `initString('7').formatNumber(3)` → `'007'`. Tanda minus dihitung sebagai karakter (`'-5'` dengan 3 → `'0-5'`) |
| `formatDate(format, timezone = 'Asia/Jakarta')` | Membaca teks dengan `new Date(text)` lalu memformatnya seperti [`KDate.format()`](#kdate). Teks yang tidak terbaca menghasilkan `'Invalid Date'` di luar Apps Script dan error di Apps Script |

| Fungsi | Hasil |
|---|---|
| `initString(value)` | `KString` baru dari `String(value)` |
| `isString(value)` | Apakah nilai berupa string primitif, object `String`, atau `KString` |
| `toString(value)` | `JSON.stringify(value)`, dengan semua aturannya: string diberi tanda kutip (`'x'` → `'"x"'`); angka dan boolean jadi teksnya; `NaN` dan `Infinity` jadi `null`; `Date` jadi string ISO dalam tanda kutip; `KString` jadi string dan `KArray` jadi array; `undefined`, fungsi, dan symbol menghasilkan **`undefined`** (bukan string), jadi `null` di dalam array, dan dilewati di dalam object; `Map` / `Set` menghasilkan `'{}'`; `KObject` menghasilkan `object`-nya (lewat `toJSON()`); `BigInt` atau object melingkar menghasilkan error |
| `formatNumber(number, digitCount = 2)` | `initString(number).formatNumber(digitCount)`: `formatNumber(7)` → `'07'` |
| `sentence(...words)` | Kata-kata, dan array kata (diratakan sampai semua tingkat), digabung dengan satu spasi: `sentence('a', ['b', ['c']])` → `'a b c'`. String kosong tetap ikut, jadi menghasilkan spasi ganda atau spasi di akhir |

## KDate

`initDate()` membuat `KDate`, turunan `Date`. Bulannya **mulai dari 1** dan bisa berupa nama:

```ts
import { initDate, isDate, shortMonths, longMonths } from '@jund-fauz/j-kompact'

const date = initDate({ year: 2026, month: 'JULI', date: 1 }) // juga 'JUL' atau 7
initDate(2026, 7, 1)      // 1 Juli 2026
initDate(2026, 'JUL', 1)  // 1 Juli 2026

date.month       // 7
date.longMonth   // 'JULI'
date.shortMonth  // 'JUL'
date.lastDate    // 31
date.nextMonth() // KDate baru, 1 Agustus 2026

date.setDate(20).setMonth('SEPTEMBER').setHours(8, 30) // bisa di-chain
date.format('dd MMMM yyyy HH:mm')                      // zona waktu default 'Asia/Jakarta'
date.format('yyyy-MM-dd', 'UTC')

initDate(2026, 10, 1).diffMonthWith(initDate(2026, 7, 1)) // -3
shortMonths.get(1)           // 'JAN'
longMonths.position('JULI')  // 7
isDate('1 Jul 2026')         // true
```

`initDate(...value)` menerima:

| Input | Hasil |
|---|---|
| Tanpa argumen | Saat ini |
| `year, month, date?, hours?, …` | Seperti `new Date(...)`, tapi bulannya **mulai dari 1** dan bisa berupa angka, string angka (`'7'`), atau nama bulan (pendek kalau 3 huruf, panjang kalau lebih; huruf besar/kecil bebas; dalam [bahasa apa pun](#bahasa)). Tanggal yang tidak diisi bernilai `1`. Nama yang bukan bulan menghasilkan bulan `0`, yaitu Desember tahun sebelumnya |
| Satu angka | **Timestamp** dalam milidetik, seperti `new Date(number)`: `initDate(2026)` berada di tahun 1970, bukan tahun 2026 |
| String tanggal | `new Date(string)` |
| `Date` / `KDate` | `KDate` baru dengan waktu yang sama |
| `{ year, month, date }` | Bagian yang kosong diambil dari hari ini; `month` mulai dari 1 dan bisa berupa nama. Tanggal yang melewati akhir bulan bergeser ke bulan berikutnya (`{ year: 2026, month: 2, date: 31 }` → 3 Maret) |

| Member | Hasil |
|---|---|
| `year` / `month` / `date` | Membaca atau mengubah tahun, bulan (**mulai dari 1**), dan tanggal. Mengubah `month` menerima angka (`13` bergeser ke Januari tahun berikutnya) atau nama bulan bahasa apa pun; di sini nama **membedakan huruf besar/kecil** (`'JULI'`; `'juli'` menghasilkan bulan `0`) |
| `hours` / `minutes` / `seconds` / `miliseconds` | Bagian jam (hanya dibaca) |
| `lastDate` | Jumlah hari di bulan itu |
| `shortMonth` / `longMonth` | Nama bulan dalam bahasa yang dipakai, sebagai `KString`: `'JUL'` / `'JULI'` |
| `setDate(date)` | Mengubah tanggal dan mengembalikan `KDate` (yang bawaan mengembalikan timestamp) |
| `setMonth(month)` | Mengubah bulan (mulai dari 1; angka atau nama, seperti setter `month`) dan mengembalikan `KDate` |
| `setHours(hours, min?, sec?, ms?)` | `setHours()` bawaan dengan bagian yang diisi saja, mengembalikan `KDate` |
| `lastMonth()` / `nextMonth()` | `KDate` **baru** di tanggal 1 bulan sebelumnya / berikutnya, dengan jam yang sama; tanggal ini tidak berubah |
| `format(format, timezone = 'Asia/Jakarta')` | Tanggal sebagai teks. Di Apps Script dengan `Utilities.formatDate()` dan [pola `SimpleDateFormat`](https://docs.oracle.com/javase/8/docs/api/java/text/SimpleDateFormat.html)-nya; di luar itu dengan `dayjs`, setelah setiap `y` diganti `Y` dan setiap `d` diganti `D`. Jadi `dd MMMM yyyy` jalan di keduanya, tapi pola seperti `EEEE` hanya jalan di Apps Script, dan di luar Apps Script nama bulannya berbahasa Inggris |
| `diffMonthWith(another)` | Selisih bulan dari tanggal ini ke `another` (`Date` atau `KDate`): `(selisih tahun × 12) + selisih bulan`, lalu dikurangi satu kalau tanggal `another` lebih kecil dari tanggal ini. Negatif kalau `another` lebih awal; dalam kasus itu hasilnya bukan jumlah bulan penuh (15 Maret ke 20 Januari memberi `-2`): `initDate(2026, 1, 31).diffMonthWith(new Date(2026, 2, 28))` → `1` |
| `createDatesUntil(until, type = Monthly)` | Mengubah tanggal **ini** ke tanggal 1 bulannya, lalu mengembalikan `KArray` berisi `KDate` ini sendiri dan `KDate` baru di tanggal 1 setiap bulan berikutnya, sampai bulan `until` (ikut). `until` sebelum bulan ini menghasilkan `KArray` kosong. `Monthly` satu-satunya `type` |

| Fungsi | Hasil |
|---|---|
| `initDate(...value)` | `KDate` baru (lihat di atas) |
| `isDate(value)` | Untuk `Date`: apakah tanggalnya valid (tahun berapa pun). Untuk string: `false` kalau mirip kode seperti `'INV-12'` (huruf, lalu `-` atau `_`, lalu angka); selain itu, apakah `new Date(value)` valid **dan** tahunnya di antara 1999 dan 2099, **keduanya tidak ikut** (2000 – 2098). Nilai lain menghasilkan `false` |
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

Fungsi yang membandingkan beberapa nilai menerima object opsi sebagai argumen **terakhir**. `logic: And` (semua nilai harus cocok) adalah default; `logic: Or` lolos kalau satu nilai cocok:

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
| `isSame(...values)` | Apakah semua nilai (array diratakan) adalah nilai yang sama dengan `===`. Dua object yang berbeda tidak sama; tanpa nilai menghasilkan `false` |
| `sameWith(value, ...others)` | Apakah `value` sama dengan nilai-nilai lain; nilai lain diratakan kecuali semuanya berupa array. Dua object dianggap sama kalau setiap key milik object **lain** punya nilai yang sama (`===`) di `value`, jadi `sameWith({ a: 1, b: 2 }, { a: 1 })` bernilai `true`. Dua array dianggap sama kalau isinya setelah diurutkan menghasilkan JSON yang sama; array-nya sendiri tidak berubah (sebelum `0.17.1` keduanya diurutkan in place). Selain itu dibandingkan dengan `===`. Argumen terakhir dianggap opsi hanya kalau berupa object yang punya `logic` atau `withLog`. Opsi: `logic` (default `And`); `withLog` (default `false`; `true` mencetak nilai dan pembandingnya) |
| `notSameWith(value, ...others)` | Apakah `value` tidak sama dengan nilai lain mana pun (array diratakan), dengan `===` |
| `between(start, value, until, compare = '<')` | Apakah `value` ada di antara `start` dan `until`. `compare`: `'<'` (kedua ujung tidak ikut), `'<='` (keduanya ikut), `'<=<'` (`start` ikut), `'<<='` (`until` ikut). `null` / `undefined` dianggap `0`. Dengan array nilai dan array compare, nilai ke-n dicek dengan compare ke-n. Dengan array nilai dan **satu** compare, hanya nilai **pertama** yang dicek |
| `lowerThan(value, ...others)` | Apakah `value` lebih kecil (`<`) dari semua nilai lain (`And`) atau dari salah satunya (`Or`); array diratakan. Opsi `logic` |
| `isTypeOf(type, ...values)` | Apakah semua nilai (`And`) atau salah satunya (`Or`) punya `typeof` `type`; array diratakan. Untuk `'string'`, object `String` dan `KString` juga dihitung. Opsi `logic` |
| `containOneOf(value, ...others)` | Kalau `value` dan semua nilai lain berupa string: apakah `value` (setelah di-trim) **mengandung** salah satu nilai lain, tanpa membedakan huruf besar/kecil kecuali opsi `caseSensitive` bernilai `true` (default `false`). Kalau ada yang bukan string: apakah salah satu nilai lain `===` `value` (`containOneOf(1, '1')` bernilai `false`, `containOneOf('abc', 'b', 1)` bernilai `false`). Kalau `value` berupa array: apakah salah satu item-nya mengandung salah satu nilai lain (aturan yang sama). Nilai lain diratakan |
| `isTruthy(...values)` / `isFalsy(...values)` | Apakah semua nilai (`And`) atau salah satunya (`Or`) truthy / falsy; array diratakan. Opsi `logic`. Tanpa nilai menghasilkan `true` |

## Matematika dan operasi

```ts
import { roundup, rounddown, diff, sum, subtract, max, min, range } from '@jund-fauz/j-kompact'

roundup(1.2)                          // 2
rounddown(1.8)                        // 1
diff(3, 10)                           // 7
sum(1, '2', [3])                      // 6
subtract(10, 3, [2])                  // 5
subtract(3, 10)                       // 7
subtract(3, 10, { positive: false })  // -7
sum(0.1, 0.2, { needPrecision: true })       // '0.3'
subtract(0.3, 0.1, { needPrecision: true })  // '0.2'
max(1, [5, 3])                        // 5
min(4, [5, 1])                        // 1
range(1, 5)                           // [1, 2, 3, 4, 5]
```

| Fungsi | Hasil |
|---|---|
| `roundup(number)` / `rounddown(number)` | `Math.ceil()` / `Math.floor()` (`roundup(-1.5)` → `-1`) |
| `sum(...values)` | Total semua nilai, array bersarang diratakan, dengan aturan [`KArray.sum()`](#urutan-dan-angka): hanya kalau semuanya string, dijumlahkan tanpa error floating point (`sum('0.1', ['0.2'])` → `0.3`); campuran diubah dengan `Number()`; `null` / `undefined` dihitung `0`; nilai yang bukan angka menghasilkan `NaN`; tanpa nilai menghasilkan `0`. Opsi `needPrecision` (default `false`: `number`): `true` menjumlah dengan tepat memakai big.js dan mengembalikan **string** desimal (`sum(0.1, 0.2, { needPrecision: true })` → `'0.3'`; nilai yang bukan angka melempar error, tanpa nilai menghasilkan `'0'`). Argumen terakhir yang berupa object selalu dianggap opsi |
| `subtract(...values)` | Nilai pertama dikurangi sisanya, array bersarang diratakan (string diubah dengan `Number()`). Opsi `positive` (default `true`: hasilnya lewat `Math.abs()`; `false` mempertahankan tanda minus). Opsi `needPrecision` (default `false`: `number`): `true` mengurangi dengan tepat memakai big.js dan mengembalikan **string** desimal (`subtract(0.3, 0.1, { needPrecision: true })` → `'0.2'`; nilai yang bukan angka melempar error, tanpa nilai menghasilkan `'0'`). `null` / `undefined` dihitung `0`. Tanpa nilai menghasilkan `0`; satu nilai dikembalikan sebagai angka (lewat `Math.abs()` kecuali `positive: false`). Array yang kamu berikan tidak berubah. Argumen terakhir yang berupa object selalu dianggap opsi |
| `diff(aNumber, anotherNumber)` | Jarak antara dua angka, `Math.abs(aNumber - anotherNumber)`, jadi urutannya tidak berpengaruh: `diff(3, 10)` dan `diff(10, 3)` → `7` |
| `max(...values)` | `Math.max()` dari semua nilai, array bersarang diratakan (string angka diubah jadi angka). Tanpa nilai menghasilkan `-Infinity` |
| `min(...values)` | `Math.min()` dari semua nilai, array bersarang diratakan (string angka diubah jadi angka). Tanpa nilai menghasilkan `Infinity` |
| `range(from, until)` | Bilangan bulat dari `from` sampai `until`, keduanya ikut: `range(3, 3)` → `[3]`. Error `'until' harus lebih besar atau sama dengan 'from'` (`'until' should be greater than or equal to 'from'`) kalau `until` lebih kecil |

## Logika

| Fungsi | Hasil |
|---|---|
| `match(what, keyAndValue, fallback = undefined)` | Seperti `switch` yang ditulis sebagai daftar. `keyAndValue` berupa array pasangan `[key, value]`: yang dikembalikan value dari pasangan **pertama** yang key-nya cocok dengan `what` (`match('b', [['a', 1], ['b', 2]])` → `2`). Key cocok kalau `===` `what` (tipe apa saja: `1` dan `'1'` dianggap key berbeda, object hanya cocok dengan dirinya sendiri), atau, kalau key berupa **function**, kalau function itu mengembalikan nilai truthy untuk `what`: `match(15, [[(n) => n > 10, 'besar'], [0, 'nol']])` → `'besar'`. Key berupa function selalu dipanggil, jadi untuk mencocokkan function itu sendiri pakai `(value) => value === fn`. **Value** berupa function dipanggil dengan `what`, hanya untuk pasangan yang cocok (value lain tidak dijalankan, seperti cabang `switch`), dan hasilnya dikembalikan: `match(15, [[(n) => n > 10, (n) => n * 2]])` → `30`; untuk mengembalikan function sebagai value, berikan `() => fn`. `fallback` (default `undefined`) dikembalikan **hanya kalau tidak ada key yang cocok**; value yang cocok tapi bernilai `null` / `undefined` dikembalikan apa adanya (`match('a', [['a', null]], 0)` → `null`, `match('c', [['a', 1]], 0)` → `0`). `fallback` berupa function dipanggil dengan `what` dan hasilnya dikembalikan, hanya kalau tidak ada key yang cocok (`match('x', [['a', 1]], (what) => 'tidak ada ' + what)` → `'tidak ada x'`); untuk mengembalikan function, berikan `() => fn`. Sampai `0.16.0`, `keyAndValue` berupa object (`match('b', { a: 1, b: 2 })`). `@experimental` |

## Perulangan

```ts
import { iterate, retry, Break, log } from '@jund-fauz/j-kompact'

iterate(i => i * 2, { from: 1, until: 3 })        // [2, 4, 6]
iterate(i => (i === 3 ? Break : i), { until: 5 }) // [1, 2]
iterate(i => { sheet.appendRow([i]) }, { until: 3 }) // undefined, menambah baris 1, 2, 3

const data = retry(() => fetchSomething(), {
  attempts: 3,
  waitingInSec: 2,
  withReturnValue: true,
  fallback: []
})
```

`iterate(callback, options)` adalah perulangan `for` dari `from` sampai `until` yang memanggil `callback(angka)`. Mengembalikan `Break` (`'BREAK'`) menghentikannya, dan `Break` itu tidak ikut dikumpulkan:

| Opsi | Default | Efek |
|---|---|---|
| `from` | `1` | Angka pertama |
| `until` | `1` | Angka terakhir, ikut. Kalau `from` lebih besar dan `until` dibiarkan `1`, `until` jadi sama dengan `from` (satu kali panggil). Kalau `from` lebih besar dari `until` yang kamu isi, callback tidak dipanggil |
| `untilBefore` | `false` | `true` membuat `until` tidak ikut |
| `addition` | `1` | Langkah yang ditambahkan setiap kali panggil |
| `withReturnValue` | – | `true`: mengembalikan array berisi semua yang dikembalikan callback (`undefined` juga). `false`: mengembalikan `undefined`. Tidak diisi: ditentukan oleh panggilan **pertama**, hasilnya dikumpulkan kalau panggilan itu mengembalikan sesuatu selain `undefined` |

`retry(func, options)` memanggil `func()` dan memanggilnya lagi kalau error, sambil mencetak log `Retry n/attempts:` beserta pesan dan stack setiap kegagalan:

| Opsi | Default | Efek |
|---|---|---|
| `attempts` | `3` | Jumlah total panggilan |
| `waitingInSec` | `2` | Setelah kegagalan ke-n, menunggu `n * waitingInSec` detik ([`wait()`](#helper-lainnya)) sebelum panggilan berikutnya |
| `withReturnValue` | `false` | `true`: mengembalikan hasil `func()`. `false`: mengembalikan `undefined` |
| `fallback` | `null` | Dipakai setelah kegagalan terakhir. Fungsi akan dipanggil: dengan `withReturnValue: true` hasilnya dikembalikan, kalau tidak error terakhir tetap dilempar setelah panggilan itu. Nilai lain dikembalikan dengan `withReturnValue: true`; kalau tidak, error terakhir dilempar |

## Helper lainnya

```ts
import { trim, reverseBoolean, ifTrue, log, wait, templateLogError } from '@jund-fauz/j-kompact'

trim({ name: ' Jundi ', tags: [' a '] }, { useJsObject: true }) // { name: 'Jundi', tags: ['a'] }
reverseBoolean('TRUE')   // 'FALSE'
ifTrue(false, 'shown')   // ''

try {
  doWork()
} catch (e) {
  templateLogError(e as Error, 'doWork', { prefixMessage: 'Sync gagal', withThrow: false })
}
```

| Fungsi | Hasil |
|---|---|
| `trim(value, { useJsObject = false })` | Men-trim semua string, termasuk yang bersarang, jadi nilai baru: string (atau object `String`) → string primitif yang sudah di-trim; array → array baru; object biasa atau `KObject` → `KObject` baru, atau object biasa dengan opsi `useJsObject: true`; nilai lain apa adanya |
| `reverseBoolean(value)` | Boolean → `!value`. String `'TRUE'` → `'FALSE'` dan `'FALSE'` → `'TRUE'` (hanya huruf besar); string lain menghasilkan error `Value tidak valid.` (`Invalid boolean string: … Expected 'TRUE' or 'FALSE'`). Tipe lain → `undefined` |
| `ifTrue(condition, value)` | `value` kalau kondisinya truthy, kalau tidak `''` |
| `log(...args)` | Di Apps Script: satu baris `Logger.log()` berisi argumen yang dipisah spasi; `KObject` ditulis sebagai `object`-nya, object dan array sebagai JSON ([`toString()`](#kstring)), selain itu dengan `String()`. Di luar Apps Script: `console.log(...args)` |
| `wait(seconds)` | Menahan eksekusi selama sekian detik: `Utilities.sleep()` di Apps Script, `Atomics.wait()` di luar itu |
| `formatDate(date, format, timezone = 'Asia/Jakarta')` | `Date` sebagai teks, dengan aturan [`KDate.format()`](#kdate) |
| `templateLogError(e, functionName = '', options = {})` | Mencetak satu pesan log: awalan (kalau diisi), `Function: <nama>` (kalau diisi), `Error: <pesan>`, dan stack; lalu melempar `e` lagi. Opsi: `withThrow` (default `true`; `false` hanya mencetak log), `prefixMessage` (default `''`; baris pertama) |

## Google Spreadsheet

| Fungsi | Hasil |
|---|---|
| `toKDate(value)` | `KDate` (tengah malam UTC) dari nomor seri tanggal spreadsheet (jumlah hari sejak 30 Desember 1899): `toKDate(46204)` → 2026-07-01. Error `… bukanlah angka tanggal yang valid` (`… is not a valid spreadsheet date number`) kalau hasilnya bukan tanggal yang valid |
| `isYear(value)` | Apakah `Number(value)` adalah tahun di antara 1999 dan 2099, **keduanya tidak ikut** (2000 – 2098): `isYear('2026')` → `true` |

## Konstanta

| Konstanta | Nilai | Dipakai oleh |
|---|---|---|
| `And` / `Or` | `'&&'` / `'\|\|'` | Opsi `logic` di fungsi perbandingan, `includes()`, `endWith()`, dan `isTypeOf()` |
| `Ascending` / `Descending` | `'ASC'` / `'DESC'` | `KArray.sort()` |
| `Capitalize` / `LowerCase` / `UpperCase` | `'capitalize'` / `'lowercase'` / `'uppercase'` | `KString.normalizeFromCamelCase()` |
| `Break` | `'BREAK'` | Dikembalikan dari callback [`iterate()`](#perulangan) atau `KArray.iterate()` untuk menghentikannya |
| `Monthly` | `'MONTHLY'` | `KDate.createDatesUntil()` |
| `kArray` / `kObject` | `'KArray'` / `'KObject'` | `KObject.convertValueAs()` |
| `array` / `object` | `'ARRAY'` / `'OBJECT'` | Tipe penyimpanan (dipakai project yang dibangun di atas j-kompact) |

## Google Apps Script

Apps Script tidak punya sistem module, jadi `import` tidak bisa dipakai di sana. Ada dua cara memakai j-kompact di Apps Script.

### Sebagai library

File hasil build disimpan di sebuah project Apps Script: [j-kompact di Apps Script](https://script.google.com/d/1Whe0lZlplCNBUSvow-9gF1BO3cnC3FaEu_8YSCFwW3fxo5yG5-WUALDW/edit). GitHub Action (`.github/workflows/push-gas.yml`) mem-push branch `main` ke sana, dan membuat versi Apps Script baru setiap ada tag baru (`v*`); badge di atas menunjukkan versi terbarunya.

1. Di project Apps Script kamu, klik `+` di sebelah **Libraries** di editor.
2. Tempel script ID berikut:

   ```
   1Whe0lZlplCNBUSvow-9gF1BO3cnC3FaEu_8YSCFwW3fxo5yG5-WUALDW
   ```

3. Klik **Look up**, pilih versi, lalu isi identifier, misalnya `K`.

**Pilih versi bernomor, bukan `HEAD (Development mode)`.** Setiap versi Apps Script bernomor adalah sebuah rilis: deskripsinya tag-nya (misalnya `v0.16.0`), dan perubahannya ada di [CHANGELOG](CHANGELOG.md) dan [rilis GitHub](https://github.com/jund-fauz/j-kompact/releases). `HEAD` adalah push terakhir ke `main`, yang bisa berisi perubahan yang belum dirilis, termasuk yang breaking, dan berubah tanpa pemberitahuan. Lagi pula hanya pemilik dan editor project library yang bisa memakai `HEAD`. Untuk update, pilih versi yang lebih tinggi di dialog **Libraries** setelah membaca CHANGELOG.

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
bun run build:gas   # menghasilkan dist/gas/*.js (Array.js, Date.js, String.js, ..., and 0_Big.js)
```

Build ini tidak memakai bundler: satu file `.js` untuk setiap file source, tanpa baris `import` / `export`, dengan tipe TypeScript ditulis sebagai JSDoc (`@param`, `@return`), class field dikompilasi ke ES2020, dan kode diformat tanpa titik koma, dengan 2 spasi dan kutip tunggal.

Salin `dist/gas/*.js` ke project [clasp](https://github.com/google/clasp) kamu lalu jalankan `clasp push`, atau buat satu file script untuk setiap file hasil build (misalnya `Array.gs`) di editor online lalu tempel isinya. Semua fungsi, konstanta, dan class menjadi global di project itu: `initArray(values).extract(1)`. Build ulang dan ganti file-file tersebut setiap kali j-kompact diperbarui.

### Catatan

- Project harus memakai **runtime V8** (`"runtimeVersion": "V8"` di `appsscript.json`, default untuk project baru).
- `log`, `wait`, `KDate.format`, dan `KString.formatDate` memakai `Logger.log`, `Utilities.sleep`, dan `Utilities.formatDate`.
- `Array.js` harus dimuat sebelum `Date.js`, yang membuat daftar bulan dengan `initArray` saat dimuat. Urutan alfabetis yang dipakai clasp sudah benar.
- `0_Big.js` (salinan build browser [big.js](https://github.com/MikeMcl/big.js), yang mendefinisikan global `Big`) dibutuhkan oleh `sum` dan `subtract` dengan `{ needPrecision: true }`. Namanya membuatnya dimuat sebelum `Array.js`; script baru memanggil `Big` saat keduanya dijalankan, jadi urutan apa pun aman asal filenya ada di project.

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
bun run test:gas   # setelah build:gas: tidak ada tipe di dist/gas yang jadi any (TypeScript 7 dan 5.9)
```

JSR mempublikasikan source TypeScript di `src/` secara langsung, jadi tidak ada langkah build untuk JSR.

| GitHub Action | Menjalankan |
|---|---|
| `publish.yml` | Publish ke JSR saat tag `v*` di-push |
| `push-gas.yml` | Saat push ke `main` yang mengubah source: pengecekan, `build:gas`, `clasp push` ke [project Apps Script](https://script.google.com/d/1Whe0lZlplCNBUSvow-9gF1BO3cnC3FaEu_8YSCFwW3fxo5yG5-WUALDW/edit) . Saat tag `v*` di-push, juga membuat versi Apps Script (deskripsinya nama tag) dan meng-commit angka badge Google Apps Script yang baru ke `main`. Butuh secret `GAS_SCRIPT_ID` dan `CLASPRC_JSON` (`.clasprc.json` dari `clasp login`) |

## Pengembangan dengan bantuan AI

Package ini dikembangkan dengan bantuan AI (untuk tes, dokumentasi, dan beberapa perbaikan bug). Semua perubahan ditinjau dan dikelola oleh penulis, dan package ini dirilis dengan lisensi [MPL-2.0](LICENSE).
