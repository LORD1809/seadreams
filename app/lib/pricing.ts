// Public seasonal rates are active from 26 October 2026, at the user's request.
export const VAT_RATE = 0.05;

export const YACHTS = {
  "sea-dreams-60": {
    id: "sea-dreams-60",
    shortName: "60-ft Yacht",
    name: "Sea Dreams 60-ft Yacht",
    databaseName: "Sea Dreams — 60 ft",
    maxGuests: 12,
    currentRate: 420,
    novemberRate: 420,
  },
  "sea-dreams-38": {
    id: "sea-dreams-38",
    shortName: "38-ft Yacht",
    name: "Sea Dreams 38-ft Yacht",
    databaseName: "Sea Dreams — 38 ft",
    maxGuests: 10,
    currentRate: 275,
    novemberRate: 275,
  },
} as const;

export type YachtId = keyof typeof YACHTS;

export function isYachtId(value: unknown): value is YachtId {
  return typeof value === "string" && value in YACHTS;
}

export function getHourlyRate(yachtId: YachtId, _now = Date.now()) {
  const yacht = YACHTS[yachtId];
  return yacht.currentRate;
}

export function getVatAmount(amount: number) {
  return Math.round((amount * VAT_RATE + Number.EPSILON) * 100) / 100;
}

export function getTotalIncludingVat(amount: number) {
  return Math.round((amount + getVatAmount(amount) + Number.EPSILON) * 100) / 100;
}

export function getHourlyRateIncludingVat(yachtId: YachtId, now = Date.now()) {
  return getTotalIncludingVat(getHourlyRate(yachtId, now));
}

export function getSeaDreams60HourlyRate(now = Date.now()) {
  return getHourlyRate("sea-dreams-60", now);
}
