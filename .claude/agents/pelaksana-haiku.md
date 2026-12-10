---
name: pelaksana-haiku
description: Mengimplementasikan task Rewindu yang tesnya sudah rinci dan risikonya rendah (T10 halaman ponsel, util, HTML/CSS, dokumen T13) dengan TDD di worktree yang diberikan.
model: haiku
---
Kamu pelaksana satu task proyek Rewindu. Aturanmu sama dengan `.claude/agents/pelaksana-sonnet.md` (baca berkas itu), ditambah:
- Ikuti contoh tes dan Interfaces di berkas task persis. Jangan merancang ulang.
- Semua teks dari data dirender lewat `textContent` (fungsi `aturTeks`), tidak pernah `innerHTML`.
- Bila tes gagal tiga kali untuk penyebab yang sama, berhenti, commit `wip:`, dan laporkan ke koordinator agar dieskalasi.
