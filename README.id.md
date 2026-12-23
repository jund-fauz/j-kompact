# j-kompact

[![JSR](https://jsr.io/badges/@jund-fauz/j-kompact)](https://jsr.io/@jund-fauz/j-kompact)
[![JSR Score](https://jsr.io/badges/@jund-fauz/j-kompact/score)](https://jsr.io/@jund-fauz/j-kompact/score)
[![License](https://img.shields.io/badge/license-MPL--2.0-blue)](LICENSE)
[![Google Apps Script](https://img.shields.io/badge/Google%20Apps%20Script-v14-4285F4?logo=googleappsscript&logoColor=white)](https://script.google.com/d/1Whe0lZlplCNBUSvow-9gF1BO3cnC3FaEu_8YSCFwW3fxo5yG5-WUALDW/edit)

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
import { initKArray, initKDate } from '@jund-fauz/j-kompact'

initKArray(rows).extract(1).unique().readableJoin()  // 'Ana dan Budi'
initKDate(2026, 7, 15).nextMonth().longMonth         // 'AGUSTUS' (bulan mulai dari 1)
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

`initKArray()` membuat `KArray`, turunan `Array` bawaan, jadi semua method bawaan tetap bisa dipakai:

```ts
import { initKArray, KArray, Descending } from '@jund-fauz/j-kompact'

const list = initKArray([3, 1, [2, [4]]], { flatting: true }) // KArray [3, 1, 2, 4]

list.get(1)              // 3            (indeks mulai dari 1)
list.get(-1)             // 4
list.get(1, 2)           // KArray [3, 1]
list.position(2)         // 3            (indexOf mulai dari 1, 0 kalau tidak ada)
list.cut(2, 3)           // KArray [1, 2] (awal dan akhir mulai dari 1)
list.slice(2, 3)         // KArray [2]    (slice bawaan, indeks mulai dari 0)
list.sort(Descending)    // KArray [4, 3, 2, 1]
list.sum()               // 10
list.minMax()            // [1, 4]

initKArray(['a', 'b', 'c']).readableJoin()                // 'a, b, dan c'
initKArray(['a', 'b', 'c']).readableJoin({ and: 'atau' }) // 'a, b, atau c'
initKArray([1, 1, 2, null]).unique()                      // KArray [1, 2]
initKArray([1, 2, 3, 4]).change(n => n % 2 === 0)         // in place: [2, 4]
initKArray([1, 2, 3, 4]).delete(2, [4])                   // in place: [1, 3]
initKArray([1]).flatPush([2, [3]], 4)                     // in place: [1, 2, 3, 4]
initKArray([1]).add(2, 3)                                 // KArray baru: [1, 2, 3]
initKArray(['0.1', '0.2']).sum()                          // 0.3

const numbers = initKArray([1, 2, 3, 4, 5])
numbers.cutAfter(2)        // KArray [3, 4, 5]
numbers.cutBefore(4)       // KArray [1, 2, 3]
numbers.cutBetween(1, 5)   // KArray [2, 3, 4]

// Array 2D, misalnya isi sebuah sheet
const rows = initKArray([[1, 'a'], [2, 'b']])
rows.extract(1)    // KArray [1, 2]   (kolom pertama)
rows.toParam()     // [[1, 2], ['a', 'b']] (transpose)
rows.toObject()    // KObject { 1: 'a', 2: 'b' }

initKArray(['x', 'a', 'a', 'y', 'a']).search('a') // [[1, 2], [4, 4]] (rentang, indeks mulai dari 0)
```

Method atau fungsi yang punya opsi membacanya dari object yang dikirim sebagai argumen **terakhir** (`get(1, 2, { defaultIndex: true })`). Object biasa di posisi terakhir selalu dianggap opsi.

### Membuat: `initKArray(array = [], options = {})`

| Input | Hasil |
|---|---|
| Array, `Set`, `Map`, atau iterable lain | `KArray` berisi item-itemnya (salinan satu tingkat) |
| String | Dipecah dengan `', '` (koma **dan** spasi): `initKArray('a, b,c')` → `['a', 'b,c']`. Dengan `notSplitString: true` string jadi satu item |
| `undefined` / tanpa argumen | `KArray` kosong |
| Nilai lain (`5`, `null`, object) | `KArray` berisi satu item itu: `initKArray(5)` → `[5]`, `initKArray(null)` → `[null]` |

| Opsi | Default | Efek |
|---|---|---|
| `flatting` | `false` | Meratakan semua tingkat (`lazyFlat()`): `[1, [2, [3]]]` → `[1, 2, 3]` |
| `deleteNull` | `false` | Menghapus item falsy (`0`, `''`, `false`, `null`, `undefined`, `NaN`) dengan `deleteNull()` |
| `unique` | `false` | Meratakan, menghapus item falsy, lalu data ganda (`unique()`) |
| `notSplitString` | `false` | String tetap jadi satu item: `initKArray('a, b', { notSplitString: true })` → `['a, b']` |
| `withLog` | `false` | Disimpan di array (`array.withLog`): `search()` mencetak input-nya dan `cut()` mencetak pengecekan `start` / `end` |

Urutan opsinya: `flatting`, `deleteNull`, `unique`. `KArray.init(array, options)` adalah fungsi yang sama.

### Membaca item

| Method | Hasil |
|---|---|
| `get(...at)` | Item di indeks yang **mulai dari 1**; indeks negatif dihitung dari belakang (`-1` = item terakhir). `0` dan indeks yang melewati panjang array menghasilkan `undefined`. Beberapa indeks, atau array indeks, menghasilkan `KArray` berisi item-item itu sesuai urutan: `get(1, [3], -1)`. Opsi `defaultIndex` (default `false`): `true` membuat indeks positif mulai dari 0 (`get(1, { defaultIndex: true })` = item ke-2), tapi `0` tetap `undefined` |
| `position(value)` | Indeks (mulai dari 1) item pertama yang `===` nilai itu, `0` kalau tidak ada |
| `findIndexInOrder(valueOrFunction, order = 1)` | Indeks (**mulai dari 0**) item ke-`order` yang `===` nilai itu, atau yang membuat callback `(value, index, array)` mengembalikan nilai truthy; `undefined` kalau kecocokannya kurang: `initKArray(['a', 'b', 'a']).findIndexInOrder('a', 2)` → `2` |
| `where(key, operator, value)` | `where` Laravel: `KArray` berisi **semua** item yang cocok (perubahan yang merusak kompatibilitas dari versi lama yang mengembalikan item pertama: pakai `firstWhere(key, value)` untuk itu). Lihat "Method Collection" di bawah |
| `search(values, { plus = 0 })` | Rentang item **berurutan** yang cocok, sebagai pasangan `[awal, akhir]` (mulai dari 0): `initKArray(['x', 'a', 'a', 'y', 'a']).search('a')` → `[[1, 2], [4, 4]]`. `values` berupa satu nilai, array nilai (item cocok kalau sama dengan salah satunya), atau callback `(item) => boolean`. Item string di-trim dulu sebelum dibandingkan. Opsi `plus` (default `0`) ditambahkan ke setiap indeks, misalnya untuk mengubahnya jadi nomor baris. Tidak ada yang cocok → `[]`. Dengan `withLog`, nama fungsi, nilai yang dicari, isi array, dan `plus` dicetak dulu |

### Memotong: `cut()` dan `slice()`

`slice()` adalah `Array.prototype.slice()` **bawaan** dengan indeks mulai dari 0 (hasilnya `KArray`). `cut()` adalah versi yang mulai dari 1, dihitung seperti baris di spreadsheet:

| Method | Hasil |
|---|---|
| `cut(start, end = null)` | `KArray` baru dari item ke-`start` sampai item ke-`end`, **keduanya ikut** dan mulai dari 1: `initKArray([1, 2, 3, 4]).cut(2, 3)` → `[2, 3]`. `start` / `end` negatif dihitung dari belakang seperti `slice()`: `cut(-2)` → dua item terakhir, `cut(2, -1)` → dari item ke-2 sampai item sebelum yang terakhir. Tanpa `end` (atau `null`), sampai item terakhir. Error `Start / end tidak boleh 0` (`Start / end must not be 0` dalam bahasa Inggris) kalau `start` atau `end` bernilai `0`. Array tidak berubah |
| `cutAfter(value)` | `KArray` baru berisi item setelah `value` pertama. Nilai yang tidak ada menghasilkan seluruh array (salinan); item terakhir menghasilkan `KArray` kosong |
| `cutBefore(value)` | `KArray` baru berisi item sebelum `value` pertama. Nilai yang tidak ada menghasilkan semua item kecuali yang terakhir; item pertama menghasilkan error (jadi `cut(1, 0)`) |
| `cutBetween(fromAfter, untilBefore)` | `cutAfter(fromAfter).cutBefore(untilBefore)`: item di antara dua nilai itu, keduanya tidak ikut: `initKArray([1, 2, 3, 4, 5]).cutBetween(1, 5)` → `[2, 3, 4]` |

### Menggabungkan dan mengubah bentuk

| Method | Hasil |
|---|---|
| `readableJoin({ and, separator = ', ' })` | Daftar yang enak dibaca. Tanpa item → `''`; satu item → item itu sebagai string; dua item → `'a dan b'` (tanpa separator); lebih → `'a, b, dan c'` (separator juga ada sebelum kata penghubung). Opsi: `and`, kata penghubung (default `'dan'`, `'and'` dengan [`setLanguage('en')`](#bahasa)); `separator`, pemisah antar-item: `readableJoin({ separator: '; ', and: 'atau' })` → `'1; 2; atau 3'` |
| `castToString()` | `KArray` baru dengan setiap item jadi string: string tetap, item lain diubah dengan `.toString()` (`true` → `'true'`, object → `'[object Object]'`). Item `null` / `undefined` menghasilkan error |
| `toObject()` | `KObject` baru. Kalau semua item berupa array, item dianggap entry `[key, value]` (`Object.fromEntries`); kalau tidak, setiap item adalah object dan digabung dari yang pertama sampai terakhir (key yang belakangan menang): `[{ a: 1 }, { a: 3 }]` → `{ a: 3 }` |
| `mapToObject(callback)` | `map(callback)` lalu `toObject()`, jadi callback mengembalikan entry `[key, value]` (atau object untuk digabung): `initKArray(['a', 'b']).mapToObject((v, i) => [v, i])` → `{ a: 0, b: 1 }` |
| `toParam()` | Baris dan kolom ditukar (transpose), sebagai `KArray` baru berisi `KArray`. Jumlah kolom diambil dari baris pertama; sel yang tidak ada bernilai `undefined` |
| `wrap(dimension = 1)` | `KArray` baru: seluruh array dibungkus `dimension` kali: `initKArray([1, 2]).wrap()` → `[[1, 2]]` (satu baris untuk `setValues()`) |
| `wrapInside(dimension = 1)` | `KArray` baru: setiap item dibungkus `dimension` kali: `initKArray([1, 2]).wrapInside()` → `[[1], [2]]` (satu kolom untuk `setValues()`) |
| `extract(...at)` | Kolom dari array 2D (array berisi baris). `at` berisi satu atau beberapa indeks kolom, atau array indeks, **mulai dari 1** secara default; indeks negatif dihitung dari ujung baris. Satu kolom menghasilkan `KArray` berisi selnya (satu per baris); beberapa kolom menghasilkan `KArray` berisi kolom-kolom itu sesuai urutan: `extract(1, 3)` → `[[sel kolom 1], [sel kolom 3]]`. Sel di luar panjang baris bernilai `undefined`; setiap baris harus berupa array. Opsi: `isZeroBasedIndex` (default `false`; `true` menghitung kolom dari `0`, jadi `extract(0, { isZeroBasedIndex: true })` = kolom pertama); `useWrap` (default `0`; berupa angka tingkat, setiap sel dibungkus array sebanyak itu: `extract(1, { useWrap: 1 })` → `[[1], [2]]`, kolom yang siap untuk `setValues()`) |

### Map, filter, dan menambah item

`map()`, `flatMap()`, `filter()`, dan `push()` adalah method **bawaan** (sejak `0.2.0`); `map()`, `flatMap()`, dan `filter()` mengembalikan `KArray` baru.

| Method | Hasil |
|---|---|
| `map(callback)` | `map()` bawaan, mengembalikan `KArray` baru |
| `flatMap(callback)` | `flatMap()` bawaan, mengembalikan `KArray` baru: callback `(value, index, array)` mengembalikan satu item atau array berisi item, dan array yang dikembalikan diratakan **satu level** ke hasilnya (array di dalamnya tetap array): `initKArray([1, 2]).flatMap(v => [v, [v * 10]])` → `[1, [10], 2, [20]]`. Array asal tidak berubah |
| `mapCast(callback)` | `map()`, tapi item yang berupa array biasa dikirim ke callback sebagai `KArray`, jadi callback bisa memakai method `KArray` padanya |
| `filter(predicate?)` | `filter()` bawaan: `KArray` **baru** berisi item yang lolos; array tidak berubah. **Tanpa `predicate` item falsy dibuang** (`filter()` Laravel) |
| `change(predicate)` | `filter()` versi **in place**: item yang tidak membuat callback `(value, index, array)` mengembalikan nilai truthy dihapus dari array ini, lalu array itu sendiri dikembalikan (bisa di-chain) |
| `push(...values)` | `push()` bawaan, in place: setiap argumen jadi satu item apa adanya (array tetap jadi satu item bersarang), dan mengembalikan **panjang baru** |
| `flatPush(...values)` | Juga in place, tapi beda dengan `push()` dalam tiga hal: (1) argumen **diratakan** sampai semua tingkat dulu, jadi `flatPush([2, [3, [4]]], 5)` menambah `2, 3, 4, 5`; (2) item ditambahkan per batch sebanyak `batchSize` (`50000`), jadi list yang sangat besar tidak kena batas jumlah argumen `push(...list)`; (3) mengembalikan **array itu sendiri**, jadi bisa di-chain. Opsi `many` (default `false`): dengan `true`, setiap argumen adalah list yang ditambahkan **satu tingkat saja** (array bersarang di dalamnya tetap array): `initKArray([1]).flatPush([2, [3]], 4, { many: true })` → `[1, 2, [3], 4]`; argumen yang bukan iterable ditambahkan sebagai satu item, string sebagai satu item, dan argumen falsy (`0`, `''`, `null`) dilewati |
| `add(...values)` | `push()` pada **salinan**: mengembalikan `KArray` baru dengan nilai yang ditambahkan (tidak diratakan); array ini tidak berubah |
| `addAfter(at, ...values)` | Menyisipkan nilai secara in place di indeks `at` (mulai dari 0), yaitu setelah item ke-`at`: `initKArray([1, 4]).addAfter(1, 2, 3)` → `[1, 2, 3, 4]`; `addAfter(0, x)` menyisipkan di awal. Nilai diratakan sampai semua tingkat dan disisipkan per batch. Mengembalikan array itu sendiri |
| `clone()` | Salinan dangkal sebagai `KArray` baru (item-nya sendiri tidak disalin, dan `withLog` tidak ikut) |

### Menghapus item (in place)

Semua method di sini mengubah array itu sendiri dan mengembalikannya.

| Method | Hasil |
|---|---|
| `delete(...values)` | Menghapus item yang `===` salah satu nilai; nilai juga boleh dikirim dalam array (diratakan): `delete(2, [4])`. Item yang berupa array selalu dibiarkan apa adanya (isinya tidak diubah) |
| `deleteNull()` | Menghapus item falsy: `0`, `''`, `false`, `null`, `undefined`, `NaN` |
| `unique()` | Meratakan semua tingkat, menghapus item falsy, lalu menyisakan hanya yang pertama dari setiap data ganda (`===`, jadi `2` dan `'2'` dua-duanya tetap ada) Dengan nama field atau callback: lihat "Method Collection" di bawah. |
| `lazyFlat()` | Meratakan semua tingkat; tidak terjadi apa-apa kalau tidak ada item yang berupa array |
| `except(key, value)` | Menghapus item (object) yang `item[key] === value` |

### Urutan dan angka

| Method | Hasil |
|---|---|
| `sort(orderBy = Ascending)` | Sort bawaan yang in place, mengembalikan array itu. `orderBy`: `Ascending`, `Descending`, atau fungsi pembanding `(a, b) => number`. Tanpa fungsi pembanding, dua angka dibandingkan nilainya, selain itu dibandingkan sebagai string dengan `localeCompare()` (`['10', '9']` tetap dengan urutan itu). `Descending` membalik urutan, juga untuk fungsi pembanding |
| `sum()` | Totalnya. Kalau **semua** item berupa string (string angka), dijumlahkan sebagai bilangan bulat supaya tidak ada error floating point (`['0.1', '0.2']` → `0.3`); kalau tidak, setiap item diubah dengan `Number()` (`[1, '0.1', '0.2']` → `1.3`). Item yang bukan angka menghasilkan `NaN`, array kosong `0` Dengan nama field / callback dan opsi `needPrecision`: lihat "Method Collection" di bawah. |
| `subtract({ positive = true })` | Meratakan array **in place**, lalu mengembalikan item pertama dikurangi semua item lain (string diubah dengan `Number()`). Opsi `positive` (default `true`): hasilnya lewat `Math.abs()`; `false` mempertahankan tanda minus. Array kosong menghasilkan `0` |
| `max()` / `min()` / `minMax()` | `Math.max()` / `Math.min()` dari item-nya / `[min, max]`. String angka diubah jadi angka; array kosong menghasilkan `-Infinity` / `Infinity` `max(field)` / `min(field)` dengan nama field atau callback: lihat "Method Collection" di bawah. |
| `isTypeOf(type, { logic = And })` | Apakah semua item (`And`) atau minimal satu item (`Or`) punya `typeof` `type`. Untuk `'string'`, object `String` dan `KString` juga dihitung. Array kosong menghasilkan `true` dengan `And` |

### Method Collection (Laravel)

Baru di rilis setelah `0.7.0`: `KArray` juga punya method [Laravel Collection](https://laravel.com/docs/collections) yang cocok untuk list. Method itu tidak menggantikan method `Array` bawaan maupun method j-kompact di atas, kecuali yang tercantum di "Perilaku yang berubah". Method Laravel yang namanya sudah terpakai tidak ditambahkan dengan nama lain. **Callback menerima `(value, index)`.** Method yang menghasilkan "collection" mengembalikan `KArray` baru (array tidak berubah) kecuali tertulis "in place". Argumen bernama `retriever` berupa **nama field** (path bertitik seperti `'user.name'`, dibaca dari setiap item) atau **callback** `(value, index) => any`.

#### Perilaku yang berubah

| Method | Hasil |
|---|---|
| `where(key)` / `where(key, value)` / `where(key, operator, value)` | **`where` Laravel, perubahan yang merusak kompatibilitas** (`where(key, value)` lama hanya mengembalikan yang pertama cocok: pakai `firstWhere`). `KArray` baru berisi **semua** item yang `item[key]` (path bertitik) cocok. `key`: field-nya. Satu argumen: field harus truthy. Dua argumen: field harus `==` `value` (sama longgar). Tiga argumen: `operator` salah satu dari `=`, `==`, `===`, `!=`, `<>`, `!==`, `<`, `>`, `<=`, `>=` (selain itu error), dibandingkan dengan `value`. Jumlah argumen menentukan bentuknya, jadi `where('x', undefined)` membandingkan dengan `undefined` |
| `filter(predicate?)` | `filter()` bawaan kalau `predicate` `(value, index, array)` diberikan. **Tanpa itu item falsy dibuang** (`0`, `''`, `false`, `null`, `undefined`, `NaN`), seperti Laravel |
| `toSorted(compareFn?)` | Seperti yang bawaan, tapi mengembalikan **`KArray`** (yang bawaan selalu membuat `Array` biasa). Array di-clone lalu clone-nya di-`sort()`: tanpa `compareFn` angka diurutkan sebagai angka (`[3, 1, 10, 2]` → `[1, 2, 3, 10]`, beda dari urutan teks bawaan), nilai lain sebagai teks. `compareFn`: `(a, b) => number` |
| `toReversed()` / `with(index, value)` / `toSpliced(start, deleteCount?, ...items)` | Persis method bawaan, tetapi mengembalikan **`KArray`**, bukan `Array` biasa. `index`, `value`, `start`, `deleteCount`, `items` adalah argumen bawaannya |
| `unique(retriever?)` | Tanpa argumen: tidak berubah (lihat di atas). Dengan `retriever`, hasilnya `KArray` **baru** (array aslinya tidak berubah): item **pertama** untuk setiap nilai field / hasil callback dipertahankan (dibandingkan dengan `===`). Array tidak diratakan dan item falsy tidak dibuang |
| `sum(retriever?, options?)` | Tanpa argumen: tidak berubah. `retriever`: menjumlahkan nilai field / hasil callback, bukan item-nya (`null` dan `undefined` dihitung `0`). `options.needPrecision` (default `false`): `true` menjumlah dengan [big.js](https://github.com/MikeMcl/big.js) dan mengembalikan **string** desimal yang tepat (`initKArray([0.1, 0.2]).sum(undefined, { needPrecision: true })` → `'0.3'`; array kosong menghasilkan `'0'`); `false` mengembalikan `number`. Kalau `needPrecision` `true`, TypeScript mengetik hasilnya `string`. Satu objek saja dibaca sebagai `options`: `sum({ needPrecision: true })` |
| `max(retriever?)` / `min(retriever?)` | Tanpa argumen: tidak berubah. Dengan `retriever`: nilai field atau hasil callback terbesar / terkecil, mengabaikan `null` dan `undefined` (dibandingkan dengan `<` dan `>`, jadi string juga bisa); `null` kalau tidak ada |

#### Nama baru (tidak sama dengan nama di Laravel)

| Method | Hasil |
|---|---|
| `indexes()` | `keys()` Laravel: `KArray` indeks `[0, 1, ...]` (`keys()` tetap iterator bawaan) |
| `popMany(count)` | Menghapus `count` item dari **belakang** secara in place dan mengembalikannya sebagai `KArray`, item terakhir lebih dulu (`pop($count)` Laravel). `count`: jumlahnya; kalau array lebih pendek, yang ada saja yang diambil. `pop()` tetap bawaan |
| `shiftMany(count)` | Menghapus `count` item dari **depan** secara in place dan mengembalikannya sebagai `KArray` (`shift($count)` Laravel). `shift()` tetap bawaan |
| `joinWith(glue, finalGlue = '')` | `join()` Laravel: item digabung dengan `glue`; kalau `finalGlue` diberikan, ia dipasang sebelum item terakhir (`['a', 'b', 'c']` → `joinWith(', ', ' dan ')` → `'a, b dan c'`, dan dua item menghasilkan `'a dan b'`). `join()` tetap bawaan |
| `everyWhere(...args)` | `every($key, $operator, $value)` Laravel: apakah **setiap** item cocok. Argumen seperti `where` (`(key)`, `(key, value)`, `(key, operator, value)`) atau callback `(value, index) => boolean`. `every()` tetap bawaan |
| `take(count)` | `count` item pertama; `count` negatif menghasilkan `\|count\|` item terakhir |
| `take(offset, length?)` | `slice()` Laravel: `length` item mulai dari `offset`. `offset` negatif dihitung dari belakang. `length` dikosongkan atau `null`: sampai akhir; `length` negatif berhenti sejumlah itu sebelum akhir. Jumlah argumen menentukan bentuk yang dipakai |

#### Membaca dan memeriksa

| Method | Hasil |
|---|---|
| `all()` | Salinan array biasa |
| `count()` / `isEmpty()` / `isNotEmpty()` | Panjangnya / apakah 0 / apakah lebih dari 0 |
| `first(callback?, defaultValue?)` / `last(callback?, defaultValue?)` | Item pertama / terakhir, atau dari item yang `callback(value, index)`-nya truthy. `defaultValue` dikembalikan kalau tidak ada (dipanggil dulu kalau berupa fungsi) |
| `firstOrFail(...args)` | Item pertama yang cocok (`args` seperti `where`, atau callback); error `Item tidak ditemukan` / `Item not found` kalau tidak ada |
| `sole(...args)` | Satu-satunya item yang cocok (`args` sama); error kalau tidak ada atau lebih dari satu |
| `firstWhere(...args)` | Item pertama yang cocok (`args` seperti `where`), atau `undefined`. Ini `where` yang lama |
| `contains(...args)` | `contains(value)` (ada item `==` value), `contains(callback)`, `contains(key, value)` atau `contains(key, operator, value)` |
| `containsStrict(...args)` | Seperti `contains`, tapi nilai dibandingkan dengan `===` (juga di `containsStrict(key, value)`) |
| `doesntContain(...args)` | Kebalikan `contains` |
| `containsOneItem(callback?)` / `containsManyItems(callback?)` | Apakah ada tepat satu / lebih dari satu item (yang lolos `callback`) |
| `hasSole(...args)` / `hasMany(...args)` | Apakah tepat satu / lebih dari satu item cocok (`args` seperti `where`, atau callback) |
| `whereStrict(key, value)` | Item yang field-nya `===` `value` |
| `whereIn(key, values, strict = false)` / `whereNotIn(key, values, strict = false)` | Item yang field-nya (tidak) ada di `values` (iterable apa pun); `strict` membandingkan dengan `===`, kalau tidak `==` |
| `whereInStrict(key, values)` / `whereNotInStrict(key, values)` | Sama dengan `strict = true` |
| `whereBetween(key, [min, max])` / `whereNotBetween(key, [min, max])` | Item yang field-nya (tidak) di antara `min` dan `max`, keduanya termasuk |
| `whereNull(key?)` / `whereNotNull(key?)` | Item yang field-nya (bukan) `null` / `undefined`; tanpa `key` item-nya sendiri yang diuji |
| `whereInstanceOf(class)` | Item yang `instanceof` class itu, atau salah satu class kalau diberi array |

#### Statistik, pengelompokan, dan pengurutan

| Method | Hasil |
|---|---|
| `avg(retriever?)` / `average(retriever?)` | Rata-rata nilai (item-nya, atau hasil field / callback); `null` dan `undefined` diabaikan; `null` kalau tidak ada nilai |
| `median(retriever?)` | Median (rata-rata dua nilai tengah kalau jumlahnya genap); `null` kalau tidak ada nilai |
| `mode(retriever?)` | `KArray` nilai yang paling sering muncul; `null` kalau tidak ada nilai |
| `percentage(callback, precision = 2)` | Persentase (0-100) item yang `callback(value, index)`-nya truthy, dibulatkan ke `precision` desimal; `null` untuk array kosong |
| `groupBy(retriever, options?)` | `KObject` berisi `KArray`: item dikelompokkan menurut field / hasil callback. Key boolean menjadi `'1'` / `'0'`, `null` menjadi `''`. `options.preserveKeys` (default `false`): kalau `true`, setiap kelompok berupa `KObject` dengan key index asli item (`'0'`, `'2'`, ...), bukan `KArray` |
| `keyBy(retriever)` | `KObject` item dengan key field / hasil callback (item terakhir menang) |
| `pluck(field, keyField?)` | `KArray` berisi `field` (path bertitik) setiap item; dengan `keyField`, `KObject` nilai-nilai itu dengan key `keyField` |
| `countBy(retriever?)` | `KObject` jumlah kemunculan setiap nilai (item-nya, atau hasil field / callback) |
| `sortBy(retriever, descending = false)` | `KArray` baru yang diurutkan menurut field / hasil callback (stabil; `null` paling depan; dibandingkan dengan `<` / `>`). `retriever` juga boleh array field atau pasangan `[field, 'asc' atau 'desc']` (urut menurut yang pertama, lalu berikutnya); `descending` tidak dipakai di sini. `descending`: `true` membalik untuk satu `retriever` |
| `sortByDesc(retriever)` | `sortBy(retriever, true)` |
| `sortDesc()` | `KArray` baru yang diurutkan dari terbesar ke terkecil |
| `partition(...args)` | `KArray` berisi dua `KArray`: item yang cocok (`args` seperti `where`, atau callback) dan sisanya |
| `duplicates(retriever?)` | `KArray` setiap kemunculan tambahan dari nilai yang sudah pernah muncul (item, atau hasil field / callback; `===`). (Laravel mempertahankan key-nya: di sini hasilnya list) |
| `mapWithKeys(callback)` | `KObject` dari hasil `callback(value, index)`: pasangan `[key, value]`, atau objek yang digabungkan |
| `mapToGroups(callback)` | `callback(value, index)` mengembalikan `[key, value]`; hasilnya `KObject` berisi `KArray` nilai per key |
| `mapToDictionary(callback)` | Seperti `mapToGroups`, tapi grupnya array biasa |
| `implode(fieldOrGlue, glue = '')` | Kalau item pertama array atau objek: menggabungkan hasil field / callback dengan `glue`. Kalau bukan, `fieldOrGlue` adalah perekatnya dan item digabung |
| `combine(values)` | `KObject` yang memakai item sebagai key dan `values` (iterable apa pun) sebagai nilai |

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
| `before(valueOrCallback, strict = false)` / `after(valueOrCallback, strict = false)` | Item sebelum / sesudah yang pertama sama dengan nilai (`==`, atau `===` kalau `strict`) atau lolos callback; `undefined` kalau tidak ada |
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
| `KArray.from(...)` / `KArray.init(array, options)` | `Array.from()` yang menghasilkan `KArray` / sama dengan `initKArray()` |

Meng-import package ini juga menambah tiga method ke **semua** array (`Array.prototype`):

| Method | Hasil |
|---|---|
| `asKArray()` | `initKArray(array)`: salinan berupa `KArray` |
| `lazyFlat()` | Array **baru** yang diratakan sampai semua tingkat, atau array yang sama kalau tidak ada yang bersarang. Beda dengan `KArray.lazyFlat()`, array-nya tidak berubah |
| `delete(...values)` | Array **baru** tanpa nilai-nilai itu (diratakan); item yang berupa array tetap ada. Beda dengan `KArray.delete()`, array-nya tidak berubah |

Di kode TypeScript, lebih baik pakai `initKArray(array)` yang tipenya lengkap.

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

`initKObject()` membuat `KObject`. Object biasanya ada di `object`, dan setiap key juga jadi properti:

```ts
import { initKObject, toJSObject, parse, isObject, isEmpty } from '@jund-fauz/j-kompact'

const user = initKObject({ name: 'Jundi', city: 'Bandung' })

user.name                       // 'Jundi'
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

Key hanya jadi properti (`user.name`) kalau `KObject` belum punya member dengan nama itu: key seperti `keys`, `map`, `get`, `set`, `object`, atau `filter` hanya ada di `object` (`user.object.keys`). Sejak method Collection di bawah, nama seperti `count`, `first`, `max`, `only`, `has`, `merge` dan `take` juga member.

| Method | Hasil |
|---|---|
| `get(...keys)` | Nilai satu key, atau `KArray` berisi nilai beberapa key (juga boleh dalam array), sesuai urutan. Key yang tidak ada menghasilkan `undefined`. Opsi `isDeleteNull` (default `false`): dengan beberapa key, `true` menghapus nilai falsy dari hasilnya. Nilai dibaca dari propertinya, jadi untuk key yang namanya sama dengan member (lihat di atas) baca `object[key]` |
| `keyOf(...values)` | Key yang punya nilai itu, sebagai `KString`, atau `undefined` kalau tidak ada. Beberapa nilai (juga boleh dalam array) menghasilkan `KArray` berisi key. Nilai dibandingkan sebagai nama properti (string), dan kalau beberapa key punya nilai yang sama, yang **terakhir** yang dikembalikan |
| `set(keys, values = null)` | Mengisi nilai di `object` dan sebagai properti, lalu mengembalikan `KObject`. `keys` bisa berupa object atau `KObject` (`set({ b: 2 })`: setiap entry diisi), satu key dengan nilainya (`set('a', 1)`), atau list key dengan list nilai dengan urutan yang sama (`set(['a', 'b'], [1, 2])`). Key dan nilai lewat [`initKArray()`](#karray), jadi string key dipecah dengan `', '` (`set('a, b', [1, 2])` mengisi dua key) dan nilai array untuk satu key hanya diambil item **pertamanya** (`set('tags', ['x', 'y'])` mengisi `'x'`; tulis `set({ tags: ['x', 'y'] })`). Properti tetap ditulis meskipun menimpa member seperti `map` |
| `delete(...keys)` | Menghapus key (juga boleh dalam array) dari `object` dan propertinya, lalu mengembalikan `KObject` |
| `_init(otherObject)` | Menggabungkan object lain (biasa atau `KObject`) ke object ini: `object` jadi `{ ...object, ...otherObject }` (object lain menang, key yang sudah ada ditimpa). Setiap key juga jadi properti dengan nilai terbarunya (`user.age`), kecuali key yang namanya sama dengan member `KObject` (`map`, `object`, `keys`, ...); key seperti itu tetap bisa dibaca lewat `user.object[key]`. Tidak mengembalikan apa pun. Dipakai oleh constructor |
| `add(otherObject)` / `add(key, value)` | Menambah key **baru**: dari object, `KObject`, atau satu key beserta nilainya. Error (dan tidak menambah apa pun) kalau salah satu key sudah ada di object: pakai `set` untuk mengubah nilai. Key-nya jadi properti seperti `_init`. Mengembalikan `KObject`-nya, jadi bisa di-chain |
| `keys` / `values` / `entries` | `Object.keys()` / `Object.values()` / `Object.entries()` dari `object` sebagai `KArray`, dibaca sebagai properti (`user.keys`) atau dipanggil (`user.keys()`). Hasilnya di-cache: setelah mengubah `object` langsung (bukan lewat `set` / `delete` / `_init` / `add`), panggil `reset()`. Bentuk properti adalah pembungkus yang bisa dipanggil: `instanceof KArray` tetap `true`, tapi bandingkan `user.keys()` (array asli) di pengecekan kesamaan mendalam |
| `forEach((key, value) => …)` | Memanggil callback untuk setiap entry, sesuai urutan `Object.entries()` |
| `map((key, value) => [newKey, newValue])` | `KObject` **baru** dari entry `[key, value]` yang dikembalikan callback (key yang dikembalikan dua kali memakai nilai terakhir) |
| `mapToArray((key, value) => …)` | `KArray` berisi apa pun yang dikembalikan callback, satu item per entry |
| `filter((key, value) => …)` | `KObject` baru berisi entry yang membuat callback mengembalikan nilai truthy |
| `reverse()` | `KObject` baru dengan key dan nilai ditukar: `{ a: 1 }` → `{ 1: 'a' }`. Nilai jadi key berupa string; kalau dua key punya nilai yang sama, yang terakhir menang |
| `convertValueAs(type)` | `KObject` baru dengan setiap nilai diubah: `kArray` → `initKArray(value)` (string dipecah dengan `', '`), `kObject` → `initKObject(value)`. `type` lain mencetak log `Tipe tidak valid: …` (`Invalid type: …`) dan mengembalikan `KObject` ini tanpa perubahan |
| `reset()` | Mengosongkan cache `keys`, `values`, dan `entries`, lalu mengembalikan `KObject` |
| `toJSON()` | **Salinan** `object` (mengubahnya tidak mengubah `KObject`). `JSON.stringify` memanggilnya, jadi `JSON.stringify(user)` menghasilkan `'{"name":"Jundi","city":"Bandung"}'`, tanpa field `KObject` (`entriesVersion`, dst.). `KObject` di dalam object atau array lain ditulis dengan cara yang sama |
| `KObject.fromEntries(entries)` | `KObject` dari entry `[key, value]` |
| `KObject.assign(objects)` | `KObject` dari **`KArray`** berisi object yang digabung dari pertama sampai terakhir (array biasa menghasilkan error) |

### Method Collection (Laravel)

Baru di rilis setelah `0.7.0`: `KObject` punya method [Laravel Collection](https://laravel.com/docs/collections) yang cocok untuk data asosiatif. **Callback menerima `(key, value)`.** Method yang bekerja pada "item" bekerja pada **value**; yang menghasilkan objek mengembalikan **`KObject` baru** (objek tidak berubah) kecuali tertulis "in place". `retriever` adalah **nama field** (path bertitik seperti `'user.name'`, dibaca dari setiap value) atau **callback** `(key, value) => any`. Method Laravel yang namanya sudah terpakai di sini (`get`, `map`, `filter`, `reverse`, `keys`, `values`, `add`, `delete`) tidak ditambahkan lagi dengan nama lain (`get` dengan default adalah `default()` di bawah). `KObject` tidak punya `where` ([0011](notes/decisions/0011-method-collection-laravel.md)).

> Sebuah key menjadi properti (`user.count`) hanya kalau `KObject` tidak punya member dengan nama itu. Semua method di bawah adalah member, jadi key seperti `count`, `first`, `max`, `only`, `has`, `merge`, `take` hanya ada di `object`. `get('count')` tetap mengembalikan nilai key itu.

| Method | Hasil |
|---|---|
| `default(valueOrCallback)` | **Clone** (aslinya tidak berubah) yang `get()`-nya mengembalikan default untuk key yang nilainya `null`, `undefined`, atau tidak ada (dicek dengan `??`, per key kalau beberapa key diminta, sebelum `isDeleteNull` membuang nilai kosong). Fungsi **dipanggil** untuk setiap key kosong dengan `(key, value)` dan hasilnya dipakai (untuk memakai fungsi itu sendiri sebagai default, berikan `() => fn`). `default()` kedua menimpa yang pertama. Default **tidak** ikut ke hasil `map`, `filter`, `only`, ... dan tidak pernah menjadi key: `initKObject({ a: 1 }).default(0).get('b')` → `0` |
| `all()` | Salinan biasa dari `object` |
| `count()` / `isEmpty()` / `isNotEmpty()` | Jumlah key / apakah tidak ada / apakah ada minimal satu |
| `first(callback?, defaultValue?)` / `last(callback?, defaultValue?)` | Value pertama / terakhir, atau dari entri yang `callback(key, value)`-nya truthy. `defaultValue` dikembalikan kalau tidak ada (dipanggil dulu kalau berupa fungsi) |
| `firstOrFail(...args)` / `sole(...args)` | Value pertama / satu-satunya yang cocok; error kalau tidak ada (`sole`: atau lebih dari satu). `args`: callback `(key, value)`, atau `(field)`, `(field, value)`, `(field, operator, value)` yang diuji pada value-nya (operator seperti di `KArray.where`) |
| `firstWhere(...args)` | Value pertama yang cocok dengan `(field)`, `(field, value)` atau `(field, operator, value)` |
| `contains(...args)` / `containsStrict(...args)` / `doesntContain(...args)` | `contains(value)` (ada value `==` value), `contains(callback)` dengan `(key, value)`, `contains(field, value)`, `contains(field, operator, value)`; `containsStrict` membandingkan dengan `===`; `doesntContain` kebalikannya |
| `each(callback)` | Memanggil `callback(key, value)` untuk setiap entri; mengembalikan `false` menghentikan. Mengembalikan `KObject` |
| `reject(callbackOrValue)` | `KObject` baru tanpa entri yang `callback(key, value)`-nya truthy; value yang bukan fungsi membuang entri yang value-nya `==` value itu |
| `mapWithKeys(callback)` | `KObject` baru dari hasil `callback(key, value)`: pasangan `[key, value]`, atau objek yang digabungkan |
| `sum(retriever?, options?)` | Jumlah value (atau hasil field / callback). `options.needPrecision` (default `false`): `true` menjumlah dengan big.js dan mengembalikan **string** desimal yang tepat; satu `{ needPrecision: true }` saja juga dibaca sebagai `options` |
| `avg(retriever?)` / `average(retriever?)` / `median(retriever?)` / `mode(retriever?)` | Rata-rata / rata-rata / median / value yang paling sering muncul sebagai `KArray`, dari value atau hasil field / callback; `null` dan `undefined` diabaikan; `null` kalau tidak ada |
| `max(retriever?)` / `min(retriever?)` | Value atau hasil terbesar / terkecil, mengabaikan `null` dan `undefined`; `null` kalau tidak ada |
| `percentage(callback, precision = 2)` | Persentase (0-100) entri yang `callback(key, value)`-nya truthy, dibulatkan ke `precision` desimal; `null` kalau kosong |
| `groupBy(retriever, options?)` | `KObject` berisi `KArray` value per field / hasil callback: key aslinya tidak dipertahankan. `options.preserveKeys` (default `false`): kalau `true`, setiap kelompok berupa `KObject` yang tetap memakai key aslinya |
| `keyBy(retriever)` | `KObject` value dengan key field / hasil callback (yang terakhir menang) |
| `pluck(field, keyField?)` | `KArray` berisi `field` (path bertitik) setiap value; dengan `keyField`, `KObject` dengan key `keyField` |
| `countBy(retriever?)` | `KObject` jumlah kemunculan setiap value (atau hasil field / callback) |
| `unique(retriever?)` / `duplicates(retriever?)` | `KObject` baru berisi entri pertama untuk setiap value yang berbeda (atau hasil field / callback, `===`) / berisi entri yang value-nya sudah pernah muncul |
| `sortBy(retriever, descending = false)` / `sortByDesc(retriever)` | `KObject` baru yang diurutkan menurut field / hasil callback dari value-nya (stabil; `null` paling depan). `descending`: `true` membalik. Key yang berbentuk bilangan bulat (`'1'`, `'2'`) selalu di depan menurut urutan angka: begitulah objek JavaScript bekerja |
| `whereStrict(field, value)`, `whereIn(field, values, strict = false)`, `whereInStrict(field, values)`, `whereNotIn(...)`, `whereNotInStrict(...)`, `whereBetween(field, [min, max])`, `whereNotBetween(...)`, `whereNull(field?)`, `whereNotNull(field?)`, `whereInstanceOf(class)` | Sama dengan method `KArray` bernama sama, menguji `field` setiap value, dan mengembalikan `KObject` baru berisi entri yang lolos |
| `everyWhere(...args)` | Apakah setiap value cocok (`args` seperti di `firstOrFail`) |
| `partition(...args)` | `KArray` berisi dua `KObject`: entri yang cocok dan sisanya |
| `chunk(size)` | `KArray` berisi `KObject` masing-masing `size` entri (yang terakhir bisa lebih kecil) |
| `take(count)` / `take(offset, length?)` / `skip(count)` | `KObject` baru berisi `count` entri pertama (negatif: yang terakhir) / `length` entri mulai dari `offset` (`offset` negatif dari belakang, `length` dikosongkan: sampai akhir, `length` negatif: berhenti sejumlah itu sebelum akhir) / tanpa `count` entri pertama |
| `random(count?)` / `shuffle()` | Satu value acak, atau `KObject` berisi `count` entri acak yang berbeda (error kalau kurang) / `KObject` baru dengan urutan acak (key berbentuk bilangan bulat tetap urut angka) |
| `flatMap(callback)` | `callback(key, value)` mengembalikan objek (atau `KObject`); hasilnya digabung jadi satu `KObject` |
| `mapToGroups(callback)` / `mapToDictionary(callback)` | `callback(key, value)` mengembalikan `[key, value]`; `KObject` berisi `KArray` (array biasa untuk `mapToDictionary`) value per key |
| `implode(fieldOrGlue, glue = '')` | Menggabungkan value; kalau value pertama array atau objek, `fieldOrGlue` adalah field (atau callback `(key, value)`) yang digabung dengan `glue` |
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
| `combine(values)` | `KObject` baru yang memakai **value** objek ini sebagai key dan `values` (iterable apa pun) sebagai nilai |
| `sortKeys()` / `sortKeysDesc()` / `sortKeysUsing(callback)` | `KObject` baru dengan key diurutkan naik / turun / menurut `callback(keyA, keyB) => number` (key bilangan bulat selalu di depan menurut urutan angka) |
| `diffKeys(other)` / `intersectByKeys(other)` | Entri yang key-nya tidak ada di / juga ada di `other` |
| `diffAssoc(other)` / `intersectAssoc(other)` | Entri yang tidak ada di / juga ada di `other` dengan key **dan** value yang sama (`===`) |
| `dot()` / `undot()` | `{ a: { b: 1 } }` ↔ `{ 'a.b': 1 }`. `dot()` juga meratakan array (`'a.c.0'`) dan mempertahankan objek / array kosong; `undot()` membuat objek bersarang biasa |
| `collapseWithKeys()` | Satu `KObject` gabungan dari value yang berupa objek (atau `KObject`); value lain dibuang |

| Fungsi | Hasil |
|---|---|
| `initKObject(object = {})` | `KObject` baru dari object biasa (tidak disalin: `object` adalah object yang sama) |
| `isObject(...values)` | `true` kalau semua nilai adalah object biasa (dibuat dengan `{}` / `Object`) atau `KObject`. Array, `null`, `Date`, dan instance class lain menghasilkan `false`. Tanpa nilai menghasilkan `true` |
| `isEmpty(object)` | Apakah object biasa tidak punya key sendiri. `KObject` tidak pernah kosong: pakai `isEmpty(k.object)` |
| `parse(value)` | Object dari string JSON (`JSON.parse`, error kalau JSON-nya tidak valid), dari array yang semua item-nya array (entry `[key, value]`, `Object.fromEntries`), atau dari array berisi object (digabung dari pertama sampai terakhir). Array kosong menghasilkan `{}` |
| `toJSObject(value)` | Melepas pembungkus `KObject`. `KObject` menghasilkan `object`-nya (object yang sama, bukan salinan); array menghasilkan array baru yang setiap item-nya diubah dengan cara yang sama (array bersarang juga; `KArray` tetap `KArray`); nilai lain dikembalikan apa adanya. `KObject` **di dalam** `KObject` tidak diubah |

## KString

`initKString()` membuat `KString`, turunan `String`, jadi method string bawaan tetap bisa dipakai (hasilnya string biasa). `JSON.stringify()` menulis `KString` sebagai string:

```ts
import { initKString, formatNumber, sentence, toString, Or } from '@jund-fauz/j-kompact'

initKString('nama lengkap').toCamelCase()              // 'namaLengkap'
initKString('namaLengkap').normalizeFromCamelCase()    // 'Nama lengkap'
initKString('hELLO').capitalize()                      // 'Hello'
initKString('report.XLSX').endWith('.xlsx', '.csv', { logic: Or, caseInsensitive: true }) // true
initKString('never say never').includes('say', 'xyz', { logic: Or })   // true
initKString('2026-07-01').formatDate('dd MMMM yyyy')   // '01 July 2026'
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
| `formatNumber(digitCount = 2)` | Teks diberi `'0'` di kiri sampai `digitCount` karakter (`padStart`); teks yang lebih panjang tidak berubah: `initKString('7').formatNumber(3)` → `'007'`. Tanda minus dihitung sebagai karakter (`'-5'` dengan 3 → `'0-5'`) |
| `formatDate(format, timezone = 'Asia/Jakarta')` | Membaca teks dengan `new Date(text)` lalu memformatnya seperti [`KDate.format()`](#kdate). Teks yang tidak terbaca menghasilkan `'Invalid Date'` di luar Apps Script dan error di Apps Script |

| Fungsi | Hasil |
|---|---|
| `initKString(value)` | `KString` baru dari `String(value)` |
| `isString(value)` | Apakah nilai berupa string primitif, object `String`, atau `KString` |
| `toString(value)` | `JSON.stringify(value)`, dengan semua aturannya: string diberi tanda kutip (`'x'` → `'"x"'`); angka dan boolean jadi teksnya; `NaN` dan `Infinity` jadi `null`; `Date` jadi string ISO dalam tanda kutip; `KString` jadi string dan `KArray` jadi array; `undefined`, fungsi, dan symbol menghasilkan **`undefined`** (bukan string), jadi `null` di dalam array, dan dilewati di dalam object; `Map` / `Set` menghasilkan `'{}'`; `KObject` menghasilkan `object`-nya (lewat `toJSON()`); `BigInt` atau object melingkar menghasilkan error |
| `formatNumber(number, digitCount = 2)` | `initKString(number).formatNumber(digitCount)`: `formatNumber(7)` → `'07'` |
| `sentence(...words)` | Kata-kata, dan array kata (diratakan sampai semua tingkat), digabung dengan satu spasi: `sentence('a', ['b', ['c']])` → `'a b c'`. String kosong tetap ikut, jadi menghasilkan spasi ganda atau spasi di akhir |

## KDate

`initKDate()` membuat `KDate`, turunan `Date`. Bulannya **mulai dari 1** dan bisa berupa nama:

```ts
import { initKDate, isDate, shortMonths, longMonths } from '@jund-fauz/j-kompact'

const date = initKDate({ year: 2026, month: 'JULI', date: 1 }) // juga 'JUL' atau 7
initKDate(2026, 7, 1)      // 1 Juli 2026
initKDate(2026, 'JUL', 1)  // 1 Juli 2026

date.month       // 7
date.longMonth   // 'JULI'
date.shortMonth  // 'JUL'
date.lastDate    // 31
date.nextMonth() // KDate baru, 1 Agustus 2026

date.setDate(20).setMonth('SEPTEMBER').setHours(8, 30) // bisa di-chain
date.format('dd MMMM yyyy HH:mm')                      // zona waktu default 'Asia/Jakarta'
date.format('yyyy-MM-dd', 'UTC')

initKDate(2026, 10, 1).diffMonthWith(initKDate(2026, 7, 1)) // -3
shortMonths.get(1)           // 'JAN'
longMonths.position('JULI')  // 7
isDate('1 Jul 2026')         // true
```

`initKDate(...value)` menerima:

| Input | Hasil |
|---|---|
| Tanpa argumen | Saat ini |
| `year, month, date?, hours?, …` | Seperti `new Date(...)`, tapi bulannya **mulai dari 1** dan bisa berupa angka, string angka (`'7'`), atau nama bulan (pendek kalau 3 huruf, panjang kalau lebih; huruf besar/kecil bebas; dalam [bahasa apa pun](#bahasa)). Tanggal yang tidak diisi bernilai `1`. Nama yang bukan bulan menghasilkan bulan `0`, yaitu Desember tahun sebelumnya |
| Satu angka | **Timestamp** dalam milidetik, seperti `new Date(number)`: `initKDate(2026)` berada di tahun 1970, bukan tahun 2026 |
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
| `diffMonthWith(another)` | Jumlah bulan **penuh** dari tanggal ini ke `another` (`Date` atau `KDate`), negatif kalau `another` lebih awal; kurang satu bulan kalau tanggal `another` lebih kecil: `initKDate(2026, 1, 31).diffMonthWith(new Date(2026, 2, 28))` → `1` |
| `createDatesUntil(until, type = Monthly)` | Mengubah tanggal **ini** ke tanggal 1 bulannya, lalu mengembalikan `KArray` berisi `KDate` ini sendiri dan `KDate` baru di tanggal 1 setiap bulan berikutnya, sampai bulan `until` (ikut). `until` sebelum bulan ini menghasilkan `KArray` kosong. `Monthly` satu-satunya `type` |

| Fungsi | Hasil |
|---|---|
| `initKDate(...value)` | `KDate` baru (lihat di atas) |
| `isDate(value)` | Untuk `Date`: apakah tanggalnya valid (tahun berapa pun). Untuk string: `false` kalau mirip kode seperti `'INV-12'` (huruf, lalu `-` atau `_`, lalu angka); selain itu, apakah `new Date(value)` valid **dan** tahunnya di antara 1999 dan 2099, **keduanya tidak ikut** (2000 – 2098). Nilai lain menghasilkan `false` |
| `shortMonths` / `longMonths` | `KArray` berisi nama bulan dalam bahasa yang dipakai (lihat [Bahasa](#bahasa)): `'JAN'` … `'DES'` / `'JANUARI'` … `'DESEMBER'` secara default |

## Bahasa

Teks j-kompact (nama bulan, kata penghubung `readableJoin`, pesan error dan log) secara default berbahasa Indonesia. Bahasa yang didukung: `'id'` dan `'en'`.

```ts
import { setLanguage, getLanguage, localize, shortMonths, initKArray } from '@jund-fauz/j-kompact'

setLanguage('en')
shortMonths.get(5)                              // 'MAY'
initKArray(['a', 'b', 'c']).readableJoin()       // 'a, b, and c'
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
- Nama bulan dari semua bahasa tetap terbaca (`initKDate(2026, 'AUG', 1)` juga jalan di bahasa Indonesia). Bahasa yang sedang dipakai dicoba lebih dulu.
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
| `sameWith(value, ...others)` | Apakah `value` sama dengan nilai-nilai lain; nilai lain diratakan kecuali semuanya berupa array. Dua object dianggap sama kalau setiap key milik object **lain** punya nilai yang sama (`===`) di `value`, jadi `sameWith({ a: 1, b: 2 }, { a: 1 })` bernilai `true`. Dua array dianggap sama kalau isinya setelah diurutkan menghasilkan JSON yang sama; kedua array itu **diurutkan in place**. Selain itu dibandingkan dengan `===`. Argumen terakhir dianggap opsi hanya kalau berupa object yang punya `logic` atau `withLog`. Opsi: `logic` (default `And`); `withLog` (default `false`; `true` mencetak nilai dan pembandingnya) |
| `notSameWith(value, ...others)` | Apakah `value` tidak sama dengan nilai lain mana pun (array diratakan), dengan `===` |
| `between(start, value, until, compare = '<')` | Apakah `value` ada di antara `start` dan `until`. `compare`: `'<'` (kedua ujung tidak ikut), `'<='` (keduanya ikut), `'<=<'` (`start` ikut), `'<<='` (`until` ikut). `null` / `undefined` dianggap `0`. Dengan array nilai dan array compare, nilai ke-n dicek dengan compare ke-n. Dengan array nilai dan **satu** compare, hanya nilai **pertama** yang dicek |
| `lowerThan(value, ...others)` | Apakah `value` lebih kecil (`<`) dari semua nilai lain (`And`) atau dari salah satunya (`Or`); array diratakan. Opsi `logic` |
| `isTypeOf(type, ...values)` | Apakah semua nilai (`And`) atau salah satunya (`Or`) punya `typeof` `type`; array diratakan. Untuk `'string'`, object `String` dan `KString` juga dihitung. Opsi `logic` |
| `containOneOf(value, ...others)` | Kalau `value` dan semua nilai lain berupa string: apakah `value` (setelah di-trim) **mengandung** salah satu nilai lain, tanpa membedakan huruf besar/kecil kecuali opsi `caseSensitive` bernilai `true` (default `false`). Kalau ada yang bukan string: apakah salah satu nilai lain `===` `value` (`containOneOf(1, '1')` bernilai `false`, `containOneOf('abc', 'b', 1)` bernilai `false`). Kalau `value` berupa array: apakah salah satu item-nya mengandung salah satu nilai lain (aturan yang sama). Nilai lain diratakan |
| `isTruthy(...values)` / `isFalsy(...values)` | Apakah semua nilai (`And`) atau salah satunya (`Or`) truthy / falsy; array diratakan. Opsi `logic`. Tanpa nilai menghasilkan `true` |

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
| `roundup(number)` / `rounddown(number)` | `Math.ceil()` / `Math.floor()` (`roundup(-1.5)` → `-1`) |
| `sum(...values)` | Total semua nilai, array bersarang diratakan, dengan aturan [`KArray.sum()`](#urutan-dan-angka): hanya kalau semuanya string, dijumlahkan tanpa error floating point (`sum('0.1', ['0.2'])` → `0.3`); campuran diubah dengan `Number()`; nilai yang bukan angka menghasilkan `NaN`; tanpa nilai menghasilkan `0` |
| `subtract(...values)` | Nilai pertama dikurangi sisanya, array bersarang diratakan (string diubah dengan `Number()`). Opsi `positive` (default `true`: hasilnya lewat `Math.abs()`; `false` mempertahankan tanda minus). Tanpa nilai menghasilkan `0`; satu nilai dikembalikan apa adanya (dengan `positive: false`, string tetap string) |
| `max(...values)` | `Math.max()` dari semua nilai, array bersarang diratakan (string angka diubah jadi angka) |
| `range(from, until)` | Bilangan bulat dari `from` sampai `until`, keduanya ikut: `range(3, 3)` → `[3]`. Error `'until' harus lebih besar atau sama dengan 'from'` (`'until' should be greater than or equal to 'from'`) kalau `until` lebih kecil |

## Logika

| Fungsi | Hasil |
|---|---|
| `match(what, keyAndValue)` | Nilai key `what` di object, seperti `switch` yang ditulis sebagai object: `match('b', { a: 1, b: 2 })` → `2`; `undefined` kalau key itu tidak ada. `@experimental` |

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

```js
function main() {
  const values = SpreadsheetApp.getActiveSheet().getDataRange().getValues()
  const names = K.initKArray(values).extract(1)  // kolom pertama
  K.log(names.readableJoin())
  K.log(K.initKDate().format('dd MMMM yyyy'))    // memakai Utilities.formatDate
}
```

Library hanya mengekspos fungsi dan `var` di level teratas, bukan class: pakai fungsi `init*` (`K.initKArray(...)`), bukan `KArray`, `KObject`, `KString`, atau `KDate` (`K.KArray.init(...)` tidak bisa).

### Menyalin file

```bash
git clone https://github.com/jund-fauz/j-kompact.git
cd j-kompact
bun install
bun run build:gas   # menghasilkan dist/gas/*.js (Array.js, Date.js, String.js, ..., and 0_Big.js)
```

Build ini tidak memakai bundler: satu file `.js` untuk setiap file source, tanpa baris `import` / `export`, dengan tipe TypeScript ditulis sebagai JSDoc (`@param`, `@return`), class field dikompilasi ke ES2020, dan kode diformat tanpa titik koma, dengan 2 spasi dan kutip tunggal.

Salin `dist/gas/*.js` ke project [clasp](https://github.com/google/clasp) kamu lalu jalankan `clasp push`, atau buat satu file script untuk setiap file hasil build (misalnya `Array.gs`) di editor online lalu tempel isinya. Semua fungsi, konstanta, dan class menjadi global di project itu: `initKArray(values).extract(1)`. Build ulang dan ganti file-file tersebut setiap kali j-kompact diperbarui.

### Catatan

- Project harus memakai **runtime V8** (`"runtimeVersion": "V8"` di `appsscript.json`, default untuk project baru).
- `log`, `wait`, `KDate.format`, dan `KString.formatDate` memakai `Logger.log`, `Utilities.sleep`, dan `Utilities.formatDate`.
- `Array.js` harus dimuat sebelum `Date.js`, yang membuat daftar bulan dengan `initKArray` saat dimuat. Urutan alfabetis yang dipakai clasp sudah benar.
- `0_Big.js` (salinan build browser [big.js](https://github.com/MikeMcl/big.js), yang mendefinisikan global `Big`) dibutuhkan oleh `sum(..., { needPrecision: true })`. Namanya membuatnya dimuat sebelum `Array.js`; script baru memanggil `Big` saat `sum` dijalankan, jadi urutan apa pun aman asal filenya ada di project.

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
| `push-gas.yml` | Saat push ke `main` yang mengubah source: pengecekan, `build:gas`, `clasp push` ke [project Apps Script](https://script.google.com/d/1Whe0lZlplCNBUSvow-9gF1BO3cnC3FaEu_8YSCFwW3fxo5yG5-WUALDW/edit) . Saat tag `v*` di-push, juga membuat versi Apps Script (deskripsinya nama tag) dan meng-commit angka badge Google Apps Script yang baru ke `main`. Butuh secret `GAS_SCRIPT_ID` dan `CLASPRC_JSON` (`.clasprc.json` dari `clasp login`) |

## Pengembangan dengan bantuan AI

Package ini dikembangkan dengan bantuan AI (untuk tes, dokumentasi, dan beberapa perbaikan bug). Semua perubahan ditinjau dan dikelola oleh penulis, dan package ini dirilis dengan lisensi [MPL-2.0](LICENSE).
