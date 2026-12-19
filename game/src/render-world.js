// World rendering: sky, strait, named isles, runways and the glowing ring course,
// all projected from the chase camera behind Sinta's Kencana K-9.
import { AIRFIELDS, NAMED_ISLES, RING_COURSE } from "./config.js";
import { headingVector, nextRing } from "./flight-model.js";

const DEG = Math.PI / 180;

export const LIGHT_PALETTES = {
  dawn: { skyTop: "#2b4a7a", skyMid: "#e8845c", skyLow: "#ffd9a0", sea: "#1d5f74", seaFar: "#7fb2b5", sun: "#fff3c4", land: "#2e6b46", landDark: "#1d4a30", label: "#ffffff" },
  day: { skyTop: "#2f7fc4", skyMid: "#8fd0f2", skyLow: "#e8f7ff", sea: "#146b8a", seaFar: "#6fc3d8", sun: "#fffbe8", land: "#2f8a4e", landDark: "#1e5c34", label: "#ffffff" },
  storm: { skyTop: "#26303e", skyMid: "#4c5a68", skyLow: "#8b98a3", sea: "#1c3d4d", seaFar: "#4d6b78", sun: "#cfd8dc", land: "#274d38", landDark: "#17301f", label: "#ffffff" },
  night: { skyTop: "#050d24", skyMid: "#10224d", skyLow: "#27406e", sea: "#0a2740", seaFar: "#1d4468", sun: "#f4f7ff", land: "#123524", landDark: "#0a2417", label: "#cfe6ff" },
};

// Project a world point into screen space. Returns null behind the camera.
export function makeProjector(state, width, height) {
  const focal = height * 0.92;
  const horizonY = height * 0.46 + state.pitchDeg * height * 0.011;
  const headingRad = state.headingDeg * DEG;
  const sinH = Math.sin(headingRad);
  const cosH = Math.cos(headingRad);
  const rollRad = -state.rollDeg * DEG * 0.55;
  return function project(x, z, altitudeM) {
    const dx = x - state.x;
    const dz = z - state.z;
    const forward = dx * sinH + dz * cosH;
    const right = dx * cosH - dz * sinH;
    if (forward < 30) return null;
    let sx = width / 2 + (right / forward) * focal;
    let sy = horizonY - ((altitudeM - state.altitudeM) / forward) * focal;
    const cx = width / 2;
    const cy = height / 2;
    const rx = sx - cx;
    const ry = sy - cy;
    sx = cx + rx * Math.cos(rollRad) - ry * Math.sin(rollRad);
    sy = cy + rx * Math.sin(rollRad) + ry * Math.cos(rollRad);
    return { x: sx, y: sy, forward, scale: focal / forward };
  };
}

export function drawSkyAndSea(ctx, state, sortie, width, height, timeSeconds) {
  const pal = LIGHT_PALETTES[sortie.light];
  const horizonY = height * 0.46 + state.pitchDeg * height * 0.011;
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 40);
  sky.addColorStop(0, pal.skyTop);
  sky.addColorStop(0.62, pal.skyMid);
  sky.addColorStop(1, pal.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, horizonY + 2);

  drawSunOrMoon(ctx, sortie, width, horizonY, pal);
  if (sortie.light === "night") drawStars(ctx, width, horizonY, timeSeconds);
  drawCloudBanks(ctx, state, sortie, width, horizonY, timeSeconds);

  const sea = ctx.createLinearGradient(0, horizonY, 0, height);
  sea.addColorStop(0, pal.seaFar);
  sea.addColorStop(0.35, pal.sea);
  sea.addColorStop(1, shade(pal.sea, -28));
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizonY, width, height - horizonY);
  drawSeaSparkle(ctx, state, width, height, horizonY, timeSeconds, sortie);
  return horizonY;
}

function drawSunOrMoon(ctx, sortie, width, horizonY, pal) {
  const sunX = width * (sortie.light === "night" ? 0.78 : 0.68);
  const sunY = horizonY - (sortie.light === "dawn" ? 46 : 150);
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 190);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(0.25, hexWithAlpha(pal.sun, 0.55));
  glow.addColorStop(1, hexWithAlpha(pal.sun, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sortie.light === "night" ? 24 : 34, 0, Math.PI * 2);
  ctx.fill();
  if (sortie.light === "night") {
    ctx.fillStyle = LIGHT_PALETTES.night.skyMid;
    ctx.beginPath();
    ctx.arc(sunX + 13, sunY - 7, 20, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStars(ctx, width, horizonY, timeSeconds) {
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 130; i += 1) {
    const x = ((i * 173.3) % width);
    const y = ((i * 97.7) % Math.max(60, horizonY - 30));
    const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(timeSeconds * 1.4 + i));
    ctx.globalAlpha = twinkle;
    ctx.fillRect(x, y, i % 9 === 0 ? 2.4 : 1.4, i % 9 === 0 ? 2.4 : 1.4);
  }
  ctx.globalAlpha = 1;
}

function drawCloudBanks(ctx, state, sortie, width, horizonY, timeSeconds) {
  const drift = (timeSeconds * 7 + state.z * 0.02) % (width + 520);
  ctx.save();
  for (let i = 0; i < 9; i += 1) {
    const baseX = ((i * 331 + drift * (0.4 + i * 0.07)) % (width + 520)) - 260;
    const baseY = 44 + (i % 4) * 52 + Math.sin(i * 2.1) * 12;
    const scale = 0.75 + (i % 3) * 0.34;
    const alpha = sortie.light === "storm" ? 0.88 : sortie.light === "night" ? 0.35 : 0.78;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = sortie.light === "storm" ? "#39434f" : sortie.light === "dawn" ? "#ffe3c2" : "#ffffff";
    for (let puff = 0; puff < 6; puff += 1) {
      const px = baseX + puff * 44 * scale;
      const py = baseY + Math.sin(puff * 1.7 + i) * 10 * scale;
      const pr = (30 + (puff % 3) * 13) * scale;
      ctx.beginPath();
      ctx.ellipse(px, py, pr * 1.55, pr * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  void horizonY;
}

function drawSeaSparkle(ctx, state, width, height, horizonY, timeSeconds, sortie) {
  ctx.save();
  ctx.strokeStyle = sortie.light === "night" ? "rgba(170,210,255,0.5)" : "rgba(255,255,255,0.55)";
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 26; row += 1) {
    const t = row / 26;
    const y = horizonY + 8 + t * t * (height - horizonY - 90);
    const span = 26 + t * 190;
    for (let i = 0; i < 7; i += 1) {
      const seed = row * 37 + i * 131;
      const x = ((seed * 7.3 + timeSeconds * (14 + row) + state.x * 0.4) % (width + span)) - span / 2;
      ctx.globalAlpha = 0.16 + t * 0.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + span * (0.5 + ((seed % 5) / 9)), y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawNamedIsles(ctx, state, sortie, project, width, height) {
  const pal = LIGHT_PALETTES[sortie.light];
  const sorted = [...NAMED_ISLES]
    .map((isle) => ({ isle, dist: Math.hypot(isle.x - state.x, isle.z - state.z) }))
    .sort((a, b) => b.dist - a.dist);
  for (const { isle, dist } of sorted) {
    if (dist > 15000) continue;
    const base = project(isle.x, isle.z, 0);
    const peak = project(isle.x, isle.z, isle.peakM);
    if (!base || !peak) continue;
    const halfWidth = Math.max(14, isle.radiusM * base.scale);
    if (base.x + halfWidth < -80 || base.x - halfWidth > width + 80) continue;
    drawIsleSilhouette(ctx, isle, base, peak, halfWidth, pal, sortie);
    if (dist < 9500 && halfWidth > 34) {
      drawPlaceLabel(ctx, `${isle.name} · ${isle.peakM} m`, base.x, peak.y - 16, pal.label, dist < 4200);
    }
  }
  void height;
}

function drawIsleSilhouette(ctx, isle, base, peak, halfWidth, pal, sortie) {
  const sandY = base.y;
  // Sandy shore ring first, then the green dome or volcano cone.
  ctx.fillStyle = sortie.light === "night" ? "#8a7a52" : "#e8d193";
  ctx.beginPath();
  ctx.ellipse(base.x, sandY, halfWidth * 1.06, Math.max(5, halfWidth * 0.13), 0, 0, Math.PI * 2);
  ctx.fill();

  const gradient = ctx.createLinearGradient(base.x - halfWidth, peak.y, base.x + halfWidth, sandY);
  gradient.addColorStop(0, pal.landDark);
  gradient.addColorStop(0.55, pal.land);
  gradient.addColorStop(1, shade(pal.land, -34));
  ctx.fillStyle = gradient;
  ctx.beginPath();
  if (isle.kind === "volcano") {
    ctx.moveTo(base.x - halfWidth, sandY);
    ctx.quadraticCurveTo(base.x - halfWidth * 0.34, peak.y + (sandY - peak.y) * 0.35, base.x - halfWidth * 0.13, peak.y);
    ctx.lineTo(base.x + halfWidth * 0.13, peak.y);
    ctx.quadraticCurveTo(base.x + halfWidth * 0.36, peak.y + (sandY - peak.y) * 0.4, base.x + halfWidth, sandY);
  } else {
    ctx.moveTo(base.x - halfWidth, sandY);
    ctx.quadraticCurveTo(base.x - halfWidth * 0.55, peak.y, base.x, peak.y);
    ctx.quadraticCurveTo(base.x + halfWidth * 0.58, peak.y, base.x + halfWidth, sandY);
  }
  ctx.closePath();
  ctx.fill();

  // Lava-lit crater rim and ash plume on Anak Krakatau.
  if (isle.name === "Anak Krakatau") {
    ctx.fillStyle = "#ff7a33";
    ctx.beginPath();
    ctx.ellipse(base.x, peak.y + 3, halfWidth * 0.13, Math.max(3, halfWidth * 0.035), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = sortie.light === "night" ? "#9db4d8" : "#f2ede6";
    for (let i = 0; i < 7; i += 1) {
      ctx.beginPath();
      ctx.ellipse(base.x + i * halfWidth * 0.11, peak.y - 18 - i * 15, halfWidth * (0.1 + i * 0.035), 13 + i * 4, -0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Palm and village speckles so the isle reads inhabited, not a blob.
  ctx.fillStyle = sortie.light === "night" ? "#ffd98a" : "#fff6d8";
  const dots = Math.min(26, Math.floor(halfWidth / 7));
  for (let i = 0; i < dots; i += 1) {
    const t = (i * 0.618) % 1;
    const dx = (t - 0.5) * halfWidth * 1.5;
    const lift = (1 - Math.abs(t - 0.5) * 2) * (sandY - peak.y) * 0.55;
    ctx.fillRect(base.x + dx, sandY - 4 - lift - (i % 5) * 3, 2.6, 2.6);
  }
}

export function drawRunways(ctx, state, sortie, project, timeSeconds) {
  for (const field of AIRFIELDS) {
    const dist = Math.hypot(field.x - state.x, field.z - state.z);
    if (dist > 11000) continue;
    const dir = headingVector(field.headingDeg);
    const side = { x: dir.z, z: -dir.x };
    const halfLen = field.lengthM / 2;
    const halfWid = 26;
    const corners = [
      [field.x - dir.x * halfLen - side.x * halfWid, field.z - dir.z * halfLen - side.z * halfWid],
      [field.x - dir.x * halfLen + side.x * halfWid, field.z - dir.z * halfLen + side.z * halfWid],
      [field.x + dir.x * halfLen + side.x * halfWid, field.z + dir.z * halfLen + side.z * halfWid],
      [field.x + dir.x * halfLen - side.x * halfWid, field.z + dir.z * halfLen - side.z * halfWid],
    ].map(([x, z]) => project(x, z, field.elevationM));
    if (corners.some((c) => !c)) continue;
    ctx.fillStyle = "#39424c";
    ctx.beginPath();
    ctx.moveTo(corners[0].x, corners[0].y);
    for (let i = 1; i < 4; i += 1) ctx.lineTo(corners[i].x, corners[i].y);
    ctx.closePath();
    ctx.fill();
    // Threshold bars and centreline dashes.
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = Math.max(1.4, corners[0].scale * 3);
    ctx.setLineDash([Math.max(4, corners[0].scale * 26), Math.max(4, corners[0].scale * 20)]);
    ctx.beginPath();
    const nearMid = midpoint(corners[0], corners[1]);
    const farMid = midpoint(corners[2], corners[3]);
    ctx.moveTo(nearMid.x, nearMid.y);
    ctx.lineTo(farMid.x, farMid.y);
    ctx.stroke();
    ctx.setLineDash([]);
    // Edge lights, blinking in sequence at night and dawn.
    const blink = Math.floor(timeSeconds * 2) % 2 === 0;
    for (let i = 0; i <= 8; i += 1) {
      const t = i / 8;
      for (const edge of [0, 1]) {
        const a = corners[edge === 0 ? 0 : 1];
        const b = corners[edge === 0 ? 3 : 2];
        ctx.fillStyle = sortie.light === "night" || sortie.light === "dawn"
          ? (blink ? "#ffe27a" : "#ffb84d") : "#e8f2ff";
        ctx.beginPath();
        ctx.arc(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, Math.max(1.8, a.scale * 4), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (dist < 6500) {
      const labelAt = project(field.x, field.z, field.elevationM + 60);
      if (labelAt) drawPlaceLabel(ctx, `${field.name} · ${field.lengthM} m`, labelAt.x, labelAt.y - 12, "#ffe9b0", dist < 3200);
    }
  }
}

export function drawRingCourse(ctx, state, sortie, project, timeSeconds) {
  const upcoming = nextRing(state);
  const ordered = RING_COURSE.map((ring, index) => ({
    ring,
    index,
    dist: Math.hypot(ring.x - state.x, ring.z - state.z),
  })).sort((a, b) => b.dist - a.dist);
  for (const { ring, index, dist } of ordered) {
    if (dist > 12000) continue;
    const centre = project(ring.x, ring.z, ring.altitudeM);
    if (!centre) continue;
    const radiusPx = Math.max(5, ring.radiusM * centre.scale);
    const cleared = state.ringsCleared.has(index);
    const isNext = upcoming && upcoming.index === index;
    const pulse = isNext ? 1 + Math.sin(timeSeconds * 4.2) * 0.06 : 1;
    ctx.save();
    ctx.lineWidth = Math.max(2.4, radiusPx * 0.075);
    ctx.strokeStyle = cleared ? "rgba(120,255,170,0.85)" : isNext ? "#ffd23f" : "rgba(255,140,66,0.92)";
    ctx.shadowColor = isNext ? "#ffd23f" : "#ff8c42";
    ctx.shadowBlur = isNext ? 22 : 9;
    ctx.beginPath();
    ctx.ellipse(centre.x, centre.y, radiusPx * pulse, radiusPx * 0.92 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.lineWidth = Math.max(1.2, radiusPx * 0.028);
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.ellipse(centre.x, centre.y, radiusPx * 0.9 * pulse, radiusPx * 0.83 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Beacon pylon of light under the next ring so it reads from kilometres away.
    if (isNext) {
      const foot = project(ring.x, ring.z, 0);
      if (foot) {
        const beam = ctx.createLinearGradient(0, centre.y, 0, foot.y);
        beam.addColorStop(0, "rgba(255,210,63,0.55)");
        beam.addColorStop(1, "rgba(255,210,63,0)");
        ctx.fillStyle = beam;
        ctx.fillRect(centre.x - 3, centre.y, 6, foot.y - centre.y);
      }
      drawPlaceLabel(ctx, `▶ ${index + 1}/18 ${ring.name} · ${Math.round(dist)} m`, centre.x, centre.y - radiusPx - 18, "#ffd23f", true);
    }
    ctx.restore();
    void sortie;
  }
}

// Nine named fishing boats working the strait, each trailing a foam wake,
// plus the rotating Sebuku Light on Pulau Sebuku's western point (310 m isle).
const FISHING_BOATS = [
  { name: "KM Sinar Anyer", x: -620, z: 1450, headingDeg: 24, hull: "#c0392b" },
  { name: "KM Berkah Labuan", x: 740, z: 1850, headingDeg: -38, hull: "#2471a3" },
  { name: "KM Putri Deli", x: -1550, z: 2650, headingDeg: 58, hull: "#1e8449" },
  { name: "KM Cahaya Umang", x: 1980, z: 3650, headingDeg: -12, hull: "#b7950b" },
  { name: "KM Naga Sebuku", x: 2650, z: 4850, headingDeg: 71, hull: "#7d3c98" },
  { name: "KM Ombak Sertung", x: -420, z: 5850, headingDeg: -64, hull: "#ca6f1e" },
  { name: "KM Angin Merak", x: -3300, z: 600, headingDeg: 96, hull: "#117a65" },
  { name: "KM Bulan Tinjil", x: 4200, z: 7100, headingDeg: -105, hull: "#922b21" },
  { name: "KM Fajar Kalianda", x: -2550, z: 8050, headingDeg: 143, hull: "#2e4053" },
];

export function drawBoatsAndLighthouse(ctx, state, sortie, project, timeSeconds) {
  for (const boat of FISHING_BOATS) {
    const dist = Math.hypot(boat.x - state.x, boat.z - state.z);
    if (dist > 9000) continue;
    // Boats drift slowly along their heading so the strait feels alive.
    const drift = (timeSeconds * 3.2) % 240;
    const dir = headingVector(boat.headingDeg);
    const bx = boat.x + dir.x * drift;
    const bz = boat.z + dir.z * drift;
    const stern = project(bx - dir.x * 55, bz - dir.z * 55, 0);
    const bow = project(bx + dir.x * 55, bz + dir.z * 55, 0);
    const mastTop = project(bx, bz, 46);
    if (!stern || !bow || !mastTop) continue;
    drawFishingBoat(ctx, boat, stern, bow, mastTop, sortie, timeSeconds);
    if (dist < 2600 && bow.scale > 0.045) {
      drawPlaceLabel(ctx, boat.name, mastTop.x, mastTop.y - 12, "#cfeeff", false);
    }
  }
  drawSebukuLighthouse(ctx, state, sortie, project, timeSeconds);
}

function drawFishingBoat(ctx, boat, stern, bow, mastTop, sortie, timeSeconds) {
  const size = Math.max(3, bow.scale * 95);
  const bob = Math.sin(timeSeconds * 1.7 + boat.x * 0.01) * Math.min(2.2, size * 0.05);
  ctx.save();
  // V-shaped foam wake streaming astern, widening and fading with distance.
  ctx.strokeStyle = sortie.light === "night" ? "rgba(170,210,255,0.55)" : "rgba(255,255,255,0.75)";
  ctx.lineWidth = Math.max(1, size * 0.045);
  for (const sideSign of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(stern.x, stern.y + bob);
    ctx.lineTo(stern.x - (bow.x - stern.x) * 2.4 + sideSign * size * 0.85,
      stern.y + bob + size * 0.34);
    ctx.stroke();
  }
  // Hull: a tapered prahu silhouette with a painted sheer stripe.
  ctx.fillStyle = boat.hull;
  ctx.beginPath();
  ctx.moveTo(stern.x - size * 0.52, stern.y - size * 0.16 + bob);
  ctx.quadraticCurveTo((stern.x + bow.x) / 2, stern.y + size * 0.24 + bob,
    bow.x + size * 0.58, bow.y - size * 0.3 + bob);
  ctx.lineTo(bow.x + size * 0.3, bow.y - size * 0.02 + bob);
  ctx.lineTo(stern.x - size * 0.3, stern.y + size * 0.08 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = Math.max(1, size * 0.05);
  ctx.beginPath();
  ctx.moveTo(stern.x - size * 0.5, stern.y - size * 0.14 + bob);
  ctx.lineTo(bow.x + size * 0.56, bow.y - size * 0.28 + bob);
  ctx.stroke();
  // Mast, lateen sail and a stern lantern that glows at dawn and night.
  const mastX = (stern.x + bow.x) / 2;
  ctx.strokeStyle = "#4a3220";
  ctx.lineWidth = Math.max(1.2, size * 0.045);
  ctx.beginPath();
  ctx.moveTo(mastX, stern.y + bob);
  ctx.lineTo(mastTop.x, mastTop.y + bob);
  ctx.stroke();
  ctx.fillStyle = sortie.light === "night" ? "rgba(220,230,245,0.9)" : "rgba(255,250,235,0.95)";
  ctx.beginPath();
  ctx.moveTo(mastTop.x, mastTop.y + bob);
  ctx.lineTo(bow.x + size * 0.42, bow.y - size * 0.24 + bob);
  ctx.lineTo(mastX + size * 0.08, stern.y - size * 0.05 + bob);
  ctx.closePath();
  ctx.fill();
  if (sortie.light === "night" || sortie.light === "dawn") {
    ctx.fillStyle = "#ffd98a";
    ctx.shadowColor = "#ffb84d";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(stern.x - size * 0.42, stern.y - size * 0.34 + bob, Math.max(1.8, size * 0.07), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSebukuLighthouse(ctx, state, sortie, project, timeSeconds) {
  // Sebuku Light: 42 m red-and-white tower on the point at (2820, 5280).
  const dist = Math.hypot(2820 - state.x, 5280 - state.z);
  if (dist > 13000) return;
  const foot = project(2820, 5280, 26);
  const lamp = project(2820, 5280, 68);
  if (!foot || !lamp) return;
  const towerW = Math.max(3, foot.scale * 17);
  ctx.save();
  // Rotating beam: two opposed wedges sweeping once every 9 seconds,
  // brightest after dark, a pale shimmer in daylight.
  const beamAngle = (timeSeconds * Math.PI * 2) / 9;
  const beamLen = Math.max(90, foot.scale * 2600);
  const beamAlpha = sortie.light === "night" ? 0.34 : sortie.light === "dawn" ? 0.22 : 0.1;
  for (const flip of [0, Math.PI]) {
    const a = beamAngle + flip;
    const tipX = lamp.x + Math.cos(a) * beamLen;
    const tipY = lamp.y + Math.sin(a) * beamLen * 0.16;
    const wedge = ctx.createLinearGradient(lamp.x, lamp.y, tipX, tipY);
    wedge.addColorStop(0, `rgba(255,240,180,${beamAlpha})`);
    wedge.addColorStop(1, "rgba(255,240,180,0)");
    ctx.fillStyle = wedge;
    ctx.beginPath();
    ctx.moveTo(lamp.x, lamp.y);
    ctx.lineTo(tipX, tipY - beamLen * 0.045);
    ctx.lineTo(tipX, tipY + beamLen * 0.045);
    ctx.closePath();
    ctx.fill();
  }
  // Striped tower, gallery and lamp room.
  const bands = ["#c0392b", "#ffffff", "#c0392b", "#ffffff", "#c0392b"];
  const bandH = (foot.y - lamp.y) / bands.length;
  bands.forEach((colour, i) => {
    ctx.fillStyle = colour;
    const shrink = i * towerW * 0.055;
    ctx.fillRect(foot.x - towerW / 2 + shrink, foot.y - bandH * (i + 1),
      towerW - shrink * 2, bandH + 1);
  });
  ctx.fillStyle = "#26303e";
  ctx.fillRect(lamp.x - towerW * 0.62, lamp.y - Math.max(3, towerW * 0.34),
    towerW * 1.24, Math.max(3, towerW * 0.34));
  ctx.fillStyle = "#fff3c4";
  ctx.shadowColor = "#ffd23f";
  ctx.shadowBlur = sortie.light === "night" ? 26 : 12;
  ctx.beginPath();
  ctx.arc(lamp.x, lamp.y, Math.max(2.4, towerW * 0.3), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (dist < 7500) {
    drawPlaceLabel(ctx, "Sebuku Light · 42 m · Pulau Sebuku 310 m",
      lamp.x, lamp.y - Math.max(16, towerW * 0.9), "#ffe9b0", dist < 3800);
  }
}

// Orange windsocks at all 6 airfields: the cone streams downwind and droops
// when the sortie wind is light, so Sinta can read the crosswind on finals.
// The nearest sock also prints a readout, e.g. "Windsock 24 kt from 255°".
export function drawWindsocks(ctx, state, sortie, project, timeSeconds) {
  const downwind = headingVector(sortie.windFromDeg + 180);
  const lift = Math.min(1, sortie.windKnots / 18); // fully flying by 18 kt
  let nearest = null;
  for (const field of AIRFIELDS) {
    const dist = Math.hypot(field.x - state.x, field.z - state.z);
    if (dist > 8000) continue;
    // Sock sits 70 m abeam the runway midpoint, on a 7 m pole.
    const dir = headingVector(field.headingDeg);
    const sockX = field.x + dir.z * 70;
    const sockZ = field.z - dir.x * 70;
    const foot = project(sockX, sockZ, field.elevationM);
    const poleTop = project(sockX, sockZ, field.elevationM + 7);
    if (!foot || !poleTop) continue;
    const flutter = Math.sin(timeSeconds * 6.5 + field.x * 0.01) * (1.6 - lift);
    const coneLenM = 16;
    const tip = project(
      sockX + downwind.x * coneLenM * lift,
      sockZ + downwind.z * coneLenM * lift,
      field.elevationM + 7 - (1 - lift) * 4.6 + flutter * 0.22,
    );
    if (!tip) continue;
    ctx.save();
    ctx.strokeStyle = "#e8f2ff";
    ctx.lineWidth = Math.max(1.2, foot.scale * 1.6);
    ctx.beginPath();
    ctx.moveTo(foot.x, foot.y);
    ctx.lineTo(poleTop.x, poleTop.y);
    ctx.stroke();
    // Five orange/white cone bands tapering toward the tip.
    const mouthR = Math.max(1.6, foot.scale * 3.4);
    for (let band = 0; band < 5; band += 1) {
      const t0 = band / 5;
      const t1 = (band + 1) / 5;
      const sag0 = Math.sin(t0 * Math.PI) * (1 - lift) * mouthR * 1.5;
      const sag1 = Math.sin(t1 * Math.PI) * (1 - lift) * mouthR * 1.5;
      const x0 = poleTop.x + (tip.x - poleTop.x) * t0;
      const y0 = poleTop.y + (tip.y - poleTop.y) * t0 + sag0;
      const x1 = poleTop.x + (tip.x - poleTop.x) * t1;
      const y1 = poleTop.y + (tip.y - poleTop.y) * t1 + sag1;
      const r0 = mouthR * (1 - t0 * 0.68);
      const r1 = mouthR * (1 - t1 * 0.68);
      ctx.fillStyle = band % 2 === 0 ? "#ff7a1a" : "#ffffff";
      ctx.beginPath();
      ctx.moveTo(x0, y0 - r0);
      ctx.lineTo(x1, y1 - r1);
      ctx.lineTo(x1, y1 + r1);
      ctx.lineTo(x0, y0 + r0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    if (!nearest || dist < nearest.dist) nearest = { field, dist, poleTop };
  }
  if (nearest && nearest.dist < 4200) {
    const from = String(sortie.windFromDeg).padStart(3, "0");
    drawPlaceLabel(ctx,
      `Windsock ${sortie.windKnots} kt from ${from}° · ${nearest.field.name}`,
      nearest.poleTop.x, nearest.poleTop.y - 26, "#ffb066", nearest.dist < 2200);
  }
}

export function drawRain(ctx, width, height, timeSeconds) {
  ctx.save();
  ctx.strokeStyle = "rgba(210,230,245,0.55)";
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 150; i += 1) {
    const x = (i * 97.3 + timeSeconds * 620) % (width + 120) - 60;
    const y = (i * 61.7 + timeSeconds * 980) % height;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 9, y + 26);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawPlaceLabel(ctx, text, x, y, colour, strong) {
  ctx.save();
  ctx.font = `${strong ? "700 " : "600 "}${strong ? 16 : 13}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  const w = ctx.measureText(text).width + 16;
  ctx.fillStyle = "rgba(6,24,38,0.62)";
  roundRectPath(ctx, x - w / 2, y - 15, w, 22, 7);
  ctx.fill();
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y + 1);
  ctx.restore();
}

export function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function midpoint(a, b) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = clampByte((n >> 16) + amount);
  const g = clampByte(((n >> 8) & 255) + amount);
  const b = clampByte((n & 255) + amount);
  return `rgb(${r},${g},${b})`;
}

function clampByte(v) {
  return Math.max(0, Math.min(255, v));
}

function hexWithAlpha(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${alpha})`;
}
