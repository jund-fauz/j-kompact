# 0017. Tanpa type `any`

- Tanggal: 2026-12-25
- Status: Diterima (permintaan pengguna 2026-12-25)

## Konteks

`src/`, `tests/`, dan `global.d.ts` memakai `any` di sekitar 190 tempat: parameter, nilai kembalian (`T | any`, `KArray<any>`, `Record<string, any>`), cast `as any`, dan deklarasi global Apps Script (`declare var Logger: any`). Dengan `any`, TypeScript dan WebStorm tidak memberi tahu pemakai apa yang sebenarnya dikembalikan method, dan kesalahan type lolos tanpa peringatan. Pengguna: "gw gak mau ada type any yang di-declare di sini, semua type jelas sesuai penggunaannya di runtime".

## Keputusan

- Tidak ada `any` di kode TypeScript repo ini (`src/`, `tests/`, `scripts/`, `global.d.ts`), termasuk cast `as any` dan argumen generic (`KArray<any>`). Kata "any" di komentar tidak termasuk.
- Type ditulis sesuai perilaku runtime:
  - Hasil yang bergantung pada input memakai generic (mis. `first<D>(callback?, defaultValue?: D): T | DefaultValue<D>`, `retry<T, F>`).
  - `unknown` hanya untuk nilai yang memang bisa apa saja (mis. `isDate(value: unknown)`, `toString(param: unknown)`).
  - Fungsi pengecek memakai type guard kalau bisa (`isPlain_(value): value is object`).
  - Global Apps Script dideklarasikan dengan bentuk yang dipakai (`Logger.log`, `Utilities.sleep` / `formatDate`, `Session.getActiveUserLocale`).
  - Parameter yang menerima callback **atau** nilai memakai overload (callback dulu, lalu nilai), bukan union `T | callback` (jebakan `TS2589` di `gotchas.md`).
  - Signature yang ternyata tidak sesuai runtime ikut dibetulkan (daftar di jurnal 2026-12-25), mis. `initArray([{ a: 1 }])` yang dulu ber-type `KArray<1>`.
- Type pembantu bersama: `DefaultValue<D>` dan `Plain<T>` di `src/Collection.types.ts`.

## Alternatif yang ditolak

- Mengganti semua `any` dengan `unknown`: tidak ada `any`, tapi type-nya tetap tidak jelas, dan pemakai harus cast sendiri.
- Membiarkan `any` di tests: tests juga kode yang dibaca; input yang sengaja salah ditulis dengan `as unknown as X` atau type yang sesuai.

## Konsekuensi

- Kode pemakai yang dulu bergantung pada `any` (mis. memakai hasil `first()` / `toArray()` tanpa cek) bisa mendapat error type baru. Perilaku runtime tidak berubah.
- Type baru tetap harus lolos aturan WebStorm di [0012](0012-jsdoc-gas-terbaca-webstorm.md).

## Dampak ke API publik / SemVer

Hanya type, perilaku runtime sama. Karena signature publik menjadi lebih sempit (bisa memunculkan error type di kode pemakai), dihitung breaking: selama `0.x` naik minor (0.15.0 → 0.16.0) saat dirilis.
