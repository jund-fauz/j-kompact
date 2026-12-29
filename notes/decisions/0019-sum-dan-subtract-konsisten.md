# 0019. `sum` dan `subtract` konsisten

- Tanggal: 2026-12-29
- Status: Diterima (permintaan pengguna 2026-12-29)

## Konteks

`subtract` menghitung `null` / `undefined` sebagai `0` dan meratakan array bersarang, sedangkan `KArray.sum()` menghasilkan `NaN` untuk keduanya. `needPrecision` hanya ada di `KArray.sum()` / `KObject.sum()`.

## Keputusan

- Function dan method `sum` / `subtract` menerima nilai yang sama: angka, string angka, `null` / `undefined` (`0`), dan array bersarang (type `NestedNumber`).
- Keempatnya punya `needPrecision` (default `false`): `true` menghitung dengan big.js dan mengembalikan string desimal. Di `subtract`, `positive` tetap berlaku.
- Function hanya meneruskan ke method (`initArray(arr).sum(option)` / `.subtract(option)`), jadi perhitungannya satu tempat.
- `KArray.sum()` tidak mengubah array, beda dengan `KArray.subtract()` yang meratakan in place.

## Alternatif yang ditolak

- `KArray.sum()` ikut meratakan in place: data 2D (mis. nilai sheet) akan berubah diam-diam hanya karena dijumlah.

## Konsekuensi

- `subtract` tanpa `needPrecision` tetap punya error floating point, juga untuk string; hanya `sum` yang tepat kalau semua nilainya string.
- Dengan `needPrecision: true`, nilai yang bukan angka melempar error dari big.js, bukan `NaN`.

## Dampak ke API publik / SemVer

Fitur baru yang kompatibel: MINOR (0.18.0).
