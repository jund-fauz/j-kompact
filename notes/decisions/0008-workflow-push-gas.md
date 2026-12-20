# 0008. Workflow `push-gas.yml`

- Tanggal: 2026-12-19
- Status: Diterima

## Konteks

Library Apps Script harus diperbarui setiap ada perubahan. Dipindah dari `CLAUDE.md` pada 2026-12-20; isinya tidak diubah.

## Keputusan

`.github/workflows/push-gas.yml`: setiap push ke `main` (src/scripts berubah) build `dist/gas` lalu `clasp push --force` ke project Apps Script. Push tag `v*` juga build + push, lalu `clasp create-version "<tag>"` (izin pengguna: versi Apps Script dibuat CI hanya saat ada tag baru, bukan di push `main` biasa), lalu angka badge Google Apps Script di kedua README dinaikkan ke versi terbaru (`clasp list-versions`) dan di-commit ke `main` oleh `github-actions[bot]` (`[skip ci]`). Secret: `GAS_SCRIPT_ID` (script ID) dan `CLASPRC_JSON` (isi `D:/PROGRAM/@Tools/internal-tools/.clasprc.json`, format clasp 3). Manifest `appsscript.json` diambil dari project-nya (`clasp pull`), bukan dari repo.

## Alternatif yang ditolak

- Push manual dengan `clasp`.

## Konsekuensi

- Setiap push ke `main` yang mengubah `src/` langsung jadi versi Apps Script baru.

## Dampak ke API publik/SemVer

Tidak ada.
