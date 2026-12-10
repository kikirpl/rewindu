# T07: Akses fasilitator

**Status:** selesai, branch `task/T07-akses-fasilitator`
**Penanggung jawab di tim (yang menjelaskan ke juri):** (diisi tim)

## Apa yang dibuat

Modul kode akses fasilitator (dibuat lewat CLI, disimpan sebagai hash, bisa kedaluwarsa dan dicabut) dan sesi login 8 jam berbasis token acak. Dipakai oleh route login fasilitator dan middleware auth di task server berikutnya.

## Kenapa begini

Constitution Prinsip VII dan spec FR-050/051: akses fasilitator terbatas dan dapat dicabut. Admin hanya lewat CLI di laptop server, jadi tidak ada endpoint admin di jaringan. Cookie `Secure` hanya bila HTTPS karena hotspot lokal memakai http.

## File yang terlibat

| File | Isinya |
|---|---|
| `apps/server/src/auth/kode-akses.ts` | buat, verifikasi, cabut kode (scrypt + salt 16 byte, `timingSafeEqual`) |
| `apps/server/src/auth/sesi-auth.ts` | token sesi 32 byte (sha256 disimpan), `cekSesiAuth`, `opsiCookie` |
| `apps/server/src/cli/kode.ts` | handler `code:create`, `code:revoke`, `code:list` |
| `apps/server/src/cli/index.ts` | dispatcher berbasis tabel perintah |
| `apps/server/test/auth.test.ts` | tes |

## Cara kerja

1. `code:create --label "Guru SMPN 1" --hari 7` membuat kode 10 karakter, mencetaknya sekali, menyimpan hash scrypt dan salt.
2. Login: `verifikasiKodeAkses` memeriksa kode terhadap semua kode aktif (belum kedaluwarsa, belum dicabut). Bila cocok, `buatSesiAuth` mengembalikan token untuk cookie.
3. Setiap permintaan: `cekSesiAuth` menghitung sha256 token, mencari di `auth_session`, dan menolak bila lewat 8 jam atau kodenya dicabut.

## Bukti: tes yang menjaga

| Tes | Yang dibuktikan |
|---|---|
| kode ditampilkan sekali dan disimpan sebagai hash | database tidak memuat kode asli |
| kode kedaluwarsa atau dicabut ditolak | masa berlaku dan pencabutan |
| sesi auth dari kode yang dicabut tidak berlaku lagi | pencabutan memutus sesi yang berjalan |
| sesi auth kedaluwarsa setelah 8 jam | batas sesi |
| opsiCookie | `secure` mengikuti HTTPS |
| CLI code:create/list/revoke | kode dicetak sekali, tidak muncul di list |

## Keputusan yang diambil saat implementasi

- Alfabet kode `ABCDEFGHJKMNPQRSTUVWXYZ23456789` (tanpa 0/O/1/I/L), diekspor sebagai `ALFABET_KODE`. Plan belum mendefinisikan alfabet kode ruang; task lain bisa memakai ulang konstanta ini. Risiko: bila kode ruang memakai alfabet lain, perlu disamakan.
- `buatKodeAkses` dan `cabutKodeAkses` menerima `jam` opsional (default `jamSistem`) agar tes deterministik.
- Verifikasi memeriksa semua kode aktif tanpa berhenti dini; jumlah kode kecil sehingga biaya scrypt dapat diterima.

## Komponen baru

Tidak ada (hanya `node:crypto`).

## Kemungkinan pertanyaan juri

1. **Kalau database bocor, apakah kode akses terbaca?** Tidak, hanya hash scrypt dengan salt per kode.
2. **Kode dicabut, sesi yang sedang login bagaimana?** Langsung tidak berlaku pada permintaan berikutnya.
