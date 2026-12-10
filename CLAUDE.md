# Rewindu: Claude Code

@AGENTS.md

## Khusus Claude Code

- Subagent per model ada di `.claude/agents/`: `pelaksana-sonnet`, `pelaksana-haiku`, `pelaksana-3d-opus`, `penulis-dokumen-haiku`, `peninjau-opus`. Koordinator memakainya sesuai kolom "Pelaksana" di `specs/001-replay-erupsi/tasks.md`.
- Bila sebagian task diserahkan ke alat lain (mis. Antigravity CLI), koordinator Claude Code tetap satu-satunya yang merge ke `main` dan mengubah `PROGRESS.md`.
