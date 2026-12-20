# Jebakan yang sudah pernah ditemui

Baca file ini sebelum mulai kerja, supaya masalah yang sama tidak dipecahkan ulang. Setiap kali menemukan jebakan baru (perintah yang gagal dengan cara yang tidak jelas, perilaku alat yang aneh, atau solusi yang butuh beberapa kali coba), tambahkan di sini: gejala, sebab, dan cara yang benar.

## Google Apps Script

- **`Date.ts` memanggil `initKArray` saat dimuat**, jadi di GAS `Array.js` harus dimuat lebih dulu, sama seperti `JS-Array.js` sebelum `JS-Date.js` di master. (Dipindah dari `CLAUDE.md`.)
- **`build:gas` menghapus semua `import`**, jadi dependency npm tidak ikut ke `dist/gas`. `dayjs` aman karena hanya dipakai di luar Apps Script (di sana `Utilities.formatDate`). Dependency yang juga dibutuhkan di Apps Script (`big.js`, [0011](decisions/0011-method-collection-laravel.md)) harus disalin sebagai file sendiri dan dimuat lebih dulu.

## JavaScript

- **`toSorted`, `toReversed`, `with`, `toSpliced` selalu mengembalikan `Array` biasa**, bukan `KArray`: menurut spesifikasi ES2023 keempatnya memakai `ArrayCreate`, bukan `Symbol.species` (dicek di bun 1.4.5). `slice`, `map`, `filter`, `concat`, `flat`, `flatMap`, `splice` tetap `KArray`.
- **`toSorted()` tanpa callback mengurutkan sebagai teks**: `[3, 1, 10, 2]` jadi `[1, 10, 2, 3]`.
