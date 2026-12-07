// Senja Derby — semua suara dibuat dengan WebAudio, tanpa file audio.
// Peluit, tendangan, sorak penonton, dan bunyi klik menu.

export function createAudio() {
  let ctx = null;
  let master = null;
  let crowdGain = null;
  let crowdSrc = null;
  let enabled = true;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      startCrowdBed();
      return true;
    } catch {
      return false;
    }
  }

  // Desis penonton yang pelan dan konstan selama pertandingan.
  function startCrowdBed() {
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    crowdSrc = ctx.createBufferSource();
    crowdSrc.buffer = buf;
    crowdSrc.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.4;
    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0.015;
    crowdSrc.connect(filter);
    filter.connect(crowdGain);
    crowdGain.connect(master);
    crowdSrc.start();
  }

  function blip(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!ctx || !enabled) return;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  function noiseBurst(dur, vol, freq, when = 0) {
    if (!ctx || !enabled) return;
    const t = ctx.currentTime + when;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 0.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t);
  }

  return {
    // Dipanggil dari interaksi pertama pengguna (klik / tombol).
    unlock() {
      ensure();
    },
    toggle() {
      enabled = !enabled;
      if (master) master.gain.value = enabled ? 0.5 : 0;
      return enabled;
    },
    get on() {
      return enabled;
    },
    click() {
      blip(660, 0.07, 'triangle', 0.18);
    },
    kick(power = 1) {
      noiseBurst(0.09, 0.35 * power, 320);
      blip(140, 0.1, 'sine', 0.3 * power, 0, 70);
    },
    pass() {
      noiseBurst(0.06, 0.2, 500);
      blip(300, 0.06, 'sine', 0.15, 0, 180);
    },
    whistle(times = 1) {
      for (let i = 0; i < times; i++) {
        blip(2350, 0.22, 'square', 0.12, i * 0.28);
        blip(2450, 0.22, 'square', 0.08, i * 0.28);
      }
    },
    goalCheer() {
      // Sorak membesar + peluit panjang.
      if (crowdGain) {
        crowdGain.gain.cancelScheduledValues(ctx.currentTime);
        crowdGain.gain.setValueAtTime(0.22, ctx.currentTime);
        crowdGain.gain.exponentialRampToValueAtTime(0.02, ctx.currentTime + 2.6);
      }
      noiseBurst(1.6, 0.5, 1100);
      blip(520, 0.5, 'sawtooth', 0.1, 0.1, 780);
      blip(660, 0.5, 'sawtooth', 0.1, 0.1, 990);
      this.whistle(1);
    },
    fullTime() {
      this.whistle(3);
    },
  };
}
