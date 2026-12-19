// Flight model: throttle, pitch, roll, stall, fuel, wind drift and landing judgement.
import { AIRCRAFT, AIRFIELDS, NAMED_ISLES, RING_COURSE, WORLD } from "./config.js";

const DEG = Math.PI / 180;

export function createFlightState(sortie) {
  return {
    x: 0,
    z: -600,
    altitudeM: sortie.startAltitudeM,
    headingDeg: 0,
    pitchDeg: 2,
    rollDeg: 0,
    speedKnots: sortie.startSpeedKnots,
    throttle: 0.62,
    verticalSpeedMps: 0,
    fuelLitres: sortie.fuelLitres,
    damage: 0,
    gearDown: true,
    flaps: 0,
    ringsCleared: new Set(),
    photoTaken: false,
    elapsedSeconds: 0,
    message: "",
    messageUntil: 0,
    finished: null, // "landed" | "crashed" | "ditched"
    landingScore: 0,
    landingField: "",
  };
}

export function headingVector(headingDeg) {
  const r = headingDeg * DEG;
  return { x: Math.sin(r), z: Math.cos(r) };
}

export function terrainHeightAt(x, z) {
  let height = 0;
  for (const isle of NAMED_ISLES) {
    const dx = x - isle.x;
    const dz = z - isle.z;
    const dist = Math.hypot(dx, dz);
    if (dist < isle.radiusM) {
      const dome = Math.cos((dist / isle.radiusM) * Math.PI * 0.5);
      height = Math.max(height, isle.peakM * dome * dome);
    }
  }
  return height;
}

export function nearestAirfield(state) {
  let best = null;
  let bestDist = Infinity;
  for (const field of AIRFIELDS) {
    const dist = Math.hypot(state.x - field.x, state.z - field.z);
    if (dist < bestDist) {
      bestDist = dist;
      best = field;
    }
  }
  return { field: best, distanceM: bestDist };
}

export function nextRing(state) {
  for (let i = 0; i < RING_COURSE.length; i += 1) {
    if (!state.ringsCleared.has(i)) return { ring: RING_COURSE[i], index: i };
  }
  return null;
}

function angleDifferenceDeg(a, b) {
  let d = (a - b) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

export function bearingToDeg(state, targetX, targetZ) {
  const deg = Math.atan2(targetX - state.x, targetZ - state.z) / DEG;
  return (deg + 360) % 360;
}

// One simulation step. input: {pitch -1..1, roll -1..1, throttleDelta, brake}
export function stepFlight(state, sortie, input, dt) {
  if (state.finished) return state;
  state.elapsedSeconds += dt;

  state.throttle = clamp(state.throttle + input.throttleDelta * dt, 0, 1);
  if (state.fuelLitres <= 0) state.throttle = 0;

  const targetRoll = input.roll * 52;
  state.rollDeg += (targetRoll - state.rollDeg) * Math.min(1, dt * 3.2);
  const targetPitch = input.pitch * 17 + 1.5;
  state.pitchDeg += (targetPitch - state.pitchDeg) * Math.min(1, dt * 2.6);

  // Turn rate grows with bank and shrinks with speed, like a real wing.
  const turnRate = (state.rollDeg / 52) * 26 * (110 / Math.max(60, state.speedKnots));
  state.headingDeg = (state.headingDeg + turnRate * dt + 360) % 360;

  // Energy: thrust adds speed, climbing and drag and flaps take it away.
  const thrust = state.throttle * 26;
  const climbCost = Math.sin(state.pitchDeg * DEG) * 34;
  const drag = (state.speedKnots - 62) * 0.16 + state.flaps * 3.4 + (state.gearDown ? 1.6 : 0);
  const brakeDrag = input.brake ? 9 : 0;
  state.speedKnots += (thrust - climbCost - drag - brakeDrag) * dt;
  state.speedKnots = clamp(state.speedKnots, 28, AIRCRAFT.maxKnots + 24);

  const stalled = state.speedKnots < AIRCRAFT.stallKnots - state.flaps * 5;
  const liftFactor = stalled ? 0.25 : 1;
  state.verticalSpeedMps =
    Math.sin(state.pitchDeg * DEG) * state.speedKnots * 0.514 * liftFactor -
    (stalled ? 7.5 : 0.6);
  state.altitudeM += state.verticalSpeedMps * dt;
  state.altitudeM = Math.min(state.altitudeM, WORLD.ceilingM);

  const speedMps = state.speedKnots * 0.514;
  const dir = headingVector(state.headingDeg);
  const wind = headingVector(sortie.windFromDeg + 180);
  const windMps = sortie.windKnots * 0.514;
  state.x += (dir.x * speedMps + wind.x * windMps * 0.55) * dt;
  state.z += (dir.z * speedMps + wind.z * windMps * 0.55) * dt;
  state.x = clamp(state.x, -WORLD.chartHalfWidthM, WORLD.chartHalfWidthM);
  state.z = clamp(state.z, -WORLD.chartHalfWidthM, WORLD.chartHalfWidthM);

  // Fuel burn: full throttle drinks roughly 0.55 L/s, idle sips.
  state.fuelLitres = Math.max(0, state.fuelLitres - (0.08 + state.throttle * 0.47) * dt);

  checkRings(state);
  checkVolcanoPhoto(state, sortie);
  checkGroundContact(state);
  return state;
}

function checkRings(state) {
  const upcoming = nextRing(state);
  if (!upcoming) return;
  const { ring, index } = upcoming;
  const dist = Math.hypot(state.x - ring.x, state.z - ring.z);
  const heightGap = Math.abs(state.altitudeM - ring.altitudeM);
  if (dist < ring.radiusM && heightGap < ring.radiusM) {
    state.ringsCleared.add(index);
    setMessage(state, `Ring ${index + 1}/18 cleared — ${ring.name} · +${ring.radiusM} pts`);
  }
}

function checkVolcanoPhoto(state, sortie) {
  if (sortie.id !== "volcano-survey" || state.photoTaken) return;
  const volcano = NAMED_ISLES[0];
  const dist = Math.hypot(state.x - volcano.x, state.z - volcano.z);
  if (dist < 900 && state.altitudeM > 700) {
    state.photoTaken = true;
    setMessage(state, "Survey photo taken — Anak Krakatau cone at 813 m · +500 pts");
  }
}

function checkGroundContact(state) {
  const groundM = terrainHeightAt(state.x, state.z);
  const { field, distanceM } = nearestAirfield(state);
  const overRunway = distanceM < field.lengthM * 0.62;
  const floorM = overRunway ? field.elevationM : groundM;
  if (state.altitudeM > floorM + 2) return;

  state.altitudeM = floorM;
  if (!overRunway) {
    state.finished = groundM > 4 ? "crashed" : "ditched";
    state.damage = 100;
    setMessage(state, groundM > 4 ? "You hit the hillside." : "You ditched in the strait.");
    return;
  }
  const alignment = Math.abs(angleDifferenceDeg(state.headingDeg, field.headingDeg));
  const gentle = state.verticalSpeedMps > -4.2;
  const slowEnough = state.speedKnots < 96;
  if (!state.gearDown || alignment > 38 || !gentle || state.speedKnots > 132) {
    state.finished = "crashed";
    state.damage = 100;
    setMessage(state, !state.gearDown ? "Belly landing — gear was up." : "Hard arrival on the strip.");
    return;
  }
  state.finished = "landed";
  state.landingField = field.name;
  state.landingScore = Math.round(
    600 + Math.max(0, 38 - alignment) * 8 + (slowEnough ? 180 : 40) +
      Math.max(0, 4.2 + state.verticalSpeedMps) * 55,
  );
  setMessage(state, `Touchdown at ${field.name} · landing ${state.landingScore} pts`);
}

export function setMessage(state, text) {
  state.message = text;
  state.messageUntil = state.elapsedSeconds + 4.5;
}

export function sortieScore(state, sortie) {
  let score = state.ringsCleared.size * 120 + state.landingScore;
  if (state.photoTaken) score += 500;
  if (state.finished === "landed") score += Math.round(state.fuelLitres * 2);
  if (state.ringsCleared.size >= sortie.ringsRequired) score += 750;
  return score;
}

export function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}
