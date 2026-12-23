# 0015. KArray hanya array: method berbasis field pindah ke `Collection` fluent-ts

- Tanggal: 2026-12-23
- Status: Diterima (disetujui pengguna 2026-12-23, rencana `notes/rencana-collection.md` di repo fluent-ts, jawaban Q1–Q11, lalu dua perubahan: `sum({ needPrecision })` + big.js tetap, dan bentuk nilai Q5 tetap). Menggantikan sebagian [0011](0011-method-collection-laravel.md). `where` KArray kembali ke [0003](0003-rename-method-usulan-pengguna.md) (padanan `getValueWhere` master-library).

## Konteks

Di 0.11.0 method Collection Laravel ditambahkan ke `KArray`/`KObject` supaya fluent-ts bisa memakainya sebagai Collection ([0011](0011-method-collection-laravel.md)). Akibatnya j-kompact, library array umum yang mengikuti master-library, membawa method berbasis field (`whereIn`, `pluck`, `groupBy`, ...) dan enam method lama berubah bentuk (`where`, `filter`, `unique`, `sum`, `max`, `min`). fluent-ts sekarang punya class `Collection extends KArray` sendiri (padanan `Illuminate\Support\Collection`), jadi logika Laravel pindah ke sana.

## Keputusan

1. `where`, `filter`, `unique`, `max`, `min` di `KArray` kembali ke signature dan perilaku v0.10.0: `where(key, val)` mengembalikan item pertama yang `item[key] === val` atau `undefined`; `filter(predicate)` wajib callback; `unique()`, `max()`, `min()` tanpa argumen.
2. `sum` kembali ke `sum(): number` v0.10.0, **dengan pengecualian sengaja**: `sum({ needPrecision: true }): string` (big.js, hanya nilai item, tanpa retriever) tetap ada, begitu juga dependency `big.js`, `@types/big.js`, dan `0_Big.js` di `build:gas`. `sum({ needPrecision: false })` sama dengan `sum()`.
3. Method baru 0.11.0 yang berbasis field atau field-atau-callback dihapus dari `KArray`: `whereStrict`, `whereIn`, `whereInStrict`, `whereNotIn`, `whereNotInStrict`, `whereBetween`, `whereNotBetween`, `whereNull`, `whereNotNull`, `pluck`, `firstWhere`, `groupBy`, `keyBy`, `sortBy`, `sortByDesc`, `partition`, `firstOrFail`, `sole`, `hasMany`, `hasSole`, `everyWhere`. Semuanya ada di `Collection` fluent-ts.
4. **Pengecualian sengaja (Q5 opsi b):** `avg()`/`average()`, `median()`, `mode()`, `countBy()`, `duplicates()`, `contains(value)`, `containsStrict(value)`, `doesntContain(value)`, `implode(glue)` tetap di `KArray`, hanya bentuk nilainya (tanpa argumen, atau satu nilai). Bentuk field/callback-nya dihapus. Signature-nya dibuat supaya turunan bisa menambah overload field/callback (`Collection`).
5. `KObject` diperlakukan sama: dihapus `where*` (kecuali `whereInstanceOf`), `pluck`, `firstWhere`, `groupBy`, `keyBy`, `sortBy`, `sortByDesc`, `max`, `min`, `unique`, `partition`, `firstOrFail`, `sole`, `everyWhere`; `sum()`/`sum({ needPrecision })`, `avg()`, `average()`, `median()`, `mode()`, `countBy()`, `duplicates()`, `contains(value)`, `containsStrict(value)`, `doesntContain(value)`, `implode(glue)` tetap dalam bentuk nilai. Perubahan `KObject` 0.11–0.13 (get lewat `hasOwn`, tanpa salinan properti, `_init` di tempat, tanpa cache) tetap.
6. `whereInstanceOf` (KArray dan KObject) tetap: argumennya class, bukan field.
7. Method yang membuat array baru (`clone`, `add`, `toSorted`, `toReversed`, `with`, `toSpliced`, `wrap`, `toParam`, `indexes`, `chunk`, `zip`, `crossJoin`, `sliding`, `split`, `chunkWhile`, `collapse`, `flatten`, `multiply`, `pad`, `random(count)`, `popMany`, `shiftMany`, `mode`, grup `mapToGroups`, `skipUntil`/`skipWhile` kosong) memakai helper internal `like_` yang membuat hasil dengan `this.constructor[Symbol.species]` (seperti `map`/`filter` bawaan). Species yang bukan class `KArray` jatuh ke `KArray`. Static `range`/`times` memakai `this.from`. Tidak ada nama publik baru (`like_` bertanda `@internal`).
8. Helper internal yang tidak dipakai lagi dihapus dari `src/Collection.ts`: `dataGet_`, `valueRetriever_`, `compareOperator_`, `operatorFilter_`, `filterArgs_`, `pairRetriever_`, `pairFilterArgs_`.

## Alternatif yang ditolak

- Membiarkan semua method di `KArray` dan `Collection` hanya menimpa: j-kompact tetap membawa method yang bukan bagian master-library, dan `where` tetap beda dari master.
- Menghapus juga `sum({ needPrecision })` dan big.js (rencana awal Q4): ditolak pengguna, presisi desimal dibutuhkan pemakai j-kompact langsung (termasuk Apps Script).
- Membuang bentuk nilai `avg()`, `contains(value)`, dst. (rencana awal Q5): ditolak pengguna, bentuk itu murni array dan berguna tanpa fluent-ts.
- `Collection` membungkus ulang hasil `chunk`/`zip`/... (`Collection.from(super.chunk(n))`): boilerplate besar dan data disalin dua kali.

## Konsekuensi

- Kode yang memanggil bentuk field/callback langsung dari `KArray`/`KObject` (`where(key, op, value)`, `pluck`, `groupBy`, `sum('field')`, `max('field')`, `unique('field')`, `filter()` tanpa callback, ...) rusak dan harus pindah ke `Collection` fluent-ts atau ke method bawaan (`find`, `filter(cb)`, `map(cb)`).
- Pemakai Apps Script kehilangan method yang dipindah; `dist/gas/Array.js` dan `Object.js` lebih kecil. `0_Big.js` tetap dibuat.
- Turunan `KArray` (termasuk `Collection`/`Models` fluent-ts dan turunan buatan pemakai) mendapat class-nya sendiri dari method di atas. Untuk `KArray` sendiri perilakunya sama.
- Opsi `copyFiles` milik `buildGas` tetap (dipakai untuk `0_Big.js`).

## Dampak ke API publik / SemVer

Breaking: method publik dihapus dan enam signature dikembalikan. Selama `0.x`: naik minor ke `0.14.0`, semua method yang dihapus dan signature yang dikembalikan ditulis sebagai **Breaking** di CHANGELOG.

- Pengguna 2026-12-23: `KObject.max()`, `min()` dan `unique()` (baru di 0.11.0) dihapus total, termasuk bentuk tanpa argumen; tidak disetarakan dengan `KArray`.
