# 0011. Method Collection Laravel di KArray/KObject (untuk fluent-ts)

- Tanggal: 2026-12-20
- Status: Diterima, sebagian digantikan [0015](0015-karray-hanya-array.md) (method berbasis field pindah ke `Collection` fluent-ts; `where`/`filter`/`unique`/`max`/`min` kembali ke v0.10.0)

## Konteks

fluent-ts memakai `KArray`/`KObject` sebagai padanan Collection Laravel, dan pengguna meminta method Collection Laravel ditambahkan ke j-kompact: method list ke `KArray`, method asosiatif ke `KObject`. Rencana lengkap ada di `notes/rencana-fase-4-collection.md` repo fluent-ts.

## Keputusan

- Aturan "default ikuti Laravel" tidak berlaku ([0001](0001-ikuti-master-library.md)). Method bawaan JS dan method j-kompact yang sudah ada tidak ditimpa; kalau perilaku Laravel berbeda, dibuat method dengan nama baru yang **wajib disetujui pengguna**. Pengecualian yang disetujui:
  - `KArray.where` diubah ke perilaku Laravel (semua item yang cocok, dengan operator), menggantikan `where` dari [0003](0003-rename-method-usulan-pengguna.md) (padanan `getValueWhere` master). Perilaku lama diwakili `firstWhere`. Pemanggil `where` lama: tidak ada di kompact-auto (`main`, `ts-rebuild`, `branch/dam`) maupun master-library; hanya satu tes j-kompact. `KObject` tidak mendapat `where`.
  - `filter` di-override: tanpa callback membuang nilai falsy.
  - `toSorted`, `toReversed`, `with`, `toSpliced` di-override supaya hasilnya `KArray` (menurut spesifikasi ES2023 keempatnya membuat `Array` biasa). `toSorted(cb?)` meng-clone lalu `sort`; tanpa callback angka diurutkan sebagai angka seperti PHP.
- Nama baru yang disetujui: `indexes()` (Laravel `keys`), `popMany(n)`, `shiftMany(n)`, `joinWith(glue, finalGlue)`, `everyWhere(key, op, value)`.
- `unique`, `sum`, `max`, `min` mendapat parameter opsional nama field atau callback; tanpa argumen perilakunya tetap.
- `sum(..., { needPrecision: true })` menjumlah dengan `big.js` dan mengembalikan string desimal yang tepat (`toFixed`); tanpa opsi tetap `number`. File browser `big.js` disalin ke `dist/gas` oleh `build:gas` dan dimuat sebelum `Array.js`.
- `KObject.default(value)` mengikuti `withDefault()` eloquent-kompact: mengembalikan clone; `get()` memakai default kalau nilainya kosong (`??`), per key, sebelum `isDeleteNull`; default berupa callback dipanggil per key kosong; default tidak ikut ke hasil `map`, `filter`, `clone`.

- Urutan argumen callback mengikuti tipenya (pengguna, 2026-12-21): `(key, value)` di KObject, termasuk `default()`; `(value, key)` di KArray (`key` = indeks).
- `take` dua bentuk (pengguna, 2026-12-21): `take(n)` seperti Laravel `take` (n negatif = dari belakang) dan `take(offset, length)` seperti Laravel `slice`.

## Alternatif yang ditolak

- Semua nama ikut Laravel dan menimpa JS/j-kompact: ditolak pengguna.
- `filterWhere` di KArray dan `where` di KObject: ditolak, `where` cukup di KArray dengan perilaku Laravel.

## Konsekuensi

- `where` berbeda dari master-library.
- Dependency baru `big.js`, juga di build Apps Script.

## Dampak ke API publik/SemVer

- `KArray.where` berubah perilaku (merusak kompatibilitas): naik minor selama 0.x, ditulis jelas di CHANGELOG.
- Method dan opsi baru: minor.
