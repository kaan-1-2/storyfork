// Every sound in the reader is synthesised in the browser with the Web Audio API, so there
// are no audio files to download or license. Each scene mixes a few layers, and the mix
// grows darker as the reader's tension (0 to 1) rises.

const DEFAULT_PROFILE = { root: 55, wind: 0.5 };

const PROFILES = {
  village: { root: 55, wind: 0.6 },
  forest: { root: 49, wind: 0.8, whisper: 0.6 },
  wolf: { root: 46, wind: 0.6, whisper: 0.3 },
  tower: { root: 58, wind: 0.3, tick: true },
  rooftops: { root: 52, wind: 1 },
  shattered: { root: 62, wind: 0.4, whisper: 0.8 },
  well: { root: 41, water: 0.7, drip: true, whisper: 0.4 },
  tunnel: { root: 44, wind: 0.25, drip: true, whisper: 0.4 },
  river: { root: 46, water: 1, whisper: 0.3 },
  maproom: { root: 58, wind: 0.2, tick: true },
  road: { root: 65, wind: 0.7 },
  dawn: { root: 65, wind: 0.3, calm: true },
  station: { root: 49, wind: 0.5, tick: true },
  lighthouse: { root: 49, wind: 0.6, water: 1 },
  book: { root: 58, wind: 0.2, whisper: 0.5 },
  space: { root: 39, wind: 0.3 },
  hollow: { root: 37, wind: 0.4, whisper: 1, growl: true },
};

const MASTER_LEVEL = 0.75;

function noiseBuffer(context, seconds) {
  const buffer = context.createBuffer(1, context.sampleRate * seconds, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < samples.length; index += 1) samples[index] = Math.random() * 2 - 1;
  return buffer;
}

function reverbBuffer(context, seconds) {
  const buffer = context.createBuffer(2, context.sampleRate * seconds, context.sampleRate);
  for (let channel = 0; channel < 2; channel += 1) {
    const samples = buffer.getChannelData(channel);
    for (let index = 0; index < samples.length; index += 1) {
      samples[index] = (Math.random() * 2 - 1) * (1 - index / samples.length) ** 3;
    }
  }
  return buffer;
}

export function createSoundscape(AudioContextClass) {
  const context = new AudioContextClass();
  const noise = noiseBuffer(context, 4);

  const master = context.createGain();
  master.gain.value = 0;
  const limiter = context.createDynamicsCompressor();
  master.connect(limiter).connect(context.destination);

  const reverb = context.createConvolver();
  reverb.buffer = reverbBuffer(context, 3);
  const reverbLevel = context.createGain();
  reverbLevel.gain.value = 0.5;
  reverb.connect(reverbLevel).connect(master);

  let ambience = null;
  let heartbeat = null;
  let enabled = false;

  function oscillator(type, frequency, target, start = context.currentTime) {
    const node = context.createOscillator();
    node.type = type;
    node.frequency.value = frequency;
    node.connect(target);
    node.start(start);
    return node;
  }

  // A short sound that rises quickly, falls away, and also feeds the reverb.
  function envelope(level, attack, release, start = context.currentTime) {
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(level, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + attack + release);
    gain.connect(master);
    gain.connect(reverb);
    return gain;
  }

  function noiseBurst({ level, attack, release, type = 'bandpass', from, to, q = 1 }) {
    const now = context.currentTime;
    const source = context.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, now);
    filter.frequency.exponentialRampToValueAtTime(to, now + attack + release);
    source.connect(filter).connect(envelope(level, attack, release, now));
    source.start(now, Math.random() * 3);
    source.stop(now + attack + release + 0.1);
  }

  function tone({ type = 'sine', from, to = from, level, attack = 0.01, release, delay = 0 }) {
    const start = context.currentTime + delay;
    const node = oscillator(type, from, envelope(level, attack, release, start), start);
    node.frequency.setValueAtTime(from, start);
    node.frequency.exponentialRampToValueAtTime(to, start + attack + release);
    node.stop(start + attack + release + 0.1);
  }

  const effects = {
    tick: () =>
      noiseBurst({ level: 0.05, attack: 0.002, release: 0.05, from: 2600, to: 1800, q: 6 }),
    drip: () => tone({ from: 900 + Math.random() * 500, to: 1900, level: 0.05, release: 0.12 }),
    // A few breathy syllables, close enough to speech to make the reader listen.
    whisper: () => {
      const syllables = 3 + Math.floor(Math.random() * 4);
      for (let index = 0; index < syllables; index += 1) {
        later(index * (130 + Math.random() * 120), () =>
          noiseBurst({
            level: 0.06,
            attack: 0.05,
            release: 0.16,
            from: 1100 + Math.random() * 1500,
            to: 900 + Math.random() * 900,
            q: 5,
          }),
        );
      }
    },
    growl: () =>
      tone({ type: 'sawtooth', from: 48, to: 29, level: 0.12, attack: 0.9, release: 2.2 }),
  };

  // Timers belong to the current ambience and are cleared together with it.
  function later(delay, action) {
    const owner = ambience;
    if (!owner) return;
    const timer = setTimeout(() => {
      owner.timers.delete(timer);
      if (context.state === 'running') action();
    }, delay);
    owner.timers.add(timer);
  }

  function repeat(delay, action) {
    const owner = ambience;
    const timer = setTimeout(() => {
      owner.timers.delete(timer);
      if (ambience !== owner) return;
      if (context.state === 'running') action();
      repeat(delay, action);
    }, delay());
    owner.timers.add(timer);
  }

  function stopAmbience(fade = 2) {
    if (!ambience) return;
    const old = ambience;
    ambience = null;
    old.timers.forEach(clearTimeout);
    const now = context.currentTime;
    old.gain.gain.cancelScheduledValues(now);
    old.gain.gain.setTargetAtTime(0, now, fade / 4);
    old.sources.forEach((source) => source.stop(now + fade));
  }

  function setScene(scene, tension = 0) {
    stopAmbience();
    const profile = PROFILES[scene] ?? DEFAULT_PROFILE;
    const dread = profile.calm ? 0 : tension;
    const now = context.currentTime;

    const gain = context.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(1, now + 2.5);
    gain.connect(master);
    const sources = [];
    ambience = { gain, sources, timers: new Set() };

    const droneFilter = context.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 170 + dread * 330;
    const droneLevel = context.createGain();
    droneLevel.gain.value = 0.13 + dread * 0.07;
    droneFilter.connect(droneLevel).connect(gain);

    // Calm scenes rest on a fifth; dread slides the upper voice to a sour tritone.
    const upper = profile.root * (dread > 0.4 ? Math.SQRT2 : 1.5);
    sources.push(
      oscillator('sawtooth', profile.root, droneFilter),
      oscillator('sawtooth', profile.root * 1.006, droneFilter),
      oscillator('triangle', upper * 2, droneFilter),
    );

    function noiseLayer(type, frequency, level, sway, speed) {
      const source = context.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = frequency;
      const layer = context.createGain();
      layer.gain.value = level;
      source.connect(filter).connect(layer).connect(gain);
      source.start();
      const depth = context.createGain();
      depth.gain.value = sway;
      depth.connect(filter.frequency);
      sources.push(source, oscillator('sine', speed, depth));
    }

    if (profile.wind) noiseLayer('bandpass', 420, profile.wind * 0.11, 220, 0.09);
    if (profile.water) noiseLayer('lowpass', 520, profile.water * 0.1, 260, 0.23);

    if (profile.tick) repeat(() => 1000, effects.tick);
    if (profile.drip) repeat(() => 1800 + Math.random() * 3500, effects.drip);
    if (profile.growl) repeat(() => 6000 + Math.random() * 6000, effects.growl);
    if (profile.whisper) {
      repeat(() => (5000 + Math.random() * 9000) / (profile.whisper + dread), effects.whisper);
    }
  }

  function bell() {
    // Inharmonic partials are what make a bell sound like metal.
    [1, 2, 2.4, 3, 4.5, 5.33].forEach((ratio, index) =>
      tone({ from: 131 * ratio, level: 0.16 / (index + 1), release: 5 / (1 + index * 0.45) }),
    );
  }

  function choose() {
    noiseBurst({ level: 0.22, attack: 0.35, release: 0.7, from: 250, to: 2400, q: 0.8 });
    tone({ from: 90, to: 34, level: 0.4, attack: 0.02, release: 0.9 });
  }

  function ending() {
    [1, 1.5, 2, 2.5, 3].forEach((ratio, index) =>
      tone({ from: 98 * ratio, level: 0.09, attack: 0.8, release: 5, delay: index * 0.28 }),
    );
  }

  function collect() {
    [880, 1319, 1760].forEach((from, index) =>
      tone({ from, level: 0.07, release: 1.2, delay: index * 0.09 }),
    );
  }

  // The jolt when the creature notices the reader.
  function scare() {
    noiseBurst({ level: 0.4, attack: 0.01, release: 0.9, from: 3200, to: 300, q: 0.7 });
    [311, 330, 466, 494].forEach((from) =>
      tone({ type: 'sawtooth', from, to: from * 0.7, level: 0.07, attack: 0.005, release: 1.1 }),
    );
    tone({ from: 70, to: 26, level: 0.6, attack: 0.005, release: 1.4 });
  }

  function stopHeartbeat() {
    clearTimeout(heartbeat);
    heartbeat = null;
  }

  // Beats faster and harder as the time to decide runs out.
  function startHeartbeat(duration) {
    stopHeartbeat();
    const started = performance.now();
    const beat = () => {
      const progress = Math.min((performance.now() - started) / duration, 1);
      const level = 0.28 + progress * 0.4;
      tone({ from: 68, to: 38, level, release: 0.16 });
      tone({ from: 58, to: 34, level: level * 0.7, release: 0.18, delay: 0.17 });
      if (progress < 1) heartbeat = setTimeout(beat, 950 - progress * 520);
    };
    beat();
  }

  function setEnabled(next) {
    enabled = next;
    master.gain.setTargetAtTime(next ? MASTER_LEVEL : 0, context.currentTime, 0.15);
    if (next) resume();
  }

  // Browsers keep audio suspended until the reader touches the page.
  function resume() {
    if (enabled && !document.hidden && context.state === 'suspended') {
      context.resume().catch(() => {});
    }
  }

  function suspend() {
    if (context.state === 'running') context.suspend().catch(() => {});
  }

  function destroy() {
    stopHeartbeat();
    stopAmbience(0);
    context.close().catch(() => {});
  }

  return {
    setScene,
    bell,
    choose,
    collect,
    scare,
    ending,
    startHeartbeat,
    stopHeartbeat,
    setEnabled,
    resume,
    suspend,
    destroy,
  };
}
