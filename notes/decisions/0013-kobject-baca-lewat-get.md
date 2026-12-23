# 0013. KObject: nilai hanya dibaca lewat `get()`

- Tanggal: 2026-12-23
- Status: Diterima (permintaan pengguna: "biar 1 pintu"). Berbeda dengan master-library.

## Konteks

Dulu setiap key data juga disalin jadi properti `KObject` (`user.name`), kecuali key yang namanya sama dengan member (`map`, `keys`, ...). Sejak method Collection 0.11.0, makin banyak nama member (`count`, `first`, `max`, `has`, ...), jadi makin banyak key yang tidak bisa dibaca lewat properti dan perilakunya tidak seragam.

## Keputusan

- Key data **tidak** disalin jadi properti. Semua nilai dibaca lewat `get()` (yang membaca `object[key]`).
- `_init`, `add`, `set`, `put`, `delete` hanya mengubah `object`.
- Akses langsung ke object biasanya lewat `kObject.object` (keputusan pengguna 2026-12-23). Proxy getter (`kObject.key` diteruskan ke `get()`) ditolak: key yang namanya sama dengan member tetap tidak terbaca, lebih lambat, dan pengecekan tipe hilang.
- Index signature `[key: string]: any` di class `KObject` dihapus, jadi `user.name` jadi error tipe di TypeScript.

## Alternatif yang ditolak

- Tetap menyalin properti (seperti master): dua cara baca dengan hasil berbeda untuk key yang namanya sama dengan member.

## Konsekuensi

- Kode yang membaca `kObject.key` harus diganti `kObject.get('key')`, termasuk di kompact-auto saat memakai j-kompact 0.12.0.

## Dampak ke API publik / SemVer

Breaking. Selama `0.x`: naik minor ke `0.12.0`, ditulis di CHANGELOG.
