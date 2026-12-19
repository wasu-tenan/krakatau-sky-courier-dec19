// The Kencana K-9 in chase view, its six lit instruments, the HUD and the chart minimap.
import { AIRCRAFT, AIRFIELDS, DENSITY_LINE, NAMED_ISLES, RING_COURSE } from "./config.js";
import { bearingToDeg, nearestAirfield, nextRing, sortieScore } from "./flight-model.js";
import { roundRectPath } from "./render-world.js";

export function drawChaseAircraft(ctx, state, width, height, timeSeconds) {
  const cx = width / 2;
  // Sit the airframe high enough that tail, registration and gear clear the panel.
  const cy = height * 0.585 + state.pitchDeg * 2.2;
  const span = Math.min(width * 0.46, 620);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((state.rollDeg * Math.PI) / 180 * 0.82);
  const s = span / 620;

  // Soft shadow of the airframe on the sea far below, scaled by altitude.
  ctx.save();
  ctx.globalAlpha = Math.max(0.05, 0.3 - state.altitudeM / 4200);
  ctx.fillStyle = "#06283a";
  ctx.beginPath();
  ctx.ellipse(26 * s, 150 * s, span * 0.42, 26 * s, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Main wing with orange tips, aileron lines and flap hinges.
  const wing = ctx.createLinearGradient(-span / 2, 0, span / 2, 0);
  wing.addColorStop(0, "#f4f7fa");
  wing.addColorStop(0.5, "#dbe5ee");
  wing.addColorStop(1, "#f4f7fa");
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-span / 2, 26 * s);
  ctx.lineTo(-70 * s, -34 * s);
  ctx.lineTo(70 * s, -34 * s);
  ctx.lineTo(span / 2, 26 * s);
  ctx.lineTo(span / 2 - 14 * s, 52 * s);
  ctx.lineTo(66 * s, 30 * s);
  ctx.lineTo(-66 * s, 30 * s);
  ctx.lineTo(-span / 2 + 14 * s, 52 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(38,64,92,0.55)";
  ctx.lineWidth = 2 * s;
  ctx.stroke();
  ctx.fillStyle = "#ff7a33";
  ctx.fillRect(-span / 2, 24 * s, 58 * s, 26 * s);
  ctx.fillRect(span / 2 - 58 * s, 24 * s, 58 * s, 26 * s);
  ctx.strokeStyle = "rgba(38,64,92,0.4)";
  for (const sideSign of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sideSign * 150 * s, 6 * s);
    ctx.lineTo(sideSign * 285 * s, 34 * s);
    ctx.moveTo(sideSign * 88 * s, -8 * s);
    ctx.lineTo(sideSign * 150 * s, 6 * s);
    ctx.stroke();
  }

  // Fuselage tapering from the tail (nearest the camera) to the prop disc.
  const body = ctx.createLinearGradient(-52 * s, 0, 52 * s, 0);
  body.addColorStop(0, "#c9d6e2");
  body.addColorStop(0.5, "#ffffff");
  body.addColorStop(1, "#b9c9d9");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-34 * s, 118 * s);
  ctx.quadraticCurveTo(-54 * s, 20 * s, -30 * s, -88 * s);
  ctx.quadraticCurveTo(-16 * s, -138 * s, 0, -142 * s);
  ctx.quadraticCurveTo(16 * s, -138 * s, 30 * s, -88 * s);
  ctx.quadraticCurveTo(54 * s, 20 * s, 34 * s, 118 * s);
  ctx.quadraticCurveTo(0, 134 * s, -34 * s, 118 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(38,64,92,0.5)";
  ctx.stroke();
  // Courier livery cheatline and registration.
  ctx.fillStyle = "#0e7c86";
  ctx.beginPath();
  ctx.moveTo(-40 * s, 62 * s);
  ctx.quadraticCurveTo(0, 46 * s, 40 * s, 62 * s);
  ctx.lineTo(38 * s, 84 * s);
  ctx.quadraticCurveTo(0, 68 * s, -38 * s, 84 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#123a52";
  ctx.font = `800 ${21 * s}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText(AIRCRAFT.registration, 0, 112 * s);

  // Glass canopy with Sinta's silhouette and a sun glint.
  const canopy = ctx.createLinearGradient(-30 * s, -96 * s, 30 * s, -20 * s);
  canopy.addColorStop(0, "#9fd8ef");
  canopy.addColorStop(0.55, "#2c6e96");
  canopy.addColorStop(1, "#173f5c");
  ctx.fillStyle = canopy;
  ctx.beginPath();
  ctx.ellipse(0, -52 * s, 31 * s, 52 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(20,34,48,0.85)";
  ctx.beginPath();
  ctx.arc(0, -38 * s, 13 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-15 * s, -28 * s, 30 * s, 24 * s);
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(-19 * s, -86 * s);
  ctx.quadraticCurveTo(-26 * s, -48 * s, -14 * s, -14 * s);
  ctx.stroke();

  // Spinning prop disc ahead of the nose.
  ctx.save();
  ctx.globalAlpha = 0.34;
  ctx.fillStyle = "#eaf4fb";
  ctx.beginPath();
  ctx.ellipse(0, -146 * s, 74 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "#26384a";
  ctx.beginPath();
  ctx.ellipse(0, -146 * s, 11 * s, 8 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tailplane, fin with the courier sun badge, and rudder hinge.
  ctx.fillStyle = "#eef3f8";
  ctx.beginPath();
  ctx.moveTo(-128 * s, 128 * s);
  ctx.lineTo(-30 * s, 104 * s);
  ctx.lineTo(30 * s, 104 * s);
  ctx.lineTo(128 * s, 128 * s);
  ctx.lineTo(118 * s, 148 * s);
  ctx.lineTo(-118 * s, 148 * s);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(38,64,92,0.45)";
  ctx.stroke();
  ctx.fillStyle = "#ff7a33";
  ctx.beginPath();
  ctx.moveTo(-7 * s, 132 * s);
  ctx.lineTo(-7 * s, 52 * s);
  ctx.quadraticCurveTo(0, 38 * s, 9 * s, 52 * s);
  ctx.lineTo(11 * s, 132 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#fff3c4";
  ctx.beginPath();
  ctx.arc(1 * s, 78 * s, 11 * s, 0, Math.PI * 2);
  ctx.fill();

  // Landing gear legs and wheels when the gear is down.
  if (state.gearDown) {
    ctx.strokeStyle = "#33475c";
    ctx.lineWidth = 6 * s;
    for (const sideSign of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sideSign * 58 * s, 44 * s);
      ctx.lineTo(sideSign * 76 * s, 96 * s);
      ctx.stroke();
      ctx.fillStyle = "#18242f";
      ctx.beginPath();
      ctx.ellipse(sideSign * 78 * s, 106 * s, 13 * s, 18 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#d7e2ec";
      ctx.beginPath();
      ctx.arc(sideSign * 78 * s, 106 * s, 6 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Navigation lights: red port, green starboard, white strobe.
  const strobe = Math.floor(timeSeconds * 1.6) % 2 === 0;
  drawNavLight(ctx, -span / 2 + 8 * s, 38 * s, "#ff3b30", 9 * s);
  drawNavLight(ctx, span / 2 - 8 * s, 38 * s, "#2ee66b", 9 * s);
  if (strobe) drawNavLight(ctx, 0, 150 * s, "#ffffff", 8 * s);
  ctx.restore();
}

function drawNavLight(ctx, x, y, colour, radius) {
  const glow = ctx.createRadialGradient(x, y, 1, x, y, radius * 3.2);
  glow.addColorStop(0, colour);
  glow.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius * 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.55, 0, Math.PI * 2);
  ctx.fill();
}

// Cockpit frame for the C camera: pillars, glareshield and the same lit panel.
export function drawCockpitFrame(ctx, width, height) {
  ctx.save();
  ctx.fillStyle = "#14202c";
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, height * 0.34);
  ctx.quadraticCurveTo(width * 0.16, height * 0.62, width * 0.24, height);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(width, height);
  ctx.lineTo(width, height * 0.34);
  ctx.quadraticCurveTo(width * 0.84, height * 0.62, width * 0.76, height);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(0, 0, width, height * 0.055);
  ctx.restore();
}

// Six round instruments, needles live, amber backlight.
export function drawInstrumentPanel(ctx, state, width, height) {
  const panelH = Math.min(168, height * 0.235);
  const panelY = height - panelH;
  ctx.save();
  const panel = ctx.createLinearGradient(0, panelY, 0, height);
  panel.addColorStop(0, "rgba(18,30,42,0.92)");
  panel.addColorStop(1, "rgba(8,16,24,0.97)");
  ctx.fillStyle = panel;
  roundRectPath(ctx, width * 0.055, panelY, width * 0.89, panelH + 18, 22);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,196,92,0.5)";
  ctx.lineWidth = 1.6;
  ctx.stroke();

  const gauges = [
    { label: "AIRSPEED", value: `${Math.round(state.speedKnots)} kt`, fraction: state.speedKnots / 190, redFrom: 0.86 },
    { label: "ALTITUDE", value: `${Math.round(state.altitudeM * 3.281)} ft`, fraction: (state.altitudeM % 1000) / 1000, redFrom: 2 },
    { label: "HEADING", value: `${String(Math.round(state.headingDeg) % 360).padStart(3, "0")}°`, fraction: state.headingDeg / 360, redFrom: 2 },
    { label: "VERT SPEED", value: `${state.verticalSpeedMps >= 0 ? "+" : ""}${Math.round(state.verticalSpeedMps * 197)} fpm`, fraction: 0.5 + state.verticalSpeedMps / 28, redFrom: 2 },
    { label: "FUEL", value: `${Math.round(state.fuelLitres)} L`, fraction: state.fuelLitres / 210, redFrom: 0 },
    { label: "RPM x100", value: `${Math.round(6 + state.throttle * 19)}`, fraction: state.throttle, redFrom: 0.93 },
  ];
  const slotW = (width * 0.89) / gauges.length;
  gauges.forEach((gauge, i) => {
    const cx = width * 0.055 + slotW * (i + 0.5);
    // Gauge face, its digital value and the density footer each get their own
    // band of the panel so nothing overprints at 1280x720.
    const cy = panelY + panelH * 0.4;
    drawGauge(ctx, cx, cy, Math.min(slotW * 0.38, panelH * 0.31), gauge);
  });

  ctx.fillStyle = "#ffd98a";
  ctx.font = "700 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(
    `${AIRCRAFT.name} ${AIRCRAFT.registration} · pilot ${AIRCRAFT.pilot} · gear ${state.gearDown ? "DOWN" : "UP"} · flaps ${state.flaps * 10}° · ${DENSITY_LINE}`,
    width / 2,
    height - 12,
  );
  ctx.restore();
}

function drawGauge(ctx, cx, cy, radius, gauge) {
  ctx.save();
  const face = ctx.createRadialGradient(cx - radius * 0.3, cy - radius * 0.35, radius * 0.15, cx, cy, radius);
  face.addColorStop(0, "#2b3d4f");
  face.addColorStop(1, "#0d1824");
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#c8a24d";
  ctx.lineWidth = 2.4;
  ctx.stroke();
  for (let tick = 0; tick <= 10; tick += 1) {
    const angle = Math.PI * 0.75 + (tick / 10) * Math.PI * 1.5;
    const inner = radius * (tick % 5 === 0 ? 0.76 : 0.84);
    ctx.strokeStyle = tick / 10 >= gauge.redFrom ? "#ff5a4d" : "#e8f0f8";
    ctx.lineWidth = tick % 5 === 0 ? 2.4 : 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
    ctx.lineTo(cx + Math.cos(angle) * radius * 0.93, cy + Math.sin(angle) * radius * 0.93);
    ctx.stroke();
  }
  const fraction = Math.max(0, Math.min(1, gauge.fraction));
  const needleAngle = Math.PI * 0.75 + fraction * Math.PI * 1.5;
  ctx.strokeStyle = "#ffb84d";
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(needleAngle) * radius * 0.16, cy - Math.sin(needleAngle) * radius * 0.16);
  ctx.lineTo(cx + Math.cos(needleAngle) * radius * 0.8, cy + Math.sin(needleAngle) * radius * 0.8);
  ctx.stroke();
  ctx.fillStyle = "#e8f0f8";
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#9fc3dd";
  ctx.font = `700 ${Math.max(10, radius * 0.24)}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText(gauge.label, cx, cy + radius * 0.52);
  ctx.fillStyle = "#ffd98a";
  ctx.font = `800 ${Math.max(12, radius * 0.34)}px system-ui, sans-serif`;
  ctx.fillText(gauge.value, cx, cy + radius * 1.32);
  ctx.restore();
}

// Top HUD: the three numbers the brief demands, plus sortie state.
export function drawHud(ctx, state, sortie, width, height) {
  ctx.save();
  ctx.fillStyle = "rgba(6,24,38,0.66)";
  roundRectPath(ctx, 16, 14, width - 32, 64, 14);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.28)";
  ctx.stroke();
  const altitudeFt = Math.round(state.altitudeM * 3.281);
  const cells = [
    ["ALTITUDE", `${altitudeFt} ft`],
    ["SPEED", `${Math.round(state.speedKnots)} kt`],
    ["HEADING", `${String(Math.round(state.headingDeg) % 360).padStart(3, "0")}°`],
    ["RINGS", `${state.ringsCleared.size}/18`],
    ["FUEL", `${Math.round(state.fuelLitres)} L`],
    ["SCORE", `${sortieScore(state, sortie)}`],
    ["TIME", formatClock(state.elapsedSeconds)],
  ];
  const cellW = (width - 32) / cells.length;
  cells.forEach(([label, value], i) => {
    const cx = 16 + cellW * (i + 0.5);
    ctx.fillStyle = "#9fc3dd";
    ctx.font = "700 11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, cx, 36);
    ctx.fillStyle = label === "FUEL" && state.fuelLitres < 35 ? "#ff8a7a" : "#ffffff";
    ctx.font = "800 24px system-ui, sans-serif";
    ctx.fillText(value, cx, 64);
  });

  // Sortie banner and next-ring guidance arrow.
  ctx.fillStyle = "rgba(6,24,38,0.66)";
  roundRectPath(ctx, 16, 88, Math.min(560, width * 0.52), 52, 12);
  ctx.fill();
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffd23f";
  ctx.font = "800 17px system-ui, sans-serif";
  ctx.fillText(sortie.title, 30, 110);
  ctx.fillStyle = "#e8f0f8";
  ctx.font = "600 13.5px system-ui, sans-serif";
  ctx.fillText(sortie.goal, 30, 130);

  const upcoming = nextRing(state);
  if (upcoming) {
    const bearing = bearingToDeg(state, upcoming.ring.x, upcoming.ring.z);
    let relative = bearing - state.headingDeg;
    if (relative > 180) relative -= 360;
    if (relative < -180) relative += 360;
    const ax = width / 2;
    const ay = 118;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate((relative * Math.PI) / 180);
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(11, 12);
    ctx.lineTo(0, 5);
    ctx.lineTo(-11, 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(upcoming.ring.name, ax, ay + 36);
  }

  if (state.message && state.elapsedSeconds < state.messageUntil) {
    ctx.font = "800 20px system-ui, sans-serif";
    const w = ctx.measureText(state.message).width + 36;
    ctx.fillStyle = "rgba(10,60,44,0.82)";
    roundRectPath(ctx, width / 2 - w / 2, height * 0.2, w, 38, 12);
    ctx.fill();
    ctx.fillStyle = "#c9ffe0";
    ctx.textAlign = "center";
    ctx.fillText(state.message, width / 2, height * 0.2 + 26);
  }

  const stalled = state.speedKnots < AIRCRAFT.stallKnots - state.flaps * 5;
  if (stalled && !state.finished) {
    ctx.fillStyle = "rgba(150,24,16,0.88)";
    roundRectPath(ctx, width / 2 - 130, 168, 260, 36, 10);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 19px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⚠ STALL — nose down", width / 2, 192);
  }
  ctx.restore();
}

// Chart minimap: isles, airfields, rings and the courier's own arrow.
export function drawMinimap(ctx, state, width, height) {
  const size = Math.min(212, width * 0.19);
  const x0 = width - size - 16;
  const y0 = 88;
  const scale = size / 19000;
  const toMap = (x, z) => [x0 + size / 2 + x * scale, y0 + size / 2 - z * scale * 0.92];
  ctx.save();
  ctx.fillStyle = "rgba(8,38,56,0.78)";
  roundRectPath(ctx, x0, y0, size, size, 14);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.stroke();
  ctx.fillStyle = "#9fc3dd";
  ctx.font = "700 11px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("SUNDA STRAIT CHART · N↑", x0 + 10, y0 + 17);
  for (const isle of NAMED_ISLES) {
    const [mx, my] = toMap(isle.x, isle.z);
    ctx.fillStyle = isle.kind === "volcano" ? "#ff9a5c" : "#57b06e";
    ctx.beginPath();
    ctx.ellipse(mx, my, Math.max(4, isle.radiusM * scale), Math.max(3, isle.radiusM * scale * 0.72), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#ffffff";
  for (const field of AIRFIELDS) {
    const [mx, my] = toMap(field.x, field.z);
    ctx.fillRect(mx - 5, my - 1.6, 10, 3.2);
  }
  RING_COURSE.forEach((ring, i) => {
    const [mx, my] = toMap(ring.x, ring.z);
    ctx.strokeStyle = state.ringsCleared.has(i) ? "#5cff9d" : "#ffd23f";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(mx, my, 4.2, 0, Math.PI * 2);
    ctx.stroke();
  });
  const [px, py] = toMap(state.x, state.z);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate((state.headingDeg * Math.PI) / 180);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(6, 8);
  ctx.lineTo(0, 4);
  ctx.lineTo(-6, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  const { field, distanceM } = nearestAirfield(state);
  ctx.fillStyle = "#ffe9b0";
  ctx.font = "700 11.5px system-ui, sans-serif";
  ctx.fillText(`${field.name} ${Math.round(distanceM)} m`, x0 + 10, y0 + size - 10);
  ctx.restore();
  void height;
}

export function formatClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}
