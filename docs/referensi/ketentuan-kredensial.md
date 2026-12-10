# Ketentuan Kredensial API (dari email panitia)

Disalin dari email pengiriman kredensial panitia, **tanpa** App ID dan Secret Key. Kredensial asli hanya ada di email ketua tim dan di `.env` laptop server.

- Satu tim hanya memiliki satu pasang kredensial. Dilarang membagikannya kepada pihak di luar tim.
- Login dan seluruh permintaan ke API wajib dari sisi server (backend). Jangan simpan Secret Key di kode sumber, repositori publik, maupun aplikasi sisi klien. Gunakan environment variable.
- Login dibatasi 1 permintaan per jam per kredensial. Simpan token dan gunakan kembali.
- Terapkan cache; dilarang polling dengan interval kurang dari 3 detik.
- Kredensial yang terbuka ke publik, hilang, atau disalahgunakan akan dicabut. Segera lapor ke panitia melalui kanal resmi jika hal itu terjadi.
- Kredensial berlaku sampai 14 Desember 2026 pukul 07.00 WIB.

Dokumentasi API: https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW

Cara Rewindu memenuhinya: lihat `docs/PANDUAN_DATA_MAGMA.md` dan constitution Prinsip V.
