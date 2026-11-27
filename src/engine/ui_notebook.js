'use strict';
/* =========================================================================
 * 수사 수첩: 물증 / 증언 / 추론 / 목표 탭
 *   - 일반 모드: 열람 (자세히 보기 가능한 단서는 Space)
 *   - 제시 모드(pick): 심문 중 단서를 골라 제시
 * 자세히 보기(ViewScene): 단서 그림을 크게 본다
 * ========================================================================= */
(function () {
  const G = window.G;
  const TABS = [
    { id: 'ev', name: '물증', test: (it) => it.kind === '물증' },
    { id: 'te', name: '증언', test: (it) => it.kind === '증언' },
    { id: 'de', name: '추론', test: (it) => it.kind === '추론' },
    { id: 'ob', name: '목표' },
  ];

  G.foundLabel = function (rec) {
    if (!rec) return '';
    const ch = G.data.chapters[rec.ch] || {};
    return (G.data.maps[rec.map] ? G.data.maps[rec.map].name : '') + ' · ' + (ch.date || '') + ' ' + (G.PHASES[rec.phase] || '');
  };
  G.ownedItems = function (filter) {
    const st = G.st, out = [];
    for (const id in st.clues) { const d = G.data.clues[id]; if (d) out.push({ id, d, rec: st.clues[id] }); }
    for (const id in st.deds) { const d = G.data.deds[id]; if (d) out.push({ id, d, rec: st.deds[id] }); }
    out.sort((a, b) => a.rec.order - b.rec.order);
    return filter ? out.filter((o) => filter(o.d)) : out;
  };

  class NotebookScene {
    constructor(o) {
      this.o = o || {};
      this.pick = !!this.o.pick;
      this.tabs = this.pick ? TABS.slice(0, 3) : TABS;
      this.tab = Math.max(0, this.tabs.findIndex((t) => t.id === this.o.tab));
      this.sel = 0; this.scroll = 0; this.t = 0;
      this.dScroll = 0;
    }
    items() {
      const tab = this.tabs[this.tab];
      if (tab.id === 'ob') {
        const st = G.st;
        const act = st.obj.active.map((id) => ({ id, ob: true, done: false }));
        const done = Object.keys(st.obj.done).map((id) => ({ id, ob: true, done: true }));
        return act.concat(done.reverse()).filter((o) => G.game.objDef(o.id));
      }
      return G.ownedItems(tab.test).reverse();
    }
    update(dt, isTop) {
      this.t += dt;
      if (!isTop) return;
      const I = G.input;
      const items = this.items();
      if (I.rep('left') || I.pressed('tabL')) { this.tab = (this.tab + this.tabs.length - 1) % this.tabs.length; this.sel = 0; this.scroll = 0; this.dScroll = 0; G.audio.page(); }
      if (I.rep('right') || I.pressed('tabR')) { this.tab = (this.tab + 1) % this.tabs.length; this.sel = 0; this.scroll = 0; this.dScroll = 0; G.audio.page(); }
      if (items.length) {
        if (I.rep('up')) { this.sel = (this.sel + items.length - 1) % items.length; this.dScroll = 0; G.audio.move(); }
        if (I.rep('down')) { this.sel = (this.sel + 1) % items.length; this.dScroll = 0; G.audio.move(); }
        if (I.rep('pgdn')) this.dScroll += 30;
        if (I.rep('pgup')) this.dScroll = Math.max(0, this.dScroll - 30);
      }
      this.sel = Math.min(this.sel, Math.max(0, items.length - 1));
      const rows = 12;
      if (this.sel < this.scroll) this.scroll = this.sel;
      if (this.sel >= this.scroll + rows) this.scroll = this.sel - rows + 1;
      const cur = items[this.sel];
      if (cur && !cur.ob && cur.rec && !cur.rec.seen) cur.rec.seen = true;
      if (I.pressed('ok')) {
        I.consume('ok');
        if (this.pick) {
          if (cur && !cur.ob) { G.audio.ok(); this.close(cur.id); }
        } else if (cur && cur.d && cur.d.view) {
          G.audio.ok(); G.push(new G.ViewScene(cur.d.view, cur.d.name));
        }
      }
      if (I.pressed('back') || (!this.pick && I.pressed('note'))) { I.consume('back'); I.consume('note'); G.audio.back(); this.close(null); }
    }
    close(id) {
      G.pop(this);
      if (this.pick && this.o.onPick) this.o.onPick(id);
      if (this.o.onClose) this.o.onClose(id);
    }
    draw(ctx) {
      G.uiTransform(ctx);
      ctx.fillStyle = 'rgba(8,6,4,0.6)'; ctx.fillRect(0, 0, G.W, G.H);
      // 수첩 본체
      const X = 14, Y = 12, W = G.W - 28, H = G.H - 24;
      ctx.fillStyle = '#4a3322'; ctx.fillRect(X - 4, Y - 4, W + 8, H + 8);
      ctx.fillStyle = '#5e4229'; ctx.fillRect(X - 2, Y - 2, W + 4, H + 4);
      ctx.fillStyle = '#efe4c4'; ctx.fillRect(X, Y, W / 2 - 4, H); ctx.fillRect(X + W / 2 + 4, Y, W / 2 - 4, H);
      // 줄
      ctx.fillStyle = 'rgba(120,150,170,0.22)';
      for (let y = Y + 40; y < Y + H - 12; y += 15) { ctx.fillRect(X + 6, y, W / 2 - 16, 1); ctx.fillRect(X + W / 2 + 10, y, W / 2 - 16, 1); }
      ctx.fillStyle = 'rgba(200,80,70,0.35)'; ctx.fillRect(X + 22, Y, 1, H);
      // 스프링
      for (let y = Y + 8; y < Y + H; y += 12) { ctx.fillStyle = '#8a8d8f'; ctx.fillRect(G.W / 2 - 6, y, 12, 3); ctx.fillStyle = '#c9ccce'; ctx.fillRect(G.W / 2 - 6, y, 12, 1); }

      // 탭
      let tx = X + 26;
      this.tabs.forEach((t, i) => {
        const on = i === this.tab;
        const n = t.id === 'ob' ? G.st.obj.active.length : G.ownedItems(t.test).length;
        const label = t.name + ' ' + n;
        ctx.font = G.font(9, true);
        const w = ctx.measureText(label).width + 14;
        ctx.fillStyle = on ? '#b8372e' : 'rgba(90,70,50,0.25)'; ctx.fillRect(tx, Y + 8, w, 15);
        G.text(ctx, label, tx + 7, Y + 11, { size: 9, bold: true, color: on ? '#fff4e0' : '#5a4632' });
        tx += w + 4;
      });
      G.text(ctx, this.pick ? (this.o.prompt || '무엇을 제시할까?') : '수사 수첩', X + W - 10, Y + 10, { size: 9, bold: true, color: this.pick ? '#b8372e' : '#6e5236', align: 'right' });

      // 목록
      const items = this.items();
      const rows = 12, lx = X + 26, ly = Y + 30;
      if (!items.length) G.text(ctx, this.tabs[this.tab].id === 'de' ? '추리 보드(B)에서 단서 두 개를 연결해 보세요.' : '아직 기록된 것이 없다.', lx, ly + 14, { size: 8, color: '#8a7350' });
      for (let i = 0; i < rows && i + this.scroll < items.length; i++) {
        const it = items[i + this.scroll], y = ly + 10 + i * 15;
        const sel = i + this.scroll === this.sel;
        if (sel) { ctx.fillStyle = 'rgba(232,180,80,0.35)'; ctx.fillRect(lx - 4, y - 2, W / 2 - 30, 14); }
        if (it.ob) {
          G.text(ctx, (it.done ? '✔ ' : '◆ ') + G.game.objText(it.id), lx, y, { size: 8, color: it.done ? '#9a8a70' : '#3a2a1a' });
          continue;
        }
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(G.art.iconFor(it.d), lx, y - 2, 12, 12);
        const name = it.d.name;
        G.text(ctx, name.length > 17 ? name.slice(0, 16) + '…' : name, lx + 16, y, { size: 8.5, bold: sel, color: '#2a221c' });
        if (!it.rec.seen) { ctx.fillStyle = '#d84a2a'; ctx.fillRect(lx + W / 2 - 44, y + 1, 12, 7); G.text(ctx, 'N', lx + W / 2 - 41, y + 0.5, { size: 6, bold: true, color: '#fff' }); }
      }
      if (items.length > rows) {
        const sh = (rows / items.length) * 180, sy = ly + 8 + (this.scroll / items.length) * 180;
        ctx.fillStyle = 'rgba(90,70,50,0.35)'; ctx.fillRect(X + W / 2 - 12, sy, 3, sh);
      }

      // 상세
      const cur = items[this.sel];
      const dx = X + W / 2 + 14, dw = W / 2 - 30;
      if (cur) this.drawDetail(ctx, cur, dx, Y + 30, dw, H - 52);
      // 하단 안내
      const help = this.pick ? '↑↓ 고르기 · ←→ 분류 · Space 제시 · Esc 취소' : '↑↓ 고르기 · ←→ 분류 · PgUp/PgDn 스크롤 · Esc 닫기' + (cur && cur.d && cur.d.view ? ' · Space 자세히 보기' : '');
      G.text(ctx, help, G.W / 2, Y + H - 11, { size: 7, color: '#6e5236', align: 'center' });
    }
    drawDetail(ctx, it, x, y, w, h) {
      ctx.save();
      ctx.beginPath(); ctx.rect(x - 4, y, w + 8, h); ctx.clip();
      let yy = y + 8 - this.dScroll;
      if (it.ob) {
        const d = G.game.objDef(it.id);
        G.text(ctx, it.done ? '완료한 목표' : '진행 중인 목표', x, yy, { size: 8, color: '#8a7350' }); yy += 14;
        G.wrap(ctx, G.game.objText(it.id), w, 10, true).forEach((l) => { G.text(ctx, l, x, yy, { size: 10, bold: true, color: '#2a221c' }); yy += 14; });
        const lv = G.st.hints.lv[it.id] || 0;
        if (d && d.hints && lv) {
          yy += 6; G.text(ctx, '들은 힌트', x, yy, { size: 8, bold: true, color: '#8a7350' }); yy += 12;
          d.hints.slice(0, lv).forEach((hh, i) => {
            const t = (i + 1) + '. ' + (Array.isArray(hh) ? hh[1] : hh);
            G.wrap(ctx, t, w, 8).forEach((l) => { G.text(ctx, l, x, yy, { size: 8, color: '#4a3a2a' }); yy += 11; });
          });
        } else if (d && d.hints) { yy += 6; G.text(ctx, '막히면 H 키로 동료에게 힌트를 들을 수 있다.', x, yy, { size: 8, color: '#8a7350' }); }
        ctx.restore(); return;
      }
      const d = it.d;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(x + w - 34, yy - 2, 34, 34);
      ctx.drawImage(G.art.iconFor(d), x + w - 33, yy - 1, 32, 32);
      const tag = d.kind + (d.red && G.st.flags['showRed'] ? ' · 미끼' : '');
      G.text(ctx, tag, x, yy, { size: 7.5, color: d.kind === '추론' ? '#b8862a' : d.kind === '증언' ? '#2f6a8a' : '#8a4a3a', bold: true });
      yy += 11;
      G.wrap(ctx, d.name, w - 40, 11, true).forEach((l) => { G.text(ctx, l, x, yy, { size: 11, bold: true, color: '#2a221c' }); yy += 14; });
      G.text(ctx, G.foundLabel(it.rec), x, yy, { size: 7.5, color: '#8a7350' }); yy += 14;
      if (d.kind === '추론') {
        const a = G.game.item(d.a), b = G.game.item(d.b);
        G.wrap(ctx, '연결: ' + (a ? a.name : d.a) + '  ＋  ' + (b ? b.name : d.b), w, 8).forEach((l) => { G.text(ctx, l, x, yy, { size: 8, color: '#6e5236' }); yy += 11; });
        yy += 4;
      }
      const texts = G.game.clueTexts(it.id);
      texts.forEach((t, i) => {
        if (texts.length > 1) { ctx.fillStyle = '#b8372e'; ctx.fillRect(x, yy + 3, 3, 3); }
        G.wrap(ctx, t, w - (texts.length > 1 ? 8 : 0), 8.5).forEach((l) => { G.text(ctx, l, x + (texts.length > 1 ? 8 : 0), yy, { size: 8.5, color: '#2a221c' }); yy += 12; });
        yy += 4;
      });
      if (d.note && G.cond(d.noteIf)) {
        yy += 2; ctx.fillStyle = 'rgba(232,199,106,0.35)';
        const lines = G.wrap(ctx, d.note, w - 10, 8);
        ctx.fillRect(x, yy - 3, w, lines.length * 11 + 6);
        lines.forEach((l) => { G.text(ctx, l, x + 5, yy, { size: 8, color: '#5a4632' }); yy += 11; });
      }
      ctx.restore();
    }
  }
  G.NotebookScene = NotebookScene;

  /* ======================= 자세히 보기 ======================= */
  class ViewScene {
    constructor(id, caption, onClose) { this.id = id; this.caption = caption; this.onClose = onClose; this.t = 0; this.canvas = null; }
    update(dt, isTop) {
      this.t += dt;
      if (!isTop) return;
      const I = G.input;
      if (this.t > 0.2 && (I.pressed('ok') || I.pressed('back'))) { I.consume('ok'); I.consume('back'); G.audio.back(); G.pop(this); if (this.onClose) this.onClose(); }
    }
    draw(ctx) {
      G.uiTransform(ctx);
      ctx.fillStyle = 'rgba(8,6,4,0.82)'; ctx.fillRect(0, 0, G.W, G.H);
      if (!this.canvas) {
        this.canvas = G.art.mk(200, 130);
        const fn = G.data.views[this.id];
        const P = G.art.pen(this.canvas);
        if (fn) fn(P, this.canvas.getContext('2d')); else { P.r(0, 0, 200, 130, '#333'); }
      }
      const s = 1.6, w = 200 * s, h = 130 * s, x = (G.W - w) / 2, y = 14;
      ctx.fillStyle = '#efe4c4'; ctx.fillRect(x - 6, y - 6, w + 12, h + 12);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.canvas, x, y, w, h);
      if (this.caption) G.text(ctx, this.caption, G.W / 2, y + h + 12, { size: 10, bold: true, color: '#f4ead0', align: 'center' });
      G.text(ctx, 'Space / Esc 닫기', G.W / 2, G.H - 14, { size: 7, color: '#cdb98c', align: 'center' });
    }
  }
  G.ViewScene = ViewScene;
})();
