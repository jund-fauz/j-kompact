# Catatan j-kompact

Semua keputusan, catatan kerja, dan temuan untuk library ini disimpan di folder ini. j-kompact adalah library (versi TypeScript dari master-library, untuk kompact-auto dan Google Apps Script), jadi yang paling penting dicatat adalah hal yang dilihat **pemakai library**: API publik, perbedaan dari master-library, dan perilaku yang bisa berubah antar versi.

## Struktur

| Folder | Isi | Nama file |
| --- | --- | --- |
| `decisions/` | Keputusan desain: konteks, keputusan, alternatif yang ditolak, konsekuensi, dan dampaknya ke API publik/SemVer. Isinya tidak diedit ulang. Kalau keputusan berubah, buat file baru yang menggantikan yang lama, lalu ubah status yang lama jadi "Digantikan oleh NNNN". | `NNNN-judul-singkat.md` |
| `journal/` | Catatan kerja per hari: apa yang dikerjakan, hasil tes, masalah yang ditemui, dan langkah berikutnya. | `YYYY-MM-DD.md` |

Jebakan yang sudah pernah ditemui (bun, Apps Script, build) dicatat di [`gotchas.md`](gotchas.md). Baca file itu sebelum mulai kerja, dan tambahkan jebakan baru di sana.

### Aturan khusus library

- Setiap keputusan wajib punya bagian **Dampak ke API publik**: apa yang berubah untuk pemakai, dan bump SemVer yang dibutuhkan (selama `0.x` perubahan yang merusak naik minor).
- Setiap perbedaan dari master-library punya keputusan sendiri ([0001](decisions/0001-ikuti-master-library.md)).

## Daftar keputusan

| No | Judul | Status |
| --- | --- | --- |
| [0001](decisions/0001-ikuti-master-library.md) | Ikuti master-library | Diterima |
| [0002](decisions/0002-prefix-k.md) | Prefix `K` menggantikan `ML` | Diterima, bagian factory digantikan [0016](decisions/0016-factory-init-tanpa-k.md) |
| [0003](decisions/0003-rename-method-usulan-pengguna.md) | Rename method dari USER-FEATURE-REQUEST.md | Diterima, `where` KArray digantikan [0011](decisions/0011-method-collection-laravel.md) |
| [0004](decisions/0004-kobject-init-dan-add.md) | `KObject._init` dan `KObject.add` | Diterima |
| [0005](decisions/0005-bahasa.md) | Bahasa (`setLanguage`) | Diterima |
| [0006](decisions/0006-double-bang-di-delete.md) | `!!` di `KArray.delete` | Diterima |
| [0007](decisions/0007-build-gas-tanpa-bundler.md) | Build Google Apps Script tanpa bundler | Diterima |
| [0008](decisions/0008-workflow-push-gas.md) | Workflow `push-gas.yml` | Diterima |
| [0009](decisions/0009-tipe-di-file-types.md) | Deklarasi tipe di `<nama>.types.ts` | Diterima |
| [0010](decisions/0010-target-es2025.md) | `tsconfig` target ES2025 | Diterima |
| [0011](decisions/0011-method-collection-laravel.md) | Method Collection Laravel di KArray/KObject (untuk fluent-ts) | Diterima, sebagian digantikan [0015](decisions/0015-karray-hanya-array.md) |
| [0012](decisions/0012-jsdoc-gas-terbaca-webstorm.md) | JSDoc hasil build GAS wajib terbaca WebStorm | Digantikan oleh 0020 |
| [0013](decisions/0013-kobject-baca-lewat-get.md) | KObject: nilai hanya dibaca lewat `get()` | Diterima |
| [0014](decisions/0014-kobject-tanpa-cache.md) | KObject: gabung di tempat, tanpa cache `keys`/`values`/`entries` | Diterima |
| [0015](decisions/0015-karray-hanya-array.md) | KArray hanya array: method berbasis field pindah ke `Collection` fluent-ts | Diterima |
| [0016](decisions/0016-factory-init-tanpa-k.md) | Factory kembali ke `init*` tanpa `K` | Diterima |
| [0017](decisions/0017-tanpa-any.md) | Tanpa type `any` | Diterima |
| [0018](decisions/0018-operation-ke-math-dan-language-base.md) | Operation.ts digabung ke Math.ts; `setLanguage` di Language.ts, `localize` di LanguageBase.ts | Diterima |
| [0019](decisions/0019-sum-dan-subtract-konsisten.md) | `sum` dan `subtract` konsisten, `needPrecision` untuk keduanya | Diterima |
| [0020](decisions/0020-jsdoc-gas-terbaca-openidea.md) | JSDoc hasil build GAS wajib terbaca OpenIDEA dengan plugin Apps Script | Diterima |
| [0021](decisions/0021-overload-gas-dari-sumber.md) | Overload di hasil build GAS ditulis dari sumber TypeScript | Diterima |
| [0022](decisions/0022-initobject-mengingat-key.md) | `initObject` mengingat key di type `object` | Diterima |

## Jurnal

- [2026-12-20](journal/2026-12-20.md): folder `notes/` dibuat, keputusan dipindah dari `CLAUDE.md`, rencana method Collection Laravel.
- [2026-12-21](journal/2026-12-21.md): method Collection Laravel di `KArray` dan `KObject`, `big.js` di build Apps Script.
- [2026-12-23](journal/2026-12-23.md): rebase ke `main` 0.10.0, `unique(field)` jadi immutable, rilis 0.11.0, `KObject` hanya lewat `get()` (0.12.0), tanpa cache (0.13.0), `KArray` hanya array (0.14.0, belum dirilis).
- [2026-12-25](journal/2026-12-25.md): factory kembali ke `initArray` / `initObject` / `initDate` / `initString` ([0016](decisions/0016-factory-init-tanpa-k.md)); semua type `any` dihapus ([0017](decisions/0017-tanpa-any.md)).
- [2026-12-29](journal/2026-12-29.md): `where` / `except` / `before` / `after` (strict) memakai type item, bukan `unknown`; rilis 0.17.1 (`sameWith` tanpa mutasi, `subtract` dengan `undefined`) dan 0.18.0 (`sum` / `subtract` konsisten, `needPrecision`).
- [2026-12-30](journal/2026-12-30.md): type hasil build GAS tidak hilang lagi (`@template`, field class, index signature), patokan JSDoc pindah ke OpenIDEA ([0020](decisions/0020-jsdoc-gas-terbaca-openidea.md)), type kembalian ikut opsi (overload), tes hasil build `test:gas`; rilis 0.19.0. Overload method ikut ke hasil build ([0021](decisions/0021-overload-gas-dari-sumber.md)), JSDoc per parameter; rilis 0.19.1. `initObject` mengingat key ([0022](decisions/0022-initobject-mengingat-key.md)), build GAS lebih cepat; rilis 0.20.0.
