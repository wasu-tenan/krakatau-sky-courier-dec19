// Krakatau Sky Courier — game loop, keyboard + mouse controls, sortie screens.
// Fly Sinta Prameswari's Kencana K-9 PK-KSC through 18 rings over 12 named isles,
// then land at one of 6 airfields. Four sorties: dawn, volcano survey, storm, night.
import { AIRFIELDS, DENSITY_LINE, NAMED_ISLES, RING_COURSE, SORTIES } from "./config.js";
import { createFlightState, setMessage, sortieScore, stepFlight } from "./flight-model.js";
import {
  drawChaseAircraft,
  drawCockpitFrame,
  drawHud,
  drawInstrumentPanel,
  drawMinimap,
  formatClock,
} from "./render-aircraft.js";
import {
  drawBoatsAndLighthouse,
  drawNamedIsles,
  drawRain,
  drawRingCourse,
  drawRunways,
  drawSkyAndSea,
  drawWindsocks,
  makeProjector,
  roundRectPath,
} from "./render-world.js";
import { playRingChime, playTouchdownThump, startEngineAudio, updateEngineAudio } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusLine = document.getElementById("status");
const params = new URLSearchParams(location.search);
const shotMode = params.get("shot");

let width = 1280;
let height = 720;
let screen = "title"; // title | flying | paused | finished
let sortieIndex = 0;
let state = createFlightState(SORTIES[0]);
let camera = "chase"; // chase | cockpit
let muted = false;
let lastRingCount = 0;
let announcedFinish = false;
const keys = new Set();
const mouse = { x: 0.5, y: 0.5, active: false };

function resizeCanvas() {
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

export function startSortie(index) {
  sortieIndex = index;
  state = createFlightState(SORTIES[index]);
  screen = "flying";
  lastRingCount = 0;
  announcedFinish = false;
  setMessage(state, `${SORTIES[index].title} — ${SORTIES[index].goal}`);
  statusLine.textContent = `Sortie started: ${SORTIES[index].title}. ${SORTIES[index].goal}`;
  startEngineAudio();
}

function readInput(dt) {
  let pitch = 0;
  let roll = 0;
  if (keys.has("arrowup") || keys.has("w")) pitch += 1;
  if (keys.has("arrowdown") || keys.has("s")) pitch -= 1;
  if (keys.has("arrowleft") || keys.has("a")) roll -= 1;
  if (keys.has("arrowright") || keys.has("d")) roll += 1;
  if (mouse.active && pitch === 0 && roll === 0) {
    roll = clampInput((mouse.x - 0.5) * 2.4);
    pitch = clampInput((0.5 - mouse.y) * 2.2);
  }
  let throttleDelta = 0;
  if (keys.has("shift")) throttleDelta += 0.55;
  if (keys.has("control")) throttleDelta -= 0.55;
  if (keys.has("=") || keys.has("+")) throttleDelta += 0.55;
  if (keys.has("-")) throttleDelta -= 0.55;
  void dt;
  return { pitch, roll, throttleDelta, brake: keys.has(" ") };
}

function clampInput(v) {
  return Math.max(-1, Math.min(1, v));
}

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  keys.add(key);
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
  if (screen === "title" && ["1", "2", "3", "4"].includes(key)) startSortie(Number(key) - 1);
  else if (screen === "title" && key === "enter") startSortie(0);
  else if (key === "p" || key === "escape") {
    if (screen === "flying") screen = "paused";
    else if (screen === "paused") screen = "flying";
  } else if (key === "c") camera = camera === "chase" ? "cockpit" : "chase";
  else if (key === "g" && screen === "flying") {
    state.gearDown = !state.gearDown;
    setMessage(state, state.gearDown ? "Gear down — three greens" : "Gear up — cleaner, faster");
  } else if (key === "f" && screen === "flying") {
    state.flaps = (state.flaps + 1) % 3;
    setMessage(state, `Flaps ${state.flaps * 10}°`);
  } else if (key === "m") muted = !muted;
  else if (key === "r" && screen !== "title") startSortie(sortieIndex);
  else if (key === "enter" && screen === "finished") screen = "title";
});
window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
canvas.addEventListener("pointermove", (event) => {
  mouse.x = event.clientX / width;
  mouse.y = event.clientY / height;
  mouse.active = true;
});
canvas.addEventListener("pointerdown", (event) => {
  startEngineAudio();
  if (screen === "title") {
    const picked = sortieCardAt(event.clientX, event.clientY);
    if (picked >= 0) startSortie(picked);
  } else if (screen === "finished") screen = "title";
});

function sortieCardAt(x, y) {
  const cardW = Math.min(300, width * 0.23);
  const gap = 16;
  const totalW = cardW * 4 + gap * 3;
  const x0 = (width - totalW) / 2;
  const y0 = height * 0.56;
  if (y < y0 || y > y0 + 168) return -1;
  for (let i = 0; i < 4; i += 1) {
    const cx = x0 + i * (cardW + gap);
    if (x >= cx && x <= cx + cardW) return i;
  }
  return -1;
}

// Deterministic scenes for the four screenshots (?shot=cover|rings|night|board).
function poseForScreenshot(name) {
  if (name === "board") {
    screen = "title";
    return;
  }
  const sortieByShot = { cover: 0, rings: 1, night: 3, storm: 2 };
  sortieIndex = sortieByShot[name] ?? 0;
  state = createFlightState(SORTIES[sortieIndex]);
  screen = "flying";
  if (name === "cover") {
    // On finals to ring 1 with Anak Krakatau to port: the gold ring fills the
    // windscreen centre, named isles flank it, instruments lit below.
    Object.assign(state, { x: -40, z: 330, altitudeM: 272, headingDeg: 3, pitchDeg: 2, rollDeg: -7, speedKnots: 116, throttle: 0.66, fuelLitres: 196, elapsedSeconds: 38 });
    state.ringsCleared = new Set();
    setMessage(state, "Ring 1/18 ahead — Anyer Gate · Anak Krakatau 813 m to port");
  } else if (name === "rings") {
    Object.assign(state, { x: 1500, z: 4300, altitudeM: 640, headingDeg: 18, pitchDeg: 4, rollDeg: 14, speedKnots: 121, throttle: 0.72, fuelLitres: 141, elapsedSeconds: 164 });
    state.ringsCleared = new Set([0, 1, 2, 3, 4]);
    setMessage(state, "Ring 6/18 cleared — Sebuku Climb · +82 pts");
    state.messageUntil = state.elapsedSeconds + 99;
  } else if (name === "night") {
    // Short finals to Labuan Field 18: lit runway strip dead ahead under the nose.
    Object.assign(state, { x: 2180, z: 2520, altitudeM: 215, headingDeg: 16, pitchDeg: -2, rollDeg: 5, speedKnots: 92, throttle: 0.44, fuelLitres: 118, elapsedSeconds: 221, flaps: 2 });
    state.ringsCleared = new Set([0, 1, 2, 3, 4, 5]);
    setMessage(state, "Finals — Labuan Field 18 lit · gear down · flaps 20°");
    state.messageUntil = state.elapsedSeconds + 99;
  } else if (name === "storm") {
    Object.assign(state, { x: 600, z: 2900, altitudeM: 505, headingDeg: 32, pitchDeg: 3, rollDeg: -18, speedKnots: 128, throttle: 0.8, fuelLitres: 163, elapsedSeconds: 97 });
    state.ringsCleared = new Set([0, 1, 2]);
    setMessage(state, "Storm Mail — 24 kt crosswind · mail sacks secure");
    state.messageUntil = state.elapsedSeconds + 99;
  }
  if (name === "cover") state.messageUntil = state.elapsedSeconds + 99;
}
if (shotMode) poseForScreenshot(shotMode);

function drawScene(timeSeconds) {
  const sortie = SORTIES[sortieIndex];
  drawSkyAndSea(ctx, state, sortie, width, height, timeSeconds);
  const project = makeProjector(state, width, height);
  drawNamedIsles(ctx, state, sortie, project, width, height);
  drawBoatsAndLighthouse(ctx, state, sortie, project, timeSeconds);
  drawRunways(ctx, state, sortie, project, timeSeconds);
  drawWindsocks(ctx, state, sortie, project, timeSeconds);
  drawRingCourse(ctx, state, sortie, project, timeSeconds);
  if (sortie.rain) drawRain(ctx, width, height, timeSeconds);
  if (camera === "chase") drawChaseAircraft(ctx, state, width, height, timeSeconds);
  else drawCockpitFrame(ctx, width, height);
  drawInstrumentPanel(ctx, state, width, height);
  drawHud(ctx, state, sortie, width, height);
  drawMinimap(ctx, state, width, height);
  drawControlsHint();
}

function drawControlsHint() {
  ctx.save();
  ctx.font = "600 12.5px system-ui, sans-serif";
  ctx.textAlign = "left";
  const text = "Mouse / WASD fly · Shift/Ctrl throttle · Space brake · F flaps · G gear · C camera · P pause · R restart · M mute";
  const w = ctx.measureText(text).width + 24;
  ctx.fillStyle = "rgba(6,24,38,0.58)";
  roundRectPath(ctx, 16, height * 0.235, w, 26, 9);
  ctx.fill();
  ctx.fillStyle = "#d9ecf7";
  ctx.fillText(text, 28, height * 0.235 + 18);
  ctx.restore();
}

function drawTitleScreen(timeSeconds) {
  // Live dawn backdrop behind the sortie board.
  const backdrop = createFlightState(SORTIES[0]);
  Object.assign(backdrop, { x: -300, z: -500, altitudeM: 420, headingDeg: 6, rollDeg: -5, speedKnots: 112 });
  const saved = state;
  state = backdrop;
  drawSkyAndSea(ctx, state, SORTIES[0], width, height, timeSeconds);
  const project = makeProjector(state, width, height);
  drawNamedIsles(ctx, state, SORTIES[0], project, width, height);
  drawBoatsAndLighthouse(ctx, state, SORTIES[0], project, timeSeconds);
  drawRunways(ctx, state, SORTIES[0], project, timeSeconds);
  drawWindsocks(ctx, state, SORTIES[0], project, timeSeconds);
  drawRingCourse(ctx, state, SORTIES[0], project, timeSeconds);
  drawChaseAircraft(ctx, state, width, height, timeSeconds);
  state = saved;

  ctx.save();
  ctx.fillStyle = "rgba(5,20,34,0.42)";
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd23f";
  ctx.font = "900 58px system-ui, sans-serif";
  ctx.fillText("KRAKATAU SKY COURIER", width / 2, 92);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 21px system-ui, sans-serif";
  ctx.fillText("Sinta Prameswari flies the Kencana K-9 · PK-KSC over the Sunda Strait", width / 2, 126);
  ctx.font = "800 18px system-ui, sans-serif";
  ctx.fillStyle = "#ffe9b0";
  ctx.fillText(DENSITY_LINE, width / 2, 156);
  ctx.font = "600 15px system-ui, sans-serif";
  ctx.fillStyle = "#d9ecf7";
  ctx.fillText(
    "Thread the glowing rings between Anak Krakatau (813 m), Pulau Sebesi (844 m) and 10 more named isles — then land gentle.",
    width / 2,
    184,
  );

  const cardW = Math.min(300, width * 0.23);
  const gap = 16;
  const totalW = cardW * 4 + gap * 3;
  const x0 = (width - totalW) / 2;
  const y0 = height * 0.56;
  SORTIES.forEach((sortie, i) => {
    const x = x0 + i * (cardW + gap);
    ctx.fillStyle = "rgba(8,30,48,0.88)";
    roundRectPath(ctx, x, y0, cardW, 168, 16);
    ctx.fill();
    ctx.strokeStyle = "#ffd23f";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffd23f";
    ctx.font = "800 19px system-ui, sans-serif";
    wrapText(sortie.title, x + 16, y0 + 34, cardW - 32, 23);
    ctx.fillStyle = "#ffffff";
    ctx.font = "600 14.5px system-ui, sans-serif";
    wrapText(sortie.goal, x + 16, y0 + 78, cardW - 32, 20);
    ctx.fillStyle = "#9fc3dd";
    ctx.font = "700 13px system-ui, sans-serif";
    ctx.fillText(`Wind ${sortie.windKnots} kt · fuel ${sortie.fuelLitres} L · par ${formatClock(sortie.parSeconds)}`, x + 16, y0 + 148);
  });
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 16px system-ui, sans-serif";
  ctx.fillText("Click a sortie card or press 1–4 · Mouse / WASD fly · Shift throttle · F flaps · G gear · C cockpit camera", width / 2, y0 + 204);
  ctx.restore();
}

function wrapText(text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  let cursorY = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, cursorY);
      line = word;
      cursorY += lineHeight;
    } else line = trial;
  }
  if (line) ctx.fillText(line, x, cursorY);
  return cursorY;
}

function drawFinishedScreen() {
  const sortie = SORTIES[sortieIndex];
  ctx.save();
  ctx.fillStyle = "rgba(5,20,34,0.62)";
  ctx.fillRect(0, 0, width, height);
  const cardW = Math.min(640, width * 0.72);
  const cardH = 380;
  const x = (width - cardW) / 2;
  const y = (height - cardH) / 2;
  ctx.fillStyle = "rgba(8,30,48,0.95)";
  roundRectPath(ctx, x, y, cardW, cardH, 20);
  ctx.fill();
  ctx.strokeStyle = state.finished === "landed" ? "#5cff9d" : "#ff8a7a";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd23f";
  ctx.font = "900 38px system-ui, sans-serif";
  const headline = state.finished === "landed"
    ? `Touchdown at ${state.landingField}`
    : state.finished === "ditched" ? "Ditched in the strait" : "The K-9 is bent";
  ctx.fillText(headline, width / 2, y + 62);
  ctx.fillStyle = "#ffffff";
  ctx.font = "600 17px system-ui, sans-serif";
  const lines = [
    `${sortie.title} · rings ${state.ringsCleared.size}/18 (needed ${sortie.ringsRequired})`,
    state.photoTaken ? "Volcano survey photo: Anak Krakatau cone captured · +500" : "Volcano survey photo: not taken",
    `Landing score ${state.landingScore} · fuel left ${Math.round(state.fuelLitres)} L · time ${formatClock(state.elapsedSeconds)} (par ${formatClock(sortie.parSeconds)})`,
    `Airfields on the chart: ${AIRFIELDS.map((f) => f.name).join(" · ")}`,
    `Isles overflown chart: ${NAMED_ISLES.length} named · course rings: ${RING_COURSE.length}`,
  ];
  lines.forEach((line, i) => {
    ctx.font = i === 3 ? "600 12.5px system-ui, sans-serif" : "600 16.5px system-ui, sans-serif";
    wrapText(line, width / 2 - cardW / 2 + 36, y + 112 + i * 34, cardW - 72, 20);
    ctx.textAlign = "center";
  });
  ctx.fillStyle = "#ffd23f";
  ctx.font = "900 34px system-ui, sans-serif";
  ctx.fillText(`SCORE ${sortieScore(state, sortie)}`, width / 2, y + cardH - 74);
  ctx.fillStyle = "#d9ecf7";
  ctx.font = "700 15px system-ui, sans-serif";
  ctx.fillText("Press R to fly this sortie again · Enter for the sortie board", width / 2, y + cardH - 36);
  ctx.restore();
}

let previousTimestamp = performance.now();
function gameLoop(now) {
  const dt = Math.min(0.05, (now - previousTimestamp) / 1000);
  previousTimestamp = now;
  const timeSeconds = now / 1000;
  if (screen === "flying" && !shotMode) {
    stepFlight(state, SORTIES[sortieIndex], readInput(dt), dt);
    if (state.ringsCleared.size > lastRingCount) {
      lastRingCount = state.ringsCleared.size;
      playRingChime();
    }
    updateEngineAudio(state.throttle, state.speedKnots, muted);
    if (state.finished && !announcedFinish) {
      announcedFinish = true;
      screen = "finished";
      playTouchdownThump();
      statusLine.textContent = state.message;
    }
  }
  if (screen === "title") drawTitleScreen(timeSeconds);
  else {
    drawScene(timeSeconds);
    if (screen === "paused") {
      ctx.fillStyle = "rgba(5,20,34,0.55)";
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 44px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("PAUSED — press P to resume", width / 2, height / 2);
    }
    if (screen === "finished") drawFinishedScreen();
  }
  requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);
