// Krakatau Sky Courier — the named world: 12 isles, 6 airfields, 18 rings, 4 sorties.
// Coordinates are metres: x east, z north, altitude in metres above the Sunda Strait.

export const WORLD = {
  name: "Sunda Strait courier chart",
  seaLevelM: 0,
  ceilingM: 2400,
  chartHalfWidthM: 9000,
};

export const AIRCRAFT = {
  name: "Kencana K-9 courier",
  registration: "PK-KSC",
  pilot: "Sinta Prameswari",
  cruiseKnots: 118,
  stallKnots: 52,
  maxKnots: 172,
  fuelLitres: 210,
  seats: 4,
};

// Twelve named isles the pilot can recognise from the chase camera.
export const NAMED_ISLES = [
  { name: "Anak Krakatau", x: -2600, z: 5200, radiusM: 1500, peakM: 813, kind: "volcano", note: "813 m cone, ash plume" },
  { name: "Pulau Rakata", x: -4300, z: 3400, radiusM: 1100, peakM: 813, kind: "ridge", note: "old caldera wall" },
  { name: "Pulau Sertung", x: -1200, z: 6800, radiusM: 800, peakM: 182, kind: "jungle", note: "182 m green dome" },
  { name: "Pulau Panjang", x: -3800, z: 6200, radiusM: 950, peakM: 132, kind: "jungle", note: "long reef island" },
  { name: "Pulau Sebesi", x: 1800, z: 7600, radiusM: 1200, peakM: 844, kind: "volcano", note: "844 m, coconut groves" },
  { name: "Pulau Sebuku", x: 3600, z: 5600, radiusM: 900, peakM: 310, kind: "jungle", note: "310 m, lighthouse point" },
  { name: "Pulau Tempurung", x: 900, z: 4200, radiusM: 520, peakM: 64, kind: "sand", note: "64 m turtle beach" },
  { name: "Pulau Umang", x: 2800, z: 2600, radiusM: 620, peakM: 48, kind: "sand", note: "48 m, hermit-crab cove" },
  { name: "Pulau Deli", x: -2100, z: 1200, radiusM: 700, peakM: 96, kind: "jungle", note: "96 m, pepper gardens" },
  { name: "Pulau Tinjil", x: 5200, z: 8200, radiusM: 780, peakM: 120, kind: "jungle", note: "120 m, monkey reserve" },
  { name: "Pulau Legundi", x: -5600, z: 8000, radiusM: 1000, peakM: 240, kind: "ridge", note: "240 m, radio mast" },
  { name: "Pulau Panjurit", x: 4600, z: 900, radiusM: 560, peakM: 38, kind: "sand", note: "38 m, soldier-crab flats" },
];

// Six airfields, each with a lit runway strip the pilot can land on.
export const AIRFIELDS = [
  { name: "Anyer Strip 09", x: 0, z: 0, headingDeg: 0, lengthM: 920, elevationM: 12 },
  { name: "Labuan Field 18", x: 2400, z: 3400, headingDeg: 20, lengthM: 840, elevationM: 18 },
  { name: "Sebesi Grass 27", x: 1800, z: 7350, headingDeg: -15, lengthM: 610, elevationM: 42 },
  { name: "Kalianda Port 04", x: -3400, z: 9200, headingDeg: 10, lengthM: 1050, elevationM: 9 },
  { name: "Tanjung Lesung 31", x: 4300, z: 1400, headingDeg: -30, lengthM: 780, elevationM: 15 },
  { name: "Merak Harbour 22", x: -4800, z: -1600, headingDeg: 35, lengthM: 990, elevationM: 7 },
];

// The 18-ring courier course, threaded between the isles.
export const RING_COURSE = [
  { name: "Anyer Gate", x: 0, z: 900, altitudeM: 260, radiusM: 95 },
  { name: "Deli Drift", x: -700, z: 1700, altitudeM: 340, radiusM: 90 },
  { name: "Tempurung Turn", x: 350, z: 2500, altitudeM: 420, radiusM: 88 },
  { name: "Umang Arch", x: 1300, z: 3200, altitudeM: 500, radiusM: 86 },
  { name: "Labuan Loop", x: 2100, z: 4100, altitudeM: 560, radiusM: 84 },
  { name: "Sebuku Climb", x: 2700, z: 5000, altitudeM: 680, radiusM: 82 },
  { name: "Sebesi Shoulder", x: 1700, z: 5900, altitudeM: 760, radiusM: 80 },
  { name: "Sertung Saddle", x: 300, z: 6600, altitudeM: 720, radiusM: 80 },
  { name: "Krakatau Kiss", x: -1100, z: 6100, altitudeM: 880, radiusM: 78 },
  { name: "Ash Plume Gate", x: -2100, z: 5300, altitudeM: 960, radiusM: 76 },
  { name: "Rakata Rim", x: -3100, z: 4500, altitudeM: 840, radiusM: 78 },
  { name: "Panjang Pass", x: -3000, z: 7000, altitudeM: 700, radiusM: 80 },
  { name: "Legundi Light", x: -4300, z: 8200, altitudeM: 620, radiusM: 84 },
  { name: "Kalianda Approach", x: -3200, z: 8800, altitudeM: 480, radiusM: 88 },
  { name: "Tinjil Return", x: 900, z: 8600, altitudeM: 540, radiusM: 86 },
  { name: "Harbour Home", x: 300, z: 7600, altitudeM: 420, radiusM: 90 },
  { name: "Finals Funnel", x: 120, z: 5600, altitudeM: 330, radiusM: 94 },
  { name: "Anyer Home Ring", x: 0, z: 3400, altitudeM: 240, radiusM: 100 },
];

// Four sorties with different goals, weather and light.
export const SORTIES = [
  {
    id: "dawn-courier",
    title: "1 · Dawn Courier",
    goal: "Thread all 18 rings, then land at Anyer Strip 09",
    ringsRequired: 18,
    startAltitudeM: 300, startSpeedKnots: 112, windKnots: 6, windFromDeg: 40,
    fuelLitres: 210, light: "dawn", rain: 0, parSeconds: 420,
  },
  {
    id: "volcano-survey",
    title: "2 · Volcano Survey",
    goal: "Photograph Anak Krakatau inside 900 m, clear 10 rings, land anywhere",
    ringsRequired: 10,
    startAltitudeM: 900, startSpeedKnots: 108, windKnots: 11, windFromDeg: 120,
    fuelLitres: 170, light: "day", rain: 0, parSeconds: 360,
  },
  {
    id: "storm-mail",
    title: "3 · Storm Mail Run",
    goal: "Deliver the mail sacks through 12 rings in rain and a 24 kt crosswind",
    ringsRequired: 12,
    startAltitudeM: 460, startSpeedKnots: 124, windKnots: 24, windFromDeg: 255,
    fuelLitres: 190, light: "storm", rain: 1, parSeconds: 390,
  },
  {
    id: "night-landing",
    title: "4 · Night Landing",
    goal: "Clear 6 lit rings and grease the landing at Labuan Field 18 after dark",
    ringsRequired: 6,
    startAltitudeM: 620, startSpeedKnots: 104, windKnots: 8, windFromDeg: 300,
    fuelLitres: 150, light: "night", rain: 0, parSeconds: 330,
  },
];

export const DENSITY_LINE =
  "18 rings · 12 named isles · 6 airfields · 4 sorties · 6 lit instruments · 210 L fuel";
