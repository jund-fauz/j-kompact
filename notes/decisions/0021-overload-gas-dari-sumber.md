# 0021. Overload di hasil build GAS ditulis dari sumber TypeScript

- Tanggal: 2026-12-30
- Status: Diterima
- Melengkapi: [0020](0020-jsdoc-gas-terbaca-openidea.md)

## Konteks

`ts-to-jsdoc` hanya menulis `@overload` untuk function, tidak untuk method class. Akibatnya type kembalian yang ikut opsi di 0.19.0 (`KArray.get()`, `random()`, ...) tidak sampai ke proyek pemakai. `test:gas` tidak menangkapnya: type-nya terlalu umum, bukan `any`.

## Keputusan

- `scripts/gas-jsdoc.ts` membaca signature overload langsung dari sumber (`readOverloads()`) dan menulis satu komentar `@overload` per signature, untuk function dan method. Deskripsinya diambil dari JSDoc implementasi.
- Parameter rest di `@overload` ditulis `{...(T)[]}`. `{...T}` di sana dibaca sebagai type seluruh array, bukan tiap argumen.
- Parameter opsional tanpa nilai default tetap `[nama]`, di semua JSDoc. Tanpa kurung TypeScript 7 menganggapnya wajib, dan `KArray` jadi tidak cocok dengan `string[]` karena `sort(orderBy?)`.
- `test:gas` membandingkan jumlah overload di hasil build dengan sumbernya (`srcDir`).

## Alternatif yang ditolak

- Hanya menambah overload method dan membiarkan overload function dari `ts-to-jsdoc`: `...` parameter rest-nya hilang, dan ada dua bentuk JSDoc.

## Konsekuensi

- Pembaca signature berbasis teks: overload harus punya type kembalian yang ditulis.
- Type yang merujuk ke dirinya lewat array harus dipecah jadi alias sendiri (`type JsonArray = JsonValue[]`) supaya terbaca TypeScript 5.9 di JSDoc.
- `test:gas` tidak menjamin pemanggilan nyata benar. Perubahan di `gas-jsdoc.ts` perlu dites juga dengan contoh pemanggilan di TypeScript 7 dan 5.9.

## Dampak ke API publik / SemVer

Tidak ada di paket TypeScript; perbaikan JSDoc hasil build (PATCH).
