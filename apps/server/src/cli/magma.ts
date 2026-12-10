import { parseArgs } from "node:util";
import { createMagmaClient } from "../magma/client.js";
import { tarikSnapshot, type InfoGagal, type JenisSnapshot } from "../magma/snapshot.js";
import { ambilStatusTerkini, perbaruiStatus } from "../magma/status.js";
import type { Konteks, Perintah } from "./konteks.js";

const JENIS_VALID = ["var", "ven", "vona", "press"];

function klien(k: Konteks) {
  return createMagmaClient({ config: k.config.magma, db: k.db(), jam: k.jam, fetch: k.fetch, log: () => undefined });
}

const snapshot: Perintah = {
  ringkas: "snapshot --kode SMR --mulai YYYY-MM-DD --selesai YYYY-MM-DD --jenis var,ven,vona,press",
  async jalankan(argv, k) {
    const { values } = parseArgs({
      args: argv,
      options: {
        kode: { type: "string" },
        mulai: { type: "string" },
        selesai: { type: "string" },
        jenis: { type: "string", default: "var,ven,vona,press" },
      },
    });
    if (!values.kode || !values.mulai || !values.selesai) throw new Error("Wajib: --kode, --mulai, --selesai");
    const jenis = values.jenis!.split(",").map((s) => s.trim().toLowerCase());
    const salah = jenis.filter((j) => !JENIS_VALID.includes(j));
    if (salah.length) throw new Error(`Jenis tidak dikenal: ${salah.join(", ")} (valid: ${JENIS_VALID.join(", ")})`);
    const gagal: InfoGagal[] = [];
    const hasil = await tarikSnapshot(klien(k), k.db(), {
      kode: values.kode,
      mulai: values.mulai,
      selesai: values.selesai,
      jenis: jenis as JenisSnapshot[],
      jam: k.jam,
      padaGagal: (i) => gagal.push(i),
    });
    const gagalJenis = new Set(gagal.map((g) => g.jenis));
    k.cetak("jenis\trecord");
    for (const j of jenis) k.cetak(`${j}\t${hasil[j] ?? 0}${gagalJenis.has(j) ? " (tidak lengkap)" : ""}`);
    for (const g of gagal) {
      const lokasi = g.page ? `halaman ${g.page}` : g.path;
      k.cetak(`GAGAL: ${g.jenis.toUpperCase()} ${lokasi} → HTTP ${g.status} (data jenis ini belum lengkap; jalankan ulang nanti)`);
    }
    for (const j of jenis) {
      if (!hasil[j] && !gagalJenis.has(j)) k.cetak(`PERINGATAN: 0 record ${j.toUpperCase()} untuk ${values.kode} pada rentang ini`);
    }
    if (gagal.length) throw new Error(`${gagal.length} permintaan gagal pada jenis ${[...gagalJenis].join(", ")}; data belum lengkap`);
  },
};

const snapshotList: Perintah = {
  ringkas: "snapshot:list [--kode SMR]",
  jalankan(argv, k) {
    const { values } = parseArgs({ args: argv, options: { kode: { type: "string" } } });
    const baris = (values.kode
      ? k.db().prepare("select * from magma_snapshot where volcano_code = ? order by endpoint, id").all(values.kode)
      : k.db().prepare("select * from magma_snapshot order by endpoint, id").all()) as Record<string, unknown>[];
    for (const b of baris) {
      k.cetak(`${b.request_key}\t${b.endpoint}\t${b.params_json}\t${b.http_status}\t${b.retrieved_at}`);
    }
    k.cetak(`${baris.length} snapshot`);
  },
};

const snapshotShow: Perintah = {
  ringkas: "snapshot:show --key <request_key>",
  jalankan(argv, k) {
    const { values } = parseArgs({ args: argv, options: { key: { type: "string" } } });
    if (!values.key) throw new Error("Wajib: --key");
    const b = k.db().prepare("select payload_json from magma_snapshot where request_key = ?").get(values.key) as
      | { payload_json: string }
      | undefined;
    if (!b) throw new Error(`Snapshot dengan request_key ${values.key} tidak ditemukan`);
    k.cetak(b.payload_json);
  },
};

const magmaStatus: Perintah = {
  ringkas: "magma:status",
  jalankan(_argv, k) {
    const db = k.db();
    const klienMagma = klien(k);
    const hari = k.jam.now().toISOString().slice(0, 10);
    const pakai = db.prepare("select request_count from magma_usage where day_utc = ?").get(hari) as
      | { request_count: number }
      | undefined;
    const s = klienMagma.tokenManager.status();
    k.cetak(JSON.stringify({ ...s, kredensialDiisi: !!(k.config.magma.appId && k.config.magma.secretKey), kuotaHariIni: pakai?.request_count ?? 0, batasHarian: 5000 }, null, 2));
    if (!k.config.magma.appId || !k.config.magma.secretKey) {
      k.cetak("Catatan: kredensial MAGMA belum diisi di .env. Aplikasi tetap berjalan dari snapshot.");
    }
  },
};

const resetTidakAktif: Perintah = {
  ringkas: "magma:reset-tidak-aktif",
  jalankan(_argv, k) {
    klien(k).tokenManager.resetTidakAktif();
    k.cetak("Tanda kredensial tidak aktif dan token lama dihapus. Tidak ada login. Login baru berikutnya tetap mengikuti batas 1 kali per 60 menit.");
  },
};

const statusRefresh: Perintah = {
  ringkas: "status:refresh --kode SMR",
  async jalankan(argv, k) {
    const { values } = parseArgs({ args: argv, options: { kode: { type: "string" } } });
    if (!values.kode) throw new Error("Wajib: --kode");
    const status = await perbaruiStatus(klien(k), k.db(), k.jam);
    const s = ambilStatusTerkini(k.db(), values.kode, k.config.statusTtlMenit, k.jam);
    k.cetak(`HTTP ${status}; diambil pada ${s.diambilPada}; kedaluwarsa=${s.kedaluwarsa}`);
    k.cetak(JSON.stringify(s.data, null, 2));
  },
};

const wmsFetch: Perintah = {
  ringkas: "wms:fetch --layer <nama> --bbox ...",
  jalankan() {
    throw new Error("wms:fetch belum tersedia: nama layer KRB belum diberikan panitia (plan.md: lapisan dilewati).");
  },
};

export const perintahMagma: Record<string, Perintah> = {
  snapshot,
  "snapshot:list": snapshotList,
  "snapshot:show": snapshotShow,
  "magma:status": magmaStatus,
  "magma:reset-tidak-aktif": resetTidakAktif,
  "status:refresh": statusRefresh,
  "wms:fetch": wmsFetch,
};
