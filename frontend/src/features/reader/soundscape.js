// Every sound in the reader is synthesised in the browser with the Web Audio API, so there
// are no audio files to download or license. Each scene mixes a few layers, and the mix
// grows darker as the reader's tension (0 to 1) rises.

import { tempoFor } from './director.js';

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
  corridor: { root: 41, wind: 0.35, tick: true },
  sleepers: { root: 44, wind: 0.3, whisper: 0.3 },
  alongside: { root: 37, wind: 0.2 },
  garden: { root: 58, water: 0.35, drip: true, calm: true },
  courtyard: { root: 52, wind: 0.3, water: 0.6, drip: true },
  oldroom: { root: 58, wind: 0.15, tick: true },
  stairwell: { root: 46, wind: 0.45, drip: true },
  cabin: { root: 44, wind: 0.2, calm: true },
  marks: { root: 41, wind: 0.25, whisper: 0.4 },
  logbook: { root: 55, wind: 0.15, tick: true },
  hullknock: { root: 39, wind: 0.35, tick: true },
  monitors: { root: 46, wind: 0.25, whisper: 0.5 },
  suits: { root: 41, wind: 0.3, whisper: 0.3 },
  radio: { root: 49, wind: 0.7, whisper: 0.6 },
  bedroom: { root: 58, wind: 0.15, calm: true },
  vitals: { root: 37, wind: 0.25, tick: true },
  drawing: { root: 62, wind: 0.15, calm: true },
  harbour: { root: 52, wind: 0.3, water: 0.4, calm: true },
  outerdoor: { root: 37, wind: 0.5 },
  hullwalk: { root: 35, wind: 0.2 },
  rope: { root: 35, wind: 0.25, whisper: 0.2 },
  visor: { root: 52, wind: 0.15, calm: true },
  flashes: { root: 45, wind: 0.35, tick: true },
  facade: { root: 43, wind: 0.5 },
  parcels: { root: 44, wind: 0.3, whisper: 0.2 },
  doorbells: { root: 46, wind: 0.3, tick: true },
  keys: { root: 48, wind: 0.2 },
  keyhole: { root: 40, wind: 0.2, whisper: 0.5 },
  letter: { root: 55, wind: 0.2, calm: true },
  sewing: { root: 53, wind: 0.15, tick: true },
  table: { root: 50, wind: 0.15, tick: true },
  floor: { root: 39, wind: 0.2, tick: true },
  shadows: { root: 41, wind: 0.25, whisper: 0.3 },
  gramophone: { root: 57, wind: 0.15, calm: true },
  livinglight: { root: 50, wind: 0.2, calm: true },
  visitor: { root: 33, wind: 0.5, water: 0.8, whisper: 0.2 },
  tube: { root: 42, wind: 0.6, whisper: 0.6 },
  channel: { root: 41, wind: 0.8, water: 0.9 },
  chain: { root: 34, wind: 0.3, water: 0.5 },
  store: { root: 38, wind: 0.25, water: 0.2 },
  stones: { root: 44, wind: 0.8 },
  paperboats: { root: 52, wind: 0.3, water: 0.7, calm: true },
  coats: { root: 39, wind: 0.25, whisper: 0.4 },
  chart: { root: 48, wind: 0.4, water: 0.3 },
  bigclock: { root: 43, wind: 0.2, tick: true },
  carriage: { root: 42, wind: 0.5, whisper: 0.3 },
  bridge: { root: 38, wind: 0.8, water: 0.9 },
  coupling: { root: 40, wind: 0.7 },
  engine: { root: 37, wind: 0.8 },
  levers: { root: 43, wind: 0.8, tick: true },
  jars: { root: 51, wind: 0.2, whisper: 0.5 },
  choir: { root: 49, wind: 0.2, water: 0.5, whisper: 0.5 },
  echo: { root: 45, wind: 0.5, whisper: 0.4 },
  frames: { root: 40, wind: 0.2, whisper: 0.4 },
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
  // How fast the story breathes (see director.js): where it is, and where it is heading.
  let pace = 0.2;
  let wantedPace = 0.2;
  let pulse = null;
  let beats = 0;
  // Sounds of one sentence share a bus, so the next sentence can fade them out.
  let foley = null;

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
    if (foley?.open) gain.connect(foley.gain);
    else {
      gain.connect(master);
      gain.connect(reverb);
    }
    return gain;
  }

  function noiseBurst({ level, attack, release, type = 'bandpass', from, to, q = 1, delay = 0 }) {
    const now = context.currentTime + delay;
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
    ambience = { gain, sources, timers: new Set(), dread };

    const droneFilter = context.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 170 + dread * 330;
    const droneLevel = context.createGain();
    droneLevel.gain.value = 0.13 + dread * 0.07;
    droneFilter.connect(droneLevel).connect(gain);
    Object.assign(ambience, { droneFilter, droneLevel });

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

    // A clock that hurries and drags along with the story.
    if (profile.tick) repeat(() => 1500 - pace * 1100, effects.tick);
    if (profile.drip) repeat(() => 1800 + Math.random() * 3500, effects.drip);
    if (profile.growl) repeat(() => 6000 + Math.random() * 6000, effects.growl);
    if (profile.whisper) {
      repeat(() => (5000 + Math.random() * 9000) / (profile.whisper + dread), effects.whisper);
    }
  }

  // The pulse under the story: a low heartbeat that gains plucked strings as it speeds up.
  function beat() {
    pace += (wantedPace - pace) * 0.3;
    const tempo = tempoFor(pace);
    const running = context.state === 'running' && enabled && !heartbeat && ambience;
    if (tempo && running) {
      const level = 0.07 + pace * 0.17;
      tone({ from: 62, to: 36, level, release: 0.2 });
      const gap = 60 / tempo;
      if (pace < 0.6)
        tone({ from: 54, to: 33, level: level * 0.6, release: 0.2, delay: gap * 0.27 });
      if (pace > 0.42) {
        const notes = [1, 1, Math.SQRT2, 1, 1.5, 1, Math.SQRT2, 1.06];
        for (let index = 0; index < (pace > 0.68 ? 4 : 2); index += 1) {
          tone({
            type: 'sawtooth',
            from: 98 * notes[(beats * 2 + index) % notes.length],
            level: (pace - 0.36) * 0.075,
            attack: 0.004,
            release: 0.13,
            delay: (gap * index) / (pace > 0.68 ? 4 : 2),
          });
        }
      }
      beats += 1;
    }
    pulse = setTimeout(beat, tempo ? 60000 / tempo : 700);
  }

  const seconds = (count, gap, start = 0) =>
    Array.from({ length: count }, (_, index) => start + index * gap);
  const thud = (delay, level = 0.4) => {
    tone({ from: 150, to: 58, level, attack: 0.003, release: 0.14, delay });
    noiseBurst({ level: level * 0.5, attack: 0.002, release: 0.06, from: 700, to: 240, delay });
  };
  const step = (delay, level) =>
    noiseBurst({ level, attack: 0.004, release: 0.09, type: 'lowpass', from: 520, to: 130, delay });

  // What a moment of the story sounds like, in time with the picture (components/scenes/gl/direct.js).
  const moments = {
    flash: () =>
      seconds(3, 1.05, 0.35).forEach((delay) => {
        noiseBurst({
          level: 0.09,
          attack: 0.002,
          release: 0.04,
          from: 3800,
          to: 2200,
          q: 4,
          delay,
        });
        tone({ type: 'sawtooth', from: 100, level: 0.035, attack: 0.02, release: 0.5, delay });
      }),
    knock: () => [0.15, 1.05, 1.95, 2.28, 2.61].forEach((delay) => thud(delay, 0.5)),
    thunder: () => {
      const rumble = { type: 'lowpass', level: 0.5, attack: 0.08, release: 1.4, delay: 0.85 };
      noiseBurst({ ...rumble, from: 900, to: 90 });
      noiseBurst({
        ...rumble,
        level: 0.35,
        attack: 0.9,
        release: 3,
        from: 160,
        to: 60,
        delay: 1.3,
      });
    },
    crash: () => {
      noiseBurst({
        level: 0.42,
        attack: 0.004,
        release: 1.3,
        from: 2600,
        to: 160,
        q: 0.6,
        delay: 0.2,
      });
      tone({ from: 84, to: 27, level: 0.6, attack: 0.004, release: 1.6, delay: 0.2 });
      seconds(6, 0.17, 0.5).forEach((delay) => thud(delay + Math.random() * 0.1, 0.12));
    },
    run: () => seconds(13, 0.413, 0.1).forEach((delay) => step(delay, 0.26)),
    bell,
    eyes: () =>
      [233, 247, 330].forEach((from, index) =>
        tone({ from, to: from * 1.05, level: 0.045, attack: 2, release: 2, delay: index * 0.3 }),
      ),
    dark: () => {
      noiseBurst({
        level: 0.2,
        attack: 0.002,
        release: 0.05,
        from: 2400,
        to: 900,
        q: 3,
        delay: 0.12,
      });
      tone({
        type: 'triangle',
        from: 120,
        to: 28,
        level: 0.3,
        attack: 0.02,
        release: 1.6,
        delay: 0.14,
      });
    },
    fire: () => {
      noiseBurst({ type: 'lowpass', level: 0.13, attack: 1.2, release: 3.6, from: 260, to: 520 });
      seconds(16, 0.27).forEach((delay) =>
        noiseBurst({
          level: 0.03 + Math.random() * 0.09,
          attack: 0.001,
          release: 0.025,
          from: 1800 + Math.random() * 2600,
          to: 1200,
          q: 3,
          delay: delay + Math.random() * 0.25,
        }),
      );
    },
    water: () =>
      seconds(2, 2.4).forEach((delay) =>
        noiseBurst({
          type: 'lowpass',
          level: 0.2,
          attack: 1.2,
          release: 1.7,
          from: 260,
          to: 900,
          delay,
        }),
      ),
    shadow: () => seconds(5, 0.78, 0.3).forEach((delay, index) => step(delay, 0.12 + index * 0.05)),
    heart: () =>
      seconds(6, 0.924, 0.15).forEach((delay) => {
        tone({ from: 70, to: 38, level: 0.42, release: 0.17, delay });
        tone({ from: 60, to: 34, level: 0.3, release: 0.18, delay: delay + 0.18 });
      }),
    frost: () =>
      seconds(9, 0.3, 0.1).forEach((delay) =>
        tone({
          from: 2400 + Math.random() * 2600,
          level: 0.014,
          attack: 0.002,
          release: 0.5,
          delay: delay + Math.random() * 0.25,
        }),
      ),
    breath: () => {
      noiseBurst({ level: 0.13, attack: 1.1, release: 0.5, from: 700, to: 1700, q: 0.8 });
      noiseBurst({
        level: 0.15,
        attack: 0.4,
        release: 1.9,
        from: 1300,
        to: 420,
        q: 0.8,
        delay: 1.8,
      });
    },
    whisper: () =>
      seconds(8, 0.21).forEach((delay) =>
        noiseBurst({
          level: 0.075,
          attack: 0.05,
          release: 0.15,
          from: 1100 + Math.random() * 1700,
          to: 900 + Math.random() * 900,
          q: 5,
          delay: delay + Math.random() * 0.08,
        }),
      ),
    light: () =>
      [262, 330, 392, 523].forEach((from, index) =>
        tone({ from, level: 0.035, attack: 1.1, release: 3.4, delay: index * 0.22 }),
      ),
    hush: () => {},
  };

  // Follows the story sentence by sentence.
  function setMood({ pace: next, kind = null }) {
    wantedPace = next;
    // Haste is felt at once; calm returns gradually.
    if (next > pace) pace += (next - pace) * 0.5;
    const now = context.currentTime;

    if (ambience) {
      const quiet = kind === 'hush' ? 0.32 : 1;
      ambience.gain.gain.cancelScheduledValues(now);
      ambience.gain.gain.setTargetAtTime(quiet, now, 0.5);
      ambience.droneFilter.frequency.setTargetAtTime(
        120 + ambience.dread * 200 + next * 520,
        now,
        0.9,
      );
      ambience.droneLevel.gain.setTargetAtTime(0.1 + next * 0.11, now, 0.9);
    }

    if (foley) {
      const old = foley.gain;
      foley = null;
      old.gain.setTargetAtTime(0, now, 0.25);
      setTimeout(() => old.disconnect(), 2000);
    }
    // Sounds asked for while the audio is still locked would all play later, at once.
    if (!moments[kind] || !enabled || context.state !== 'running') return;
    const gain = context.createGain();
    gain.connect(master);
    gain.connect(reverb);
    foley = { gain, open: true };
    moments[kind]();
    foley.open = false;
  }

  beat();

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
    clearTimeout(pulse);
    stopHeartbeat();
    stopAmbience(0);
    context.close().catch(() => {});
  }

  return {
    setScene,
    setMood,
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
