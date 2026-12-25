# 0002. Prefix `K` menggantikan `ML`

- Tanggal: 2026-12-19
- Status: Diterima, bagian factory digantikan [0016](0016-factory-init-tanpa-k.md)

## Konteks

Permintaan pengguna saat perombakan. Dipindah dari `CLAUDE.md` pada 2026-12-20; isinya tidak diubah.

## Keputusan

Prefix `K` menggantikan `ML` di semua nama: class (`KArray`, `KObject`, `KString`, `KDate`), `asKArray()`, `toKDate()`, konstanta `kArray` / `kObject`, tipe `KArrayOptions`, factory `initKArray` / `initKObject` / `initKDate` / `initKString` (master: `initArray` / `initObject` / `initDate` / `initString`; diganti di 0.10.0, breaking).

## Alternatif yang ditolak

- Tetap `ML` seperti master.

## Konsekuensi

- Nama berbeda dari master; perilaku sama.

## Dampak ke API publik/SemVer

Nama publik baru (sebelum rilis 0.x yang dipakai luas).
