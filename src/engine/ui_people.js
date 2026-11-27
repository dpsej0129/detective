'use strict';
/* =========================================================================
 * 인물 파일: 만난 사람의 프로필, 알리바이, 알아낸 것, 관계 — 단서에 따라 자동으로 채워진다.
 * 관계도 탭: 알게 된 관계선만 그려진다.
 *  char.file = { summary, notes:[{if, t}], alibi:[{label, if, t}], rel:[{to, t, if}] }
 * ========================================================================= */
(function () {
  const G = window.G;

  function known(id) { const c = G.data.chars[id]; return c && (c.team || G.st.met[id]); }
  function list() {
    const team = Object.values(G.data.chars).filter((c) => c.team && c.id !== 'dy');
    const met = Object.values(G.data.chars).filter((c) => !c.team && G.st.met[c.id]);
    met.sort((a, b) => (a.order || 99) - (b.order || 99));
    return met.concat(team);
  }
  G.relations = function () {
    const out = [];
    for (const c of Object.values(G.data.chars)) {
      if (!c.file || !c.file.rel) continue;
      for (const r of c.file.rel) if (known(c.id) && known(r.to) && G.cond(r.if)) out.push({ a: c.id, b: r.to, t: r.t, dash: r.dash });
    }
    return out;
  };

  class PeopleScene {
    constructor(onClose) { this.onClose = onClose; this.sel = 0; this.tab = 0; this.scroll = 0; this.dScroll = 0; this.t = 0; }
    update(dt, isTop) {
      this.t += dt;
      if (!isTop) return;
      const I = G.input, L = list();
      if (I.pressed('left') || I.pressed('right') || I.pressed('tabL') || I.pressed('tabR')) { this.tab = 1 - this.tab; G.audio.page(); }
      if (L.length && this.tab === 0) {
        if (I.rep('up')) { this.sel = (this.sel + L.length - 1) % L.length; this.dScroll = 0; G.audio.move(); }
        if (I.rep('down')) { this.sel = (this.sel + 1) % L.length; this.dScroll = 0; G.audio.move(); }
        if (I.rep('pgdn')) this.dScroll += 30;
        if (I.rep('pgup')) this.dScroll = Math.max(0, this.dScroll - 30);
      }
      if (this.sel < this.scroll) this.scroll = this.sel;
      if (this.sel >= this.scroll + 9) this.scroll = this.sel - 8;
      if (I.pressed('back') || I.pressed('people')) { I.consume('back'); I.consume('people'); G.audio.back(); G.pop(this); if (this.onClose) this.onClose(); }
    }
    draw(ctx) {
      G.uiTransform(ctx);
      ctx.fillStyle = 'rgba(8,6,4,0.65)'; ctx.fillRect(0, 0, G.W, G.H);
      // 서류철
      const X = 12, Y = 10, W = G.W - 24, H = G.H - 20;
      ctx.fillStyle = '#c9a874'; ctx.fillRect(X, Y, W, H);
      ctx.fillStyle = '#b8955f'; ctx.fillRect(X, Y, W, 20);
      ctx.fillStyle = '#efe4c4'; ctx.fillRect(X + 6, Y + 24, W - 12, H - 30);
      ['인물 파일', '관계도'].forEach((n, i) => {
        const tx = X + 8 + i * 70;
        ctx.fillStyle = i === this.tab ? '#efe4c4' : '#a88a58'; ctx.fillRect(tx, Y + 6, 64, 18);
        G.text(ctx, n, tx + 32, Y + 10, { size: 9, bold: true, color: i === this.tab ? '#2a221c' : '#5a4632', align: 'center' });
      });
      G.text(ctx, '← → 탭 전환 · ↑↓ 인물 · Esc 닫기', X + W - 8, Y + 6, { size: 7, color: '#4a3a2a', align: 'right' });
      if (this.tab === 1) { this.drawGraph(ctx, X + 6, Y + 24, W - 12, H - 30); return; }

      const L = list();
      // 목록
      const lx = X + 12, ly = Y + 30;
      for (let i = 0; i < 9 && i + this.scroll < L.length; i++) {
        const c = L[i + this.scroll], y = ly + i * 24, sel = i + this.scroll === this.sel;
        if (sel) { ctx.fillStyle = 'rgba(232,180,80,0.4)'; ctx.fillRect(lx - 4, y - 2, 140, 23); }
        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = '#2a221c'; ctx.fillRect(lx, y, 20, 20);
        ctx.drawImage(G.art.portrait(c.id), lx, y, 20, 20);
        G.text(ctx, c.name, lx + 26, y + 2, { size: 8.5, bold: true, color: '#2a221c' });
        G.text(ctx, c.team ? '수사반' : (c.role || ''), lx + 26, y + 12, { size: 7, color: c.victim ? '#a83a2a' : '#6e5236' });
      }
      if (!L.length) G.text(ctx, '아직 만난 사람이 없다.', lx, ly + 6, { size: 8, color: '#8a7350' });
      const c = L[this.sel];
      if (c) this.drawProfile(ctx, c, X + 162, Y + 30, W - 178, H - 42);
    }
    drawProfile(ctx, c, x, y, w, h) {
      ctx.save(); ctx.beginPath(); ctx.rect(x - 4, y - 2, w + 8, h + 4); ctx.clip();
      let yy = y - this.dScroll;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#2a221c'; ctx.fillRect(x, yy, 58, 58);
      ctx.drawImage(G.art.portrait(c.id), x + 1, yy + 1, 56, 56);
      if (c.victim && G.cond(c.victimIf)) { ctx.strokeStyle = '#a83a2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + 58, yy + 58); ctx.stroke(); }
      G.text(ctx, c.name, x + 66, yy + 2, { size: 13, bold: true, color: '#2a221c' });
      G.text(ctx, (c.age ? c.age + '세 · ' : '') + (c.job || ''), x + 66, yy + 20, { size: 8.5, color: '#4a3a2a' });
      const f = c.file || {};
      if (f.summary) G.wrap(ctx, f.summary, w - 70, 8).slice(0, 3).forEach((l, i) => G.text(ctx, l, x + 66, yy + 33 + i * 10, { size: 8, color: '#6e5236' }));
      yy += 66;
      const section = (title, rows) => {
        if (!rows.length) return;
        ctx.fillStyle = '#b8372e'; ctx.fillRect(x, yy + 2, 3, 8);
        G.text(ctx, title, x + 7, yy, { size: 9, bold: true, color: '#2a221c' }); yy += 13;
        rows.forEach((r) => {
          const lines = G.wrap(ctx, r, w - 10, 8);
          lines.forEach((l, i) => { G.text(ctx, (i === 0 ? '· ' : '  ') + l, x + 4, yy, { size: 8, color: '#2a221c' }); yy += 11; });
          yy += 1;
        });
        yy += 4;
      };
      section('알리바이', (f.alibi || []).filter((a) => G.cond(a.if)).map((a) => a.label + ' — ' + a.t));
      section('알아낸 것', (f.notes || []).filter((n) => G.cond(n.if)).map((n) => n.t));
      section('관계', G.relations().filter((r) => r.a === c.id || r.b === c.id).map((r) => {
        const other = G.data.chars[r.a === c.id ? r.b : r.a];
        return (other ? other.name : '?') + ' — ' + r.t;
      }));
      ctx.restore();
    }
    drawGraph(ctx, x, y, w, h) {
      const people = Object.values(G.data.chars).filter((c) => !c.team && known(c.id));
      if (!people.length) { G.text(ctx, '아직 만난 사람이 없다.', x + 20, y + 20, { size: 9, color: '#8a7350' }); return; }
      const cx = x + w / 2, cy = y + h / 2 + 4, rx = w / 2 - 44, ry = h / 2 - 28;
      const pos = {};
      people.forEach((c, i) => { const a = -Math.PI / 2 + (i / people.length) * Math.PI * 2; pos[c.id] = [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
      const rels = G.relations();
      ctx.lineWidth = 1;
      rels.forEach((r) => {
        const p1 = pos[r.a], p2 = pos[r.b]; if (!p1 || !p2) return;
        ctx.strokeStyle = r.dash ? 'rgba(120,90,60,0.6)' : 'rgba(184,55,46,0.75)';
        ctx.setLineDash(r.dash ? [3, 3] : []);
        ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
        const mx = (p1[0] + p2[0]) / 2, my = (p1[1] + p2[1]) / 2;
        ctx.font = G.font(6.5); const tw = ctx.measureText(r.t).width;
        ctx.fillStyle = 'rgba(239,228,196,0.9)'; ctx.fillRect(mx - tw / 2 - 2, my - 5, tw + 4, 9);
        G.text(ctx, r.t, mx, my - 4, { size: 6.5, color: '#5a3a2a', align: 'center' });
      });
      ctx.setLineDash([]);
      people.forEach((c) => {
        const [px, py] = pos[c.id];
        ctx.fillStyle = c.victim ? '#5a2a22' : '#2a221c'; ctx.fillRect(px - 13, py - 13, 26, 26);
        ctx.imageSmoothingEnabled = false; ctx.drawImage(G.art.portrait(c.id), px - 12, py - 12, 24, 24);
        G.text(ctx, c.name, px, py + 14, { size: 7, bold: true, color: '#2a221c', align: 'center' });
      });
      if (!rels.length) G.text(ctx, '관계는 단서를 모을수록 드러난다.', cx, y + h - 14, { size: 8, color: '#8a7350', align: 'center' });
    }
  }
  G.PeopleScene = PeopleScene;
})();
