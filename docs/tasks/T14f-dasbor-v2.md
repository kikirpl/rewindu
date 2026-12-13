# T14f: Dasbor MUARA V2 (pengungkapan bertahap)

**Status:** selesai 13 Des 2026 (branch `task/T14f-dasbor-v2`). Claude Code, Opus 5.5 (sesi utama), dari spesifikasi "MUARA Dashboard UI/UX Redesign Specification (V2)" ketua tim. Melanjutkan T14e, bukan membangun ulang.

## Tata letak

- Kepala satu baris: merek | PARTICIPANTS, RESPONSES, TIMELINE | status sesi, kode ruang, Tutup sesi. Banner REPLAY HISTORIS tetap, lebih kecil (huruf kapital).
- Ruang kerja dua kolom (±61% / 39%): kiri simulasi 3D + pemilih lapisan + linimasa tahap; kanan panel kontekstual yang bergulir sendiri.
- Titik keputusan selebar layar di bawah: pertanyaan, skenario, kartu pilihan (satu baris di layar lebar), progres; REVEAL RESULTS dan CONTINUE bertumpuk di kanan.

## Fitur baru

| Fitur | Perilaku |
|---|---|
| Linimasa tahap | Titik per tahap voting: selesai (teal), sekarang (cincin, `aria-current`), mendatang (kosong). Jam hanya untuk tahap yang sudah dicapai: server kini mengirim `linimasa` = waktu tahap 1..tahapIndex. Tahap mendatang tanpa jam (tidak dikarang, tidak bocor). |
| Pemilih lapisan | Chip lapisan jadi tombol tekan (`aria-pressed`); menyembunyikan lapisan `lapisan-<id>` di peta lewat `visibility`. Hanya tampilan, bukan status sesi. "HAZARD LAYERS OFF" bila semua disembunyikan. |
| Panel kontekstual | DECISION REVIEW (setelah hasil dibuka), OFFICIAL RECOMMENDATION · HISTORIS, DISCUSSION POINTS (maks. 3, sisanya "MORE"), LIVE POLL RESULTS (jumlah, persen, unanswered; per peran di "VIEW BY ROLE"), EVENT INFORMATION (tanggal, waktu simulasi, laporan MAGMA terkait, sumber; data lengkap di "VIEW EVENT DATA"). Debrief: PUBLISHED LATER · DEBRIEF di atas. |
| Pengungkapan bertahap | `details` bawaan HTML. Status buka/tutup disimpan per sesi/tahap, jadi tidak menutup sendiri saat suara baru masuk. |
| Ulasan keputusan | "Pilihan terbanyak: X (n dari N peserta)", pratinjau rekomendasi resmi (setelah dibuka), dan pertanyaan refleksi netral. Tidak ada kata benar/salah (tes). |
| Status | "RESPONSES COMPLETE" bila semua sudah memilih; sebelum voting dibuka hitungan tampil "–", bukan 0. |

## Integritas data

- Rekomendasi dan teks resmi **tidak diringkas ulang**. "Ringkasan" adalah pratinjau verbatim yang dipotong tampilannya (CSS line-clamp, 3 baris); teks lengkap beserta sumber, waktu, dan tautan ada di "VIEW FULL ...".
- Urutan pembukaan per fase tetap dari `bolehTampil` (rekomendasi setelah hasil, panduan dan pertanyaan diskusi setelah "Buka kewenangan", terbit kemudian hanya di debrief). Tes kebocoran lama tetap lulus.
- Legenda "Yang tampil di peta" (label ilustrasi/perkiraan bentuk) tetap ada di "VIEW EVENT DATA" di setiap fase; label juga ada di chip lapisan.

## Tes

+1 tes server (linimasa tanpa tahap mendatang), +10 tes web (`test/fasil-v2.test.ts`); 2 tes lama disesuaikan (hitungan "–" sebelum voting, urutan bagian debrief). Total 445 lulus (shared 14, server 312, web 113, tools 6). Uji layar Edge headless 1600×900 dengan 28 peserta tiruan sampai debrief, termasuk klik chip lapisan: 0 galat konsol.

## Risiko

- Pratinjau 3 baris bisa memotong di tengah kalimat; teks lengkap satu klik di bawahnya.
- Keputusan T14e (hitungan langsung, amber/hijau, tema gelap, nama MUARA) tetap berlaku.
