# Hasil Audit Keamanan Dependensi

Lampiran wajib Ketentuan Teknis §7.2. Dijalankan di root repo pada 11 Des 2026 (Node v24.14.0, npm 11.19.1). **Wajib diulang 13 Des 2026 setelah feature freeze** dan hasilnya diganti di sini.

## `npm audit --omit=dev` (dependensi runtime)

```text
found 0 vulnerabilities
```

## `npm audit` (termasuk dependensi pengembangan)

```text
found 0 vulnerabilities
```

## Catatan

- Temuan lama `ws` di dalam `engine.io-client` (GHSA-37g9-w4hg-h9qr) sudah ditutup lewat `overrides` `engine.io-client` → `ws ^8.23.2` (T04e, lihat `PROGRESS.md`).
- SBOM CycloneDX: `docs/sbom.json` (`npm sbom --omit=dev --sbom-format cyclonedx`).
- Ringkasan lisensi seluruh paket produksi: `docs/KOMPONEN.md`.
