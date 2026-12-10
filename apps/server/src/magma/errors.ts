export class LoginDitolakError extends Error {
  constructor(public bolehLoginPada: Date) {
    super(`Login MAGMA ditolak: batas 1 kali per 60 menit. Boleh login lagi pada ${bolehLoginPada.toISOString()}`);
    this.name = "LoginDitolakError";
  }
}

export class KredensialTidakAktifError extends Error {
  constructor(pesan = "Kredensial MAGMA tidak aktif atau belum diisi. Aplikasi berjalan dari snapshot.") {
    super(pesan);
    this.name = "KredensialTidakAktifError";
  }
}

/** Login dibalas HTTP 401/403: kredensial mati. Berbeda dari "belum diisi", ini dihitung sebagai percobaan login. */
export class LoginKredensialDitolakError extends KredensialTidakAktifError {
  constructor(status: number) {
    super(`MAGMA menolak login (HTTP ${status}). Kredensial ditandai tidak aktif. Aplikasi berjalan dari snapshot.`);
    this.name = "LoginKredensialDitolakError";
  }
}
