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
