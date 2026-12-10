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
const ambil = (id: string) => { if (id !== "sk") throw new Error("tak ada"); return skenario; };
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
  expect(store.ambil(s.id)!.tahapIndex).toBe(1);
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
  expect(() => store.pilih(s.id, participantId, 0, "A")).toThrow(PilihanDitolakError);
  store.transisi(s.id, "mulai"); store.transisi(s.id, "tahapBerikutnya"); store.transisi(s.id, "bukaVoting");
  store.pilih(s.id, participantId, 0, "A");
  store.transisi(s.id, "kunci");
  expect(() => store.pilih(s.id, participantId, 0, "B")).toThrow(PilihanDitolakError);
});

test("pilih setelah waktu habis ditolak walau belum dikunci manual", () => {
  const s = keVoting();
  const { participantId } = store.gabung(s.id, "d1", "warga");
  jam.t += 61_000;
  expect(() => store.pilih(s.id, participantId, 0, "A")).toThrow(PilihanDitolakError);
});

test("ganti pilihan menimpa, bukan menambah", () => {
  const s = keVoting();
  const { participantId } = store.gabung(s.id, "d1", "warga");
  store.pilih(s.id, participantId, 0, "A");
  store.pilih(s.id, participantId, 0, "B");
  const h = store.hasil(s.id, 0);
  expect(h.perPilihan.A!.warga).toBe(0);
  expect(h.perPilihan.B!.warga).toBe(1);
  expect(store.jumlahMenjawab(s.id)).toEqual({ menjawab: 1, total: 1 });
});

test("optionId yang tidak ada di tahap aktif ditolak; tahapIndex salah ditolak", () => {
  const s = keVoting();
  const { participantId } = store.gabung(s.id, "d1", "warga");
  expect(() => store.pilih(s.id, participantId, 0, "Z")).toThrow(PilihanDitolakError);
  expect(() => store.pilih(s.id, participantId, 1, "A")).toThrow(PilihanDitolakError);
  expect(() => store.pilih(s.id, "asing", 0, "A")).toThrow(PilihanDitolakError);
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
  store.pilih(s.id, w, 0, "A");
  store.pilih(s.id, g, 0, "A");
  const h = store.hasil(s.id, 0);
  expect(h.perPilihan.A).toMatchObject({ warga: 1, guru: 1, pelajar: 0 });
  expect(h.perPilihan.B!.warga).toBe(0);
  expect(h.tidakMenjawab).toMatchObject({ guru: 1, pelajar: 1, warga: 0, lainnya: 0 });
  expect(store.jumlahMenjawab(s.id)).toEqual({ menjawab: 2, total: 4 });
});

test("pilihanPerPeran dipakai untuk peran terkait", () => {
  const sk = structuredClone(skenario);
  sk.tahap[0]!.pilihanPerPeran = { guru: [{ id: "G", teks: "Khusus guru" }] };
  const st = new SesiStore(db, jam, () => sk);
  const s = st.buat("sk", 1);
  st.transisi(s.id, "mulai"); st.transisi(s.id, "tahapBerikutnya"); st.transisi(s.id, "bukaVoting");
  const g = st.gabung(s.id, "d1", "guru").participantId;
  const w = st.gabung(s.id, "d2", "warga").participantId;
  st.pilih(s.id, g, 0, "G");
  expect(() => st.pilih(s.id, g, 0, "A")).toThrow(PilihanDitolakError);
  st.pilih(s.id, w, 0, "A");
  expect(st.hasil(s.id, 0).perPilihan.G!.guru).toBe(1);
});

test("store baru pada db yang sama memulihkan fase, tahap, batasWaktu, dan suara", () => {
  const s = keVoting();
  const p = store.gabung(s.id, "d1", "warga").participantId;
  store.pilih(s.id, p, 0, "B");
  const sebelum = store.ambil(s.id)!;
  jam.t += 10_000;
  const store2 = new SesiStore(db, jam, ambil);
  const sesudah = store2.ambilDariKode(sebelum.kodeRuang)!;
  expect(sesudah).toEqual(sebelum);
  expect(sesudah.batasWaktu).toBe(sebelum.batasWaktu);
  expect(store2.hasil(s.id, 0).perPilihan.B!.warga).toBe(1);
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
    store.pilih(s.id, a.participantId, 0, "B");
    const csv = eksporCsv(store, s.id);
    const baris = csv.trim().split("\n");
    expect(baris[0]).toBe("tahap,judul,pilihan,teks_pilihan,peran,jumlah");
    expect(csv).toContain('1,Satu,B,"Dengan, ""koma""",Warga,1');
    expect(csv).toContain("1,Satu,-,Tidak menjawab,Guru/Pendidik,0");
    for (const bocor of ["DEVICE-RAHASIA", a.participantId]) {
      expect(csv).not.toContain(bocor);
      expect(eksporJson(store, s.id)).not.toContain(bocor);
    }
    expect(Peran.options).toHaveLength(6);
  });
});
