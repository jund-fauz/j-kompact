# j-kompact

[English](./README.md) | **Bahasa Indonesia**

[![JSR](https://jsr.io/badges/@jund-fauz/j-kompact)](https://jsr.io/@jund-fauz/j-kompact)
[![JSR Score](https://jsr.io/badges/@jund-fauz/j-kompact/score)](https://jsr.io/@jund-fauz/j-kompact/score)

Library utilitas untuk memanipulasi data di aplikasi JavaScript / TypeScript.
Menyediakan class `Array`, `Object`, `String`, dan `Date` yang lebih lengkap,
ditambah helper kecil untuk perbandingan, perulangan, dan logging. Bisa dipakai di
**Node.js**, **Bun**, **Deno**, maupun **Google Apps Script**.

- Helper dengan indeks mulai dari 1 (`get(1)` adalah item pertama), cocok untuk
  pengolahan data spreadsheet.
- Operasi `KArray` yang bisa dirantai (chaining) dan langsung mengubah array
  (in-place): `change`, `unique`, `lazyFlat`, `flatPush`, dan lainnya.
- `log`, `wait`, dan `KDate.format` menyesuaikan environment: memakai `Logger`,
  `Utilities.sleep`, dan `Utilities.formatDate` di Google Apps Script, serta
  `console`, `Atomics.wait`, dan `dayjs` di luar itu.
- Ditulis dengan TypeScript dan sudah menyertakan deklarasi tipe.

## Latar belakang

j-kompact adalah pecahan dari `master-library`, library utilitas Google Apps Script internal yang saya kelola untuk otomatisasi spreadsheet. Sebagian besar logikanya (pengolahan array, object, string, dan tanggal) sebenarnya tidak butuh environment Apps Script, jadi bagian itu saya ekstrak menjadi package mandiri yang berjalan native di JavaScript. Data spreadsheet berbasis indeks 1 (baris 1, kolom 1), jadi helper di sini tetap memakai indeks mulai dari 1. Package ini tetap bisa berjalan di Apps Script, yang memakai `Logger` dan `Utilities` untuk logging, jeda, dan format tanggal, maupun di Node.js, Bun, dan Deno. Karena itu `log`, `wait`, dan `MLDate.format` menyesuaikan environment.

Keputusan desain:

- **Satu codebase, empat runtime.** Node.js, Bun, Deno, dan Google Apps Script, dengan [build khusus Apps Script](#memakai-di-google-apps-script).
- **Bertipe dan ESM-only.** Ditulis dengan TypeScript dan dipublikasikan ke [JSR](https://jsr.io/@jund-fauz/j-kompact) lengkap dengan deklarasi tipe; package npm `1.0.x` yang lama sudah tidak dirawat.
- **Memperluas, bukan mengganti.** `MLArray` adalah turunan `Array` bawaan, jadi kode array yang sudah ada tetap jalan.

Cakupan: package ini hanya berisi tooling generik. Tidak ada aturan bisnis, data, atau kredensial dari project mana pun yang memakainya.

Linimasa (dari riwayat git): repository dibuat 2026-07-02, `0.3.3` dirilis di JSR pada 2026-11-11.

## Instalasi

Instal dari [JSR](https://jsr.io/@jund-fauz/j-kompact):

```bash
deno add jsr:@jund-fauz/j-kompact   # Deno
bunx jsr add @jund-fauz/j-kompact   # Bun
npx jsr add @jund-fauz/j-kompact    # npm
pnpm add jsr:@jund-fauz/j-kompact   # pnpm (10.9+)
yarn add jsr:@jund-fauz/j-kompact   # Yarn (4.9+)
```

```ts
import { initArray, initObject, initString, initDate } from '@jund-fauz/j-kompact'
```

> Paket `j-kompact` di npm (`1.0.x`) sudah tidak di-maintain. Rilis baru hanya
> dipublikasikan di JSR.

Paket ini hanya mendukung ESM.

Saat paket di-import, dua method juga ditambahkan ke `Array.prototype`:
`asKArray()` dan `lazyFlat()`. Di kode TypeScript, sebaiknya gunakan
`initArray(array)` yang tipenya lengkap.

## Penggunaan

### Array (`KArray`)

`KArray` merupakan turunan dari `Array` bawaan, jadi semua method bawaan tetap bisa dipakai.

```ts
import { initArray, KArray, Descending } from '@jund-fauz/j-kompact'

const list = initArray([3, 1, [2, [4]]], { flatting: true }) // KArray [3, 1, 2, 4]

list.get(1)              // 3            (indeks mulai dari 1)
list.get(-1)             // 4
list.get(1, 2)           // KArray [3, 1]
list.position(2)       // 3            (indexOf mulai dari 1, 0 jika tidak ada)
list.slice(2, 3)         // KArray [1, 2] (start mulai dari 1)
list.sort(Descending)    // KArray [4, 3, 2, 1]
list.sum()               // 10
list.minMax()            // [1, 4]

initArray(['a', 'b', 'c']).readableJoin()                // 'a, b, dan c'
initArray(['a', 'b', 'c']).readableJoin({ and: 'atau' }) // 'a, b, atau c'
initArray(['a', 'b']).readableJoin()                     // 'a dan b'

initArray([1, 1, 2, null]).unique()                      // KArray [1, 2]
initArray([1, 2, 3, 4]).filter(n => n % 2 === 0)         // KArray baru: [2, 4] (seperti bawaan)
initArray([1, 2, 3, 4]).change(n => n % 2 === 0)         // in-place: [2, 4]
initArray([1]).flatPush([2, [3]], 4)                     // in-place & bisa dirantai: [1, 2, 3, 4]
initArray(['0.1', '0.2']).sum()                          // 0.3

// Array 2 dimensi (misalnya nilai dari spreadsheet)
const rows = initArray([[1, 'a'], [2, 'b']])
rows.extract(1)    // KArray [1, 2]   (kolom pertama)
rows.toParam()     // [[1, 2], ['a', 'b']] (transpose)
rows.toObject()    // KObject { 1: 'a', 2: 'b' }

// Mencari rentang data yang cocok secara berurutan (indeks mulai dari 0)
initArray(['x', 'a', 'a', 'y', 'a'], { withLog: false }).search('a') // [[1, 2], [4, 4]]

KArray.repeat('-', 3)  // KArray ['-', '-', '-']
;[1, 2].asKArray()     // KArray [1, 2]
```

Opsi `initArray`: `flatting`, `deleteNull`, `unique`, `notSplitString`, `withLog`
(default `false`; isi `true` untuk menampilkan log debug dari `search` dan `slice`).

> Sejak 0.2.0, `push` dan `filter` berperilaku seperti method bawaan. Gunakan
> `flatPush` dan `change` untuk versi yang in-place dan bisa dirantai. Lihat
> [CHANGELOG](./CHANGELOG.md#020---2026-11-12).

### Object (`KObject`)

```ts
import { initObject, toJSObject, parse, isObject, isEmpty } from '@jund-fauz/j-kompact'

const user = initObject({ name: 'Jundi', city: 'Bandung' })

user.name                       // 'Jundi' (key juga bisa diakses sebagai properti)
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

### String (`KString`)

```ts
import { initString, formatNumber, Or } from '@jund-fauz/j-kompact'

initString('nama lengkap').toCamelCase()              // 'namaLengkap'
initString('namaLengkap').normalizeFromCamelCase()    // 'Nama lengkap'
initString('hELLO').capitalize()                      // 'Hello'
initString('laporan.XLSX').endWith('.xlsx', { caseInsensitive: true }) // true
initString('never say never').includes('say', 'xyz', { logic: Or })   // true
formatNumber(7)                                       // '07'
```

### Tanggal (`KDate`)

```ts
import { initDate, isDate } from '@jund-fauz/j-kompact'

const date = initDate({ year: 2026, month: 'JULI', date: 1 }) // bisa juga 'JUL' atau 7

date.month       // 7 (mulai dari 1)
date.longMonth   // 'JULI'
date.shortMonth  // 'JUL'
date.lastDate    // 31
date.nextMonth() // KDate baru, 1 Agustus 2026
date.lastMonth() // KDate baru, 1 Juni 2026

date.setDate(20).setMonth('SEPTEMBER').setHours(8, 30) // bisa dirantai
date.format('dd MMMM yyyy HH:mm')                      // timezone default 'Asia/Jakarta'
date.format('yyyy-MM-dd', 'UTC')

isDate('1 Jul 2026')  // true
```

`initDate` menerima argumen yang sama dengan `new Date(...)`, objek `Date` /
`KDate`, atau objek `{ year, month, date }` yang bagian kosongnya diisi dengan
tanggal hari ini.

### Angka

```ts
import { range } from '@jund-fauz/j-kompact'

range(1, 5)   // [1, 2, 3, 4, 5] (inklusif)
range(-1, 1)  // [-1, 0, 1]
range(5, 1)   // error: 'until' should be greater than or equal to 'from'
```

### Perbandingan

```ts
import { isSame, sameWith, notSameWith, between, lowerThan, isTypeOf, Or } from '@jund-fauz/j-kompact'

isSame(1, 1, 1)                        // true
sameWith('a', 'a', 'b', { logic: Or }) // true
notSameWith('a', 'b', 'c')             // true
between(1, 2, 3)                       // true  (1 < 2 < 3)
between(1, 3, 3, '<<=')                // true  (1 < 3 <= 3); tersedia juga '<=' dan '<=<'
lowerThan(1, 2, 3)                     // true
isTypeOf('string', 'a', 1, { logic: Or }) // true
```

### Perulangan

```ts
import { iterate, retry, Break, log } from '@jund-fauz/j-kompact'

// Callback yang mengembalikan nilai: hasilnya dikumpulkan
iterate(i => i * 2, { from: 1, until: 3 })   // [2, 4, 6]
iterate(i => (i === 3 ? Break : i), { until: 5 }) // [1, 2]

// Callback void: tidak ada yang dikumpulkan, iterate() mengembalikan undefined
iterate(i => { sheet.appendRow([i]) }, { until: 3 }) // menambah baris 1, 2, 3
iterate(i => {
  if (i === 3) return Break  // Break tetap menghentikan perulangan
  log(i)
}, { until: 5 })             // mencetak 1, 2

const data = retry(() => ambilData(), {
  attempts: 3,         // default 3
  waitingInSec: 2,     // jeda antar percobaan = percobaan ke-n * waitingInSec detik
  withReturnValue: true,
  fallback: []         // nilai atau fungsi, dipakai setelah percobaan terakhir gagal
})

// Fungsi void: withReturnValue default-nya false, jadi retry() mengembalikan undefined
retry(() => kirimLaporan(), {
  attempts: 5,
  fallback: () => log('Laporan gagal dikirim') // dipanggil setelah percobaan terakhir gagal, lalu error dilempar ulang
})
```

Kalau `withReturnValue` tidak diisi, `iterate()` menentukan dari panggilan **pertama**: hasilnya dikumpulkan hanya jika panggilan itu mengembalikan nilai selain `undefined`. Isi `withReturnValue: true` atau `false` untuk menentukannya sendiri. Tanpa `withReturnValue: true`, `retry()` tidak mengembalikan apa pun dan melempar ulang error terakhir setelah menjalankan fungsi fallback; dengan opsi itu, `retry()` mengembalikan fallback (atau hasilnya).

### Helper lainnya

```ts
import { trim, reverseBoolean, ifTrue, log, wait, templateLogError } from '@jund-fauz/j-kompact'

trim({ name: ' Jundi ', tags: [' a '] }, { useJsObject: true }) // { name: 'Jundi', tags: ['a'] }
reverseBoolean('TRUE')   // 'FALSE'
ifTrue(false, 'tampil')  // ''
log('pesan', { a: 1 })   // Logger.log di Apps Script, console.log di luar itu
wait(1)                  // berhenti selama 1 detik

try {
  prosesData()
} catch (e) {
  templateLogError(e as Error, 'prosesData', { prefixMessage: 'Sinkronisasi gagal', withThrow: false })
}
```

### Google Spreadsheet

```ts
import { toKDate, isYear } from '@jund-fauz/j-kompact'

toKDate(46204)  // KDate untuk 2026-07-01 (UTC) dari angka serial tanggal spreadsheet
isYear('2026')   // true (rentang valid: 1999 - 2099)
```

## Memakai di Google Apps Script

Apps Script tidak punya sistem module, jadi `import` tidak bisa dipakai di sana.
Sebagai gantinya, build library menjadi file Apps Script biasa (tanpa bundler:
hasil `tsc` dengan baris `import` / `export` dihapus):

```bash
git clone https://github.com/jund-fauz/j-kompact.git
cd j-kompact
bun install
bun run build:gas   # menghasilkan dist/gas/*.js (Array.js, Date.js, String.js, ...)
```

Lalu tambahkan file-file tersebut ke project Apps Script kamu:

- **Lewat [clasp](https://github.com/google/clasp):** salin `dist/gas/*.js` ke
  folder project clasp, lalu jalankan `clasp push`.
- **Lewat editor online:** buat satu file script untuk setiap file hasil build
  (misalnya `Array.gs`), lalu tempel isinya.

Semua fungsi dan konstanta menjadi global, jadi bisa langsung dipanggil dari file
lain mana pun di project tersebut:

```js
function main() {
  const values = SpreadsheetApp.getActiveSheet().getDataRange().getValues()
  const names = initArray(values).extract(1)  // kolom pertama
  log(names.readableJoin())
  log(initDate().format('dd MMMM yyyy'))      // memakai Utilities.formatDate
}
```

Catatan:

- Project harus memakai **runtime V8** (`"runtimeVersion": "V8"` di
  `appsscript.json`, default untuk project baru).
- `log`, `wait`, dan `KDate.format` otomatis memakai `Logger.log`,
  `Utilities.sleep`, dan `Utilities.formatDate`.
- `Array.js` harus dimuat sebelum `Date.js` (`Date.js` membuat daftar bulan dengan
  `initArray` saat dimuat). Urutan alfabetis yang dipakai clasp sudah benar.
- Jika project dipakai sebagai **library Apps Script**, project lain bisa memanggil
  fungsi dan konstanta (misalnya `MyLib.initArray(...)`), tetapi tidak bisa memakai
  class: Apps Script tidak mengekspos `class` di level teratas ke pemakai library.
  Pakai fungsi `init*` sebagai ganti `KArray`, `KObject`, `KString`, dan `KDate`.
- Build ulang dan ganti file-file tersebut setiap kali j-kompact diperbarui.

## Melaporkan issue

Menemukan bug, punya ide, atau melihat kesalahan di dokumentasi?
[Buat issue](https://github.com/jund-fauz/j-kompact/issues/new/choose) dan pilih
form yang sesuai:

- **Bug report**: ada yang tidak berjalan sesuai harapan.
- **Feature request**: usulan helper baru atau peningkatan helper yang sudah ada.
- **Documentation**: README atau dokumentasi API salah, kurang, atau tidak jelas.

Sebelum membuat issue:

1. Cari di [daftar issue](https://github.com/jund-fauz/j-kompact/issues?q=is%3Aissue)
   supaya tidak duplikat.
2. Pastikan masalahnya masih terjadi di
   [versi terbaru di JSR](https://jsr.io/@jund-fauz/j-kompact).
3. Untuk bug, sertakan potongan kode terkecil yang bisa mereproduksinya, runtime
   yang dipakai (Node.js, Bun, Deno, atau Google Apps Script), dan pesan error
   lengkapnya.

Issue boleh ditulis dalam bahasa Inggris atau Bahasa Indonesia.

## Pengembangan (untuk kontributor)

Bagian ini untuk yang ingin mengembangkan j-kompact itu sendiri. Kamu tidak
membutuhkannya jika hanya ingin memakai library ini.

```bash
git clone https://github.com/jund-fauz/j-kompact.git
cd j-kompact
bun install      # instal dependency
bun run test       # jalankan tes (Vitest)
bun run typecheck  # cek tipe di src/ dan tests/
```

JSR mempublikasikan source TypeScript di `src/` secara langsung, jadi tidak ada
langkah build.

Riwayat rilis ada di [CHANGELOG.md](./CHANGELOG.md).

## Bantuan AI

Projek ini dikembangkan dengan bantuan AI (untuk tes, dokumentasi, dan beberapa
perbaikan bug). Semua perubahan ditinjau dan dikelola oleh penulis.

## Lisensi

[MPL-2.0](./LICENSE)
