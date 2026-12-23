# 0003. Rename method dari USER-FEATURE-REQUEST.md

- Tanggal: 2026-12-20
- Status: Diterima, `where` KArray sempat digantikan [0011](0011-method-collection-laravel.md), kembali berlaku sejak [0015](0015-karray-hanya-array.md) (0.14.0)

## Konteks

Daftar permintaan pengguna di `USER-FEATURE-REQUEST.md`. Dipindah dari `CLAUDE.md` pada 2026-12-20; isinya tidak diubah.

## Keputusan

- `KArray.slice` (one-based) jadi `cut`, `sliceAfter`/`sliceBefore` jadi `cutAfter`/`cutBefore`, `sliceByValue` jadi `cutBetween`; `slice` kembali ke bawaan JS (zero-based).
- `getValueWhere` jadi `where`, `getValuesExcept` jadi `except`.
- `KObject.getKeyByValue` jadi `keyOf`, `reEntries` jadi `map`, `map` jadi `mapToArray`.

## Alternatif yang ditolak

- Nama master dipertahankan: `slice` one-based menimpa bawaan JS dan membingungkan.

## Konsekuensi

- Nama berbeda dari master; perilaku sama.

## Dampak ke API publik/SemVer

Nama method publik berubah dari master.
