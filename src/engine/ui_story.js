'use strict';
/* =========================================================================
 * 이야기 화면: 타이틀, 챕터 브리핑(사건 파일), 중간 추리 퀴즈
 * ========================================================================= */
(function () {
  const G = window.G;

  /* ======================= 브리핑 (사건 파일) ======================= */
  class BriefingScene {
    constructor(ch, onDone) {
      this.ch = ch; this.onDone = onDone; this.t = 0; this.stage = 0; this.typed = 0; this.stampT = -1;
      this.opaque = true;
      const b = ch.briefing || {};
      this.rows = (b.rows || []).concat(b.order ? [['지시', b.order]] : []);
      this.total = this.rows.reduce((n, r) => n + r[1].length, 0);
    }
    update(dt, isTop) {
      this.t += dt;
      if (!isTop) return;
      const I = G.input;
      if (this.stage === 0) { if (this.t > 2.6 || I.pressed('ok')) { I.consume('ok'); this.stage = 1; this.t = 0; G.audio.page(); } return; }
      if (this.stage === 1) {
        const before = this.typed;
        this.typed = Math.min(this.total, this.typed + dt * 60);
        if (Math.floor(this.typed / 3) !== Math.floor(before / 3) && this.typed < this.total) G.audio.blip(1.6);
        if (I.pressed('ok')) { I.consume('ok'); if (this.typed < this.total) this.typed = this.total; else { this.stage = 2; this.stampT = 0; G.audio.stamp(); G.fx.shake(0.15); } }
        return;
      }
      if (this.stage === 2) { this.stampT += dt; if (this.stampT > 0.4 && I.pressed('ok')) { I.consume('ok'); this.stage = 3; G.fx.fadeTo(1, 0.4, () => { G.pop(this); this.onDone && this.onDone(); }); } }
    }
    draw(ctx) {
      G.uiTransform(ctx);
      ctx.fillStyle = '#0d0b0a'; ctx.fillRect(0, 0, G.W, G.H);
      const ch = this.ch;
      if (this.stage === 0) {
        const a = Math.min(1, this.t * 1.5, (2.6 - this.t) * 2 + 0.2);
        ctx.globalAlpha = Math.max(0, a);
        G.text(ctx, ch.no || '', G.W / 2, 100, { size: 11, color: '#cdb98c', align: 'center' });
        G.text(ctx, ch.title || '', G.W / 2, 118, { size: 22, bold: true, color: '#f4ead0', align: 'center' });
        G.text(ctx, ch.date ? '1996.' + ch.date : '', G.W / 2, 152, { size: 9, color: '#a89c84', align: 'center' });
        ctx.globalAlpha = 1;
        return;
      }
      // 서류
      const x = 56, y = 12, w = G.W - 112, h = G.H - 24;
      ctx.save(); ctx.translate(G.W / 2, G.H / 2); ctx.rotate(-0.008); ctx.translate(-G.W / 2, -G.H / 2);
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x + 5, y + 5, w, h);
      ctx.fillStyle = '#e9dcb6'; ctx.fillRect(x, y, w, h);
      if (!this.paper) this.paper = paperTex(w, h);
      ctx.drawImage(this.paper, x, y);
      ctx.fillStyle = '#c8b88e'; ctx.fillRect(x + w - 70, y, 70, 14);
      G.text(ctx, '대외비', x + w - 35, y + 3, { size: 8, bold: true, color: '#8a2a22', align: 'center' });
      const b = ch.briefing || {};
      G.text(ctx, b.file || '사건 파일', x + 16, y + 14, { size: 14, bold: true, color: '#2a221c' });
      G.text(ctx, b.time || '', x + w - 16, y + 20, { size: 8, color: '#4a3a2a', align: 'right' });
      ctx.fillStyle = '#2a221c'; ctx.fillRect(x + 14, y + 34, w - 28, 1); ctx.fillRect(x + 14, y + 36, w - 28, 1);
      let left = this.typed, yy = y + 44;
      for (const [k, v] of this.rows) {
        if (left <= 0) break;
        const shown = v.slice(0, Math.floor(left));
        left -= v.length;
        G.text(ctx, k, x + 18, yy, { size: 9, bold: true, color: k === '지시' ? '#8a2a22' : '#4a3a2a' });
        const lines = G.wrap(ctx, shown, w - 104, 9);
        lines.forEach((l, i) => G.text(ctx, l, x + 80, yy + i * 13, { size: 9, color: '#1e1814', }));
        yy += Math.max(1, lines.length) * 13 + 5;
      }
      if (this.stage >= 2) {
        const s = Math.max(1, 2.2 - this.stampT * 8);
        ctx.save(); ctx.translate(x + w - 70, y + h - 46); ctx.rotate(-0.25); ctx.scale(s, s);
        ctx.globalAlpha = Math.min(1, this.stampT * 6) * 0.85;
        ctx.strokeStyle = '#b8372e'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.stroke();
        G.text(ctx, '수사반', 0, -9, { size: 11, bold: true, color: '#b8372e', align: 'center' });
        G.text(ctx, '출동', 0, 4, { size: 8, bold: true, color: '#b8372e', align: 'center' });
        ctx.restore();
      }
      ctx.restore();
      const hint = this.stage === 1 ? (this.typed < this.total ? 'Space 넘기기' : 'Space 결재') : this.stage === 2 ? 'Space 수사 시작' : '';
      if (hint && Math.floor(this.t * 2) % 2 === 0) G.text(ctx, hint, G.W / 2, G.H - 10, { size: 8, color: '#e8c76a', align: 'center' });
    }
  }
  function paperTex(w, h) {
    const c = G.art.mk(w, h), x = c.getContext('2d'), R = G.u.rng(31);
    for (let i = 0; i < 1600; i++) { x.fillStyle = `rgba(120,90,40,${R() * 0.06})`; x.fillRect(R() * w, R() * h, 1 + R() * 2, 1); }
    const g = x.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, w * 0.7);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(120,80,30,0.22)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(150,110,60,0.18)'; x.beginPath(); x.arc(w * 0.82, h * 0.2, 16, 0, Math.PI * 2); x.fill();   // 커피 자국
    x.fillStyle = 'rgba(233,220,182,1)'; x.beginPath(); x.arc(w * 0.82, h * 0.2, 13, 0, Math.PI * 2); x.fill();
    return c;
  }
  G.BriefingScene = BriefingScene;

  /* ======================= 타이틀 ======================= */
  class TitleScene {
    constructor() {
      this.t = 0; this.opaque = true; this.sel = 0;
      this.hasSave = G.save.any();
      this.opts = [
        { t: '새 수사 시작', do: () => G.game.newGame() },
        { t: '이어하기', dis: () => !G.save.info('auto') && !this.latest(), do: () => { const s = this.latest(); if (s) G.save.load(s); } },
        { t: '불러오기', dis: () => !this.hasSave, do: () => G.push(new G.SlotScene('load')) },
        { t: '설정', do: () => G.push(new G.SettingsScene()) },
        { t: '조작법', do: () => G.push(new G.HelpScene()) },
      ];
      if (this.hasSave) this.sel = 1;
    }
    latest() {
      let best = null, bt = '';
      for (const s of G.save.SLOTS) { const i = G.save.info(s); if (i && i.savedAt > bt) { bt = i.savedAt; best = s; } }
      return best;
    }
    update(dt, isTop) {
      this.t += dt;
      if (!isTop) return;
      const I = G.input, n = this.opts.length;
      if (I.rep('up')) { do { this.sel = (this.sel + n - 1) % n; } while (this.opts[this.sel].dis && this.opts[this.sel].dis()); G.audio.move(); }
      if (I.rep('down')) { do { this.sel = (this.sel + 1) % n; } while (this.opts[this.sel].dis && this.opts[this.sel].dis()); G.audio.move(); }
      if (I.pressed('ok')) { I.consume('ok'); const o = this.opts[this.sel]; if (o.dis && o.dis()) { G.audio.error(); return; } G.audio.ok(); o.do(); }
    }
    draw(ctx) {
      if (!this.bg) this.bg = titleBackdrop();
      G.blitImage(ctx, this.bg);
      G.uiTransform(ctx);
      // 달무리 일렁임
      const pulse = 0.5 + Math.sin(this.t * 0.8) * 0.15;
      ctx.save(); ctx.globalAlpha = pulse * 0.5;
      const g = ctx.createRadialGradient(362, 58, 14, 362, 58, 58);
      g.addColorStop(0, 'rgba(255,240,200,0)'); g.addColorStop(0.7, 'rgba(255,230,180,0.35)'); g.addColorStop(0.78, 'rgba(255,220,170,0.15)'); g.addColorStop(1, 'rgba(255,220,170,0)');
      ctx.fillStyle = g; ctx.fillRect(300, 0, 130, 120); ctx.restore();
      G.text(ctx, '달무리', 40, 58, { size: 40, bold: true, color: '#f4ead0', shadow: 'rgba(0,0,0,0.7)' });
      G.text(ctx, '1996 수사반 사건일지', 44, 104, { size: 12, bold: true, color: '#e8c76a', shadow: true });
      G.text(ctx, '달무리가 지면 비가 온다.', 44, 122, { size: 8, color: '#cdb98c', shadow: true });
      this.opts.forEach((o, i) => {
        const y = 152 + i * 17, sel = i === this.sel, dis = o.dis && o.dis();
        if (sel) { ctx.fillStyle = 'rgba(20,16,12,0.6)'; ctx.fillRect(36, y - 3, 150, 15); G.cursor(ctx, 42, y + 1); }
        G.text(ctx, o.t, 56, y, { size: 10, bold: sel, color: dis ? '#6a6050' : sel ? '#f8e8b8' : '#e4d8bc', shadow: true });
      });
      G.text(ctx, '방향키 선택 · Space 결정', 44, G.H - 16, { size: 7, color: '#a89c84', shadow: true });
      G.text(ctx, '이 이야기는 허구이며 실제 인물·단체·사건과 관계없습니다.', G.W - 10, G.H - 12, { size: 6.5, color: '#8a8070', align: 'right' });
    }
  }
  function titleBackdrop() {
    const c = G.art.mk(G.W, G.H), P = G.art.pen(c), x = P.x, R = G.u.rng(1996);
    const sky = x.createLinearGradient(0, 0, 0, G.H);
    sky.addColorStop(0, '#141a33'); sky.addColorStop(0.6, '#2a2e4a'); sky.addColorStop(1, '#3a3346');
    x.fillStyle = sky; x.fillRect(0, 0, G.W, G.H);
    for (let i = 0; i < 70; i++) P.p(Math.floor(R() * G.W), Math.floor(R() * 120), R() < 0.3 ? '#f4ead0' : '#8a8aa8');
    // 달과 달무리
    x.strokeStyle = 'rgba(240,225,190,0.35)'; x.lineWidth = 2; x.beginPath(); x.arc(362, 58, 40, 0, Math.PI * 2); x.stroke();
    P.el(362, 58, 12, 12, '#f2e8c8'); P.el(359, 55, 3, 3, '#e0d4b0'); P.el(366, 62, 2, 2, '#e0d4b0');
    // 언덕 위 달동네 실루엣 3겹
    const layers = [['#1e1f30', 150, 0.6], ['#17172a', 178, 0.8], ['#100f1c', 210, 1]];
    layers.forEach(([col, base, k], li) => {
      let px = 0;
      while (px < G.W) {
        const w = 18 + Math.floor(R() * 26), h = 14 + Math.floor(R() * 22 * k), yb = base + Math.sin(px / 70 + li) * 10;
        P.r(px, yb - h, w, G.H - yb + h, col);
        P.r(px - 2, yb - h - 3, w + 4, 3, col);
        if (R() < 0.8) for (let i = 0; i < 1 + Math.floor(R() * 3); i++) {
          const wx = px + 3 + Math.floor(R() * (w - 8)), wy = yb - h + 4 + Math.floor(R() * Math.max(1, h - 8));
          P.r(wx, wy, 4, 3, R() < 0.6 ? '#e8b860' : '#c89850');
        }
        if (li === 2 && R() < 0.25) { P.r(px + w / 2, yb - h - 12, 1, 12, col); P.r(px + w / 2 - 5, yb - h - 10, 11, 1, col); }
        px += w + Math.floor(R() * 3);
      }
    });
    // 전봇대와 전깃줄
    P.r(250, 120, 3, 150, '#0c0b14'); P.r(240, 124, 23, 2, '#0c0b14');
    x.strokeStyle = '#0c0b14'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, 140); x.quadraticCurveTo(125, 160, 251, 125); x.quadraticCurveTo(370, 150, 480, 118); x.stroke();
    // 가로등
    P.r(150, 186, 2, 84, '#0c0b14'); P.r(150, 184, 10, 2, '#0c0b14'); P.r(156, 186, 6, 3, '#e8d098');
    const gl = x.createRadialGradient(159, 190, 0, 159, 190, 60);
    gl.addColorStop(0, 'rgba(255,210,140,0.5)'); gl.addColorStop(1, 'rgba(255,210,140,0)');
    x.fillStyle = gl; x.fillRect(90, 130, 140, 140);
    return c;
  }
  G.TitleScene = TitleScene;

  /* ======================= 중간 추리 퀴즈 ======================= */
  class QuizScene {
    constructor(n, onDone) {
      this.n = n; this.onDone = onDone;
      const ch = G.data.chapters[n] || {};
      this.q = ch.quiz || { title: '퀴즈', qs: [] };
      this.i = -1; this.sel = 0; this.answers = {}; this.t = 0; this.stage = 'intro';
      this.opaque = true;
    }
    cur() { return this.q.qs[this.i]; }
    update(dt, isTop) {
      this.t += dt;
      if (!isTop) return;
      const I = G.input;
      if (this.stage === 'intro') { if (I.pressed('ok')) { I.consume('ok'); G.audio.page(); this.stage = 'q'; this.i = 0; this.sel = 0; } return; }
      if (this.stage === 'q') {
        const q = this.cur();
        if (q.type === 'evidence') {
          if (I.pressed('ok')) {
            I.consume('ok');
            G.push(new G.NotebookScene({ pick: true, prompt: '증거를 고르세요', onPick: (id) => { if (id) { this.answers[q.id] = id; this.next(); } } }));
          }
          return;
        }
        const n = q.opts.length;
        if (I.rep('up')) { this.sel = (this.sel + n - 1) % n; G.audio.move(); }
        if (I.rep('down')) { this.sel = (this.sel + 1) % n; G.audio.move(); }
        if (I.pressed('ok')) { I.consume('ok'); G.audio.ok(); this.answers[q.id] = this.sel; this.next(); }
        return;
      }
      if (this.stage === 'result') {
        if (I.pressed('ok') && this.t > 0.4) { I.consume('ok'); G.audio.page(); this.finish(); }
      }
    }
    next() {
      this.i++; this.sel = 0;
      if (this.i >= this.q.qs.length) {
        const res = {}; let score = 0;
        this.q.qs.forEach((q) => {
          const a = this.answers[q.id];
          const ok = q.type === 'evidence' ? (q.accept || []).includes(a) : a === q.a;
          res[q.id] = { a, ok }; if (ok) score++;
        });
        res.score = score; res.total = this.q.qs.length;
        G.st.quiz[this.n] = res;
        this.stage = 'result'; this.t = 0;
        if (score === res.total) G.audio.ded(); else G.audio.ok();
      }
    }
    finish() {
      G.pop(this);
      const after = this.q.after;
      if (this.onDone) this.onDone();
      if (after) G.game.queue(typeof after === 'function' ? after(G) : after);
    }
    draw(ctx) {
      G.uiTransform(ctx);
      ctx.fillStyle = '#1a1512'; ctx.fillRect(0, 0, G.W, G.H);
      const x = 40, y = 12, w = G.W - 80, h = G.H - 24;
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x + 4, y + 4, w, h);
      ctx.fillStyle = '#ede1bf'; ctx.fillRect(x, y, w, h);
      if (!this.paper) this.paper = paperTex(w, h);
      ctx.drawImage(this.paper, x, y);
      G.text(ctx, this.q.title || '중간 보고', x + 16, y + 12, { size: 13, bold: true, color: '#2a221c' });
      G.text(ctx, '수사반장 강도윤', x + w - 16, y + 16, { size: 8, color: '#4a3a2a', align: 'right' });
      ctx.fillStyle = '#2a221c'; ctx.fillRect(x + 14, y + 32, w - 28, 1);
      if (this.stage === 'intro') {
        const lines = G.wrap(ctx, this.q.intro || '지금까지의 수사를 정리해 보고서를 작성한다. 틀려도 수사는 계속되지만, 판단에 따라 이후 이야기가 달라진다.', w - 40, 9);
        lines.forEach((l, i) => G.text(ctx, l, x + 20, y + 48 + i * 14, { size: 9, color: '#2a221c' }));
        G.text(ctx, '문항 ' + this.q.qs.length + '개', x + 20, y + 54 + lines.length * 14, { size: 8, color: '#8a7350' });
        if (Math.floor(this.t * 2) % 2 === 0) G.text(ctx, 'Space 작성 시작', G.W / 2, y + h - 18, { size: 8, color: '#b8372e', align: 'center' });
        return;
      }
      if (this.stage === 'q') {
        const q = this.cur();
        G.text(ctx, '문항 ' + (this.i + 1) + ' / ' + this.q.qs.length, x + 20, y + 42, { size: 8, bold: true, color: '#b8372e' });
        let yy = y + 56;
        G.wrap(ctx, q.q, w - 40, 11, true).forEach((l) => { G.text(ctx, l, x + 20, yy, { size: 11, bold: true, color: '#2a221c' }); yy += 15; });
        yy += 8;
        if (q.type === 'evidence') {
          G.text(ctx, 'Space를 눌러 수첩에서 증거를 고르세요.', x + 30, yy, { size: 9, color: '#4a3a2a' });
        } else {
          q.opts.forEach((o, i) => {
            const sel = i === this.sel;
            const lines = G.wrap(ctx, o, w - 80, 9);
            if (sel) { ctx.fillStyle = 'rgba(232,180,80,0.35)'; ctx.fillRect(x + 24, yy - 3, w - 48, lines.length * 12 + 5); G.cursor(ctx, x + 30, yy + 1, '#b8372e'); }
            ctx.strokeStyle = '#4a3a2a'; ctx.strokeRect(x + 42.5, yy + 0.5, 7, 7);
            if (sel) { ctx.fillStyle = '#b8372e'; ctx.fillRect(x + 44, yy + 2, 4, 4); }
            lines.forEach((l, j) => G.text(ctx, l, x + 56, yy + j * 12, { size: 9, color: '#2a221c', bold: sel }));
            yy += lines.length * 12 + 7;
          });
        }
        return;
      }
      // 결과
      const res = G.st.quiz[this.n];
      G.text(ctx, '결과: ' + res.score + ' / ' + res.total, x + 20, y + 42, { size: 10, bold: true, color: res.score === res.total ? '#2f7a3a' : '#b8372e' });
      let yy = y + 60;
      this.q.qs.forEach((q, i) => {
        const r = res[q.id];
        G.text(ctx, (r.ok ? '○ ' : '✕ ') + 'Q' + (i + 1) + '. ', x + 20, yy, { size: 8.5, bold: true, color: r.ok ? '#2f7a3a' : '#b8372e' });
        const ql = G.wrap(ctx, q.q, w - 90, 8.5);
        G.text(ctx, ql[0] + (ql.length > 1 ? '…' : ''), x + 52, yy, { size: 8.5, color: '#2a221c' });
        yy += 11;
        const ans = q.type === 'evidence' ? ((G.game.item(q.accept[0]) || {}).name || '') : q.opts[q.a];
        G.text(ctx, '정답: ' + ans, x + 52, yy, { size: 8, color: '#6e5236' });
        yy += 11;
        if (q.ex && !r.ok) { G.wrap(ctx, q.ex, w - 100, 7.5).slice(0, 2).forEach((l) => { G.text(ctx, l, x + 60, yy, { size: 7.5, color: '#8a7350' }); yy += 10; }); }
        yy += 4;
      });
      if (Math.floor(this.t * 2) % 2 === 0) G.text(ctx, 'Space 보고서 제출', G.W / 2, y + h - 16, { size: 8, color: '#b8372e', align: 'center' });
    }
  }
  G.QuizScene = QuizScene;
})();
