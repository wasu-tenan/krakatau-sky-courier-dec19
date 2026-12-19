// Engine and chime sounds, synthesised with WebAudio — no audio files, no network.
let context = null;
let engineOscillator = null;
let engineGain = null;
let windGain = null;

export function startEngineAudio() {
  if (context) {
    if (context.state === "suspended") context.resume();
    return;
  }
  try {
    context = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    return;
  }
  engineOscillator = context.createOscillator();
  engineOscillator.type = "sawtooth";
  engineOscillator.frequency.value = 72;
  const engineFilter = context.createBiquadFilter();
  engineFilter.type = "lowpass";
  engineFilter.frequency.value = 420;
  engineGain = context.createGain();
  engineGain.gain.value = 0.0;
  engineOscillator.connect(engineFilter).connect(engineGain).connect(context.destination);
  engineOscillator.start();

  // Filtered noise for slipstream wind, louder with airspeed.
  const noiseBuffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const samples = noiseBuffer.getChannelData(0);
  for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
  const noise = context.createBufferSource();
  noise.buffer = noiseBuffer;
  noise.loop = true;
  const noiseFilter = context.createBiquadFilter();
  noiseFilter.type = "bandpass";
  noiseFilter.frequency.value = 900;
  windGain = context.createGain();
  windGain.gain.value = 0.0;
  noise.connect(noiseFilter).connect(windGain).connect(context.destination);
  noise.start();
}

export function updateEngineAudio(throttle, speedKnots, muted) {
  if (!context || !engineOscillator) return;
  const now = context.currentTime;
  engineOscillator.frequency.setTargetAtTime(58 + throttle * 74, now, 0.12);
  engineGain.gain.setTargetAtTime(muted ? 0 : 0.015 + throttle * 0.05, now, 0.15);
  windGain.gain.setTargetAtTime(muted ? 0 : Math.min(0.045, speedKnots / 4200), now, 0.2);
}

export function playRingChime() {
  if (!context) return;
  const now = context.currentTime;
  [880, 1318].forEach((frequency, i) => {
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = "sine";
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, now + i * 0.11);
    gain.gain.exponentialRampToValueAtTime(0.12, now + i * 0.11 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.11 + 0.42);
    osc.connect(gain).connect(context.destination);
    osc.start(now + i * 0.11);
    osc.stop(now + i * 0.11 + 0.45);
  });
}

export function playTouchdownThump() {
  if (!context) return;
  const now = context.currentTime;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(96, now);
  osc.frequency.exponentialRampToValueAtTime(44, now + 0.3);
  gain.gain.setValueAtTime(0.22, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
  osc.connect(gain).connect(context.destination);
  osc.start(now);
  osc.stop(now + 0.4);
}
