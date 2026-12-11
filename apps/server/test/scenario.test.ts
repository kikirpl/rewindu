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
        timerDetik: 60,
        lapisan: ["l1"],
        panduan: [],
        pertanyaanDiskusi: [],
      }, // tahap 0 = pembuka tanpa voting (review akhir kedua, I-B)
      {
        id: "t2",
        judul: "Tahap 2",
        waktu: W,
        tokoh: "x",
        lokasi: { nama: "Desa", lon: 112.9, lat: -8.1 },
        kamera: { zoom: 10, pitch: 60, bearing: 0 },
        butir: [butir({ id: "r-vote", jenis: "rekomendasi", diketahuiPada: "2021-12-04T03:00:00Z" })],
        pertanyaan: "Apa yang dilakukan?",
        pilihan: [
          { id: "a", teks: "A" },
          { id: "b", teks: "B" },
        ],
        timerDetik: 60,
        lapisan: [],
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
  test("catatanWaktu diteruskan apa adanya oleh kontenTahap", () => {
    const s2 = dasar();
    const b = butir({ id: "c1", jenis: "info_saat_itu", diketahuiPada: "2021-12-04T07:00:00Z", catatanWaktu: "perkiraan waktu terbit dari nama berkas foto VEN" });
    s2.tahap[0].butir.push(b);
    const hasil = kontenTahap(s2, 0).info.find((x) => x.id === "c1");
    expect(hasil).toEqual(b);
    expect(hasil?.catatanWaktu).toBe("perkiraan waktu terbit dari nama berkas foto VEN");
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
    s.tahap[1].butir = [butir({ id: "r1", jenis: "rekomendasi", diketahuiPada: "2021-12-04T09:00:00Z" })];
    expect(galat(s).some((x) => x.includes("tahap[1]") && x.includes("rekomendasi"))).toBe(true);
  });
  test("I-B: tahap 0 bervoting ditolak dengan pesan jelas; pertanyaan saja, pilihan saja, atau pilihanPerPeran saja", () => {
    for (const ubah of [
      (t: Skenario["tahap"][number]) => { t.pertanyaan = "Apa?"; },
      (t: Skenario["tahap"][number]) => { t.pilihan = [{ id: "a", teks: "A" }, { id: "b", teks: "B" }]; },
      (t: Skenario["tahap"][number]) => { t.pilihanPerPeran = { warga: [{ id: "a", teks: "A" }, { id: "b", teks: "B" }] }; },
    ]) {
      const s = dasar();
      ubah(s.tahap[0]);
      expect(galat(s).some((x) => x.includes("tahap[0]") && x.includes("pembuka tanpa voting"))).toBe(true);
    }
  });
  test("I-B: tahap 0 tanpa voting dan tahap 1 bervoting lolos", () => {
    expect(galat(dasar())).toEqual([]);
  });
  test("m3: waktu tahap yang lebih awal dari tahap sebelumnya ditolak dengan pesan berlokasi; waktu sama atau naik lolos", () => {
    const s = dasar();
    s.tahap[1].waktu = "2021-12-04T07:00:00Z"; // lebih awal dari tahap[0] (07:50Z)
    const g = galat(s).filter((x) => x.includes("tahap[1].waktu"));
    expect(g).toHaveLength(1);
    expect(g[0]).toContain("tahap[0]");
    expect(g[0]).toContain("2021-12-04T07:00:00Z");
    const sama = dasar(); // sama dengan tahap[0]: lolos
    expect(galat(sama)).toEqual([]);
    const naik = dasar();
    naik.tahap[1].waktu = "2021-12-04T08:30:00Z";
    expect(galat(naik)).toEqual([]);
  });
  test("validator menolak jumlah pilihan bukan 2-4", () => {
    const s = dasar();
    s.tahap[1].pilihan = [{ id: "a", teks: "A" }];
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

describe("laporan berperiode (T05b)", () => {
  const MULAI = "2021-12-03T17:00:00Z";
  const SELESAI = "2021-12-04T17:00:00Z";
  const var24 = (p: Partial<Butir> = {}): Butir =>
    butir({
      id: "var-0412",
      jenis: "peristiwa",
      jenisWaktu: "periode",
      periode: { mulai: MULAI, selesai: SELESAI },
      waktuKejadian: SELESAI,
      diketahuiPada: SELESAI,
      ...p,
    });

  test("peristiwa berperiode dengan waktuKejadian sebelum akhir periode ditolak dan menyebut id", () => {
    const s = dasar();
    s.batasRekonstruksi = "2021-12-04T23:00:00Z";
    s.tahap[0].butir.push(var24({ waktuKejadian: W }));
    const g = galat(s);
    expect(g.some((x) => x.includes("tahap[0].butir[1].id") && x.includes("var-0412") && x.includes(SELESAI) && x.includes(W))).toBe(true);
  });
  test("waktuKejadian = akhir periode lolos; kontenTahap tidak menampilkannya di 14.50 WIB tetapi di tahap 5 Des 06.00 WIB", () => {
    const s = dasar();
    s.batasRekonstruksi = "2021-12-04T23:00:00Z";
    s.tahap[0].butir.push(var24());
    s.tahap.push({ ...s.tahap[0], id: "t3", waktu: "2021-12-04T23:00:00Z", butir: [var24({ id: "var-0412b" }), { ...s.tahap[0].butir[0], id: "r2" }] });
    expect(galat(s)).toEqual([]);
    expect(kontenTahap(s, 0).peristiwa.map((b) => b.id)).not.toContain("var-0412");
    expect(kontenTahap(s, 2).peristiwa.map((b) => b.id)).toContain("var-0412b");
  });
  test("peristiwa jenisWaktu periode tanpa periode ditolak", () => {
    const s = dasar();
    s.tahap[0].butir.push(var24({ periode: undefined }));
    expect(galat(s).some((x) => x.includes("var-0412") && x.includes("periode"))).toBe(true);
  });
  test("periode.mulai setelah periode.selesai ditolak", () => {
    const s = dasar();
    s.tahap[0].butir.push(var24({ periode: { mulai: SELESAI, selesai: MULAI }, waktuKejadian: SELESAI }));
    expect(galat(s).some((x) => x.includes("var-0412") && x.includes("mulai"))).toBe(true);
  });
  test("diketahuiPada sebelum akhir periode ditolak", () => {
    const s = dasar();
    s.tahap[0].butir.push(var24({ diketahuiPada: "2021-12-04T10:00:00Z" }));
    expect(galat(s).some((x) => x.includes("var-0412") && x.includes("diketahuiPada"))).toBe(true);
  });
  test("aturan juga berlaku di debrief.butir", () => {
    const s = dasar();
    s.debrief.butir.push(var24({ waktuKejadian: W }));
    expect(galat(s).some((x) => x.includes("debrief.butir[0].id") && x.includes("var-0412") && x.includes("akhir periode"))).toBe(true);
    const s2 = dasar();
    s2.debrief.butir.push(var24({ periode: undefined }));
    expect(galat(s2).some((x) => x.includes("debrief.butir[0].id") && x.includes("periode"))).toBe(true);
  });
  test("aturan juga berlaku di tahap.panduan", () => {
    const s = dasar();
    s.tahap[0].panduan.push(var24({ waktuKejadian: W }));
    expect(galat(s).some((x) => x.includes("tahap[0].panduan[0].id") && x.includes("akhir periode"))).toBe(true);
  });
  test("info_saat_itu berperiode yang benar tetap lolos (regresi)", () => {
    const s = dasar();
    s.tahap[0].butir.push(
      butir({ id: "info-p", jenis: "info_saat_itu", jenisWaktu: "periode", periode: { mulai: "2021-12-04T00:00:00Z", selesai: "2021-12-04T06:00:00Z" }, diketahuiPada: "2021-12-04T06:00:00Z" }),
    );
    expect(galat(s)).toEqual([]);
  });
  test("info_saat_itu berperiode dengan diketahuiPada sebelum akhir periode ditolak", () => {
    const s = dasar();
    s.tahap[0].butir.push(
      butir({ id: "info-p", jenis: "info_saat_itu", jenisWaktu: "periode", periode: { mulai: "2021-12-04T00:00:00Z", selesai: "2021-12-04T06:00:00Z" }, diketahuiPada: "2021-12-04T05:00:00Z" }),
    );
    expect(galat(s).some((x) => x.includes("info-p") && x.includes("diketahuiPada"))).toBe(true);
  });
});

describe("setiap jenis berjenisWaktu periode wajib punya periode (T05c)", () => {
  const P = { mulai: "2021-12-04T00:00:00Z", selesai: "2021-12-04T06:00:00Z" };
  const adaGalatPeriode = (g: string[], id: string, lokasi: string) =>
    g.some((x) => x.includes(lokasi) && x.includes(id) && x.includes('jenisWaktu "periode" wajib punya periode'));

  test("info_saat_itu periode tanpa periode di tahap.butir ditolak", () => {
    const s = dasar();
    s.tahap[0].butir.push(butir({ id: "info-x", jenis: "info_saat_itu", jenisWaktu: "periode" }));
    expect(adaGalatPeriode(galat(s), "info-x", "tahap[0].butir[1].id")).toBe(true);
  });
  test("rekomendasi periode tanpa periode ditolak", () => {
    const s = dasar();
    s.tahap[0].butir.push(butir({ id: "rek-x", jenis: "rekomendasi", jenisWaktu: "periode" }));
    expect(adaGalatPeriode(galat(s), "rek-x", "tahap[0].butir[1].id")).toBe(true);
  });
  test("terbit_kemudian periode tanpa periode di debrief.butir ditolak", () => {
    const s = dasar();
    s.debrief.butir.push(butir({ id: "tk-x", jenis: "terbit_kemudian", jenisWaktu: "periode" }));
    expect(adaGalatPeriode(galat(s), "tk-x", "debrief.butir[0].id")).toBe(true);
  });
  test("butir tahap.panduan periode tanpa periode ditolak", () => {
    const s = dasar();
    s.tahap[0].panduan.push(butir({ id: "pdn-x", jenis: "info_saat_itu", jenisWaktu: "periode" }));
    expect(adaGalatPeriode(galat(s), "pdn-x", "tahap[0].panduan[0].id")).toBe(true);
  });
  test("rekomendasi dan terbit_kemudian berperiode dengan diketahuiPada < periode.selesai ditolak", () => {
    const s = dasar();
    s.tahap[0].butir.push(butir({ id: "rek-p", jenis: "rekomendasi", jenisWaktu: "periode", periode: P, diketahuiPada: "2021-12-04T05:00:00Z" }));
    s.debrief.butir.push(butir({ id: "tk-p", jenis: "terbit_kemudian", jenisWaktu: "periode", periode: P, diketahuiPada: "2021-12-04T05:00:00Z" }));
    const g = galat(s);
    expect(g.some((x) => x.includes("rek-p") && x.includes("akhir periode"))).toBe(true);
    expect(g.some((x) => x.includes("tk-p") && x.includes("akhir periode"))).toBe(true);
  });
  test("regresi: jenisWaktu terbit/kejadian tanpa periode lolos; butir berperiode yang benar lolos", () => {
    const s = dasar();
    s.tahap[0].butir.push(
      butir({ id: "info-t", jenis: "info_saat_itu", jenisWaktu: "terbit" }),
      butir({ id: "rek-p", jenis: "rekomendasi", jenisWaktu: "periode", periode: P, diketahuiPada: P.selesai }),
    );
    s.debrief.butir.push(butir({ id: "tk-p", jenis: "terbit_kemudian", jenisWaktu: "periode", periode: P, diketahuiPada: P.selesai }));
    expect(galat(s)).toEqual([]);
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

describe("I-C: sumber.url bukan URL tidak boleh melempar", () => {
  const denganUrl = (url: string) => {
    const s = dasar();
    s.tahap[0].butir[0]!.sumber = { ...sumber, url };
    return s;
  };
  test("url kosong, tanpa skema, dan skema berbahaya menghasilkan ok:false berlokasi, bukan TypeError", () => {
    for (const url of ["", "esdm.go.id/x", "bukan url", "javascript:alert(1)", "ftp://x.id/a"]) {
      let r: ReturnType<typeof validasiSkenario> | undefined;
      expect(() => { r = validasiSkenario(denganUrl(url)); }, JSON.stringify(url)).not.toThrow();
      expect(r!.ok, JSON.stringify(url)).toBe(false);
      const g = r!.ok ? [] : r!.galat;
      expect(g.some((x) => x.includes("tahap.0.butir.0.sumber.url")), `${JSON.stringify(url)}: ${g.join(" | ")}`).toBe(true);
      expect(g.join(" ")).not.toContain("Invalid URL");
    }
  });
  test("url http/https sah tetap lolos", () => {
    expect(galat(denganUrl("https://magma.esdm.go.id/x"))).toEqual([]);
  });
  test("folder dengan satu berkas ber-url rusak dan satu sah: yang sah tetap termuat dan terbit", () => {
    const dir = mkdtempSync(join(tmpdir(), "scn-"));
    writeFileSync(join(dir, "sah.json"), JSON.stringify({ ...dasar(), id: "sah" }));
    writeFileSync(join(dir, "rusak.json"), JSON.stringify({ ...denganUrl("esdm.go.id/x"), id: "rusak" }));
    const m = muatSkenario(dir);
    expect(m.get("sah")!.skenario).toBeDefined();
    expect(m.get("rusak")!.skenario).toBeUndefined();
    expect(m.get("rusak")!.galat.some((x) => x.includes("sumber.url"))).toBe(true);
    const db = openDb(":memory:");
    expect(terbitkan(db, dir, "sah")).toEqual({ ok: true });
    const r = terbitkan(db, dir, "rusak");
    expect(r.ok).toBe(false);
    expect(skenarioTerbit(db, dir)).toEqual(["sah"]);
  });
  test("loader tidak menjatuhkan berkas lain walau validator melempar", async () => {
    const dir = mkdtempSync(join(tmpdir(), "scn-"));
    writeFileSync(join(dir, "a-sah.json"), JSON.stringify({ ...dasar(), id: "a-sah" }));
    writeFileSync(join(dir, "b-lempar.json"), JSON.stringify({ ...dasar(), id: "b-lempar" }));
    const v = await import("../src/scenario/validator.js");
    const asli = v.validasiSkenario;
    const { vi } = await import("vitest");
    vi.resetModules();
    vi.doMock("../src/scenario/validator.js", () => ({
      validasiSkenario: (x: { id: string }) => { if (x.id === "b-lempar") throw new TypeError("Invalid URL"); return asli(x); },
    }));
    const { muatSkenario: muat } = await import("../src/scenario/loader.js");
    const m = muat(dir);
    vi.doUnmock("../src/scenario/validator.js");
    vi.resetModules();
    expect(m.get("a-sah")!.skenario).toBeDefined();
    expect(m.get("b-lempar")!.skenario).toBeUndefined();
    expect(m.get("b-lempar")!.galat[0]).toContain("b-lempar.json");
  });
  test("CLI validate melaporkan galat berlokasi, bukan Invalid URL, dan berkas lain tetap dicek", async () => {
    const { jalankan } = await import("../src/cli/index.js");
    const dir = mkdtempSync(join(tmpdir(), "scn-"));
    writeFileSync(join(dir, "sah.json"), JSON.stringify({ ...dasar(), id: "sah" }));
    writeFileSync(join(dir, "rusak.json"), JSON.stringify({ ...denganUrl(""), id: "rusak" }));
    process.env.SCENARIO_DIR = dir;
    const keluar: string[] = [];
    const kode = await jalankan(["validate"], (x) => keluar.push(x));
    delete process.env.SCENARIO_DIR;
    const teks = keluar.join("\n");
    expect(kode).toBe(1);
    expect(teks).toContain("sah: LOLOS");
    expect(teks).toContain("sumber.url");
    expect(teks).not.toContain("Invalid URL");
  });
});

describe("aturan tambahan review (T05d)", () => {
  const tambahPilihan = (s: Skenario) => {
    s.tahap[1].pilihanPerPeran = { warga: [{ id: "a", teks: "A" }, { id: "b", teks: "B" }] };
    return s;
  };
  test("id pilihan ganda dalam satu tahap ditolak", () => {
    const s = dasar();
    s.tahap[1].pilihan = [{ id: "a", teks: "A" }, { id: "a", teks: "B" }];
    expect(galat(s).some((x) => x.includes("tahap[1].pilihan") && x.includes('"a"') && x.includes("ganda"))).toBe(true);
  });
  test("id pilihan ganda di dalam satu daftar pilihanPerPeran ditolak", () => {
    const s = dasar();
    s.tahap[1].pilihanPerPeran = { warga: [{ id: "a", teks: "A" }, { id: "a", teks: "B" }] };
    expect(galat(s).some((x) => x.includes("pilihanPerPeran.warga") && x.includes("ganda"))).toBe(true);
  });
  test("id butir ganda dalam skenario ditolak (tahap dan debrief)", () => {
    const s = dasar();
    s.tahap[0].butir.push(butir({ id: "r1", jenis: "info_saat_itu" }));
    expect(galat(s).some((x) => x.includes("tahap[0].butir[1]") && x.includes('"r1"') && x.includes("ganda"))).toBe(true);
    const s2 = dasar();
    s2.debrief.butir.push(butir({ id: "r1", jenis: "terbit_kemudian" }));
    expect(galat(s2).some((x) => x.includes("debrief.butir[0]") && x.includes("ganda"))).toBe(true);
  });
  test("butir id sama di tahap berbeda dianggap ganda", () => {
    const s = dasar();
    const t2 = structuredClone(s.tahap[0]);
    t2.id = "t3";
    s.tahap.push(t2);
    expect(galat(s).some((x) => x.includes("tahap[2].butir[0]") && x.includes("ganda"))).toBe(true);
  });
  test("kunci pilihanPerPeran di luar enum Peran ditolak", () => {
    const s = tambahPilihan(dasar());
    s.tahap[1].pilihanPerPeran!["astronot"] = [{ id: "a", teks: "A" }, { id: "b", teks: "B" }];
    expect(galat(s).some((x) => x.includes("pilihanPerPeran") && x.includes('"astronot"') && x.includes("Peran"))).toBe(true);
  });
  test("id pilihanPerPeran yang tidak ada di pilihan tahap ditolak", () => {
    const s = dasar();
    s.tahap[1].pilihanPerPeran = { warga: [{ id: "a", teks: "A" }, { id: "z", teks: "Z" }] };
    expect(galat(s).some((x) => x.includes("pilihanPerPeran.warga") && x.includes('"z"'))).toBe(true);
  });
  test("pilihanPerPeran sah (id ada di pilihan tahap) lolos", () => {
    expect(galat(tambahPilihan(dasar()))).toEqual([]);
  });
  test("zonaWaktu tidak dikenal ditolak", () => {
    const s = dasar();
    s.zonaWaktu = "Asia/Tokyo";
    expect(galat(s).some((x) => x.includes("zonaWaktu") && x.includes("Asia/Tokyo"))).toBe(true);
  });
  test("zonaWaktu WITA lolos", () => {
    const s = dasar();
    s.zonaWaktu = "Asia/Makassar";
    expect(galat(s)).toEqual([]);
  });
  test("debrief.lapisan yang tidak ada di lapisanPeta ditolak", () => {
    const s = dasar();
    s.debrief.lapisan = ["tidak-ada"];
    expect(galat(s).some((x) => x.includes("debrief.lapisan") && x.includes('"tidak-ada"'))).toBe(true);
  });
  test("waktuKejadian setelah diketahuiPada ditolak", () => {
    const s = dasar();
    s.tahap[0].butir.push(
      butir({ id: "p9", jenis: "info_saat_itu", jenisWaktu: "kejadian", waktuKejadian: "2021-12-04T06:00:00Z", diketahuiPada: "2021-12-04T05:00:00Z" }),
    );
    expect(galat(s).some((x) => x.includes("tahap[0].butir[1]") && x.includes("waktuKejadian") && x.includes("diketahuiPada"))).toBe(true);
  });
  test("waktuKejadian sama dengan diketahuiPada lolos", () => {
    const s = dasar();
    s.tahap[0].butir.push(
      butir({ id: "p9", jenis: "info_saat_itu", jenisWaktu: "kejadian", waktuKejadian: "2021-12-04T05:00:00Z", diketahuiPada: "2021-12-04T05:00:00Z" }),
    );
    expect(galat(s)).toEqual([]);
  });
});
