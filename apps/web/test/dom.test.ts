// @vitest-environment happy-dom
import { expect, test } from "vitest";
import { aturTeks } from "../src/shared-ui/dom.js";
import { pasangBanner } from "../src/shared-ui/banner.js";

test("aturTeks tidak mengeksekusi HTML", () => {
  const el = document.createElement("div");
  aturTeks(el, "<img src=x onerror=alert(1)>");
  expect(el.querySelector("img")).toBeNull();
  expect(el.textContent).toBe("<img src=x onerror=alert(1)>");
}); // Review Focus 4

test("aturTeks mengganti isi lama, bukan menambahkannya", () => {
  const el = document.createElement("p");
  aturTeks(el, "pertama");
  aturTeks(el, "kedua");
  expect(el.textContent).toBe("kedua");
  expect(el.children.length).toBe(0);
});

test("pasangBanner memuat format banner wajib (Global Constraints)", () => {
  const el = document.createElement("header");
  pasangBanner(el, "4 Des 2021");
  expect(el.textContent).toBe("REPLAY HISTORIS 4 Des 2021 · bukan status terkini · bukan kanal peringatan resmi PVMBG");
});

test("T14: banner bertanggal punya cap 'REPLAY HISTORIS [tanggal]' tanpa mengubah teks wajib, dan tidak dibangun ulang bila sama", () => {
  const el = document.createElement("header");
  pasangBanner(el, "4 Des 2021");
  expect(el.querySelector(".cap")?.textContent).toBe("REPLAY HISTORIS 4 Des 2021");
  expect(el.querySelector(".cap *")).toBeNull();
  const anak = [...el.childNodes];
  pasangBanner(el, "4 Des 2021"); // status baru dengan tanggal sama: node lama tetap (live region tidak diumumkan ulang)
  expect([...el.childNodes]).toEqual(anak);
  expect(el.textContent).toBe("REPLAY HISTORIS 4 Des 2021 · bukan status terkini · bukan kanal peringatan resmi PVMBG");
  pasangBanner(el); // kembali ke versi tanpa tanggal
  expect(el.querySelector(".cap")).toBeNull();
  expect(el.textContent).toBe("REPLAY HISTORIS, bukan status terkini, bukan kanal peringatan resmi PVMBG · MAGMA Indonesia, PVMBG");
});

test("pasangBanner tanpa tanggal tetap memuat peringatan dan atribusi", () => {
  const el = document.createElement("header");
  pasangBanner(el);
  expect(el.textContent).toBe("REPLAY HISTORIS, bukan status terkini, bukan kanal peringatan resmi PVMBG · MAGMA Indonesia, PVMBG");
  expect(el.textContent).not.toContain("undefined");
});
