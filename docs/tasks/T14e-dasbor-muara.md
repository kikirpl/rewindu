# T14e: Dasbor fasilitator "MUARA / Volcanic Learning"

**Status:** selesai 13 Des 2026 (branch `task/T14e-dasbor-muara`). Dikerjakan Claude Code, Opus 5.5 (sesi utama), atas permintaan ketua tim, dari spesifikasi desain "MUARA / Volcanic Learning Dashboard" beserta gambar referensinya.

## Apa yang berubah

Layar fasilitator (`/fasil`) disusun ulang menjadi dasbor ruang komando gelap:

| Bagian | Isi |
|---|---|
| Kepala | Merek "MUARA / VOLCANIC LEARNING", gunung + tanggal kejadian, "SESSION ACTIVE" (titik hijau), kode ruang, tombol "Tutup sesi" |
| Statistik | PARTICIPANTS (peserta tersambung), RESPONSES (sudah memilih/total), TIMELINE (tahap voting/jumlah tahap voting) |
| Simulation environment | Peta 3D MapLibre yang sudah ada (bukan Three.js), lencana fase (PAUSED, INTRO, STANDBY, ...), lalu bilah "3D TERRAIN VIEW · SEMERU" dan "HAZARD LAYERS ON" dengan chip lapisan aktif (label "ilustrasi"/"perkiraan bentuk" tetap ada) |
| Decision point | "DECISION POINT 0n", lencana "AWAITING ANSWERS" (amber) dan timer, pertanyaan, baris "Skenario: ...", kartu pilihan (huruf, teks, jumlah suara), progres "21 of 28 participants responded" + "75% responded" |
| Kontrol | REVEAL RESULTS (kunci voting lalu buka hasil, satu klik) dan CONTINUE (langkah berikutnya, dengan keterangan kecil langkah apa) |
| Panel kanan | Tetap: rekomendasi resmi, panduan, peristiwa, info, status saat itu, hasil per peran, legenda peta, panel cache MAGMA |

Setelah hasil dibuka, pilihan dengan suara terbanyak diberi bingkai teal dan tag "MOST SELECTED". Tidak ada kata benar/salah/skor (tes menjaga).

## Keputusan yang menggantikan aturan sebelumnya

Ketua tim memilih "desain penuh sesuai spesifikasi" setelah diberi tahu konfliknya. Dicatat di `PROGRESS.md`:

1. **FR-006 diganti:** selama voting, layar fasil menampilkan jumlah suara per pilihan secara langsung. Server kini mengirim `sesi:hasil` ke ruang fasil pada fase `voting` dan `terkunci` (setiap kali `sesi:jumlah` dikirim). Ponsel peserta tetap tidak menerima distribusi (tes server).
2. **Warna:** lencana "AWAITING ANSWERS" amber dan "SESSION ACTIVE" hijau, sesuai spesifikasi, walau dekat dengan warna level Waspada dan Normal (Konstitusi Prinsip II). Grafik hasil per peran tetap biru–indigo.
3. **Tema gelap** biru dongker untuk layar fasil, menggantikan tema terang T14. Ponsel peserta tetap tema terang (`warna.css` tidak diubah; token ditimpa di `fasil/style.css`).
4. **Nama MUARA / Volcanic Learning** di layar fasil. Ponsel peserta, README, dan dokumen lain masih bernama Rewindu.

Yang **tidak** diubah: banner "REPLAY HISTORIS ...", atribusi, label ilustrasi, aturan diketahui-pada, urutan fase server, peta MapLibre luring, tanpa React/Tailwind (tidak ada paket baru).

## Tes

- Server: tes FR-006 lama diganti tes T14e (fasil menerima hitungan selama voting, peserta tidak); dua tes hasil menunggu hitungan akhir.
- Web: `test/fasil-dasbor.test.ts` (12 tes: statistik, persen, terbanyak, kontrol, lencana, kepala, bilah lapisan, titik keputusan, tombol). Tes `renderBawah` lama dihapus bersama bilah bawahnya.
- Semua tes: 434 lulus (shared 14, server 311, web 103, tools 6).
- Uji layar Edge headless pada db salinan tanpa token, 28 peserta tiruan, 1600×900 dan 1920×1080: alur lobi sampai rekomendasi tahap 3 lewat tombol REVEAL RESULTS/CONTINUE, 0 galat konsol.

## Risiko

- Hitungan langsung di layar proyektor bisa membuat peserta ikut mayoritas (alasan FR-006 dulu).
- Amber dan hijau bisa dibaca juri sebagai warna level (Prinsip II, Ketentuan Teknis §8).
- Proyektor di ruangan terang membuat latar gelap tampak abu-abu (alasan tema terang T14).
- Dokumen (spec FR-006, PANDUAN_FASILITATOR, panduan demo juri) masih menyebut tombol lama ("Kunci voting", "Buka hasil") dan nama Rewindu.
