# 0014. KObject: gabung di tempat, tanpa cache `keys`/`values`/`entries`

- Tanggal: 2026-12-23
- Status: Diterima (disetujui pengguna 2026-12-23: "ya, rilis"). Berbeda dengan master-library.

## Konteks

`_init` (dipakai constructor dan `add`) membuat object baru setiap kali: `this.object = { ...this.object, ...otherObject }`. Menambah key satu per satu ke object besar jadi menyalin seluruh isi tiap panggilan, dan referensi lama ke `kObject.object` (cara akses langsung sejak [0013](0013-kobject-baca-lewat-get.md)) tertinggal di object lama. `keys`/`values`/`entries` di-cache di field publik `keysVersion` dkk. Cache itu basi kalau `object` diubah langsung (harus `reset()` manual), `keys`/`values` dihitung ulang terus untuk object kosong (cek `length`), dan mengubah `KArray` hasilnya ikut mengubah bacaan berikutnya.

## Keputusan

- `_init` menulis key langsung ke `object` (object lain menang). `object` tetap object yang sama. Constructor mulai dari object kosong, jadi object yang diberikan tetap disalin, bukan dipakai bersama.
- Key `__proto__` ditulis lewat `Object.defineProperty`, supaya tetap jadi key biasa seperti hasil spread dan tidak mengganti prototype.
- `keys`/`values`/`entries` membuat `KArray` baru dari `object` setiap dibaca. Field `entriesVersion`, `keysVersion`, `valuesVersion` dihapus.
- `reset()` tetap ada (nama master-library) tapi tidak melakukan apa-apa dan mengembalikan `KObject`.

## Alternatif yang ditolak

- Cache yang dibatalkan otomatis (Proxy di `object`): rumit, lebih lambat untuk setiap tulis, dan tidak menyelesaikan masalah `KArray` hasil yang bisa diubah.
- Menghapus `reset()`: merusak pemanggil lama tanpa manfaat.

## Konsekuensi

- `kObject.keys !== kObject.keys`. Membaca `keys` berulang di loop panas membuat array baru tiap kali: simpan ke variabel dulu.
- Kode yang memegang `kObject.object` melihat hasil `add`/`_init`.

## Dampak ke API publik / SemVer

Breaking kecil (field publik dihapus, `keys` tidak lagi instance yang sama). Selama `0.x`: naik minor ke `0.13.0`, ditulis di CHANGELOG.
