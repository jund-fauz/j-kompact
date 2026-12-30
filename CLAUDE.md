# j-kompact

- **JANGAN mengubah file sebelum pengguna menyuruh dengan jelas** (mis. "terapkan", "kerjain", "benerin", "gas").
  - Pertanyaan ("klo skrg?", "knp bs gitu?") dan rencana ("gw mau bikin ...") BUKAN perintah mengedit: jawab, tunjukkan potongan kodenya di chat, lalu tunggu. Ini termasuk README, tes, dan file sementara di dalam repo.
  - Pengguna sering sedang mengedit file yang sama. Cek `git status` dan `git diff` sebelum mengedit; perubahan yang belum di-commit adalah milik pengguna dan tidak boleh ditimpa, dibuang, atau di-restore tanpa izin.
- **Rule utama: IKUTIN MASTER-LIBRARY** (`../master-library`). Nama, struktur, perilaku, dan apa yang terlihat dari luar harus sama dengan master-library. Jangan mengarang, menambah, mengganti nama, atau menyembunyikan apa pun sendiri. Kalau memang harus berbeda, tanya dulu sebelum menulis kodenya ([0001](notes/decisions/0001-ikuti-master-library.md)). Perbedaan yang sudah diputuskan ada di `notes/decisions/`.
- Aturan fluent-ts "default ikuti Laravel" tidak berlaku di sini. Method bawaan JS dan method yang sudah ada tidak ditimpa; nama method baru wajib disetujui pengguna ([0011](notes/decisions/0011-method-collection-laravel.md)).
- Build GAS (`bun run build:gas`) tanpa bundler, dan `src/` tidak boleh memakai private field `#x` ([0007](notes/decisions/0007-build-gas-tanpa-bundler.md)).
- **JSDoc hasil build GAS WAJIB dipahami 100% oleh OpenIDEA dengan plugin Apps Script terpasang** (mengalahkan gaya master), bukan lagi WebStorm. Cek dengan TypeScript 7 dan 5.9, lihat [0020](notes/decisions/0020-jsdoc-gas-terbaca-openidea.md).
- **Dokumentasi (README.md dan README.id.md) WAJIB menjelaskan SEMUA fungsionalitas setiap function/method, tanpa fitur tersembunyi satu pun**: setiap parameter dan setiap opsi (`options`) dijelaskan satu per satu (gunanya, nilai default, efeknya), termasuk perilaku khusus (mis. jenis input yang diterima, nilai kembalian untuk tiap kasus, mutasi in-place atau tidak, beda dengan method bawaan JS yang mirip). **WAJIB: setiap key `options` (dan parameter object lain) dideskripsikan satu per satu: kegunaannya, nilai default-nya, dan efek tiap nilainya.** Tidak boleh ada key yang hanya disebut namanya atau default-nya saja. Kalau kode berubah, README ikut diperbarui.
- `getOptions` dan helper lain yang hanya untuk dipakai internal ditandai `@internal` di JSDoc.
- **Tidak boleh ada type `any`** di `src/`, `tests/`, `scripts/`, `global.d.ts` (termasuk `as any` dan `KArray<any>`). Type wajib sesuai perilaku runtime: generic kalau hasil bergantung input, `unknown` hanya untuk nilai yang memang bisa apa saja ([0017](notes/decisions/0017-tanpa-any.md)).
- Deklarasi type di `src/<nama>.types.ts` ([0009](notes/decisions/0009-tipe-di-file-types.md)); `tsconfig` target `ES2025` ([0010](notes/decisions/0010-target-es2025.md)).

## 📝 Notes (WAJIB)

**Baca `notes/gotchas.md` sebelum mulai kerja.** Setiap kali sesuatu gagal dengan cara yang tidak jelas atau butuh beberapa kali coba, catat di sana (gejala, sebab, cara yang benar).

Catat setiap keputusan, temuan, dan catatan kerja di `notes/` (lihat `notes/README.md`):
- Keputusan desain di `notes/decisions/NNNN-judul-singkat.md` (konteks, keputusan, alternatif yang ditolak, konsekuensi, **dampak ke API publik/SemVer**). Jangan menulis ulang keputusan lama; buat yang baru yang menggantikannya.
- Kerja harian, hasil tes, masalah, dan langkah berikutnya di `notes/journal/YYYY-MM-DD.md`.
- Perbarui indeks di `notes/README.md` setiap menambah file.
