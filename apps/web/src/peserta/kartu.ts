import type { Butir } from "@rewindu/shared";
import { aturTeks } from "../shared-ui/dom.js";
import { tautanAman } from "../shared-ui/tautan.js";
import { teksWaktuButir } from "../shared-ui/waktu-butir.js";
import { TEKS } from "./teks.js";

const LABEL_JENIS_BUTIR: Record<Butir["jenis"], string> = {
  peristiwa: "Peristiwa",
  info_saat_itu: "Info saat itu",
  rekomendasi: "Rekomendasi",
  terbit_kemudian: "Terbit kemudian",
};

function el<K extends keyof HTMLElementTagNameMap>(tag: K, kelas = "", teks?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (kelas) e.className = kelas;
  if (teks !== undefined) aturTeks(e, teks);
  return e;
}

/** Kartu satu butir di ponsel: teks verbatim, sumber, waktu + jenis waktu (+ terbit) + catatanWaktu, tautan aman. */
export function kartuButir(b: Butir, zona: string): HTMLElement {
  const kartu = el("article", "butir");
  if (b.jenis === "terbit_kemudian") kartu.append(el("span", "label-kemudian", LABEL_JENIS_BUTIR[b.jenis]));
  kartu.append(el("p", "teks", b.teks));
  kartu.append(el("p", "meta", `${b.sumber.lembaga} · ${b.sumber.judul}`));
  kartu.append(el("p", "meta", teksWaktuButir(b, zona)));
  if (b.diolah) kartu.append(el("p", "meta", `Diolah: ${b.diolah}`));
  if (b.sumber.url && tautanAman(b.sumber.url)) {
    const tautan = el("a", "sumber", TEKS.bukaSumber);
    tautan.href = b.sumber.url;
    tautan.target = "_blank";
    tautan.rel = "noopener noreferrer";
    kartu.append(tautan);
  }
  return kartu;
}
