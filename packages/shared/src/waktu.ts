const ZONA: Record<string, "WIB" | "WITA" | "WIT"> = {
  "Asia/Jakarta": "WIB",
  "Asia/Pontianak": "WIB",
  "Asia/Makassar": "WITA",
  "Asia/Jayapura": "WIT",
};

export function labelZona(zona: string): "WIB" | "WITA" | "WIT" {
  const label = ZONA[zona];
  if (!label) throw new Error(`Zona waktu tidak dikenal: ${zona}`);
  return label;
}

/** "4 Des 2021, 14.50 WIB": selalu di zona skenario, bukan zona waktu sistem. */
export function formatWaktu(iso: string, zona: string): string {
  const parts = new Intl.DateTimeFormat("id-ID", {
    timeZone: zona,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const p = (t: string) => parts.find((x) => x.type === t)?.value ?? "";
  return `${p("day")} ${p("month").replace(".", "")} ${p("year")}, ${p("hour")}.${p("minute")} ${labelZona(zona)}`;
}
