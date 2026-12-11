// Penyusun scenarios/semeru-2021-12-04.json (T09). Jalankan dari root repo:
//   node tools/konten-semeru/siapkan-sumber.mjs   (sekali, mengisi data/sumber-t09/)
//   node tools/konten-semeru/susun-skenario.mjs
// Folder sumber bisa diganti lewat env SUMBER_T09. Lihat tools/konten-semeru/README.md.
// Teks MAGMA disalin langsung dari payload snapshot (keluaran snapshot:show, UTF-8),
// teks non-MAGMA dari halaman sumber resmi (HTML -> teks tanpa tag). Geometri dihitung
// dengan modul turf yang sama dengan apps/web/src/fasil/lapisan.ts.
import fs from "node:fs";
import { createRequire } from "node:module";
const REPO = process.cwd();
const req = createRequire(REPO + "/package.json");
const { circle } = req("@turf/circle");
const { sector } = req("@turf/sector");
const { lineSliceAlong } = req("@turf/line-slice-along");
const { distance } = req("@turf/distance");

const S = process.env.SUMBER_T09 ?? "data/sumber-t09";
const KEY_VAR_P10 = "61d33cc5042312146dad60311145f23763b4fabf333ad414539ccc757b4c82f8"; // VAR halaman 10 (30 Nov–5 Des)
const KEY_VEN_P1 = "f33a3f55af714dc9b77c4ba1a60823f4f44f6f7330d2a613213a98969edb1806";
const KEY_VEN_P2 = "50f270fea235c03c96bb68c9008c8fd4d6823bee6f82de910779658444803e89";
const snap = (k) => JSON.parse(fs.readFileSync(`${S}/snap/${k}.txt`, "utf8"));
const varP10 = snap(KEY_VAR_P10).data;
const venAll = [...snap(KEY_VEN_P1).data.map((r) => [KEY_VEN_P1, r]), ...snap(KEY_VEN_P2).data.map((r) => [KEY_VEN_P2, r])];
const VAR = (n) => { const r = varP10.find((x) => x.laporan_terakhir.noticenumber === n); if (!r) throw new Error("VAR " + n); return r; };
const VEN = (dt) => { const x = venAll.find(([, r]) => r.local_datetime === dt); if (!x) throw new Error("VEN " + dt); return x; };

// ---------- waktu ----------
const wibKeUtc = (s) => new Date(s.replace(" ", "T") + "+07:00").toISOString().replace(".000Z", "Z");
const MAGMA = "MAGMA Indonesia, PVMBG";

// ---------- VAR ----------
function periodeVar(r) {
  // "Laporan 24 Jam ... Tanggal 2021-12-03 pukul 00:00-24:00 WIB."
  const m = r.share.description.match(/Tanggal (\d{4}-\d{2}-\d{2}) pukul (\d{2}):(\d{2})-(\d{2}):(\d{2}) WIB/);
  const [, tgl, h1, m1, h2, m2] = m;
  const dasar = Date.parse(tgl + "T00:00:00+07:00");
  const mulai = new Date(dasar + (+h1 * 60 + +m1) * 60000).toISOString().replace(".000Z", "Z");
  const selesai = new Date(dasar + (+h2 * 60 + +m2) * 60000).toISOString().replace(".000Z", "Z");
  return { mulai, selesai };
}
const judulVar = (r) => r.share.description.replace(/ https?:\/\/\S+$/, "");
function teksVar(r) {
  const l = r.laporan_terakhir;
  return [
    judulVar(r),
    `Visual: ${l.visual.deskripsi}`,
    `Klimatologi: ${l.klimatologi.deskripsi}`,
    `Gempa:\n${l.gempa.deskripsi.join("\n")}`,
  ].join("\n");
}
function butirVar(id, n, jenis) {
  const r = VAR(n);
  const p = periodeVar(r);
  const b = {
    id, jenis, teks: teksVar(r),
    sumber: { lembaga: MAGMA, judul: judulVar(r), url: r.share.url, rujukanSnapshot: KEY_VAR_P10 },
    diketahuiPada: p.selesai, jenisWaktu: "periode", periode: p,
  };
  if (jenis === "peristiwa") b.waktuKejadian = p.selesai;
  return b;
}
function butirRekVar(id, n) {
  const r = VAR(n); const p = periodeVar(r);
  return {
    id, jenis: "rekomendasi", teks: r.laporan_terakhir.rekomendasi,
    sumber: { lembaga: MAGMA, judul: `Rekomendasi dalam ${judulVar(r)}`, url: r.share.url, rujukanSnapshot: KEY_VAR_P10 },
    diketahuiPada: p.selesai, jenisWaktu: "periode", periode: p,
  };
}
function butirStatusVar(id, n) {
  const r = VAR(n); const p = periodeVar(r);
  if (r.gunung_api.status !== 2) throw new Error("status bukan 2");
  return {
    id, jenis: "info_saat_itu", teks: "Level II (Waspada)",
    sumber: { lembaga: MAGMA, judul: `Tingkat aktivitas dalam ${judulVar(r)}`, url: r.share.url, rujukanSnapshot: KEY_VAR_P10 },
    diketahuiPada: p.selesai, jenisWaktu: "periode", periode: p,
    diolah: "Teks level diolah dari kode gunung_api.status = 2 pada VAR ini; penulisannya mengikuti field tingkat_aktivitas pada VEN MAGMA untuk kode yang sama.",
  };
}

// ---------- VEN ----------
function waktuFotoVen(r) {
  const m = r.foto && r.foto.match(/VEN_[A-Z]+(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})\.png$/);
  if (!m) return null;
  const t = Date.parse(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}+07:00`);
  const k = Date.parse(r.iso_datetime);
  return t >= k && t < k + 24 * 3600e3 ? new Date(t).toISOString().replace(".000Z", "Z") : null;
}
function tahuVen(r) {
  const foto = waktuFotoVen(r);
  if (foto) return { diketahuiPada: foto, catatanWaktu: "perkiraan waktu terbit dari nama berkas foto VEN" };
  return {
    diketahuiPada: new Date(Date.parse(r.iso_datetime) + 30 * 60e3).toISOString().replace(".000Z", "Z"),
    catatanWaktu: "perkiraan: waktu kejadian + 30 menit (waktu terbit tidak tercatat)",
  };
}
const judulVen = (r) => `VEN Gunung Api Semeru ${r.local_datetime.slice(0, 16)} WIB`;
function butirVen(id, dt, jenis) {
  const [key, r] = VEN(dt);
  if (wibKeUtc(r.local_datetime) !== r.iso_datetime) throw new Error("iso tidak cocok " + dt);
  return {
    id, jenis, teks: r.deskripsi.visual,
    sumber: { lembaga: MAGMA, judul: judulVen(r), url: r.share.url, rujukanSnapshot: key },
    ...tahuVen(r), jenisWaktu: "kejadian", waktuKejadian: r.iso_datetime,
  };
}
function butirVenField(id, dt, field, jenis) {
  const [key, r] = VEN(dt);
  const teks = field === "tingkat_aktivitas" ? r.tingkat_aktivitas : r.rekomendasi;
  return {
    id, jenis, teks,
    sumber: { lembaga: MAGMA, judul: `${field === "rekomendasi" ? "Rekomendasi" : "Tingkat aktivitas"} dalam ${judulVen(r)}`, url: r.share.url, rujukanSnapshot: key },
    ...tahuVen(r), jenisWaktu: "kejadian", waktuKejadian: r.iso_datetime,
  };
}

// ---------- halaman sumber non-MAGMA ----------
function teksHalaman(f) {
  let h = fs.readFileSync(`${S}/web/${f}.html`, "utf8");
  h = h.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "");
  h = h.replace(/<(br|\/p|\/div|\/li|\/h\d|\/tr)[^>]*>/gi, "\n").replace(/<[^>]+>/g, "");
  const ent = { "&nbsp;": " ", "&amp;": "&", "&quot;": '"', "&#39;": "'", "&lt;": "<", "&gt;": ">", "&rsquo;": "’", "&lsquo;": "‘", "&ldquo;": "“", "&rdquo;": "”", "&ndash;": "–", "&mdash;": "—" };
  h = h.replace(/&[a-z]+;|&#\d+;/g, (m) => ent[m] ?? (m.startsWith("&#") ? String.fromCharCode(+m.slice(2, -1)) : m));
  return h.split("\n").map((s) => s.replace(/\s+/g, " ").trim()).filter(Boolean);
}
const HAL = {};
function paragraf(f, awal) {
  HAL[f] ??= teksHalaman(f);
  const hit = HAL[f].filter((l) => l.startsWith(awal));
  if (hit.length !== 1) throw new Error(`paragraf "${awal}" di ${f}: ${hit.length} kecocokan`);
  return hit[0];
}
const SUMBER = {
  pr428: { lembaga: "Kementerian ESDM", judul: "Siaran Pers Nomor 428.Pers/04/SJI/2021: Aktivitas Vulkanik Gunung Semeru, Jawa Timur 4 Desember 2021", url: "https://www.esdm.go.id/id/media-center/arsip-berita/aktivitas-vulkanik-gunung-semeru-jawa-timur-4-desember-2021" },
  pr431: { lembaga: "Kementerian ESDM", judul: "Siaran Pers Nomor 431.Pers/04/SJI/2021: Pascaerupsi Gunungapi Semeru, Masyarakat Diimbau Beraktivitas di Luar Radius 1 Km dari Kawah dan 5 Km Arah Bukaan Kawah Sektor Selatan-Tenggara", url: "https://www.esdm.go.id/id/media-center/arsip-berita/pascaerupsi-gunungapi-semeru-masyarakat-diimbau-beraktivitas-di-luar-radius-1-km-dari-kawah-dan-5-km-arah-bukaan-kawah-sektor-selatan-tenggara" },
  pr451: { lembaga: "Kementerian ESDM", judul: "Siaran Pers Nomor 451.Pers/04/SJI/2021: Kepala PVMBG : Waspadai Awan Panas, Erupsi Sekunder dan Lahar", url: "https://www.esdm.go.id/id/media-center/arsip-berita/kepala-pvmbg-waspadai-awan-panas-erupsi-sekunder-dan-lahar" },
  pr463: { lembaga: "Kementerian ESDM", judul: "Siaran Pers Nomor 463.Pers/04/SJI/2021: Status Gunung Semeru Naik Menjadi Level III (SIAGA), Jarak Rawan Bencana Diperluas", url: "https://www.esdm.go.id/id/media-center/arsip-berita/status-gunung-semeru-naik-menjadi-level-iii-siaga-jarak-rawan-bencana-diperluas" },
  pr22: { lembaga: "Kementerian ESDM", judul: "Siaran Pers Nomor 22.Pers/04/SJI/2022: Badan Geologi Terbitkan Pemutakhiran Peta Kawasan Rawan Bencana Gunung Api Semeru", url: "https://www.esdm.go.id/id/media-center/arsip-berita/badan-geologi-terbitkan-pemutakhiran-peta-kawasan-rawan-bencana-gunung-api-semeru" },
  bnpb04: { lembaga: "BNPB", judul: "Aktifitas Awan Panas Guguran (APG) Gunung Semeru Berdampak pada Masyarakat di Kecamatan Pronojiwo, Kabupaten Lumajang", url: "https://www.bnpb.go.id/berita/aktifitas-awan-panas-guguran-apg-gunung-semeru-berdampak-pada-masyarakat-di-kecamatan-pronojiwo-kabupaten-lumajang-" },
  bnpb09: { lembaga: "BNPB", judul: "[Update] - Hari Kelima Paska Erupsi Semeru, Tim Gabungan Temukan Total 43 Korban Meninggal Dunia", url: "https://www.bnpb.go.id/berita/-update-hari-kelima-paska-erupsi-semeru-tim-gabungan-temukan-total-43-korban-meninggal-dunia" },
  permen15: { lembaga: "Kementerian ESDM", judul: "Peraturan Menteri ESDM Nomor 15 Tahun 2011 tentang Pedoman Mitigasi Bencana Gunungapi, Gerakan Tanah, Gempa Bumi, dan Tsunami, Lampiran I", url: "https://jdih.esdm.go.id/storage/document/permen%20ESDM%2015%202011.pdf" },
};
// Waktu terbit halaman (UTC). Jam tercantum di halaman BNPB; halaman ESDM hanya tanggal -> akhir hari tayang (23.59.59 WIB).
const TERBIT = {
  pr428: "2021-12-05T16:59:59Z", // tayang "Minggu, 5 Desember 2021", dokumen bertanggal 4 Des 2021, jam tidak tercantum
  pr431: "2021-12-05T16:59:59Z",
  pr451: "2021-12-11T16:59:59Z",
  pr463: "2021-12-17T16:59:59Z",
  pr22: "2022-01-14T16:59:59Z",
  bnpb04: "2021-12-04T11:31:00Z", // 04 Des 2021 18:31 WIB
  bnpb09: "2021-12-09T09:02:00Z", // 09 Des 2021 16:02 WIB
  permen15: "2011-09-09T16:59:59Z", // ditetapkan dan diundangkan 9 September 2011, jam tidak tercantum
};
const CATATAN_TERBIT_HARI = "jam terbit tidak tercantum di halaman sumber; dipakai akhir hari tayang (23.59 WIB)";
function butirHal(id, f, awal, jenis, extra = {}) {
  const b = { id, jenis, teks: paragraf(f, awal), sumber: { ...SUMBER[f] }, diketahuiPada: TERBIT[f], jenisWaktu: "terbit", ...extra };
  if (f !== "bnpb04" && f !== "bnpb09" && !b.catatanWaktu) b.catatanWaktu = CATATAN_TERBIT_HARI;
  return b;
}

// ---------- Permen 15/2011 (teks hasil OCR PDF JDIH, galat OCR dibetulkan; WAJIB dicek tim terhadap PDF) ----------
const PERMEN = {
  peringatan: "Peringatan dini terhadap tingkat aktivitas gunungapi kepada masyarakat dikeluarkan oleh Kementerian Energi dan Sumber Daya Mineral, disampaikan melalui pemerintah daerah sesuai dengan Prosedur Tetap yang ditetapkan oleh Kepala Badan Geologi.",
  waspada: "b. Waspada\nBerdasarkan hasil pengamatan secara visual dan/atau instrumental mulai teramati atau terekam gejala peningkatan aktivitas gunungapi. Pada beberapa gunungapi dapat terjadi erupsi, tetapi hanya menimbulkan ancaman bahaya di sekitar pusat erupsi berdasarkan karakteristik masing-masing gunungapi.",
  mengungsi: "4) pada tingkat Awas, masyarakat segera mengungsi berdasarkan perintah dari pemerintah daerah sesuai rekomendasi teknis dari Kementerian Energi dan Sumber Daya Mineral.",
  tanggap: "Kegiatan tanggap darurat letusan gunungapi dari Kementerian Energi dan Sumber Daya Mineral antara lain melakukan pemantauan lebih intensif terhadap aktivitas gunungapi, berkoordinasi dengan pemerintah daerah dan/atau Badan Penanggulangan Bencana Daerah, dan melakukan diseminasi kepada masyarakat dalam upaya penyelamatan.",
  awanPanas: "1. Saat terjadi awan panas\nMasyarakat menjauhkan diri dari kawasan rawan bencana awan panas terutama di lembah sungai dan sekitarnya.",
  hujanAbu: "5. Saat terjadi hujan abu\nMasyarakat menjauhkan diri dari kawasan rawan bencana hujan abu atau berlindung di dalam bangunan permanen beratap kokoh, menggunakan masker, dan kaca mata.",
};
const BAGIAN_PERMEN = {
  peringatan: "Lampiran I, angka 4 (Pemantauan dan peringatan dini bencana gunungapi)",
  waspada: "Lampiran I, angka 4 huruf b (tingkat aktivitas Waspada)",
  mengungsi: "Lampiran I, angka 5 huruf b butir 4) (kewaspadaan masyarakat di kawasan rawan bencana II)",
  tanggap: "Lampiran I, bagian B (Saat Tanggap Darurat)",
  awanPanas: "Lampiran I, bagian B angka 1",
  hujanAbu: "Lampiran I, bagian B angka 5",
};
const butirPermen = (id, k) => ({
  id, jenis: "info_saat_itu", teks: PERMEN[k],
  sumber: { ...SUMBER.permen15, judul: `${SUMBER.permen15.judul}, ${BAGIAN_PERMEN[k]}` },
  diketahuiPada: TERBIT.permen15, jenisWaktu: "terbit", catatanWaktu: "ditetapkan dan diundangkan 9 September 2011; jam tidak tercantum",
});

// ---------- geometri ----------
const PUNCAK = [112.92, -8.108]; // koordinat Semeru di payload MAGMA (latitude -8.108, longitude 112.92)
const ww = JSON.parse(fs.readFileSync(`${S}/web/ww.json`, "utf8"));
const way = (id) => ww.elements.find((e) => e.id === id).geometry.map((p) => [p.lon, p.lat]);
const hulu = way(1009765181); // alur tanpa nama, hulu 2,6 km tenggara puncak
const hilir = way(1212099054); // "Kali Rejati" di OSM; melintas di bawah jembatan "Besuk Kobo'an" (Gladak Perak)
const sama = (a, b) => Math.abs(a[0] - b[0]) < 1e-7 && Math.abs(a[1] - b[1]) < 1e-7;
if (!sama(hulu[hulu.length - 1], hilir[0])) throw new Error("ruas OSM tidak bersambung");
const garisSungai = { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [PUNCAK, ...hulu, ...hilir.slice(1)].map(([x, y]) => [+x.toFixed(6), +y.toFixed(6)]) } };
const km = (a, b) => distance(a, b, { units: "kilometers" });
const panjang = (c) => c.slice(1).reduce((s, p, i) => s + km(c[i], p), 0);
function jalur(kmJalur) {
  const potong = lineSliceAlong(garisSungai, 0, kmJalur, { units: "kilometers" });
  potong.geometry.coordinates = potong.geometry.coordinates.map(([x, y]) => [+x.toFixed(6), +y.toFixed(6)]);
  return { type: "Feature", properties: { label: "ilustrasi", panjangKm: +panjang(potong.geometry.coordinates).toFixed(2) }, geometry: potong.geometry };
}
function bulat(fc) { // kurangi presisi koordinat
  const r = (c) => (typeof c[0] === "number" ? [+c[0].toFixed(6), +c[1].toFixed(6)] : c.map(r));
  for (const f of fc.features) f.geometry.coordinates = r(f.geometry.coordinates);
  return fc;
}
const zona = bulat({
  type: "FeatureCollection",
  features: [
    circle(PUNCAK, 1, { units: "kilometers", steps: 64, properties: { label: "perkiraan bentuk", bagian: "lingkaran", radiusKm: 1 } }),
    sector(PUNCAK, 5, 135, 180, { units: "kilometers", steps: 64, properties: { label: "perkiraan bentuk", bagian: "sektor", radiusKm: 5, bearingDari: 135, bearingKe: 180 } }),
  ],
});
const kolom0512 = bulat({ type: "FeatureCollection", features: [circle(PUNCAK, 0.3, { units: "kilometers", steps: 32, properties: { tinggiM: 500 } })] });
const titik = (lon, lat, nama) => ({ type: "FeatureCollection", features: [{ type: "Feature", properties: { nama }, geometry: { type: "Point", coordinates: [lon, lat] } }] });

const OSM = { lembaga: "OpenStreetMap", judul: "Data OpenStreetMap (© kontributor OpenStreetMap, ODbL), diambil 11 Des 2026", url: "https://www.openstreetmap.org/copyright" };
const sumberVar0312 = { lembaga: MAGMA, judul: `Rekomendasi dalam ${judulVar(VAR("202112032400"))}`, url: VAR("202112032400").share.url, rujukanSnapshot: KEY_VAR_P10 };

const lapisanPeta = [
  { id: "zona-rek-level2", jenis: "poligon", geojson: zona, label: "Zona rekomendasi 1 km + 5 km", sumber: sumberVar0312, ilustrasi: true },
  { id: "alur-besuk-kobokan", jenis: "garis", geojson: garisSungai, label: "Alur Besuk Kobokan (OSM)", sumber: OSM, ilustrasi: true },
  { id: "jalur-apg-4km-pr428", jenis: "garis", geojson: jalur(4), label: "Awan panas 4 km (PR 428, sementara)", sumber: { ...SUMBER.pr428 }, ilustrasi: true },
  { id: "jalur-apg-11km-pr451", jenis: "garis", geojson: jalur(11), label: "Awan panas 11 km (PR 451, 11 Des)", sumber: { ...SUMBER.pr451 }, ilustrasi: true },
  { id: "kolom-abu-ven-0512-0503", jenis: "kolom", geojson: kolom0512, label: "Kolom abu ±500 m (VEN 5 Des 05.03)", sumber: { lembaga: MAGMA, judul: judulVen(VEN("2021-12-05 05:03:00")[1]), url: VEN("2021-12-05 05:03:00")[1].share.url, rujukanSnapshot: KEY_VEN_P2 }, ilustrasi: true },
  { id: "lokasi-bnpb-kamarkajang", jenis: "titik", geojson: titik(113.028891, -8.176212, "Kamarkajang"), label: "Kamar Kajang (BNPB 9 Des)", sumber: { ...SUMBER.bnpb09 }, ilustrasi: true },
  { id: "lokasi-bnpb-curah-kobokan", jenis: "titik", geojson: titik(113.005197, -8.171296, "Curah Kobokan"), label: "Curah Kobokan (BNPB 9 Des)", sumber: { ...SUMBER.bnpb09 }, ilustrasi: true },
];

// ---------- tahap ----------
const LAP_TAHAP = ["zona-rek-level2", "alur-besuk-kobokan"];
const kameraDekat = { zoom: 13, pitch: 60, bearing: 315 };
const LOK = {
  puncak: { nama: "Puncak Semeru", lon: PUNCAK[0], lat: PUNCAK[1] },
  tambang: { nama: "Alur Besuk Kobokan, hulu jembatan Gladak Perak", lon: 113.015836, lat: -8.177373 },
  curahkobokan: { nama: "Dusun Curah Kobokan, Desa Supiturang", lon: 113.005197, lat: -8.171296 },
  sumberwuluh: { nama: "Desa Sumberwuluh, Kec. Candipuro", lon: 113.044656, lat: -8.185369 },
  gladak: { nama: "Jembatan Gladak Perak, jalan Lumajang–Malang", lon: 113.019303, lat: -8.181508 },
  kamarkajang: { nama: "Dusun Kamarkajang, Desa Sumberwuluh", lon: 113.028891, lat: -8.176212 },
};

const DISKUSI_UMUM = "Siapa yang berwenang memberi rekomendasi teknis, dan siapa yang berwenang memerintahkan warga mengungsi?";

const tahap = [
  {
    id: "t0-pembuka", judul: "Pembuka: Sabtu, 4 Desember 2021 pagi", waktu: "2021-12-03T23:00:00Z",
    tokoh: "", lokasi: LOK.puncak, kamera: { zoom: 11, pitch: 55, bearing: 315 },
    butir: [butirStatusVar("t0-status", "202112032400"), butirRekVar("t0-rek", "202112032400")],
    timerDetik: 60, lapisan: LAP_TAHAP,
    panduan: [],
    pertanyaanDiskusi: ["Dari layar ini, apa saja yang kamu ketahui tentang Semeru pada Sabtu pagi itu?"],
  },
  {
    id: "t1-pagi", judul: "Sabtu pagi: laporan 1–3 Desember sudah terbit", waktu: "2021-12-03T23:00:00Z",
    tokoh: "Penambang pasir yang biasa bekerja di aliran Besuk Kobokan", lokasi: LOK.tambang, kamera: kameraDekat,
    butir: [
      butirVar("t1-var-0112", "202112012400", "info_saat_itu"),
      butirVar("t1-var-0212", "202112022400", "info_saat_itu"),
      butirVar("t1-var-0312", "202112032400", "info_saat_itu"),
      butirRekVar("t1-rek", "202112032400"),
    ],
    pertanyaan: "Sabtu pagi, kamu bersiap berangkat menambang. Apa yang kamu lakukan hari ini?",
    pilihan: [
      { id: "A", teks: "Berangkat menambang seperti biasa." },
      { id: "B", teks: "Berangkat, tetapi bekerja di bagian sungai yang lebih jauh dari puncak." },
      { id: "C", teks: "Cari kabar dulu: tanya pos pengamatan, perangkat desa, atau cek kanal resmi." },
      { id: "D", teks: "Tidak menambang hari ini." },
    ],
    timerDetik: 60, lapisan: LAP_TAHAP,
    panduan: [butirPermen("t1-pd-waspada", "waspada"), butirPermen("t1-pd-peringatan", "peringatan")],
    pertanyaanDiskusi: [
      "Baris mana di laporan 1–3 Desember yang menurutmu paling penting untuk penambang? Mengapa?",
      "Lokasi tokoh ada di dalam atau di luar zona rekomendasi di peta? Jaraknya dihitung aplikasi, bukan informasi resmi PVMBG.",
      DISKUSI_UMUM,
    ],
  },
  {
    id: "t2-siang", judul: "Sabtu 13.30 WIB: sedang bekerja di sungai", waktu: "2021-12-04T06:30:00Z",
    tokoh: "Penambang pasir yang sedang bekerja di aliran Besuk Kobokan", lokasi: LOK.tambang, kamera: kameraDekat,
    butir: [butirVar("t2-var-0312", "202112032400", "info_saat_itu"), butirRekVar("t2-rek", "202112032400")],
    pertanyaan: "Pukul 13.30 WIB kamu sedang bekerja di sungai. Laporan resmi terbaru yang terbit adalah laporan 3 Desember. Apa yang kamu lakukan sekarang?",
    pilihan: [
      { id: "A", teks: "Tetap bekerja, karena belum ada perintah apa pun." },
      { id: "B", teks: "Naik ke tempat yang lebih tinggi dan menjauh dari aliran sungai." },
      { id: "C", teks: "Cari kabar dulu: tanya pos pengamatan, perangkat desa, atau cek aplikasi resmi." },
      { id: "D", teks: "Pulang dan bersiap mengungsi bersama keluarga." },
    ],
    timerDetik: 60, lapisan: LAP_TAHAP,
    panduan: [butirPermen("t2-pd-peringatan", "peringatan"), butirPermen("t2-pd-tanggap", "tanggap")],
    pertanyaanDiskusi: [
      "Informasi resmi apa yang tersedia pada jam ini? Informasi apa yang belum tersedia?",
      "Dari mana saja seorang penambang bisa mendapat kabar terbaru di lapangan?",
      DISKUSI_UMUM,
    ],
  },
  {
    id: "t3-1450", judul: "Sabtu 14.47–14.50 WIB: sinyal di pos pengamatan", waktu: "2021-12-04T07:50:00Z",
    tokoh: "Warga yang sedang di rumah", lokasi: LOK.curahkobokan, kamera: kameraDekat,
    butir: [
      butirHal("t3-bnpb-1447", "bnpb04", "Kronologi kejadian yang diamati dari Pos Pengamatan Gunung Api", "peristiwa", { jenisWaktu: "kejadian", waktuKejadian: "2021-12-04T07:47:00Z" }),
      butirVen("t3-ven-1450", "2021-12-04 14:50:00", "peristiwa"),
      butirRekVar("t3-rek", "202112032400"),
    ],
    pertanyaan: "Kamu di rumah di Dusun Curah Kobokan. Apa yang kamu lakukan sekarang?",
    pilihan: [
      { id: "A", teks: "Tetap di rumah dan menunggu kabar." },
      { id: "B", teks: "Keluar melihat ke arah sungai." },
      { id: "C", teks: "Menghubungi perangkat desa atau BPBD untuk menanyakan keadaan." },
      { id: "D", teks: "Mengajak keluarga menjauh dari aliran sungai." },
    ],
    timerDetik: 60, lapisan: LAP_TAHAP,
    panduan: [butirPermen("t3-pd-awanpanas", "awanPanas"), butirPermen("t3-pd-peringatan", "peringatan")],
    pertanyaanDiskusi: [
      "Kartu peristiwa di tahap ini dicatat kapan, dan terbit kapan? Apa artinya bagi orang yang berada di lokasi pada jam itu?",
      "Bagian mana dari rekomendasi yang berlaku yang menyebut lembah sungai?",
      DISKUSI_UMUM,
    ],
  },
  {
    id: "t4-1520", judul: "Sabtu 15.10–15.20 WIB: abu teramati menuju Besuk Kobokan", waktu: "2021-12-04T08:20:00Z",
    tokoh: "Perangkat desa", lokasi: LOK.sumberwuluh, kamera: kameraDekat,
    butir: [
      butirHal("t4-bnpb-1510", "bnpb04", "Pada pukul 15.10 WIB, PPGA Pos Gunung Sawur", "peristiwa", { jenisWaktu: "kejadian", waktuKejadian: "2021-12-04T08:10:00Z" }),
      butirHal("t4-bnpb-1520", "bnpb04", "JAKARTA - Gunung Semeru mengalami peningkatan aktivitas vulkanik", "peristiwa", { jenisWaktu: "kejadian", waktuKejadian: "2021-12-04T08:20:00Z" }),
      butirRekVar("t4-rek", "202112032400"),
    ],
    pertanyaan: "Kamu perangkat desa di Desa Sumberwuluh. Apa yang kamu lakukan untuk warga sekarang?",
    pilihan: [
      { id: "A", teks: "Menunggu arahan dari kecamatan atau BPBD sebelum bertindak." },
      { id: "B", teks: "Mengumumkan ke warga agar menjauh dari aliran sungai." },
      { id: "C", teks: "Menghubungi BPBD dan pos pengamatan untuk meminta informasi." },
      { id: "D", teks: "Mendatangi warga di dekat sungai satu per satu." },
    ],
    timerDetik: 60, lapisan: LAP_TAHAP,
    panduan: [butirPermen("t4-pd-mengungsi", "mengungsi"), butirPermen("t4-pd-tanggap", "tanggap"), butirPermen("t4-pd-awanpanas", "awanPanas")],
    pertanyaanDiskusi: [
      "Apa beda peran PVMBG, BPBD, dan perangkat desa pada jam ini?",
      "Saluran apa yang dimiliki perangkat desa untuk menyampaikan informasi ke warga dengan cepat?",
      DISKUSI_UMUM,
    ],
  },
  {
    id: "t5-malam", judul: "Sabtu 19.00 WIB: imbauan BPBD sudah tersiar", waktu: "2021-12-04T12:00:00Z",
    tokoh: "Pengendara di jalan Lumajang–Malang", lokasi: LOK.gladak, kamera: kameraDekat,
    butir: [
      butirHal("t5-bnpb-imbauan", "bnpb04", "Sebagai respon cepat dari adanya kejadian guguran awan panas", "info_saat_itu"),
      butirHal("t5-bnpb-pengungsian", "bnpb04", "Tim BPBD Kabupaten Lumajang saat ini tengah mengupayakan", "info_saat_itu"),
      butirRekVar("t5-rek", "202112032400"),
    ],
    pertanyaan: "Malam itu kamu berkendara di jalan Lumajang–Malang dan mendekati jembatan di atas Besuk Kobokan. Apa yang kamu lakukan?",
    pilihan: [
      { id: "A", teks: "Tetap melanjutkan perjalanan lewat jalan ini." },
      { id: "B", teks: "Berhenti dan mencari informasi kondisi jalan dari petugas atau kanal resmi." },
      { id: "C", teks: "Putar balik dan mencari jalan lain." },
      { id: "D", teks: "Menepi di tempat yang jauh dari aliran sungai dan menunggu." },
    ],
    timerDetik: 60, lapisan: LAP_TAHAP,
    panduan: [butirPermen("t5-pd-hujanabu", "hujanAbu"), butirPermen("t5-pd-tanggap", "tanggap")],
    pertanyaanDiskusi: [
      "Imbauan di tahap ini dikeluarkan oleh lembaga apa? Apa bedanya dengan rekomendasi PVMBG?",
      "Informasi apa yang kamu butuhkan sebelum melintasi jembatan di atas sungai yang berhulu di puncak?",
      DISKUSI_UMUM,
    ],
  },
  {
    // Tahap 6 disetujui ketua tim (11 Des 2026): waktu = batasRekonstruksi, laporan berperiode yang baru terbit pagi itu.
    id: "t6-pagi", judul: "Minggu 06.00 WIB: laporan semalam sudah terbit", waktu: "2021-12-04T23:00:00Z",
    tokoh: "Warga yang semalam menginap di titik pengungsian", lokasi: LOK.kamarkajang, kamera: kameraDekat,
    butir: [
      butirVar("t6-var-0412", "202112042400", "peristiwa"),
      butirVen("t6-ven-0412-2359", "2021-12-04 23:59:00", "peristiwa"),
      butirVen("t6-ven-0512-0503", "2021-12-05 05:03:00", "peristiwa"),
      butirVar("t6-var-0512-0006", "202112050000", "peristiwa"),
      butirRekVar("t6-rek", "202112050000"),
    ],
    pertanyaan: "Minggu pagi. Rumahmu ada di dekat aliran Besuk Kobokan dan kamu ingin melihat keadaannya. Apa yang kamu lakukan?",
    pilihan: [
      { id: "A", teks: "Pulang sekarang untuk melihat rumah." },
      { id: "B", teks: "Menunggu kabar dari perangkat desa atau BPBD sebelum pulang." },
      { id: "C", teks: "Membaca dulu laporan resmi terbaru, lalu memutuskan." },
      { id: "D", teks: "Tetap di tempat pengungsian hari ini." },
    ],
    timerDetik: 60, lapisan: [...LAP_TAHAP, "kolom-abu-ven-0512-0503"],
    panduan: [butirPermen("t6-pd-awanpanas", "awanPanas"), butirPermen("t6-pd-mengungsi", "mengungsi")],
    pertanyaanDiskusi: [
      "Laporan mana yang baru terbit pagi ini? Apa isinya yang belum diketahui pada Sabtu sore?",
      "Butir rekomendasi mana yang berkaitan dengan area yang terkena awan panas?",
      DISKUSI_UMUM,
    ],
  },
];

// ---------- debrief ----------
// VAR 4 Des, VEN 23.59, VEN 05.03, dan VAR 5 Des 00-06 sudah tampil di tahap 6 (id unik), jadi tidak diulang di sini.
const debriefButir = [
  butirHal("d-pr428-kronologi", "pr428", "Pada 1 Desember 2021 terjadi awan panas guguran", "terbit_kemudian"),
  butirHal("d-pr428-analisis", "pr428", "Pengamatan visual menunjukkan pemunculan guguran", "terbit_kemudian"),
  butirHal("d-pr431-wa", "pr431", "\"Sudah ada peningkatan (aktivitas Gunungapi Semeru) pada tanggal 1 Desember 2021.", "terbit_kemudian"),
  butirHal("d-pr431-pos", "pr431", "PVMBG melalui Pos Pengamatan Gunungapi Semeru melakukan pemantauan", "terbit_kemudian"),
  butirHal("d-bnpb09-lokasi", "bnpb09", "JAKARTA - Hari ke lima paska erupsi Gunung Semeru", "terbit_kemudian"),
  butirHal("d-bnpb09-korban", "bnpb09", "Rangkuman laporan dari tim pencarian dan pertolongan di lapangan per pukul 12.00 WIB", "terbit_kemudian"),
  butirHal("d-pr451-landaan", "pr451", "Pusat Vulkanologi dan Mitigasi Bencana Geologi (PVMBG), Badan Geologi Kementerian ESDM telah melakukan pemeriksaan lapangan", "terbit_kemudian"),
  butirHal("d-pr463-level3", "pr463", "Badan Geologi Kementerian Energi dan Sumber Daya Mineral (ESDM) menaikkan status Gunung Semeru", "terbit_kemudian"),
  butirVenField("d-ven-1812-status", "2021-12-18 18:42:00", "tingkat_aktivitas", "terbit_kemudian"),
  butirVenField("d-ven-1812-rek", "2021-12-18 18:42:00", "rekomendasi", "terbit_kemudian"),
  butirHal("d-pr22-krb", "pr22", "\"Dari pemetaan atau revisi yang kami lakukan memang ada perubahan-perubahan", "terbit_kemudian"),
];

const konflikSumber = [
  { hal: "Geometri lapisan peta buatan aplikasi", versi: ["Zona: lingkaran 1 km + sektor 5 km sudut 135°–180° (tenggara sampai selatan) dari koordinat puncak MAGMA", "Alur Besuk Kobokan: way OSM 1009765181 + 1212099054 (\"Kali Rejati\"), ruas puncak–hulu alur 2,6 km digambar lurus", "Titik Curah Kobokan dan Kamarkajang: node dusun OSM"], dipakai: "Semua berlabel ilustrasi/perkiraan bentuk di peta; jarak berlabel dihitung aplikasi." },
  { hal: "Penulisan sektor arah bukaan kawah pada rekomendasi Level II", versi: ["VAR/VEN MAGMA: \"sektor tenggara -  selatan\"", "ESDM PR 428: \"sektor selatantenggara\"", "ESDM PR 431 dan PR 451: \"sektor selatan-tenggara\""], dipakai: "Teks VAR MAGMA verbatim di setiap tahap. Bentuk sektor di peta 135°–180° (tenggara sampai selatan), perkiraan bentuk pilihan tim." },
  { hal: "Nama sungai terakhir dalam rekomendasi PR 428", versi: ["ESDM PR 428: \"Besuk Sarat\"", "ESDM PR 431, PR 451, PR 463: \"Besuk Sat\""], dipakai: "Tidak dipakai di tahap (rekomendasi tahap memakai VAR MAGMA). Kutipan tetap apa adanya bila ditampilkan." },
  { hal: "Nama dan desa dusun Curah Kobokan", versi: ["BNPB 4 Des 2021: \"Desa Sapiturang\"", "OpenStreetMap: dusun \"Curahkobokan\" di Desa Supiturang", "Sebagian media: Curah Kobokan di Desa Sumberwuluh"], dipakai: "Teks BNPB verbatim; nama lokasi tokoh dan titik debrief mengikuti OSM (Dusun Curah Kobokan, Desa Supiturang)." },
  { hal: "Waktu dan amplitudo kejadian 4 Des siang", versi: ["BNPB mengutip PPGA Pos Gunung Sawur: sinyal mulai 14.47 WIB, amplitudo maksimal 20 milimeter; APG mengarah ke Besuk Kobokan 15.20 WIB", "VEN MAGMA: erupsi 14.50 WIB, amplitudo maksimum 25.0 mm, durasi sementara +/- 5160.0 detik"], dipakai: "Keduanya ditampilkan dengan sumber masing-masing (tahap 3 dan 4)." },
  { hal: "Waktu terbit ESDM PR 428", versi: ["Dokumen: \"Tanggal: 4 Desember 2021\"", "Halaman situs ESDM: \"Minggu, 5 Desember 2021\" tanpa jam"], dipakai: "Akhir hari tayang (5 Des 2021 23.59 WIB), sehingga melewati batasRekonstruksi; PR 428 (getaran banjir 13.30, APG 4 km) hanya di debrief sebagai terbit kemudian." },
  { hal: "Jarak luncur awan panas 4 Des 2021", versi: ["ESDM PR 428: 4 km dari puncak, \"sebaran dan jarak luncur detail belum dapat dipastikan\"", "ESDM PR 451 (11 Des 2021): landaan awan panas mencapai 11 km"], dipakai: "Keduanya hanya di debrief, berlabel terbit kemudian." },
  { hal: "Entitas HTML pada field klimatologi VAR", versi: ["Payload API MAGMA: \"&deg;C\""], dipakai: "Ditampilkan apa adanya sesuai payload (tidak diubah menjadi °C)." },
  { hal: "Status di VAR berupa kode angka", versi: ["VAR MAGMA: gunung_api.status = 2", "VEN MAGMA 4 Des 2021 14.50 WIB: tingkat_aktivitas \"Level II (Waspada)\""], dipakai: "Status pembuka ditulis \"Level II (Waspada)\" dengan label diolah dari kode VAR 3 Des 2021 (VEN 14.50 baru terbit ±17.22 WIB)." },
];

const skenario = {
  id: "semeru-2021-12-04",
  versi: "0.1.0-draf",
  gunung: { kode: "SMR", nama: "Semeru", lon: PUNCAK[0], lat: PUNCAK[1] },
  tanggalKejadian: "4 Des 2021",
  zonaWaktu: "Asia/Jakarta",
  batasRekonstruksi: "2021-12-04T23:00:00Z",
  tahap,
  debrief: {
    butir: debriefButir,
    lapisan: ["zona-rek-level2", "alur-besuk-kobokan", "jalur-apg-4km-pr428", "jalur-apg-11km-pr451", "kolom-abu-ven-0512-0503", "lokasi-bnpb-kamarkajang", "lokasi-bnpb-curah-kobokan"],
    pertanyaanDiskusi: [
      "Informasi mana yang tersedia saat itu, dan mana yang baru terbit kemudian?",
      "Di tahap mana pilihan kelompok paling berbeda dari rekomendasi resmi yang berlaku? Apa yang membuat berbeda?",
      "Apa yang ingin kamu ubah dari caramu mencari dan membaca informasi resmi gunung api?",
      "Siapa saja yang perlu kamu hubungi di daerahmu bila status atau rekomendasi gunung api berubah?",
    ],
  },
  lapisanPeta,
  konflikSumber,
  atribusiPeta: ["MAGMA Indonesia, PVMBG", "Alur sungai dan titik lokasi: © kontributor OpenStreetMap (ODbL)"],
};

fs.writeFileSync(`${REPO}/scenarios/semeru-2021-12-04.json`, JSON.stringify(skenario, null, 2) + "\n");
console.log("ditulis. panjang garis sungai", panjang(garisSungai.geometry.coordinates).toFixed(2), "km; jarak sepanjang garis ke jembatan:",
  (() => { const c = garisSungai.geometry.coordinates; let s = 0, best = [1e9, 0]; for (let i = 1; i < c.length; i++) { s += km(c[i - 1], c[i]); const d = km(c[i], [113.019303, -8.181508]); if (d < best[0]) best = [d, s]; } return best.map((x) => x.toFixed(2)).join(" km dari garis, sepanjang "); })());
console.log("jalur 4 km", jalur(4).properties.panjangKm, "jalur 11 km", jalur(11).properties.panjangKm);
console.log("jarak tambang ke garis:", Math.min(...garisSungai.geometry.coordinates.map((p) => km(p, [LOK.tambang.lon, LOK.tambang.lat]))).toFixed(3));
