# 0012. JSDoc hasil build GAS wajib terbaca WebStorm

- Tanggal: 2026-12-22
- Status: Digantikan oleh [0020](0020-jsdoc-gas-terbaca-openidea.md)

## Konteks

Hasil build kompact-auto (berisi kode j-kompact) dipakai pengguna di WebStorm lewat plugin `D:/PROGRAM/@Tools/internal-tools/@Jetbrains/apps-script-plugin`. WebStorm membaca JSDoc dengan engine-nya sendiri, bukan TypeScript. Dipindah dari `CLAUDE.md` pada 2026-12-23; isinya tidak diubah.

## Keputusan

- JSDoc hasil build GAS WAJIB dipahami 100% oleh WebStorm. Ini mengalahkan gaya master: `typeof X` dipertahankan (WebStorm membaca `X` sebagai tipe lain).
- Engine JSDoc WebStorm tidak membaca: `number extends X`, panjang tuple (`T['length']`), tuple spread, indexed access pada `typeof` nilai, `extends typeof X` di conditional type, conditional type di dalam argumen generic, dan `? U` (nama tipe setelah `?`; build memberi kurung otomatis).
- Type di `src/*.types.ts` ditulis dalam bentuk yang lolos (lihat komentar `NestedArray`, `ToKObject`, `ConvertedValue`, `ShortMonth`), dengan test `expectTypeOf` kalau bentuknya menduplikasi data.
- Uji dengan WebStorm MCP (`get_file_problems` / `get_symbol_info` pada file pemanggil). Folder `dist` tidak dianalisis WebStorm: salin ke folder sementara dan tulis file uji lewat tool WebStorm, karena perubahan lewat shell tidak selalu terbaca.

## Alternatif yang ditolak

- Mengikuti gaya JSDoc master apa adanya: sebagian tidak terbaca WebStorm.

## Konsekuensi

- Type baru harus dicek di WebStorm, bukan hanya `tsc`.

## Dampak ke API publik / SemVer

Tidak ada; hanya bentuk JSDoc hasil build.
