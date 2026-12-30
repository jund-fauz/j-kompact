# 0022. `initObject` mengingat key di type `object`

- Tanggal: 2026-12-30
- Status: Diterima (permintaan pengguna)

## Konteks

`initObject({ A: 'a' })` bertipe `KObject<string>`, dengan `object: Record<string, string>`. Nama key hilang, jadi di `const { A } = keys.object` editor tidak bisa menuju key-nya ("Cannot find declaration to go to") dan key-nya terlihat tidak dipakai ("No usages found").

## Keputusan

- `initObject(object)` mengembalikan `KObjectOf<O>`: `KObject<O[keyof O]> & { object: O }`.
- `initObject()`, `initObject({})`, dan `initObject<T>(...)` tetap `KObject<T>`.

## Alternatif yang ditolak

- Type parameter kedua di class `KObject`: menyentuh semua method dan semua pemakaian `KObject<T>`.
- Mengubah kode pemakai (destructuring dari objek biasa dulu): harus diulang di setiap proyek.

## Konsekuensi

- `let a = initObject({ x: 1 }); a = initObject({ y: 2 })` ditolak, kecuali `a` diberi type `KObject<number>`.
- Key yang dihapus dengan `delete()` tetap ada di type-nya.
- Hover menampilkan daftar key, bukan `KObject<string>`.

## Dampak ke API publik / SemVer

Type lebih ketat: MINOR selama `0.x`.
