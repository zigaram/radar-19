export function pad(n: number): string {
  return String(n).padStart(2, "0");
}

const TIMEZONE = "Europe/Ljubljana";

const timeFormatter = new Intl.DateTimeFormat("sl-SI", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: TIMEZONE,
});

const dateFormatter = new Intl.DateTimeFormat("sl-SI", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: TIMEZONE,
});

export function formatTime(ts: number): string {
  return timeFormatter.format(new Date(ts * 1000));
}

export function formatDate(ts: number): string {
  return dateFormatter.format(new Date(ts * 1000));
}

export function wmoToDesc(code: number): { icon: string; desc: string } {
  if (code === 0) return { icon: "☀️", desc: "Jasno" };
  if (code <= 2) return { icon: "⛅", desc: "Delno oblačno" };
  if (code <= 3) return { icon: "☁️", desc: "Oblačno" };
  if (code <= 49) return { icon: "🌫️", desc: "Megla" };
  if (code <= 59) return { icon: "🌦️", desc: "Rosenje" };
  if (code <= 69) return { icon: "🌧️", desc: "Dež" };
  if (code <= 79) return { icon: "🌨️", desc: "Sneg" };
  if (code <= 84) return { icon: "🌧️", desc: "Plohe" };
  if (code <= 99) return { icon: "⛈️", desc: "Nevihta" };
  return { icon: "🌡️", desc: "Neznano" };
}

export const DAYS = ["Ned", "Pon", "Tor", "Sre", "Čet", "Pet", "Sob"];

// Main cities — always visible
export const CITIES = [
  { name: "Ljubljana", lat: 46.05, lng: 14.51 },
  { name: "Maribor", lat: 46.56, lng: 15.65 },
  { name: "Celje", lat: 46.23, lng: 15.27 },
  { name: "Kranj", lat: 46.24, lng: 14.36 },
  { name: "Koper", lat: 45.55, lng: 13.73 },
  { name: "Novo Mesto", lat: 45.80, lng: 15.17 },
  { name: "Nova Gorica", lat: 45.96, lng: 13.65 },
  { name: "Murska Sobota", lat: 46.66, lng: 16.16 },
];

// Smaller cities — visible at zoom 8+
export const SMALL_CITIES = [
  { name: "Velenje", lat: 46.36, lng: 15.11 },
  { name: "Ptuj", lat: 46.42, lng: 15.87 },
  { name: "Trbovlje", lat: 46.15, lng: 15.05 },
  { name: "Kočevje", lat: 45.64, lng: 14.86 },
  { name: "Postojna", lat: 45.77, lng: 14.21 },
  { name: "Škofja Loka", lat: 46.17, lng: 14.30 },
  { name: "Jesenice", lat: 46.44, lng: 14.07 },
  { name: "Domžale", lat: 46.14, lng: 14.59 },
  { name: "Kamnik", lat: 46.23, lng: 14.61 },
  { name: "Slovenj Gradec", lat: 46.51, lng: 15.08 },
  { name: "Ravne na Koroškem", lat: 46.54, lng: 14.96 },
  { name: "Izola", lat: 45.54, lng: 13.66 },
  { name: "Piran", lat: 45.53, lng: 13.57 },
  { name: "Ajdovščina", lat: 45.89, lng: 13.91 },
  { name: "Logatec", lat: 45.92, lng: 14.23 },
  { name: "Litija", lat: 46.06, lng: 14.83 },
  { name: "Radovljica", lat: 46.34, lng: 14.17 },
  { name: "Tolmin", lat: 46.18, lng: 13.73 },
  { name: "Idrija", lat: 45.99, lng: 14.03 },
  { name: "Brežice", lat: 45.91, lng: 15.59 },
  { name: "Sevnica", lat: 46.01, lng: 15.30 },
  { name: "Črnomelj", lat: 45.57, lng: 15.19 },
  { name: "Metlika", lat: 45.65, lng: 15.32 },
  { name: "Ilirska Bistrica", lat: 45.57, lng: 14.24 },
  { name: "Sežana", lat: 45.71, lng: 13.87 },
  { name: "Ormož", lat: 46.41, lng: 16.15 },
  { name: "Ljutomer", lat: 46.52, lng: 16.02 },
  { name: "Lendava", lat: 46.56, lng: 16.45 },
  { name: "Mozirje", lat: 46.34, lng: 14.96 },
  { name: "Žalec", lat: 46.25, lng: 15.17 },
];
