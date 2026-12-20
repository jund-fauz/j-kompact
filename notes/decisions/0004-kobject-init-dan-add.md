# 0004. `KObject._init` dan `KObject.add`

- Tanggal: 2026-12-20
- Status: Diterima

## Konteks

Master v54+ punya `_init` yang menggabungkan object; `add` di master v44 - v53 sama dengan `_init`. Dipindah dari `CLAUDE.md` pada 2026-12-20; isinya tidak diubah.

## Keputusan

- `KObject._init` menggabungkan object; properti selalu ikut nilai terbaru (bug master diperbaiki atas permintaan pengguna).
- `KObject.add(object)` / `add(key, value)` hanya menambah key baru dan error kalau key sudah ada (permintaan pengguna; `add` versi master dihapus karena tidak sesuai harapan).

## Alternatif yang ditolak

- `add` sama dengan `_init` seperti master v44 - v53.

## Konsekuensi

- Beda dari master di `add` dan perbaikan bug `_init`.

## Dampak ke API publik/SemVer

`add` melempar error untuk key yang sudah ada.
