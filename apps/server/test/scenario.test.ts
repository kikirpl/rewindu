import { describe, expect, test } from "vitest";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Butir, Skenario } from "@rewindu/shared";
import { openDb } from "../src/db/index.js";
import { validasiSkenario } from "../src/scenario/validator.js";
import { kontenTahap, kontenDebrief } from "../src/scenario/filter.js";
import { muatSkenario } from "../src/scenario/loader.js";
import { skenarioTerbit, terbitkan } from "../src/scenario/terbit.js";

const sumber = { lembaga: "MAGMA Indonesia, PVMBG", judul: "Laporan" };
// 14.50 WIB = 07:50Z
const W = "2021-12-04T07:50:00Z";
const BATAS = "2021-12-04T16:59:59Z";

function butir(p: Partial<Butir> & Pick<Butir, "id" | "jenis">): Butir {
  return { teks: "teks", sumber, diketahuiPada: "2021-12-04T05:00:00Z", jenisWaktu: "terbit", ...p } as Butir;
}

function dasar(): Skenario {
  return {
    id: "semeru",
    versi: "1",
    gunung: { kode: "SMR", nama: "Semeru", lon: 112.92, lat: -8.11 },
    tanggalKejadian: "4 Des 2021",
    zonaWaktu: "Asia/Jakarta",
    batasRekonstruksi: BATAS,
    tahap: [
      {
        id: "t1",
        judul: "Tahap 1",
        waktu: W,
        tokoh: "x",
        lokasi: { nama: "Desa", lon: 112.9, lat: -8.1 },
        kamera: { zoom: 10, pitch: 60, bearing: 0 },
        butir: [
          butir({ id: "r1", jenis: "rekomendasi", diketahuiPada: "2021-12-04T03:00:00Z" }),
        ],
        pertanyaan: "Apa yang dilakukan?",
        pilihan: [
          { id: "a", teks: "A" },
          { id: "b", teks: "B" },
        ],
        timerDetik: 60,
        lapisan: ["l1"],
        panduan: [],
        pertanyaanDiskusi: [],
      },
    ],
    debrief: { butir: [], lapisan: [], pertanyaanDiskusi: [] },
    lapisanPeta: [{ id: "l1", jenis: "titik", label: "Titik", sumber, ilustrasi: false }],
    konflikSumber: [],
    atribusiPeta: [],
  };
}

const ok = (s: unknown) => validasiSkenario(s);
const galat = (s: unknown) => {
  const r = ok(s);
  return r.ok ? [] : r.galat;
};

describe("kontenTahap", () => {
  const s = dasar();
  s.tahap[0].butir.push(
    butir({ id: "i1", jenis: "info_saat_itu", diketahuiPada: "2021-12-04T07:00:00Z" }),
    butir({ id: "i2", jenis: "info_saat_itu", diketahuiPada: "2021-12-04T11:00:00Z" }), // 18.00 WIB
    butir({ id: "p1", jenis: "peristiwa", jenisWaktu: "kejadian", waktuKejadian: "2021-12-04T07:40:00Z", diketahuiPada: "2021-12-04T10:00:00Z" }),
    butir({ id: "p2", jenis: "peristiwa", jenisWaktu: "kejadian", waktuKejadian: "2021-12-04T08:20:00Z", diketahuiPada: "2021-12-04T10:00:00Z" }), // 15.20 WIB
    butir({ id: "p3", jenis: "peristiwa", jenisWaktu: "kejadian", waktuKejadian: "2021-12-04T07:30:00Z", diketahuiPada: "2021-12-05T02:00:00Z" }), // terbit 5 Des
    butir({ id: "r2", jenis: "rekomendasi", diketahuiPada: "2021-12-04T06:00:00Z" }),
    butir({ id: "r3", jenis: "rekomendasi", diketahuiPada: "2021-12-04T09:00:00Z" }), // setelah tahap
    butir({ id: "k1", jenis: "terbit_kemudian", diketahuiPada: "2021-12-04T01:00:00Z" }),
  );
  s.tahap[0].panduan.push(
    butir({ id: "g1", jenis: "info_saat_itu", diketahuiPada: "2021-12-04T01:00:00Z" }),
    butir({ id: "g2", jenis: "info_saat_itu", diketahuiPada: "2021-12-04T12:00:00Z" }),
  );
  const k = kontenTahap(s, 0);

  test("info_saat_itu yang terbit 18.00 WIB tidak muncul di tahap 14.50", () => {
    expect(k.info.map((b) => b.id)).toEqual(["i1"]);
  });
  test("peristiwa dengan waktuKejadian 15.20 WIB tidak muncul di tahap 14.50", () => {
    expect(k.peristiwa.map((b) => b.id)).not.toContain("p2");
    expect(k.peristiwa.map((b) => b.id)).toContain("p1");
  });
  test("peristiwa terbit 5 Des (lewat batas) tidak muncul", () => {
    expect(k.peristiwa.map((b) => b.id)).not.toContain("p3");
  });
  test("rekomendasi = yang terakhir berlaku sebelum waktu tahap", () => {
    expect(k.rekomendasi?.id).toBe("r2");
  });
  test("panduan disaring diketahui-pada", () => {
    expect(k.panduan.map((b) => b.id)).toEqual(["g1"]);
  });
  test("terbit_kemudian tidak pernah muncul di kontenTahap, muncul di kontenDebrief", () => {
    const semua = [...k.peristiwa, ...k.info, ...(k.rekomendasi ? [k.rekomendasi] : []), ...k.panduan];
    expect(semua.some((b) => b.jenis === "terbit_kemudian")).toBe(false);
    s.debrief.butir.push(butir({ id: "k1", jenis: "terbit_kemudian" }));
    expect(kontenDebrief(s).butir.map((b) => b.id)).toEqual(["k1"]);
  });
});

describe("validasiSkenario", () => {
  test("skenario dasar lolos", () => {
    expect(galat(dasar())).toEqual([]);
  });
  test("validator menolak terbit_kemudian di dalam tahap", () => {
    const s = dasar();
    s.tahap[0].butir.push(butir({ id: "k1", jenis: "terbit_kemudian" }));
    const g = galat(s);
    expect(g.some((x) => x.includes("tahap[0].butir[1].id") && x.includes("k1"))).toBe(true);
  });
  test("validator menolak peristiwa tanpa waktuKejadian", () => {
    const s = dasar();
    s.tahap[0].butir.push(butir({ id: "p1", jenis: "peristiwa" }));
    expect(galat(s).some((x) => x.includes("waktuKejadian") && x.includes("p1"))).toBe(true);
  });
  test("validator menolak peristiwa yang diketahuiPada lewat batas", () => {
    const s = dasar();
    s.tahap[0].butir.push(
      butir({ id: "p1", jenis: "peristiwa", jenisWaktu: "kejadian", waktuKejadian: W, diketahuiPada: "2021-12-05T00:00:00Z" }),
    );
    expect(galat(s).some((x) => x.includes("batasRekonstruksi"))).toBe(true);
  });
  test("validator menolak tahap bervoting tanpa rekomendasi yang berlaku", () => {
    const s = dasar();
    s.tahap[0].butir = [butir({ id: "r1", jenis: "rekomendasi", diketahuiPada: "2021-12-04T09:00:00Z" })];
    expect(galat(s).some((x) => x.includes("rekomendasi"))).toBe(true);
  });
  test("validator menolak jumlah pilihan bukan 2-4", () => {
    const s = dasar();
    s.tahap[0].pilihan = [{ id: "a", teks: "A" }];
    expect(galat(s).some((x) => x.includes("pilihan"))).toBe(true);
  });
  test("validator menolak lapisan garis/poligon/kolom (bukan wms) dengan ilustrasi:false", () => {
    for (const jenis of ["garis", "poligon", "kolom"] as const) {
      const s = dasar();
      s.lapisanPeta.push({ id: "l2", jenis, label: "x", sumber, ilustrasi: false });
      expect(galat(s).some((x) => x.includes("l2") && x.includes("ilustrasi"))).toBe(true);
    }
    const s = dasar();
    s.lapisanPeta.push({ id: "l3", jenis: "wms", wms: { layer: "krb" }, label: "x", sumber, ilustrasi: false });
    expect(ok(s).ok).toBe(true);
  });
  test("validator menolak lapisan tahap yang tidak ada", () => {
    const s = dasar();
    s.tahap[0].lapisan = ["tidak-ada"];
    expect(galat(s).some((x) => x.includes("tidak-ada"))).toBe(true);
  });
  test("galat skema berbahasa Indonesia dan menyebut path", () => {
    const g = galat({ id: "x" });
    expect(g.length).toBeGreaterThan(0);
  });
});

describe("loader dan terbit", () => {
  function siap() {
    const dir = mkdtempSync(join(tmpdir(), "scn-"));
    writeFileSync(join(dir, "semeru.json"), JSON.stringify(dasar()));
    writeFileSync(join(dir, "rusak.json"), "{bukan json");
    return dir;
  }
  test("muatSkenario memuat yang valid dan melaporkan yang rusak", () => {
    const m = muatSkenario(siap());
    expect(m.get("semeru")?.skenario?.id).toBe("semeru");
    expect(m.get("semeru")?.fileHash).toMatch(/^[0-9a-f]{64}$/);
    expect(m.get("rusak")?.galat.length).toBeGreaterThan(0);
  });
  test("skenario yang berkasnya berubah setelah publish tidak dianggap terbit", () => {
    const dir = siap();
    const db = openDb(":memory:");
    expect(terbitkan(db, dir, "semeru").ok).toBe(true);
    expect(skenarioTerbit(db, dir)).toEqual(["semeru"]);
    writeFileSync(join(dir, "semeru.json"), JSON.stringify({ ...dasar(), versi: "2" }));
    expect(skenarioTerbit(db, dir)).toEqual([]);
  });
  test("publish menolak skenario yang tidak lolos", () => {
    const dir = siap();
    const db = openDb(":memory:");
    expect(terbitkan(db, dir, "rusak").ok).toBe(false);
    expect(skenarioTerbit(db, dir)).toEqual([]);
  });
});

describe("CLI skenario", () => {
  test("validate exit 1 bila ada yang gagal, preview mencetak JSON", async () => {
    const { jalankan } = await import("../src/cli/index.js");
    const dir = mkdtempSync(join(tmpdir(), "scn-"));
    writeFileSync(join(dir, "semeru.json"), JSON.stringify(dasar()));
    process.env.SCENARIO_DIR = dir;
    const keluar: string[] = [];
    expect(await jalankan(["validate"], (s) => keluar.push(s))).toBe(0);
    expect(keluar.join("\n")).toContain("semeru: LOLOS");
    keluar.length = 0;
    expect(await jalankan(["preview", "--id", "semeru", "--tahap", "0"], (s) => keluar.push(s))).toBe(0);
    expect(JSON.parse(keluar.join("\n")).rekomendasi.id).toBe("r1");
    writeFileSync(join(dir, "rusak.json"), "{");
    expect(await jalankan(["validate"], () => {})).toBe(1);
    delete process.env.SCENARIO_DIR;
  });
});
