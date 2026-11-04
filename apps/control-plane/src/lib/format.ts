export const eur = (n: number | null | undefined, digits = 2) =>
  n == null || Number.isNaN(n)
    ? "–"
    : `€${n.toLocaleString("en-GB", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;

export const eurCompact = (n: number | null | undefined) => {
  if (n == null || Number.isNaN(n)) return "–";
  if (Math.abs(n) >= 1000) return `€${(n / 1000).toLocaleString("en-GB", { maximumFractionDigits: 1 })}k`;
  return eur(n);
};

export const pct = (n: number | null | undefined, digits = 0) =>
  n == null || Number.isNaN(n) ? "–" : `${(n * 100).toFixed(digits)}%`;

export const num = (n: number | null | undefined) => (n == null ? "–" : n.toLocaleString("en-GB"));

const TZ = "Europe/Berlin";

export const dateTime = (d: Date | string | null | undefined) =>
  d == null
    ? "–"
    : new Date(d).toLocaleString("en-GB", {
        timeZone: TZ,
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      });

export const dateTimeSec = (d: Date | string | null | undefined) =>
  d == null
    ? "–"
    : new Date(d).toLocaleString("en-GB", {
        timeZone: TZ,
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });

export const dateOnly = (d: Date | string | null | undefined) =>
  d == null ? "–" : new Date(d).toLocaleDateString("en-GB", { timeZone: TZ, day: "2-digit", month: "short", year: "numeric" });

export const shortDate = (d: Date | string | null | undefined) =>
  d == null ? "–" : new Date(d).toLocaleDateString("en-GB", { timeZone: TZ, day: "2-digit", month: "short" });

export const timeOnly = (d: Date | string | null | undefined) =>
  d == null
    ? "–"
    : new Date(d).toLocaleTimeString("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", second: "2-digit" });

export const duration = (minutes: number | null | undefined) => {
  if (minutes == null) return "–";
  if (minutes < 1) return `${Math.round(minutes * 60)}s`;
  if (minutes < 60) return `${Math.round(minutes)} min`;
  if (minutes < 60 * 48) return `${(minutes / 60).toFixed(1)} h`;
  return `${(minutes / 60 / 24).toFixed(1)} d`;
};

export const deltaLabel = (fromMs: number, toMs: number) => {
  const s = (toMs - fromMs) / 1000;
  const sign = s < 0 ? "−" : "+";
  const a = Math.abs(s);
  if (a < 60) return `${sign}${a.toFixed(1)}s`;
  if (a < 3600) return `${sign}${Math.round(a / 60)} min`;
  if (a < 86400 * 2) return `${sign}${(a / 3600).toFixed(1)} h`;
  return `${sign}${(a / 86400).toFixed(1)} d`;
};

export const monthLabel = (m: string) => {
  const [y, mo] = m.split("-").map(Number);
  return new Date(Date.UTC(y, mo - 1, 1)).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
};
