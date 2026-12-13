import type { Server, Socket } from "socket.io";
import { z } from "zod";
import { AksiFasil, GabungPayload, PilihPayload, type Fase, type Peran, type Skenario } from "@rewindu/shared";
import { cekSesiAuth } from "../auth/sesi-auth.js";
import { ALFABET_KODE } from "../auth/kode-akses.js";
import { kontenDebrief, kontenTahap } from "../scenario/filter.js";
import { PilihanDitolakError, RuangPenuhError, TransisiIlegalError, type Sesi } from "../session/store.js";
import { NAMA_COOKIE, type KonteksServer } from "../routes/konteks.js";

const MAKS_EVENT_PER_DETIK = 5;
const JEDA_JUMLAH_MS = 250; // maks. 4 sesi:jumlah per detik

const AuthFasil = z.object({ peran: z.literal("fasil"), sessionId: z.string().min(1).max(64).optional(), roomCode: z.string().length(6).optional() })
  .refine((a) => a.sessionId || a.roomCode, "sessionId atau roomCode wajib");
const AuthPeserta = z.object({
  peran: z.literal("peserta"),
  roomCode: z.string().length(6).regex(new RegExp(`^[${ALFABET_KODE}]+$`, "i")),
  deviceId: z.string().min(8).max(64).regex(/^[A-Za-z0-9_-]+$/),
});

type DataSoket = { peran: "fasil" | "peserta"; sesiId: string; token?: string; deviceId?: string };

const urutan = (f: Fase, daftar: Fase[]) => daftar.includes(f);

function cookieDari(header: string | undefined, nama: string): string | undefined {
  for (const bagian of (header ?? "").split(";")) {
    const i = bagian.indexOf("=");
    if (i > 0 && bagian.slice(0, i).trim() === nama) return decodeURIComponent(bagian.slice(i + 1).trim());
  }
  return undefined;
}

/** Log ringkas (pino-kompatibel). Isi log hanya id sesi, nama event, dan pesan galat: tanpa cookie, token, atau kredensial. */
export type LogRingkas = { error(obj: Record<string, unknown>, pesan: string): void };
const LOG_KOSONG: LogRingkas = { error() {} };

const pesanGalat = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function pasangSocket(io: Server, k: KonteksServer, log: LogRingkas = LOG_KOSONG): { berhenti(): void } {
  const { db, store } = k;
  const dilaporkan = new Set<string>(); // sesi yang galatnya di timer sudah dicatat (hindari banjir log tiap detik)
  const soketPerSesi = new Map<string, Set<Socket>>();
  const throttle = new Map<string, { terakhir: number; timer?: NodeJS.Timeout }>();
  const galat = (s: Socket, kode: string, pesan: string) => s.emit("galat", { kode, pesan });

  /** Bungkus handler: galat tak terduga dicatat, klien diberi tahu, proses tidak pernah jatuh (I-1). */
  const aman = <A extends unknown[]>(socket: Socket, nama: string, fn: (...a: A) => void) => (...a: A): void => {
    try {
      fn(...a);
    } catch (e) {
      log.error({ sesiId: (socket.data as DataSoket).sesiId, event: nama, err: pesanGalat(e) }, "galat di handler socket");
      try { galat(socket, "galat_server", "Terjadi galat di server, coba lagi"); } catch { /* soket sudah putus */ }
    }
  };

  /** Soket fasil yang kode akses/sesinya sudah dicabut atau kedaluwarsa diputus (Minor 6). */
  function fasilMasihSah(s: Socket): boolean {
    const d = s.data as DataSoket;
    if (d.peran !== "fasil") return true;
    if (d.token && cekSesiAuth(db, d.token, k.jam)) return true;
    galat(s, "sesi_auth_habis", "Sesi fasilitator berakhir, masuk lagi");
    s.disconnect(true);
    return false;
  }
  const bersihkanFasil = (sesiId: string) => {
    for (const s of [...(soketPerSesi.get(sesiId) ?? [])]) fasilMasihSah(s);
  };

  const baris = <T>(sql: string, ...p: (string | number)[]) => db.prepare(sql).get(...p) as T | undefined;

  function infoPeserta(sesiId: string, deviceId: string | undefined) {
    if (!deviceId) return undefined;
    return baris<{ id: string; role: Peran }>("select id, role from participant where session_id = ? and device_id = ?", sesiId, deviceId);
  }

  function statusFasil(sesi: Sesi, sk: Skenario) {
    const t = sk.tahap[sesi.tahapIndex]!;
    return {
      sesiId: sesi.id, kodeRuang: sesi.kodeRuang, scenarioId: sesi.scenarioId,
      tahapIndex: sesi.tahapIndex, jumlahTahap: sk.tahap.length, fase: sesi.fase, batasWaktu: sesi.batasWaktu, ditutup: sesi.ditutup,
      tanggalKejadian: sk.tanggalKejadian, zonaWaktu: sk.zonaWaktu, gunung: sk.gunung,
      tahap: {
        id: t.id, judul: t.judul, waktu: t.waktu, tokoh: t.tokoh, lokasi: t.lokasi, kamera: t.kamera,
        pertanyaan: t.pertanyaan ?? null, pilihan: t.pilihan ?? [], pilihanPerPeran: t.pilihanPerPeran ?? null,
        timerDetik: t.timerDetik, lapisan: t.lapisan, pertanyaanDiskusi: t.pertanyaanDiskusi,
      },
      konten: kontenTahap(sk, sesi.tahapIndex),
      // T14f: waktu tahap voting yang sudah dicapai saja (tahap 1..tahapIndex), untuk linimasa layar fasil. Tahap mendatang tidak dikirim.
      linimasa: sk.tahap.slice(1, sesi.tahapIndex + 1).map((x) => x.waktu),
      ...(sesi.fase === "debrief" ? { debrief: kontenDebrief(sk) } : {}),
      // T11b: status saat itu dari tahap pembuka (tahap 0), tidak lebih baru dari jam tahap berjalan.
      infoPembuka: kontenTahap(sk, 0).info.filter((b) => Date.parse(b.diketahuiPada) <= Date.parse(t.waktu)),
      // T11b: hanya definisi lapisan yang aktif sekarang (lapisan debrief tidak terkirim sebelum debrief).
      lapisanPeta: sk.lapisanPeta.filter((l) => (sesi.fase === "debrief" ? sk.debrief.lapisan : t.lapisan).includes(l.id)),
      atribusiPeta: sk.atribusiPeta,
    };
  }

  function statusPeserta(sesi: Sesi, sk: Skenario, deviceId: string | undefined) {
    const t = sk.tahap[sesi.tahapIndex]!;
    const p = infoPeserta(sesi.id, deviceId);
    const belumMulai = sesi.fase === "lobi" || sesi.fase === "pembuka"; // jangan bocorkan tahap 1 sebelum waktunya
    const pilihanSaya = p
      ? (baris<{ option_id: string }>("select option_id from vote where session_id = ? and stage_index = ? and participant_id = ?", sesi.id, sesi.tahapIndex, p.id)?.option_id ?? null)
      : null;
    const konten = kontenTahap(sk, sesi.tahapIndex);
    const status: Record<string, unknown> = {
      tahapIndex: sesi.tahapIndex, fase: sesi.fase, batasWaktu: sesi.batasWaktu,
      judul: belumMulai ? null : t.judul, tokoh: belumMulai ? null : t.tokoh,
      lokasiNama: belumMulai ? null : t.lokasi.nama, waktuTahap: belumMulai ? null : t.waktu,
      pertanyaan: belumMulai ? null : (t.pertanyaan ?? null),
      pilihan: belumMulai ? [] : ((p && t.pilihanPerPeran?.[p.role]) ?? t.pilihan ?? []),
      pilihanSaya, peran: p?.role ?? null,
      tanggalKejadian: sk.tanggalKejadian, zonaWaktu: sk.zonaWaktu,
    };
    if (konten.rekomendasi && urutan(sesi.fase, ["rekomendasi", "panduan", "debrief"])) status.rekomendasi = konten.rekomendasi;
    if (urutan(sesi.fase, ["panduan", "debrief"])) status.panduan = konten.panduan;
    if (sesi.fase === "debrief") status.debrief = kontenDebrief(sk);
    return status;
  }

  const kirimStatus = (s: Socket, sesi: Sesi) => {
    const d = s.data as DataSoket;
    const sk = k.ambilSkenario(sesi.scenarioId);
    s.emit("sesi:status", d.peran === "fasil" ? statusFasil(sesi, sk) : statusPeserta(sesi, sk, d.deviceId));
  };

  const kirimJumlahSekarang = (sesiId: string) => {
    const st = throttle.get(sesiId) ?? { terakhir: 0 };
    if (st.timer) { clearTimeout(st.timer); st.timer = undefined; }
    st.terakhir = Date.now();
    throttle.set(sesiId, st);
    try {
      if (!store.ambil(sesiId)) return;
      bersihkanFasil(sesiId);
      io.to(`sesi:${sesiId}:fasil`).emit("sesi:jumlah", store.jumlahMenjawab(sesiId));
      // T14e: hitungan per pilihan ikut diperbarui selama voting (keputusan ketua tim 13 Des, menggantikan FR-006).
      const sesi = store.ambil(sesiId);
      if (sesi && urutan(sesi.fase, ["voting", "terkunci"])) kirimHasilBilaPerlu(sesi, io.to(`sesi:${sesiId}:fasil`));
    } catch (e) {
      log.error({ sesiId, err: pesanGalat(e) }, "galat menyiarkan sesi:jumlah"); // dipanggil dari setTimeout: jangan sampai lolos
    }
  };
  const jadwalkanJumlah = (sesiId: string) => {
    const st = throttle.get(sesiId) ?? { terakhir: 0 };
    throttle.set(sesiId, st);
    const sisa = JEDA_JUMLAH_MS - (Date.now() - st.terakhir);
    if (sisa <= 0) kirimJumlahSekarang(sesiId);
    else if (!st.timer) st.timer = setTimeout(() => kirimJumlahSekarang(sesiId), sisa);
  };

  const kirimHasilBilaPerlu = (sesi: Sesi, target: { emit(ev: string, d: unknown): unknown }) => {
    // T14e: juga saat voting/terkunci, hanya ke ruang fasil (peserta tetap tidak menerima distribusi).
    if (urutan(sesi.fase, ["voting", "terkunci", "hasil", "rekomendasi", "panduan"])) {
      target.emit("sesi:hasil", store.hasilAman(sesi.id, sesi.tahapIndex)); // peran kecil sudah digabung (Prinsip VII)
    }
  };

  /** Kirim status terkini ke semua soket sesi (per peran), lalu hasil dan jumlah ke fasilitator. */
  function siarkan(sesiId: string): void {
    const sesi = store.ambil(sesiId);
    if (!sesi) return;
    bersihkanFasil(sesiId);
    for (const s of [...(soketPerSesi.get(sesiId) ?? [])]) {
      try {
        kirimStatus(s, sesi);
      } catch (e) {
        log.error({ sesiId, err: pesanGalat(e) }, "galat mengirim sesi:status");
        galat(s, "galat_server", "Terjadi galat di server, coba lagi");
      }
    }
    try {
      kirimHasilBilaPerlu(sesi, io.to(`sesi:${sesiId}:fasil`));
    } catch (e) {
      log.error({ sesiId, err: pesanGalat(e) }, "galat mengirim sesi:hasil");
    }
    kirimJumlahSekarang(sesiId);
  }

  // Timer server: kunci voting yang batas waktunya lewat, dan tutup sesi yang tidak aktif 6 jam (FR-011).
  // try/catch per sesi: satu sesi rusak tidak boleh menunda sesi lain atau mematikan timer.
  const laporkanSekali = (sesiId: string, e: unknown, pesan: string) => {
    if (dilaporkan.has(sesiId)) return;
    dilaporkan.add(sesiId);
    log.error({ sesiId, err: pesanGalat(e) }, pesan);
  };
  const interval = setInterval(() => {
    let ids: string[] = [];
    try {
      ids = (db.prepare("select id from session where phase = 'voting'").all() as { id: string }[]).map((r) => r.id);
    } catch (e) {
      log.error({ err: pesanGalat(e) }, "galat timer: membaca sesi");
    }
    for (const id of ids) {
      try {
        const sesi = store.kunciJikaWaktuHabis(id);
        if (sesi && sesi.fase !== "voting") siarkan(id);
      } catch (e) {
        laporkanSekali(id, e, "galat timer: mengunci sesi");
      }
    }
    try {
      for (const id of store.tutupTidakAktif()) {
        try { siarkan(id); } catch (e) { laporkanSekali(id, e, "galat timer: menyiarkan penutupan sesi"); }
      }
    } catch (e) {
      log.error({ err: pesanGalat(e) }, "galat timer: menutup sesi tidak aktif");
    }
  }, 1000);
  interval.unref();

  /** I-1: sesi lama yang skenarionya hilang/rusak ditolak dengan galat jelas, bukan menjatuhkan proses. */
  function skenarioBisaDimuat(sesi: Sesi): Error | undefined {
    try {
      k.ambilSkenario(sesi.scenarioId);
      return undefined;
    } catch (e) {
      log.error({ sesiId: sesi.id, scenarioId: sesi.scenarioId, err: pesanGalat(e) }, "skenario sesi tidak bisa dimuat");
      const err = new Error("skenario_tidak_tersedia: skenario sesi ini tidak bisa dimuat, hubungi fasilitator") as Error & { data?: unknown };
      err.data = { kode: "skenario_tidak_tersedia" };
      return err;
    }
  }

  // Handshake
  io.use((socket, next) => {
    const a = socket.handshake.auth as Record<string, unknown> | undefined;
    if (a?.peran === "fasil") {
      const p = AuthFasil.safeParse(a);
      if (!p.success) return next(new Error("Handshake fasilitator tidak valid"));
      const token = cookieDari(socket.handshake.headers.cookie, NAMA_COOKIE);
      if (!token || !cekSesiAuth(db, token, k.jam)) return next(new Error("Belum masuk sebagai fasilitator"));
      const sesi = p.data.sessionId ? store.ambil(p.data.sessionId) : store.ambilDariKode(p.data.roomCode!);
      if (!sesi) return next(new Error("Sesi tidak ditemukan"));
      const tolak = skenarioBisaDimuat(sesi);
      if (tolak) return next(tolak);
      socket.data = { peran: "fasil", sesiId: sesi.id, token } satisfies DataSoket;
      return next();
    }
    if (a?.peran === "peserta") {
      const p = AuthPeserta.safeParse(a);
      if (!p.success) return next(new Error("Handshake peserta tidak valid"));
      const sesi = store.ambilDariKode(p.data.roomCode);
      if (!sesi || sesi.ditutup) return next(new Error("Ruang tidak ditemukan atau sudah ditutup"));
      const tolak = skenarioBisaDimuat(sesi);
      if (tolak) return next(tolak);
      socket.data = { peran: "peserta", sesiId: sesi.id, deviceId: p.data.deviceId } satisfies DataSoket;
      return next();
    }
    next(new Error("Peran tidak dikenal"));
  });

  io.on("connection", (socket) => {
    const d = socket.data as DataSoket;
    const sesiId = d.sesiId;
    let set = soketPerSesi.get(sesiId);
    if (!set) soketPerSesi.set(sesiId, (set = new Set()));
    set.add(socket);
    void socket.join(`sesi:${sesiId}`);
    if (d.peran === "fasil") void socket.join(`sesi:${sesiId}:fasil`);
    socket.on("disconnect", () => {
      set.delete(socket);
      if (set.size === 0) soketPerSesi.delete(sesiId);
    });

    // Batas 5 event/detik per koneksi (token bucket).
    let token = MAKS_EVENT_PER_DETIK;
    let isi = Date.now();
    socket.use((_paket, next) => {
      const now = Date.now();
      token = Math.min(MAKS_EVENT_PER_DETIK, token + ((now - isi) / 1000) * MAKS_EVENT_PER_DETIK);
      isi = now;
      if (token < 1) return galat(socket, "terlalu_cepat", "Terlalu banyak permintaan, coba lagi sebentar");
      token -= 1;
      next();
    });

    const sesiKini = () => store.ambil(sesiId);

    // Status penuh setiap kali tersambung.
    try {
      const awal = sesiKini()!;
      kirimStatus(socket, awal);
      if (d.peran === "fasil") {
        socket.emit("sesi:jumlah", store.jumlahMenjawab(sesiId));
        kirimHasilBilaPerlu(awal, socket);
      }
    } catch (e) {
      log.error({ sesiId, event: "connection", err: pesanGalat(e) }, "galat di handler socket");
      galat(socket, "galat_server", "Terjadi galat di server, coba lagi");
      socket.disconnect(true);
      return;
    }

    if (d.peran === "peserta") {
      socket.on("peserta:gabung", aman(socket, "peserta:gabung", (payload: unknown) => {
        const p = GabungPayload.safeParse(payload);
        if (!p.success) return galat(socket, "payload_tidak_valid", "Peran tidak valid");
        const sesi = sesiKini();
        if (!sesi || sesi.ditutup) return galat(socket, "sesi_ditutup", "Sesi sudah ditutup");
        try {
          store.gabung(sesiId, d.deviceId!, p.data.peran);
        } catch (e) {
          if (e instanceof RuangPenuhError) return galat(socket, "ruang_penuh", e.message);
          throw e;
        }
        kirimStatus(socket, sesi);
        jadwalkanJumlah(sesiId);
      }));

      socket.on("peserta:pilih", aman(socket, "peserta:pilih", (payload: unknown) => {
        const p = PilihPayload.safeParse(payload);
        if (!p.success) return galat(socket, "payload_tidak_valid", "Pilihan tidak valid");
        const pes = infoPeserta(sesiId, d.deviceId);
        if (!pes) return galat(socket, "belum_gabung", "Pilih peran dulu sebelum menjawab");
        const sebelum = sesiKini()?.fase;
        try {
          store.pilih(sesiId, pes.id, p.data.tahapIndex, p.data.optionId);
          kirimStatus(socket, sesiKini()!);
          jadwalkanJumlah(sesiId);
        } catch (e) {
          if (e instanceof PilihanDitolakError) galat(socket, "pilihan_ditolak", e.message);
          else throw e;
        } finally {
          // `pilih` bisa mengunci voting yang waktunya habis lebih dulu daripada timer.
          if (sesiKini()?.fase !== sebelum) siarkan(sesiId);
        }
      }));
    }

    for (const aksi of AksiFasil.options) {
      socket.on(`fasil:${aksi}`, aman(socket, `fasil:${aksi}`, () => {
        if (d.peran !== "fasil") return galat(socket, "bukan_fasilitator", "Hanya fasilitator yang boleh mengubah fase");
        if (!fasilMasihSah(socket)) return;
        try {
          store.transisi(sesiId, aksi);
        } catch (e) {
          if (e instanceof TransisiIlegalError) return galat(socket, "transisi_ilegal", e.message);
          throw e;
        }
        siarkan(sesiId);
      }));
    }
  });

  return {
    berhenti() {
      clearInterval(interval);
      for (const st of throttle.values()) if (st.timer) clearTimeout(st.timer);
      throttle.clear();
    },
  };
}
