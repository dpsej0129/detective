'use strict';
/* =========================================================================
 * 효과음: WebAudio로 합성 (외부 음원 없음). 실패해도 조용히 무시.
 * ========================================================================= */
(function () {
  const G = window.G;
  let ac = null, master = null;

  function ensure() {
    if (ac) return ac;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = 0.22;
      master.connect(ac.destination);
    } catch (e) { ac = null; }
    return ac;
  }
  function on() { return !G.st || !G.st.settings || G.st.settings.sound !== false; }

  function tone(freq, dur, type, vol, slide, delay) {
    if (!on()) return;
    const a = ensure();
    if (!a || a.state !== 'running') return;
    try {
      const t0 = a.currentTime + (delay || 0);
      const o = a.createOscillator(), g = a.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(freq, t0);
      if (slide) o.frequency.linearRampToValueAtTime(freq * slide, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.3, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(master);
      o.start(t0); o.stop(t0 + dur + 0.02);
    } catch (e) { /* 무시 */ }
  }

  G.audio = {
    unlock() {
      const a = ensure();
      if (a && a.state === 'suspended') a.resume().catch(() => {});
    },
    blip(pitch) { tone(440 * (pitch || 1), 0.035, 'square', 0.08); },
    move() { tone(660, 0.03, 'square', 0.06); },
    ok() { tone(880, 0.05, 'square', 0.1); tone(1320, 0.06, 'square', 0.08, null, 0.04); },
    back() { tone(520, 0.06, 'square', 0.08, 0.7); },
    error() { tone(160, 0.12, 'sawtooth', 0.12); },
    door() { tone(180, 0.09, 'triangle', 0.2, 0.6); tone(120, 0.12, 'triangle', 0.15, 0.8, 0.07); },
    page() { tone(1200, 0.03, 'triangle', 0.06, 0.5); },
    clue() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.09, 'square', 0.09, null, i * 0.07)); },
    ded() { [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.11, 'triangle', 0.14, null, i * 0.06)); },
    stamp() { tone(90, 0.18, 'sawtooth', 0.25, 0.5); },
    pager() { for (let i = 0; i < 3; i++) tone(2093, 0.06, 'square', 0.08, null, i * 0.12); },
  };
})();
