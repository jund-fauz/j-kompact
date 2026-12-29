# Jebakan yang sudah pernah ditemui

Baca file ini sebelum mulai kerja, supaya masalah yang sama tidak dipecahkan ulang. Setiap kali menemukan jebakan baru (perintah yang gagal dengan cara yang tidak jelas, perilaku alat yang aneh, atau solusi yang butuh beberapa kali coba), tambahkan di sini: gejala, sebab, dan cara yang benar.

## Google Apps Script

- **`Date.ts` memanggil `initArray` saat dimuat**, jadi di GAS `Array.js` harus dimuat lebih dulu, sama seperti `JS-Array.js` sebelum `JS-Date.js` di master. (Dipindah dari `CLAUDE.md`.)
- **`build:gas` menghapus semua `import`**, jadi dependency npm tidak ikut ke `dist/gas`. `dayjs` aman karena hanya dipakai di luar Apps Script (di sana `Utilities.formatDate`). Dependency yang juga dibutuhkan di Apps Script (`big.js`, [0011](decisions/0011-method-collection-laravel.md)) harus disalin sebagai file sendiri dan dimuat lebih dulu.

## JavaScript

- **`toSorted`, `toReversed`, `with`, `toSpliced` selalu mengembalikan `Array` biasa**, bukan `KArray`: menurut spesifikasi ES2023 keempatnya memakai `ArrayCreate`, bukan `Symbol.species` (dicek di bun 1.4.5). `slice`, `map`, `filter`, `concat`, `flat`, `flatMap`, `splice` tetap `KArray`.
- **`toSorted()` tanpa callback mengurutkan sebagai teks**: `[3, 1, 10, 2]` jadi `[1, 10, 2, 3]`.
- **Worktree berisi CRLF** (`core.autocrlf=true`): `Edit` dengan teks beberapa baris gagal ("missing"). Ubah file lewat skrip bun kecil yang mengganti `\r\n` jadi `\n`, mengedit, lalu menulis `\r\n` lagi. Skrip yang disimpan di scratchpad, bukan `/tmp`.
- **`bun run build:gas` lambat** (lebih dari 2 menit di laptop ini, karena `bun x ts-to-jsdoc` dan `tsc` dijalankan berturut-turut): jalankan di background dan tunggu notifikasinya, jangan jalankan dua kali bersamaan (folder `dist/gas.tmp` dipakai bersama).
- **Nama method baru memakan key `KObject`**: `_init` tidak membuat properti untuk key yang namanya member (`count`, `first`, `max`, `only`, `has`, `merge`, ...). Karena itu `KObject.get()` membaca `this.object[key]` (own property), bukan `this[key]`; kalau tidak, `get('count')` mengembalikan method.
- **`slice()` di TypeScript bertipe `T[]`** walau di runtime `KArray` (species). Di dalam class pakai `part_(start, end)` (hanya cast tipe), jangan menimpa `slice`.
- **`null >= 0` itu `true` di JS** (juga di PHP): `whereBetween` / `everyWhere('age', '>=', 0)` meloloskan nilai `null`. Uji dengan angka yang bukan 0.
- **`big.js` di Apps Script**: build browser-nya (`node_modules/big.js/big.js`, UMD) mendefinisikan global `Big` lewat `this`. Disalin sebagai `dist/gas/0_Big.js` oleh `buildGas({ copyFiles })`; `import Big from 'big.js'` di `src/` dihapus oleh `build:gas` seperti import lain, jadi kode memakai global `Big`.
- **Worktree baru belum punya `node_modules`**: `bunx tsc` lalu mengunduh TypeScript sementara dan gagal dengan `TS2688: Cannot find type definition file for 'bun'`. Jalankan `bun install --frozen-lockfile` dulu di worktree itu (dependency proyek, tidak mengubah `bun.lock`).
- **Hasil array baru dibuat dengan `like_`** (`this.constructor[Symbol.species]`, [0015](decisions/0015-karray-hanya-array.md)), bukan `initArray`/`KArray.from`/`toKArray_`, supaya turunan (`Collection` fluent-ts) mendapat class-nya sendiri. `toKArray_` hanya untuk `KObject` (tidak punya class array sendiri). Static memakai `this.from`.
- **`T | ((value: T) => unknown)` di parameter method `KArray` / `KObject` membuat `tsc` error `TS2589` (excessively deep)** di tempat yang tidak berhubungan (`this as KArray<number>`, `Date.ts`, `callables` di `Object.ts`), karena TypeScript menghitung ulang variance `KArray<T>` yang sangat besar. Pakai overload: `reject(callback: (value: T, index: number) => unknown)` + `reject(value: unknown)`, implementasinya `reject(callbackOrValue: unknown)`. Jangan juga memakai type rekursif `Nested<T> = T | readonly Nested<T>[]` di parameter (`flatPush`): batasi dua level.
- **`T extends object ? T[keyof T]` di type kembalian method `KObject` membuat `tsc` tidak pernah selesai** (dengan `global.d.ts`), atau `TS2589` di `initObject(...).dot()`. Pakai `T extends Record<string, infer U> ? U` plus cabang `object` → `unknown`.
- **ts-to-jsdoc hanya menulis implementasi method / function ber-overload**, tanpa JSDoc yang ditulis di atas overload pertama (dulu deskripsi `sum` / `take` hilang dari `dist/gas`). `buildGas` sekarang memindah JSDoc itu ke atas implementasi (`moveOverloadDocs` di `scripts/build-gas.ts`) sebelum ts-to-jsdoc jalan. Type parameter di JSDoc GAS-nya type implementasi, jadi tulis implementasi seteliti mungkin.
- **Overload ketiga `after(value: T, strict: true)` di samping `after(callback)` + `after(value: unknown, strict?: false)` membuat parameter callback kehilangan type** (`(v) => ...` jadi `TS7006` implicit any), apa pun urutannya, juga dengan `NoInfer<T>` / `Exclude<T, Function>` / `<V extends T>`. Pakai dua overload saja: callback + `after<S extends boolean = false>(value: S extends true ? T : unknown, strict?: S)`.
- **`tsc` lewat `npx` gagal** ("This is not the tsc command you are looking for"): pakai `bunx tsc --noEmit -p tsconfig.json` (atau `bun run typecheck`).
- **Key objek berbentuk bilangan bulat selalu diurutkan angka lebih dulu** oleh JavaScript, jadi `KObject.sortBy`, `sortKeys`, `shuffle` tidak bisa mengubah urutan key seperti `'1'`, `'2'`.
