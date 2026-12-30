# 0020. JSDoc hasil build GAS wajib terbaca OpenIDEA dengan plugin Apps Script

- Tanggal: 2026-12-30
- Status: Diterima
- Menggantikan: [0012](0012-jsdoc-gas-terbaca-webstorm.md)

## Konteks

Pengguna sekarang memakai OpenIDEA dengan plugin Apps Script (`D:/PROGRAM/@Tools/internal-tools/@Openidea/plugins/apps-script-plugin`), bukan WebStorm. OpenIDEA membaca JSDoc dengan TypeScript, bukan engine sendiri. Tipe `initArray` dan semua field `SpreadsheetManipulation` ternyata `any` di sana, dan tidak ketahuan karena yang dicek hanya `src/`: build memakai `tsc --noCheck` dan skripnya tidak punya tes.

## Keputusan

- Patokan JSDoc hasil build adalah OpenIDEA dengan plugin Apps Script terpasang. Ini mengalahkan gaya master.
- Dua server TypeScript harus membacanya: **TypeScript 7** milik proyek (`node_modules/typescript`), dan **vtsls** bawaan OpenIDEA (TypeScript 5.9), yang dipakai proyek tanpa TypeScript sendiri.
- Yang dicek: file di `dist/`, dan `MASTER.*` di proyek pemakai (salinan library yang dibuat plugin).
- Tipe yang tidak boleh hilang: `@template` di atas `@overload`, parameter opsional di `@overload` tetap `[nama]`, dan setiap field class punya `@type`. TypeScript 7 tidak menebak tipe field dari isinya: `this.x = false` tanpa `@type` jadi `any`.
- Bentuk type yang dulu dibuat untuk WebStorm (mis. kurung setelah `?`) dibiarkan karena TypeScript juga membacanya. Type baru tidak perlu lagi mengikuti batasan WebStorm.

## Alternatif yang ditolak

- Tetap mewajibkan cek di WebStorm: tidak dipakai lagi oleh pengguna.

## Konsekuensi

- Mengecek dengan satu versi TypeScript saja tidak cukup: hasil versi 5.9 dan 7 berbeda.

## Dampak ke API publik / SemVer

Tidak ada; hanya bentuk JSDoc hasil build.
