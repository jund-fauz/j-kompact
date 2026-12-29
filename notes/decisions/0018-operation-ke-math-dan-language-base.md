# 0018. Operation.ts digabung ke Math.ts; `setLanguage` di Language.ts, `localize` di LanguageBase.ts

- Tanggal: 2026-12-29
- Status: Diterima (keputusan pengguna 2026-12-29)

## Konteks

- Pengguna memindah isi `Operation.ts` (`sum`, `subtract`, `max`) ke `Math.ts`, menambah `min` dan `diff`, lalu menghapus `Operation.ts`.
- Pengguna juga memindah `setLanguage` dari `Date.ts` ke `Language.ts`: "namanya `setLanguage()`, kalau emang cuma buat date, kasih nama yang spesifik". `Language.ts` lalu mengimpor `Date.ts` (untuk `switchMonths_`). Karena `Array.ts` mengimpor `Language.ts` (untuk `localize`), terjadi circular import `Array.ts → Language.ts → Date.ts → initArray()` sebelum `KArray` dibuat. Akibatnya semua tes gagal (`Cannot access 'KArray' before initialization`), dan paket npm/JSR juga rusak.
- Percobaan pertama: `Date.ts` mendaftarkan `switchMonths_` ke `Language.ts` lewat `onLanguageChange_` saat file dimuat, dan file GAS-nya diberi nama `0_Language.js` supaya dimuat lebih dulu. Ini ditolak karena di kompact-auto `Language.js` digabung ke `JS-Language.js` (nama master), yang dimuat **setelah** `JS-Date.js`. Pendaftaran saat file dimuat lalu menyentuh `const` yang belum dibuat, dan library MASTER gagal dimuat.

## Keputusan

- `Math.ts` berisi `roundup`, `rounddown`, `diff`, `sum`, `subtract`, `max`, `min`. `Operation.ts` tidak ada lagi. Nama dan perilaku fungsi lama tidak berubah.
- `LanguageBase.ts` (baru, tidak mengimpor apa pun): `languages`, `getLanguage`, `localize`, `setCurrentLanguage_`, `localeLanguage_`. Semua file yang butuh `localize` mengimpornya dari sini.
- `Language.ts`: hanya `setLanguage`. File ini mengimpor `LanguageBase.ts` dan `Date.ts`, dan memanggil `switchMonths_` **di dalam body** `setLanguage`. Tidak ada kode top-level yang memanggil file lain, jadi urutan muat file GAS tidak berpengaruh (j-kompact sendiri maupun kompact-auto).

## Alternatif yang ditolak

- `setLanguage` dikembalikan ke `Date.ts`: ditolak pengguna (namanya umum, bukan khusus tanggal).
- Pendaftaran `onLanguageChange_` + `0_Language.js`: rusak di kompact-auto (lihat Konteks).
- Mengganti nama `JS-Language.js` di kompact-auto, atau mengatur urutan lewat `filePushOrder` clasp: melanggar nama file master, atau membuat library bergantung pada urutan file yang bisa berubah tanpa disadari.
- Mengembalikan `Operation.ts` demi struktur master di kompact-auto: ditolak pengguna ("tetap di Math.ts").

## Konsekuensi

- kompact-auto saat menaikkan j-kompact ke 0.17.0: `FILE_OF` perlu `'LanguageBase.js': 'JS-Language.js'` (tanpa itu build gagal dengan "No library file for the j-kompact file(s)"). Entri `'Operation.js'` tidak dipakai lagi, dan `sum` / `subtract` / `max` pindah dari `JS-Operation.js` ke `JS-Math.js`. Ini beda dari struktur master yang diterima.
- Pemakai yang menyalin `dist/gas` manual: `Operation.js` harus dihapus dari project (isinya sekarang di `Math.js`; kalau dua-duanya ada, fungsinya terdeklarasi dua kali), dan `LanguageBase.js` harus ditambahkan.

## Dampak ke API publik

- Tidak ada nama publik yang berubah: `setLanguage`, `getLanguage`, `localize`, `languages`, `sum`, `subtract`, `max` tetap diekspor dari `index`. Baru: `min`, `diff` (minor).
- `0.17.0` (minor): ada fungsi baru, dan `match` (`@experimental`) berubah bentuk parameternya.
