# 0007. Build Google Apps Script tanpa bundler

- Tanggal: 2026-12-19
- Status: Diterima

## Konteks

j-kompact juga dipakai sebagai library Apps Script, yang harus mirip kode master. Dipindah dari `CLAUDE.md` pada 2026-12-20; isinya tidak diubah.

## Keputusan

- `bun run build:gas` tidak memakai bundler. Urutannya: `ts-to-jsdoc` (tipe TS jadi JSDoc), JSDoc disesuaikan ke gaya master lewat `scripts/gas-jsdoc.ts`, baris `import` dihapus dan `export const` jadi `var`, `tsc` target ES2020, lalu diformat ESLint `@stylistic` seperti master (tanpa titik koma, 2 spasi, kutip tunggal, `x => ...`; baris baru dari kode dipertahankan).
- Jangan pakai private field (`#x`) di `src/`; pakai properti biasa seperti master (`this.entriesVersion`, `reset()`). `build:gas` compile dengan target ES2020 supaya class field jadi `this.x = ...` di constructor, dan gagal kalau masih ada `#`.

## Alternatif yang ditolak

- Bundler (esbuild/IIFE): hasilnya tidak mirip master. Jangan kembali ke bundler.

## Konsekuensi

- Dependency npm tidak ikut ke `dist/gas`, karena `import` dihapus (lihat `gotchas.md`).

## Dampak ke API publik/SemVer

Tidak ada.
