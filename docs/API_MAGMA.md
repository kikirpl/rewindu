# Pemakaian API MAGMA

Ringkasan endpoint yang dipakai Rewindu dan alasannya. Diisi lengkap di Task 4, termasuk hasil uji go/no-go 11 Des 2026.

- Semua panggilan dari backend (Ketentuan Teknis §2.6). Login maks. 1 kali per jam; token disimpan dan dipakai ulang.
- Kredensial hanya di `.env` laptop server, tidak pernah di repo.
