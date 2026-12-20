# 0001. Ikuti master-library

- Tanggal: 2026-12-19
- Status: Diterima

## Konteks

j-kompact adalah versi TypeScript dari master-library (`../master-library`, Google Apps Script). Peruntukan utamanya kompact-auto dan kompatibilitas dengan master-library. Dipindah dari `CLAUDE.md` pada 2026-12-20; isinya tidak diubah.

## Keputusan

- Nama, struktur, perilaku, dan apa yang terlihat dari luar (`var` global di master = `export` di j-kompact) harus sama dengan master-library. Jangan mengarang, menambah, mengganti nama, atau menyembunyikan apa pun sendiri.
- Kalau memang harus berbeda (mis. tidak bisa jalan di luar GAS), tanya dulu sebelum menulis kodenya.
- Perombakan library sedang berjalan, dan hanya perubahan yang diminta pengguna yang boleh berbeda dari master. Setiap perbedaan dicatat sebagai keputusan sendiri di folder ini.
- Aturan fluent-ts "default ikuti Laravel" **tidak berlaku** di j-kompact (pengguna, 2026-12-20).

## Alternatif yang ditolak

- Library baru tanpa ikatan ke master: memutus kompatibilitas dengan kompact-auto.

## Konsekuensi

- Setiap perbedaan dari master punya catatan keputusan sendiri.

## Dampak ke API publik/SemVer

Prinsip dasar; tidak mengubah API.
