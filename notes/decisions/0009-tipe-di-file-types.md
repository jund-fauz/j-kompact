# 0009. Deklarasi tipe di `<nama>.types.ts`

- Tanggal: 2026-12-20
- Status: Diterima

## Konteks

Standar untuk semua file. Dipindah dari `CLAUDE.md` pada 2026-12-20; isinya tidak diubah.

## Keputusan

- `type` / `interface` tidak ditulis di file kode, tapi di `src/<nama>.types.ts` dan di-import dengan `import type`.
- Type publik di-export lagi dari `src/index.ts` (`export type { … } from './<nama>.types.ts'`).
- `buildGas()` menggabungkan `<nama>.types.ts` ke `<nama>.js` (di depan kodenya), jadi `dist/gas/` tetap satu file per file kode dan `@typedef`-nya tetap ada.

## Alternatif yang ditolak

- Tipe di file kode yang sama.

## Konsekuensi

- Satu file tipe per file kode.

## Dampak ke API publik/SemVer

Tidak ada (rilis 0.5.1).
