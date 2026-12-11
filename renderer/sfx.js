/* Os sons do ResoluteFlow, exatamente os mesmos do site: sintetizados na hora
   com a Web Audio API — nenhum arquivo, nenhum download. Cada interação tem um
   timbre próprio e a maioria sorteia uma variação a cada toque. */
(function () {
  var RF = (window.RF = window.RF || {});

  var SOUND_KEY = "rf-sound";
  var VOLUME_KEY = "rf-sound-volume";
  var FX_KEY = "rf-fx";

  function read(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw === null ? fallback : raw;
    } catch (error) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      window.localStorage.setItem(key, value);
      window.dispatchEvent(new Event("rf:prefs"));
    } catch (error) {
      /* armazenamento bloqueado: o ajuste só não fica guardado */
    }
  }

  function soundEnabled() {
    return read(SOUND_KEY, "1") !== "0";
  }
  function setSoundEnabled(on) {
    write(SOUND_KEY, on ? "1" : "0");
  }
  function soundVolume() {
    var value = Number(read(VOLUME_KEY, "0.55"));
    return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0.55;
  }
  function setSoundVolume(value) {
    write(VOLUME_KEY, String(Math.min(1, Math.max(0, Number(value) || 0))));
  }
  function effectsEnabled() {
    return read(FX_KEY, "1") !== "0";
  }
  function setEffectsEnabled(on) {
    write(FX_KEY, on ? "1" : "0");
  }

  var ctx = null;
  var lastHover = 0;

  function audio() {
    var Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    if (!ctx) {
      try {
        ctx = new Ctor();
      } catch (error) {
        return null;
      }
    }
    if (ctx.state === "suspended") ctx.resume().catch(function () {});
    return ctx;
  }

  function primeAudio() {
    audio();
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function envelope(ac, start, duration, peak, attack) {
    var gain = ac.createGain();
    var rise = Math.min(attack || 0.008, duration * 0.5);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), start + rise);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    gain.connect(ac.destination);
    return gain;
  }

  function tone(ac, options) {
    var o = options || {};
    var from = o.from;
    var to = o.to === undefined ? from : o.to;
    var type = o.type || "sine";
    var duration = o.duration || 0.09;
    var peak = o.peak === undefined ? 0.12 : o.peak;
    var at = o.at || 0;
    var start = ac.currentTime + at;
    var osc = ac.createOscillator();
    var gain = envelope(ac, start, duration, peak, o.attack);
    osc.type = type;
    osc.detune.value = o.detune || 0;
    osc.frequency.setValueAtTime(from, start);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(24, to), start + duration);

    var node = osc;
    if (o.filter) {
      var biquad = ac.createBiquadFilter();
      biquad.type = o.filter.type || "lowpass";
      biquad.Q.value = o.filter.q === undefined ? 1 : o.filter.q;
      biquad.frequency.setValueAtTime(o.filter.from === undefined ? 2000 : o.filter.from, start);
      if (o.filter.to) biquad.frequency.exponentialRampToValueAtTime(Math.max(80, o.filter.to), start + duration);
      osc.connect(biquad);
      node = biquad;
    }

    node.connect(gain);
    osc.start(start);
    osc.stop(start + duration + 0.04);
  }

  function dust(ac, options) {
    var o = options || {};
    var duration = o.duration || 0.12;
    var peak = o.peak === undefined ? 0.07 : o.peak;
    var from = o.from === undefined ? 2400 : o.from;
    var to = o.to === undefined ? 500 : o.to;
    var at = o.at || 0;
    var start = ac.currentTime + at;
    var frames = Math.max(1, Math.floor(ac.sampleRate * duration));
    var buffer = ac.createBuffer(1, frames, ac.sampleRate);
    var data = buffer.getChannelData(0);
    for (var index = 0; index < frames; index += 1) {
      data[index] = (Math.random() * 2 - 1) * Math.pow(1 - index / frames, 1.6);
    }
    var source = ac.createBufferSource();
    source.buffer = buffer;
    var filter = ac.createBiquadFilter();
    filter.type = o.type || "bandpass";
    filter.Q.value = o.q === undefined ? 1.1 : o.q;
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, to), start + duration);
    var gain = envelope(ac, start, duration, peak, 0.004);
    source.connect(filter);
    filter.connect(gain);
    source.start(start);
  }

  function bell(ac, freq, options) {
    var o = options || {};
    var at = o.at || 0;
    var duration = o.duration || 0.5;
    var peak = o.peak === undefined ? 0.05 : o.peak;
    var detune = o.detune || 0;
    tone(ac, { from: freq, type: "sine", duration: duration, peak: peak, at: at, detune: detune });
    tone(ac, { from: freq * 2.004, type: "sine", duration: duration * 0.55, peak: peak * 0.34, at: at, detune: detune });
    tone(ac, { from: freq * 3.012, type: "triangle", duration: duration * 0.3, peak: peak * 0.15, at: at, detune: detune });
  }

  function arp(ac, notes, options) {
    var o = options || {};
    var step = o.step || 0.055;
    notes.forEach(function (freq, index) {
      tone(ac, {
        from: freq,
        type: o.type || "triangle",
        duration: o.duration || 0.18,
        peak: o.peak || 0.055,
        at: index * step,
        detune: o.detune || 0,
      });
    });
  }

  var RECIPES = {
    tap: [
      function (ac, v) { tone(ac, { from: 560, to: 430, duration: 0.07, peak: 0.1 * v }); dust(ac, { duration: 0.03, peak: 0.018 * v, from: 2800, to: 1200 }); },
      function (ac, v) { tone(ac, { from: 620, to: 470, type: "triangle", duration: 0.06, peak: 0.09 * v, detune: 5 }); },
      function (ac, v) { tone(ac, { from: 505, to: 380, duration: 0.08, peak: 0.1 * v, detune: -6 }); },
    ],
    click: [
      function (ac, v) { dust(ac, { duration: 0.028, peak: 0.085 * v, from: 3200, to: 950, q: 2.6 }); },
      function (ac, v) { dust(ac, { duration: 0.022, peak: 0.07 * v, from: 2600, to: 1500, q: 3.2 }); tone(ac, { from: 940, duration: 0.02, peak: 0.028 * v }); },
    ],
    hover: [
      function (ac, v) { tone(ac, { from: 1480, to: 1260, type: "triangle", duration: 0.035, peak: 0.026 * v }); },
      function (ac, v) { tone(ac, { from: 1720, to: 1520, type: "sine", duration: 0.03, peak: 0.02 * v, detune: 4 }); },
      function (ac, v) { tone(ac, { from: 1320, to: 1450, type: "triangle", duration: 0.04, peak: 0.019 * v, detune: -5 }); },
    ],
    focus: [
      function (ac, v) { bell(ac, 880, { duration: 0.22, peak: 0.032 * v }); dust(ac, { duration: 0.06, peak: 0.02 * v, from: 3000, to: 1800 }); },
      function (ac, v) { bell(ac, 1046.5, { duration: 0.18, peak: 0.028 * v, detune: 4 }); },
    ],
    open: [
      function (ac, v) { tone(ac, { from: 420, to: 760, duration: 0.11, peak: 0.085 * v }); tone(ac, { from: 980, to: 1240, type: "triangle", duration: 0.12, peak: 0.045 * v, at: 0.05 }); },
      function (ac, v) { tone(ac, { from: 360, to: 690, type: "triangle", duration: 0.1, peak: 0.08 * v, detune: 6 }); bell(ac, 1108, { duration: 0.16, peak: 0.026 * v, at: 0.045 }); },
    ],
    close: [
      function (ac, v) { tone(ac, { from: 660, to: 300, type: "triangle", duration: 0.1, peak: 0.075 * v }); dust(ac, { duration: 0.1, peak: 0.04 * v, from: 1200, to: 260 }); },
      function (ac, v) { tone(ac, { from: 560, to: 240, duration: 0.11, peak: 0.07 * v, detune: -6 }); tone(ac, { from: 300, to: 190, type: "sine", duration: 0.14, peak: 0.03 * v, at: 0.04 }); },
    ],
    tab: [
      function (ac, v) { tone(ac, { from: 340, to: 620, type: "triangle", duration: 0.09, peak: 0.085 * v }); dust(ac, { duration: 0.06, peak: 0.035 * v, from: 2600, to: 900 }); },
      function (ac, v) { tone(ac, { from: 392, to: 588, type: "square", duration: 0.06, peak: 0.05 * v, filter: { from: 2400, to: 900 } }); },
    ],
    tabSwitch: [
      function (ac, v) { dust(ac, { duration: 0.09, peak: 0.04 * v, from: 900, to: 2400, q: 0.9 }); tone(ac, { from: 620, to: 830, type: "triangle", duration: 0.07, peak: 0.05 * v }); },
      function (ac, v) { tone(ac, { from: 700, to: 880, type: "sine", duration: 0.06, peak: 0.055 * v, detune: 5 }); dust(ac, { duration: 0.07, peak: 0.03 * v, from: 1800, to: 3200 }); },
    ],
    tabNew: [
      function (ac, v) { arp(ac, [523.25, 783.99], { step: 0.045, duration: 0.16, peak: 0.045 * v }); },
      function (ac, v) { arp(ac, [587.33, 880], { step: 0.04, duration: 0.15, peak: 0.04 * v }); dust(ac, { duration: 0.08, peak: 0.02 * v, from: 3200, to: 1600 }); },
    ],
    nav: [
      function (ac, v) { tone(ac, { from: 720, to: 940, duration: 0.08, peak: 0.085 * v }); },
      function (ac, v) { tone(ac, { from: 660, to: 880, type: "triangle", duration: 0.075, peak: 0.075 * v, detune: 4 }); },
    ],
    back: [
      function (ac, v) { tone(ac, { from: 660, to: 420, type: "triangle", duration: 0.1, peak: 0.08 * v }); dust(ac, { duration: 0.08, peak: 0.025 * v, from: 2200, to: 800 }); },
      function (ac, v) { tone(ac, { from: 610, to: 390, duration: 0.09, peak: 0.075 * v, detune: -5 }); },
    ],
    forward: [
      function (ac, v) { tone(ac, { from: 420, to: 660, type: "triangle", duration: 0.1, peak: 0.08 * v }); dust(ac, { duration: 0.08, peak: 0.025 * v, from: 800, to: 2200 }); },
      function (ac, v) { tone(ac, { from: 390, to: 610, duration: 0.09, peak: 0.075 * v, detune: 5 }); },
    ],
    reload: [
      function (ac, v) { dust(ac, { duration: 0.16, peak: 0.04 * v, from: 600, to: 2800, q: 0.9 }); tone(ac, { from: 520, to: 900, type: "triangle", duration: 0.12, peak: 0.05 * v }); tone(ac, { from: 1040, duration: 0.07, peak: 0.025 * v, at: 0.11 }); },
      function (ac, v) { [0, 0.05, 0.1].forEach(function (at) { tone(ac, { from: 820, to: 1000, type: "square", duration: 0.03, peak: 0.02 * v, at: at }); }); dust(ac, { duration: 0.13, peak: 0.03 * v, from: 1200, to: 3200 }); },
    ],
    toggle: [
      function (ac, v) { tone(ac, { from: 300, duration: 0.05, peak: 0.065 * v }); tone(ac, { from: 900, duration: 0.06, peak: 0.055 * v, at: 0.04 }); },
      function (ac, v) { tone(ac, { from: 260, duration: 0.045, peak: 0.06 * v, detune: 4 }); tone(ac, { from: 780, duration: 0.05, peak: 0.05 * v, at: 0.035 }); },
    ],
    on: [
      function (ac, v) { tone(ac, { from: 420, to: 820, type: "triangle", duration: 0.12, peak: 0.06 * v }); bell(ac, 1244.5, { duration: 0.18, peak: 0.022 * v, at: 0.05 }); },
      function (ac, v) { arp(ac, [523.25, 783.99], { step: 0.05, duration: 0.14, peak: 0.04 * v }); },
    ],
    off: [
      function (ac, v) { tone(ac, { from: 820, to: 420, type: "triangle", duration: 0.12, peak: 0.055 * v }); dust(ac, { duration: 0.08, peak: 0.025 * v, from: 1600, to: 500 }); },
      function (ac, v) { tone(ac, { from: 760, to: 360, duration: 0.13, peak: 0.05 * v, detune: -6 }); bell(ac, 415.3, { duration: 0.2, peak: 0.02 * v, at: 0.03 }); },
    ],
    success: [
      function (ac, v) { [523.25, 659.25, 783.99].forEach(function (freq, index) { tone(ac, { from: freq, type: "triangle", duration: 0.16, peak: 0.06 * v, at: index * 0.06 }); }); },
      function (ac, v) { bell(ac, 659.25, { duration: 0.42, peak: 0.045 * v }); bell(ac, 987.77, { duration: 0.34, peak: 0.028 * v, at: 0.07 }); },
    ],
    error: [
      function (ac, v) { tone(ac, { from: 220, to: 130, type: "sawtooth", duration: 0.18, peak: 0.055 * v, filter: { from: 1400, to: 500 } }); tone(ac, { from: 228, to: 134, type: "square", duration: 0.16, peak: 0.022 * v, at: 0.01 }); },
      function (ac, v) { tone(ac, { from: 200, to: 120, type: "sawtooth", duration: 0.2, peak: 0.05 * v, filter: { from: 1100, to: 420 } }); dust(ac, { duration: 0.1, peak: 0.03 * v, from: 900, to: 200 }); },
    ],
    warn: [
      function (ac, v) { tone(ac, { from: 440, to: 370, type: "triangle", duration: 0.14, peak: 0.055 * v }); tone(ac, { from: 440, to: 370, type: "triangle", duration: 0.14, peak: 0.04 * v, at: 0.16 }); },
      function (ac, v) { tone(ac, { from: 392, to: 330, type: "sine", duration: 0.22, peak: 0.05 * v, detune: -4 }); },
    ],
    whoosh: [
      function (ac, v) { dust(ac, { duration: 0.24, peak: 0.045 * v, from: 500, to: 3200, q: 0.8 }); },
      function (ac, v) { dust(ac, { duration: 0.28, peak: 0.04 * v, from: 380, to: 2600, q: 0.7 }); },
    ],
    swoosh: [
      function (ac, v) { dust(ac, { duration: 0.1, peak: 0.045 * v, from: 1200, to: 4200, q: 1.2 }); tone(ac, { from: 900, to: 1800, duration: 0.09, peak: 0.028 * v }); },
      function (ac, v) { dust(ac, { duration: 0.08, peak: 0.04 * v, from: 800, to: 3000, q: 1.4 }); },
    ],
    type: [
      function (ac, v) { dust(ac, { duration: 0.026, peak: 0.016 * v, from: 3400, to: 1800, q: 1.6 }); },
      function (ac, v) { dust(ac, { duration: 0.022, peak: 0.014 * v, from: 2800, to: 1500, q: 2 }); },
    ],
    key: [
      function (ac, v) { dust(ac, { duration: 0.02, peak: 0.05 * v, from: 3600, to: 1800, q: 2.8 }); tone(ac, { from: 1800 + Math.random() * 400, duration: 0.015, peak: 0.02 * v, type: "square" }); },
      function (ac, v) { dust(ac, { duration: 0.018, peak: 0.045 * v, from: 3000, to: 1600, q: 3.2 }); tone(ac, { from: 1500 + Math.random() * 500, duration: 0.014, peak: 0.018 * v }); },
    ],
    zoomIn: [
      function (ac, v) { tone(ac, { from: 560, to: 900, type: "triangle", duration: 0.11, peak: 0.06 * v }); tone(ac, { from: 1120, duration: 0.06, peak: 0.022 * v, at: 0.08 }); },
      function (ac, v) { tone(ac, { from: 600, to: 960, duration: 0.1, peak: 0.055 * v, detune: 5 }); },
    ],
    zoomOut: [
      function (ac, v) { tone(ac, { from: 900, to: 560, type: "triangle", duration: 0.11, peak: 0.06 * v }); tone(ac, { from: 480, duration: 0.06, peak: 0.022 * v, at: 0.08 }); },
      function (ac, v) { tone(ac, { from: 960, to: 600, duration: 0.1, peak: 0.055 * v, detune: -5 }); },
    ],
    copy: [
      function (ac, v) { dust(ac, { duration: 0.05, peak: 0.045 * v, from: 2200, to: 3200, q: 1.4 }); bell(ac, 1568, { duration: 0.16, peak: 0.022 * v, at: 0.05 }); },
      function (ac, v) { tone(ac, { from: 1300, duration: 0.03, peak: 0.03 * v }); tone(ac, { from: 1750, duration: 0.035, peak: 0.026 * v, at: 0.045 }); },
    ],
    delete: [
      function (ac, v) { tone(ac, { from: 200, to: 90, type: "sine", duration: 0.16, peak: 0.075 * v }); dust(ac, { duration: 0.1, peak: 0.045 * v, from: 1400, to: 300 }); },
      function (ac, v) { tone(ac, { from: 260, to: 110, type: "triangle", duration: 0.12, peak: 0.06 * v, detune: -6 }); dust(ac, { duration: 0.08, peak: 0.035 * v, from: 1000, to: 260 }); },
    ],
    bookmark: [
      function (ac, v) { bell(ac, 1046.5, { duration: 0.3, peak: 0.038 * v }); bell(ac, 1568, { duration: 0.22, peak: 0.02 * v, at: 0.05 }); },
      function (ac, v) { arp(ac, [880, 1318.5], { step: 0.05, duration: 0.2, peak: 0.03 * v }); },
    ],
    star: [
      function (ac, v) { arp(ac, [1568, 2093, 2637], { step: 0.035, duration: 0.12, peak: 0.022 * v }); },
      function (ac, v) { arp(ac, [1318.5, 1760, 2349], { step: 0.03, duration: 0.1, peak: 0.02 * v }); },
    ],
    select: [
      function (ac, v) { tone(ac, { from: 880, to: 990, type: "sine", duration: 0.05, peak: 0.045 * v }); },
      function (ac, v) { tone(ac, { from: 760, to: 900, type: "triangle", duration: 0.05, peak: 0.04 * v, detune: 4 }); },
    ],
    palette: [
      function (ac, v) { dust(ac, { duration: 0.14, peak: 0.03 * v, from: 700, to: 3400, q: 0.9 }); bell(ac, 1174.7, { duration: 0.3, peak: 0.03 * v, at: 0.03 }); },
      function (ac, v) { arp(ac, [783.99, 1174.7, 1567.98], { step: 0.045, duration: 0.16, peak: 0.026 * v }); dust(ac, { duration: 0.12, peak: 0.022 * v, from: 900, to: 3000 }); },
    ],
    boot: [
      function (ac, v) { arp(ac, [392, 523.25, 659.25, 880], { step: 0.07, duration: 0.22, peak: 0.035 * v }); dust(ac, { duration: 0.2, peak: 0.018 * v, from: 600, to: 3200 }); },
      function (ac, v) { arp(ac, [440, 587.33, 880], { step: 0.08, duration: 0.24, peak: 0.032 * v }); },
    ],
    chime: [
      function (ac, v) { bell(ac, 1318.5, { duration: 0.5, peak: 0.032 * v }); bell(ac, 1046.5, { duration: 0.5, peak: 0.026 * v, at: 0.14 }); },
      function (ac, v) { bell(ac, 1568, { duration: 0.44, peak: 0.028 * v }); bell(ac, 1174.7, { duration: 0.46, peak: 0.024 * v, at: 0.12 }); },
    ],
    notify: [
      function (ac, v) { tone(ac, { from: 880, type: "sine", duration: 0.12, peak: 0.05 * v }); tone(ac, { from: 1174.7, type: "sine", duration: 0.16, peak: 0.04 * v, at: 0.1 }); },
      function (ac, v) { tone(ac, { from: 987.77, duration: 0.1, peak: 0.045 * v }); tone(ac, { from: 1318.5, duration: 0.14, peak: 0.035 * v, at: 0.09 }); },
    ],
    step: [
      function (ac, v) { tone(ac, { from: 440, type: "triangle", duration: 0.08, peak: 0.05 * v }); },
      function (ac, v) { tone(ac, { from: 494, type: "triangle", duration: 0.08, peak: 0.045 * v, detune: 3 }); },
    ],
    lock: [
      function (ac, v) { dust(ac, { duration: 0.06, peak: 0.04 * v, from: 2600, to: 1200, q: 3 }); tone(ac, { from: 1960, to: 1480, type: "square", duration: 0.05, peak: 0.022 * v, filter: { from: 4000, to: 1600 } }); },
      function (ac, v) { tone(ac, { from: 2100, to: 1400, type: "square", duration: 0.05, peak: 0.026 * v, filter: { from: 4200, to: 1400 } }); },
    ],
    download: [
      function (ac, v) { tone(ac, { from: 300, to: 220, duration: 0.1, peak: 0.06 * v }); dust(ac, { duration: 0.18, peak: 0.03 * v, from: 900, to: 2800 }); tone(ac, { from: 880, duration: 0.08, peak: 0.025 * v, at: 0.1 }); },
      function (ac, v) { dust(ac, { duration: 0.16, peak: 0.035 * v, from: 700, to: 2400 }); tone(ac, { from: 340, to: 240, type: "triangle", duration: 0.09, peak: 0.05 * v }); },
    ],
    drop: [
      function (ac, v) { tone(ac, { from: 420, to: 180, type: "sine", duration: 0.14, peak: 0.07 * v }); dust(ac, { duration: 0.06, peak: 0.028 * v, from: 1800, to: 600 }); },
      function (ac, v) { tone(ac, { from: 380, to: 200, duration: 0.12, peak: 0.06 * v, detune: -4 }); },
    ],
    tick: [
      function (ac, v) { dust(ac, { duration: 0.014, peak: 0.03 * v, from: 4200, to: 2200, q: 3 }); },
      function (ac, v) { dust(ac, { duration: 0.012, peak: 0.024 * v, from: 3600, to: 2000, q: 3.4 }); },
    ],
  };

  var ALIASES = {
    none: null,
    hoverCard: "hover",
    newTab: "tabNew",
    switchTab: "tabSwitch",
    save: "success",
    trash: "delete",
    fav: "bookmark",
  };

  var THROTTLED = { hover: 110, tick: 45, type: 28, key: 24 };

  function sfx(name) {
    if (!soundEnabled()) return;
    var key = name in ALIASES ? ALIASES[name] : name || "tap";
    if (!key) return;
    var set = RECIPES[key] || RECIPES.tap;

    var now = window.performance ? window.performance.now() : Date.now();
    var gap = THROTTLED[key];
    if (gap) {
      if (now - lastHover < gap) return;
      lastHover = now;
    }

    var ac = audio();
    if (!ac) return;

    var variant = set[Math.floor(Math.random() * set.length)];
    var volume = clamp(soundVolume() * (0.9 + Math.random() * 0.2), 0, 1.2);
    try {
      variant(ac, volume);
    } catch (error) {
      /* áudio indisponível — a interface segue silenciosa */
    }
  }

  RF.sfx = sfx;
  RF.primeAudio = primeAudio;
  RF.sound = {
    enabled: soundEnabled,
    set: setSoundEnabled,
    volume: soundVolume,
    setVolume: setSoundVolume,
  };
  RF.fxPrefs = {
    enabled: effectsEnabled,
    set: setEffectsEnabled,
  };
})();