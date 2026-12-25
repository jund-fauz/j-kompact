# 0016. Factory kembali ke `init*` tanpa `K`

- Tanggal: 2026-12-25
- Status: Diterima (disetujui pengguna 2026-12-25). Menggantikan bagian factory di [0002](0002-prefix-k.md).

## Konteks

Di 0.10.0 factory diganti jadi `initKArray` / `initKObject` / `initKDate` / `initKString` ([0002](0002-prefix-k.md)) dengan alasan namanya memberi tahu apa yang dikembalikan. Pengguna ingin namanya lebih mudah dihafal, seperti `collect()` di Laravel: nama factory cukup kata kerja pendek, tidak memuat nama class.

## Keputusan

Factory kembali ke nama master-library: `initArray`, `initObject`, `initDate`, `initString`. Tanpa alias `initK*`. Prefix `K` tetap di nama class (`KArray`, `KObject`, `KString`, `KDate`), `asKArray()`, `toKDate()`, konstanta `kArray` / `kObject`, dan tipe `KArrayOptions`.

## Alternatif yang ditolak

- Tetap `initK*`: berbeda dari master tanpa manfaat nyata, karena `K` sudah terlihat di nama class dan tipe kembaliannya.
- Nama baru + alias `initK*`: menambah nama yang tidak ada di master ([0001](0001-ikuti-master-library.md)).

## Konsekuensi

- Nama factory sama lagi dengan master-library.
- Kode yang memanggil `initK*` (kompact-auto, fluent-ts) harus diganti ke `init*`.

## Dampak ke API publik/SemVer

Breaking: `initKArray`, `initKObject`, `initKDate`, `initKString` dihapus dan diganti `initArray`, `initObject`, `initDate`, `initString`. Selama `0.x` naik minor: 0.14.0 → 0.15.0.
