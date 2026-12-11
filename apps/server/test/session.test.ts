import { beforeEach, describe, expect, test } from "vitest";
import { Peran, type Skenario } from "@rewindu/shared";
import { openDb } from "../src/db/index.js";
import type { Jam } from "../src/jam.js";
import { buatKodeRuang } from "../src/session/kode-ruang.js";
import { eksporCsv, eksporJson } from "../src/session/ekspor.js";
import { PilihanDitolakError, RuangPenuhError, SesiStore, TransisiIlegalError } from "../src/session/store.js";

const butir = { id: "b", jenis: "peristiwa" as const, teks: "t", sumber: { lembaga: "L", judul: "J" }, diketahuiPada: "2021-12-04T00:00:00Z", jenisWaktu: "kejadian" as const };
const tahapDasar = {
  waktu: "2021-12-04T00:00:00Z", tokoh: "", lokasi: { nama: "X", lon: 112, lat: -8 }, kamera: { zoom: 10, pitch: 0, bearing: 0 },
  butir: [butir], timerDetik: 60, lapisan: [], panduan: [], pertanyaanDiskusi: [],
};
const skenario = {
  id: "sk", versi: "1", gunung: { kode: "SMR", nama: "Semeru", lon: 112, lat: -8 }, tanggalKejadian: "4 Des 2021", zonaWaktu: "Asia/Jakarta",
  batasRekonstruksi: "2021-12-04T12:00:00Z",
  tahap: [
    { ...tahapDasar, id: "t0", judul: "Pembuka" }, // tahap 0 = pembuka tanpa voting (T06d)
    { ...tahapDasar, id: "t1", judul: "Satu", pertanyaan: "Apa?", pilihan: [{ id: "A", teks: "Satu A" }, { id: "B", teks: "Dengan, \"koma\"" }] },
    { ...tahapDasar, id: "t2", judul: "Dua" },
  ],
  debrief: { butir: [], lapisan: [], pertanyaanDiskusi: [] }, lapisanPeta: [], konflikSumber: [], atribusiPeta: [],
} as unknown as Skenario;

function jamPalsu(): Jam & { t: number } {
  const j = { t: Date.parse("2026-12-10T00:00:00Z"), now: () => new Date(j.t), sleep: async () => {} };
  return j;
}

let db: ReturnType<typeof openDb>;
let jam: ReturnType<typeof jamPalsu>;
let store: SesiStore;
const skenarioDuaVoting = {
  ...skenario, id: "sk3",
  tahap: [skenario.tahap[0], skenario.tahap[1], { ...skenario.tahap[1], id: "t2v", judul: "Dua" }],
} as unknown as Skenario;
const ambil = (id: string) => { if (id === "sk3") return skenarioDuaVoting; if (id !== "sk") throw new Error("tak ada"); return skenario; };
beforeEach(() => { db = openDb(":memory:"); jam = jamPalsu(); store = new SesiStore(db, jam, ambil); });

function keVoting() {
  const s = store.buat("sk", 1);
  store.transisi(s.id, "mulai"); store.transisi(s.id, "tahapBerikutnya"); store.transisi(s.id, "bukaVoting");
  return s;
}

test("urutan lengkap satu tahap berjalan", () => {
  const s = store.buat("sk", 1);
  expect(s.fase).toBe("lobi");
  const urut = [["mulai", "pembuka"], ["tahapBerikutnya", "pengantar"], ["bukaVoting", "voting"], ["kunci", "terkunci"],
    ["bukaHasil", "hasil"], ["bukaRekomendasi", "rekomendasi"], ["bukaPanduan", "panduan"], ["tahapBerikutnya", "pengantar"]] as const;
  for (const [aksi, fase] of urut) expect(store.transisi(s.id, aksi).fase).toBe(fase);
  expect(store.ambil(s.id)!.tahapIndex).toBe(2);
  // tahap tanpa pertanyaan melompat; bukaVoting ditolak
  expect(() => store.transisi(s.id, "bukaVoting")).toThrow(TransisiIlegalError);
  expect(store.transisi(s.id, "tahapBerikutnya").fase).toBe("debrief");
  expect(store.transisi(s.id, "tutup")).toMatchObject({ fase: "ditutup", ditutup: true });
});

test("bukaVoting mengisi batasWaktu = now + timerDetik", () => {
  const s = keVoting();
  expect(store.ambil(s.id)!.batasWaktu).toBe(new Date(jam.t + 60_000).toISOString());
});

test("bukaHasil saat voting ditolak (TransisiIlegalError)", () => {
  const s = keVoting();
  expect(() => store.transisi(s.id, "bukaHasil")).toThrow(TransisiIlegalError);
  expect(store.ambil(s.id)!.fase).toBe("voting");
});

test("kunciJikaWaktuHabis mengunci setelah batasWaktu lewat, tidak sebelumnya", () => {
  const s = keVoting();
  jam.t += 59_000;
  expect(store.kunciJikaWaktuHabis(s.id)!.fase).toBe("voting");
  jam.t += 1_000;
  expect(store.kunciJikaWaktuHabis(s.id)!.fase).toBe("terkunci");
  expect(store.kunciJikaWaktuHabis("tidak-ada")).toBeUndefined();
});

test("pilih di luar fase voting ditolak", () => {
  const s = store.buat("sk", 1);
  const { participantId } = store.gabung(s.id, "d1", "warga");
  expect(() => store.pilih(s.id, participantId, 1, "A")).toThrow(PilihanDitolakError);
  store.transisi(s.id, "mulai"); store.transisi(s.id, "tahapBerikutnya"); store.transisi(s.id, "bukaVoting");
  store.pilih(s.id, participantId, 1, "A");
  store.transisi(s.id, "kunci");
  expect(() => store.pilih(s.id, participantId, 1, "B")).toThrow(PilihanDitolakError);
});

test("pilih setelah waktu habis ditolak walau belum dikunci manual", () => {
  const s = keVoting();
  const { participantId } = store.gabung(s.id, "d1", "warga");
  jam.t += 61_000;
  expect(() => store.pilih(s.id, participantId, 1, "A")).toThrow(PilihanDitolakError);
});

test("ganti pilihan menimpa, bukan menambah", () => {
  const s = keVoting();
  const { participantId } = store.gabung(s.id, "d1", "warga");
  store.pilih(s.id, participantId, 1, "A");
  store.pilih(s.id, participantId, 1, "B");
  const h = store.hasil(s.id, 1);
  expect(h.perPilihan.A!.warga).toBe(0);
  expect(h.perPilihan.B!.warga).toBe(1);
  expect(store.jumlahMenjawab(s.id)).toEqual({ menjawab: 1, total: 1 });
});

test("optionId yang tidak ada di tahap aktif ditolak; tahapIndex salah ditolak", () => {
  const s = keVoting();
  const { participantId } = store.gabung(s.id, "d1", "warga");
  expect(() => store.pilih(s.id, participantId, 1, "Z")).toThrow(PilihanDitolakError);
  expect(() => store.pilih(s.id, participantId, 2, "A")).toThrow(PilihanDitolakError);
  expect(() => store.pilih(s.id, "asing", 1, "A")).toThrow(PilihanDitolakError);
});

test("gabung ulang deviceId sama → participantId sama, baru=false", () => {
  const s = store.buat("sk", 1);
  const a = store.gabung(s.id, "d1", "warga");
  const b = store.gabung(s.id, "d1", "guru");
  expect(a.baru).toBe(true);
  expect(b).toEqual({ participantId: a.participantId, baru: false });
});

test("peserta ke-61 ditolak RuangPenuhError", () => {
  const s = store.buat("sk", 1);
  for (let i = 0; i < 60; i++) store.gabung(s.id, `d${i}`, "warga");
  expect(() => store.gabung(s.id, "d60", "warga")).toThrow(RuangPenuhError);
  expect(store.gabung(s.id, "d0", "warga").baru).toBe(false); // yang sudah ada tetap bisa masuk
});

test("hasil memecah per peran dan menghitung tidakMenjawab", () => {
  const s = keVoting();
  const w = store.gabung(s.id, "d1", "warga").participantId;
  const g = store.gabung(s.id, "d2", "guru").participantId;
  store.gabung(s.id, "d3", "guru");
  store.gabung(s.id, "d4", "pelajar");
  store.pilih(s.id, w, 1, "A");
  store.pilih(s.id, g, 1, "A");
  const h = store.hasil(s.id, 1);
  expect(h.perPilihan.A).toMatchObject({ warga: 1, guru: 1, pelajar: 0 });
  expect(h.perPilihan.B!.warga).toBe(0);
  expect(h.tidakMenjawab).toMatchObject({ guru: 1, pelajar: 1, warga: 0, lainnya: 0 });
  expect(store.jumlahMenjawab(s.id)).toEqual({ menjawab: 2, total: 4 });
});

test("pilihanPerPeran dipakai untuk peran terkait", () => {
  const sk = structuredClone(skenario);
  sk.tahap[1]!.pilihanPerPeran = { guru: [{ id: "G", teks: "Khusus guru" }] };
  const st = new SesiStore(db, jam, () => sk);
  const s = st.buat("sk", 1);
  st.transisi(s.id, "mulai"); st.transisi(s.id, "tahapBerikutnya"); st.transisi(s.id, "bukaVoting");
  const g = st.gabung(s.id, "d1", "guru").participantId;
  const w = st.gabung(s.id, "d2", "warga").participantId;
  st.pilih(s.id, g, 1, "G");
  expect(() => st.pilih(s.id, g, 1, "A")).toThrow(PilihanDitolakError);
  st.pilih(s.id, w, 1, "A");
  expect(st.hasil(s.id, 1).perPilihan.G!.guru).toBe(1);
});

test("store baru pada db yang sama memulihkan fase, tahap, batasWaktu, dan suara", () => {
  const s = keVoting();
  const p = store.gabung(s.id, "d1", "warga").participantId;
  store.pilih(s.id, p, 1, "B");
  const sebelum = store.ambil(s.id)!;
  jam.t += 10_000;
  const store2 = new SesiStore(db, jam, ambil);
  const sesudah = store2.ambilDariKode(sebelum.kodeRuang)!;
  expect(sesudah).toEqual(sebelum);
  expect(sesudah.batasWaktu).toBe(sebelum.batasWaktu);
  expect(store2.hasil(s.id, 1).perPilihan.B!.warga).toBe(1);
  expect(store2.gabung(s.id, "d1", "warga")).toEqual({ participantId: p, baru: false });
});

test("kode ruang tidak memuat 0 O 1 I L", () => {
  for (let i = 0; i < 1000; i++) {
    const k = buatKodeRuang();
    expect(k).toMatch(/^[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{6}$/);
    expect(k).not.toMatch(/[01OIL]/);
  }
  expect(buatKodeRuang(() => 0.999999)).toHaveLength(6);
});

describe("ekspor", () => {
  test("ekspor CSV tanpa deviceId/participantId", () => {
    const s = keVoting();
    const a = store.gabung(s.id, "DEVICE-RAHASIA", "warga");
    store.gabung(s.id, "d-w2", "warga");
    store.gabung(s.id, "d-w3", "warga"); // 3 warga: tidak digabung (T06b)
    store.pilih(s.id, a.participantId, 1, "B");
    const csv = eksporCsv(store, s.id);
    const baris = csv.trim().split("\n");
    expect(baris[0]).toBe("tahap,judul,pilihan,teks_pilihan,peran,jumlah");
    expect(csv).toContain('1,Satu,B,"Dengan, ""koma""",Warga,1');
    expect(csv).not.toContain("Guru/Pendidik"); // peran kecil tidak disebut sama sekali (T06b)
    for (const bocor of ["DEVICE-RAHASIA", a.participantId]) {
      expect(csv).not.toContain(bocor);
      expect(eksporJson(store, s.id)).not.toContain(bocor);
    }
    expect(Peran.options).toHaveLength(6);
  });
});

// ---- T08b ----

describe("T08b I-5: tabel mesin fase", () => {
  const AKSI = ["mulai", "tahapBerikutnya", "bukaVoting", "kunci", "bukaHasil", "bukaRekomendasi", "bukaPanduan", "debrief", "tutup"] as const;
  type Aksi = (typeof AKSI)[number];
  const skenarioSatu = { ...skenario, id: "sk1", tahap: [skenario.tahap[0]!, skenario.tahap[1]!] } as unknown as Skenario; // tahap terakhir BERISI pertanyaan
  const ambilBanyak = (id: string) => (id === "sk1" ? skenarioSatu : ambil(id));
  const jalur: Record<string, { sk: string; aksi: Aksi[] }> = {
    lobi: { sk: "sk", aksi: [] },
    pembuka: { sk: "sk", aksi: ["mulai"] },
    pengantar_pertanyaan: { sk: "sk", aksi: ["mulai", "tahapBerikutnya"] },
    voting: { sk: "sk", aksi: ["mulai", "tahapBerikutnya", "bukaVoting"] },
    terkunci: { sk: "sk", aksi: ["mulai", "tahapBerikutnya", "bukaVoting", "kunci"] },
    hasil: { sk: "sk", aksi: ["mulai", "tahapBerikutnya", "bukaVoting", "kunci", "bukaHasil"] },
    rekomendasi: { sk: "sk", aksi: ["mulai", "tahapBerikutnya", "bukaVoting", "kunci", "bukaHasil", "bukaRekomendasi"] },
    panduan_bukan_terakhir: { sk: "sk", aksi: ["mulai", "tahapBerikutnya", "bukaVoting", "kunci", "bukaHasil", "bukaRekomendasi", "bukaPanduan"] },
    panduan_terakhir: { sk: "sk1", aksi: ["mulai", "tahapBerikutnya", "bukaVoting", "kunci", "bukaHasil", "bukaRekomendasi", "bukaPanduan"] },
    pengantar_terakhir_tanpa_pertanyaan: { sk: "sk", aksi: ["mulai", "tahapBerikutnya", "bukaVoting", "kunci", "bukaHasil", "bukaRekomendasi", "bukaPanduan", "tahapBerikutnya"] },
    debrief: { sk: "sk", aksi: ["mulai", "tahapBerikutnya", "bukaVoting", "kunci", "bukaHasil", "bukaRekomendasi", "bukaPanduan", "tahapBerikutnya", "debrief"] },
    ditutup: { sk: "sk", aksi: ["tutup"] },
  };
  // Hasil yang diharapkan menurut plan.md "Mesin fase": aksi yang sah -> [fase, tahapIndex]; sisanya ilegal.
  const sah: Record<string, Partial<Record<Aksi, [string, number]>>> = {
    lobi: { mulai: ["pembuka", 0], tutup: ["ditutup", 0] },
    pembuka: { tahapBerikutnya: ["pengantar", 1], tutup: ["ditutup", 0] }, // T06d: tidak ada pengantar tahap 0
    pengantar_pertanyaan: { bukaVoting: ["voting", 1], tutup: ["ditutup", 1] },
    voting: { kunci: ["terkunci", 1], tutup: ["ditutup", 1] },
    terkunci: { bukaHasil: ["hasil", 1], tutup: ["ditutup", 1] },
    hasil: { bukaRekomendasi: ["rekomendasi", 1], tutup: ["ditutup", 1] },
    rekomendasi: { bukaPanduan: ["panduan", 1], tutup: ["ditutup", 1] },
    panduan_bukan_terakhir: { tahapBerikutnya: ["pengantar", 2], tutup: ["ditutup", 1] },
    panduan_terakhir: { tahapBerikutnya: ["debrief", 1], debrief: ["debrief", 1], tutup: ["ditutup", 1] },
    pengantar_terakhir_tanpa_pertanyaan: { tahapBerikutnya: ["debrief", 2], debrief: ["debrief", 2], tutup: ["ditutup", 2] },
    debrief: { tutup: ["ditutup", 2] },
    ditutup: {},
  };

  for (const [nama, { sk, aksi: jalan }] of Object.entries(jalur)) {
    for (const aksi of AKSI) {
      test(`${nama} + ${aksi}`, () => {
        const st = new SesiStore(db, jam, ambilBanyak);
        const s = st.buat(sk, 1);
        for (const a of jalan) st.transisi(s.id, a);
        const sebelum = st.ambil(s.id)!;
        const harap = sah[nama]![aksi];
        if (harap) {
          const b = st.transisi(s.id, aksi);
          expect([b.fase, b.tahapIndex]).toEqual(harap);
        } else {
          expect(() => st.transisi(s.id, aksi)).toThrow(TransisiIlegalError);
          expect(st.ambil(s.id)).toEqual(sebelum); // tidak berubah sedikit pun
        }
      });
    }
  }

  test("sesi ditutup tidak bisa dibuka lagi dan tutup dua kali ilegal", () => {
    const s = store.buat("sk", 1);
    store.transisi(s.id, "tutup");
    expect(() => store.transisi(s.id, "tutup")).toThrow(TransisiIlegalError);
    expect(() => store.transisi(s.id, "mulai")).toThrow(TransisiIlegalError);
  });
});

describe("T08b I-4: sesi tidak aktif 6 jam ditutup (FR-011)", () => {
  const JAM = 3600_000;
  test("5j59m tetap terbuka; 6j ditutup; mengembalikan id yang ditutup", () => {
    const s = store.buat("sk", 1);
    jam.t += 6 * JAM - 60_000;
    expect(store.tutupTidakAktif()).toEqual([]);
    expect(store.ambil(s.id)!.ditutup).toBe(false);
    jam.t += 60_000;
    expect(store.tutupTidakAktif()).toEqual([s.id]);
    expect(store.ambil(s.id)).toMatchObject({ fase: "ditutup", ditutup: true });
    expect(store.tutupTidakAktif()).toEqual([]); // sekali saja
  });

  test("aktivitas gabung dan aksi fasil memperbarui last_active_at", () => {
    const s = store.buat("sk", 1);
    jam.t += 5 * JAM;
    store.gabung(s.id, "d1", "warga");
    jam.t += 5 * JAM; // 10 jam sejak dibuat, 5 jam sejak gabung
    expect(store.tutupTidakAktif()).toEqual([]);
    store.transisi(s.id, "mulai");
    jam.t += 5 * JAM;
    expect(store.tutupTidakAktif()).toEqual([]);
    store.gabung(s.id, "d1", "warga"); // gabung ulang pun aktivitas
    jam.t += 5 * JAM + 59 * 60_000;
    expect(store.tutupTidakAktif()).toEqual([]);
    jam.t += 60_000;
    expect(store.tutupTidakAktif()).toEqual([s.id]);
  });

  test("pilih memperbarui last_active_at", () => {
    const s = keVoting();
    const p = store.gabung(s.id, "d1", "warga").participantId;
    jam.t += 30_000;
    store.pilih(s.id, p, 1, "A");
    const la = (db.prepare("select last_active_at from session where id = ?").get(s.id) as { last_active_at: string }).last_active_at;
    expect(la).toBe(new Date(jam.t).toISOString());
  });

  test("sesi yang sudah ditutup manual tidak diproses lagi", () => {
    const s = store.buat("sk", 1);
    store.transisi(s.id, "tutup");
    jam.t += 7 * JAM;
    expect(store.tutupTidakAktif()).toEqual([]);
  });
});

describe("T08b Minor 5: peserta yang gabung sesudah voting selesai tidak dihitung tidak menjawab", () => {
  const sk2 = { ...skenario, id: "sk2", tahap: [skenario.tahap[0]!, skenario.tahap[1]!, { ...skenario.tahap[1]!, id: "t1b", judul: "Satu b" }] } as unknown as Skenario;
  const ambil2 = (id: string) => (id === "sk2" ? sk2 : ambil(id));

  test("hasil per tahap", () => {
    const st = new SesiStore(db, jam, ambil2);
    const s = st.buat("sk2", 1);
    st.transisi(s.id, "mulai"); st.transisi(s.id, "tahapBerikutnya"); st.transisi(s.id, "bukaVoting");
    const a = st.gabung(s.id, "d1", "warga").participantId;
    st.gabung(s.id, "d2", "guru"); // gabung saat voting, tidak menjawab: tetap dihitung
    st.pilih(s.id, a, 1, "A");
    jam.t += 5_000;
    st.transisi(s.id, "kunci");
    jam.t += 5_000;
    st.gabung(s.id, "d3", "pelajar"); // gabung sesudah dikunci
    expect(st.hasil(s.id, 1).tidakMenjawab).toMatchObject({ guru: 1, pelajar: 0, warga: 0 });
    for (const x of ["bukaHasil", "bukaRekomendasi", "bukaPanduan", "tahapBerikutnya", "bukaVoting"] as const) st.transisi(s.id, x);
    // tahap 2: pelajar sudah ada sebelum voting dibuka, jadi dihitung
    expect(st.hasil(s.id, 2).tidakMenjawab).toMatchObject({ guru: 1, pelajar: 1, warga: 1 });
    // tahap 1 tetap tidak menghitung pelajar
    expect(st.hasil(s.id, 1).tidakMenjawab.pelajar).toBe(0);
  });

  test("ekspor CSV dan JSON memakai angka yang sama", () => {
    const s = keVoting();
    for (let i = 0; i < 3; i++) store.gabung(s.id, `d1-${i}`, "warga");
    jam.t += 1_000;
    store.transisi(s.id, "kunci");
    jam.t += 1_000;
    for (let i = 0; i < 3; i++) store.gabung(s.id, `d2-${i}`, "pelajar");
    const csv = eksporCsv(store, s.id);
    expect(csv).toContain("1,Satu,-,Tidak menjawab,Warga,3");
    // I-A: pelajar yang gabung sesudah kunci tidak dihitung di tahap ini, jadi tidak muncul sama sekali (bukan "0").
    expect(csv).not.toContain("Pelajar");
    const json = JSON.parse(eksporJson(store, s.id)) as { baris: { peran: string; pilihan: string; jumlah: number }[] };
    expect(json.baris.find((b) => b.peran === "Pelajar")).toBeUndefined();
  });

  test("db lama tanpa catatan kunci: semua peserta tetap dihitung", () => {
    const s = keVoting();
    store.gabung(s.id, "d1", "warga");
    store.transisi(s.id, "kunci");
    db.exec("drop table stage_lock");
    db.exec("create table stage_lock (session_id text not null, stage_index integer not null, locked_at text not null, primary key (session_id, stage_index))");
    store.gabung(s.id, "d2", "pelajar");
    expect(store.hasil(s.id, 1).tidakMenjawab).toMatchObject({ warga: 1, pelajar: 1 });
  });
});

// ---- T06b: privasi hasil per peran (Prinsip VII) ----

describe("T06b: peran kecil digabung ke Peran lain", () => {
  const gabungN = (id: string, peran: Peran, n: number, awalan = peran) =>
    Array.from({ length: n }, (_, i) => store.gabung(id, `${awalan}-${i}`, peran).participantId);
  const sesiVoting = () => keVoting();

  test("0, 1, 2 peserta digabung; tepat 3 tidak", () => {
    for (const [n, tampil] of [[0, false], [1, false], [2, false], [3, true]] as const) {
      db = openDb(":memory:"); store = new SesiStore(db, jam, ambil);
      const s = sesiVoting();
      gabungN(s.id, "warga", 3);
      gabungN(s.id, "guru", n);
      const h = store.hasilAman(s.id, 1);
      expect("guru" in h.tidakMenjawab, `guru ${n}`).toBe(tampil);
      expect("guru" in h.perPilihan.A!, `guru ${n} per pilihan`).toBe(tampil);
      expect("warga" in h.tidakMenjawab).toBe(true);
    }
  });

  test("beberapa peran kecil menjadi satu Peran lain; jumlah dijumlahkan per pilihan dan tidak menjawab; lainnya ikut digabung", () => {
    const s = sesiVoting();
    const w = gabungN(s.id, "warga", 3);
    const [g1, g2] = gabungN(s.id, "guru", 2);
    const [l1] = gabungN(s.id, "lainnya", 1);
    gabungN(s.id, "pelajar", 1);
    store.pilih(s.id, w[0]!, 1, "A");
    store.pilih(s.id, g1!, 1, "A");
    store.pilih(s.id, g2!, 1, "B");
    store.pilih(s.id, l1!, 1, "A");
    const h = store.hasilAman(s.id, 1);
    expect(h.perPilihan.A).toEqual({ warga: 1, peran_lain: 2 });
    expect(h.perPilihan.B).toEqual({ warga: 0, peran_lain: 1 });
    expect(h.tidakMenjawab).toEqual({ warga: 2, peran_lain: 1 });
    for (const k of ["guru", "pelajar", "lainnya", "perangkat_desa", "bpbd_relawan"]) expect(JSON.stringify(h)).not.toContain(`"${k}"`);
  });

  test("tidak ada peran kecil berpeserta: tidak ada Peran lain", () => {
    const s = sesiVoting();
    gabungN(s.id, "warga", 3);
    const h = store.hasilAman(s.id, 1);
    expect(JSON.stringify(h)).not.toContain("peran_lain");
    expect(eksporCsv(store, s.id)).not.toContain("Peran lain");
  });

  test("I-A: ambang dihitung per tahap; guru yang gabung sesudah kunci tidak membuka pilihan satu guru", () => {
    const s = sesiVoting();
    const g = gabungN(s.id, "guru", 1);
    gabungN(s.id, "warga", 3);
    store.pilih(s.id, g[0]!, 1, "A");
    jam.t += 1_000;
    store.transisi(s.id, "kunci");
    jam.t += 1_000;
    gabungN(s.id, "guru", 2, "guru-telat"); // sesi kini punya 3 guru, tetapi hanya 1 yang dihitung di tahap 0
    const h = store.hasilAman(s.id, 1);
    expect(JSON.stringify(h)).not.toContain('"guru"');
    expect(h.perPilihan.A).toEqual({ warga: 0, peran_lain: 1 });
    expect(h.tidakMenjawab).toEqual({ warga: 3, peran_lain: 0 });
    for (const hasil of [eksporCsv(store, s.id), eksporJson(store, s.id)]) {
      expect(hasil).not.toContain("Guru/Pendidik");
      expect(hasil).toContain("Peran lain");
    }
  });

  test("I-A: tahap berikutnya dengan 3 guru yang dihitung menampilkan Guru/Pendidik", () => {
    const s = store.buat("sk3", 1);
    store.transisi(s.id, "mulai"); store.transisi(s.id, "tahapBerikutnya"); store.transisi(s.id, "bukaVoting");
    jam.t += 1_000;
    store.transisi(s.id, "kunci");
    jam.t += 1_000;
    gabungN(s.id, "guru", 3); // gabung sesudah kunci tahap 0: tidak dihitung di tahap 0
    expect("guru" in store.hasilAman(s.id, 1).tidakMenjawab).toBe(false);
    store.transisi(s.id, "bukaHasil"); store.transisi(s.id, "bukaRekomendasi"); store.transisi(s.id, "bukaPanduan");
    store.transisi(s.id, "tahapBerikutnya"); store.transisi(s.id, "bukaVoting");
    const h = store.hasilAman(s.id, 2);
    expect(h.tidakMenjawab.guru).toBe(3);
    expect(eksporCsv(store, s.id)).toContain("Guru/Pendidik");
  });

  test("ekspor CSV dan JSON tidak memuat nama peran kecil, hanya Peran lain", () => {
    const s = sesiVoting();
    gabungN(s.id, "warga", 3);
    const [g] = gabungN(s.id, "guru", 2);
    gabungN(s.id, "bpbd_relawan", 1);
    store.pilih(s.id, g!, 1, "B");
    const csv = eksporCsv(store, s.id);
    const json = eksporJson(store, s.id);
    for (const hasil of [csv, json]) {
      expect(hasil).not.toContain("Guru/Pendidik");
      expect(hasil).not.toContain("BPBD/Relawan");
      expect(hasil).not.toContain("Pelajar");
      expect(hasil).toContain("Peran lain");
    }
    expect(csv).toContain("1,Satu,B,\"Dengan, \"\"koma\"\"\",Peran lain,1");
    expect(csv).toContain("1,Satu,-,Tidak menjawab,Peran lain,2");
    expect(csv).toContain("1,Satu,A,Satu A,Warga,0");
    const baris = (JSON.parse(json) as { baris: { peran: string; jumlah: number }[] }).baris;
    expect([...new Set(baris.map((b) => b.peran))].sort()).toEqual(["Peran lain", "Warga"]);
  });
});
