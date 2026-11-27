'use strict';
/* =========================================================================
 * 추리 보드: 단서·증언·추론 카드 두 장을 골라 빨간 실로 연결한다.
 * 맞는 조합이면 새 추론 카드가 생기고, 추론이 다음 장소·대화를 연다.
 * ========================================================================= */
(function () {
  const G = window.G;
  const FILTERS = [
    { name: '전체', test: () => true },
    { name: '물증', test: (d) => d.kind === '물증' },
    { name: '증언', test: (d) => d.kind === '증언' },
    { name: '추론', test: (d) => d.kind === '추론' },
  ];
  const FAIL = [
    ['cr', '이 두 개는 연결되지 않아요. 다른 조합을 찾아보죠.'],
    ['tp', '음… 반장님, 실만 엉켰는데요?'],
    ['bg', '억지로 엮으면 사람 잡는다. 다시 보자고.'],
    ['cr', '메모했습니다. "반장님, 실 낭비."'],
    ['tp', '저는 이 둘이 사귀는 사이라고 봅니다! …아니에요?'],
    ['bg', '그 둘은 서로 모르는 사이 같은데.'],
  ];

  class BoardScene {
    constructor(onClose) {
      this.onClose = onClose;
      this.f = 0; this.sel = 0; this.scroll = 0; this.t = 0;
      this.a = null; this.b = null;
      this.msg = null; this.result = null; this.resultT = 0;
      if (!G.st.flags.tut_board) {
        G.st.flags.tut_board = true;
        this.msg = { who: 'cr', text: '추리 보드예요. 카드 하나를 고르고(Space), 관련 있어 보이는 다른 카드를 고르면 실로 연결해요. 맞는 조합이면 새 추론이 생겨요.' };
      }
    }
    items() { return G.ownedItems(FILTERS[this.f].test).reverse(); }
    chapterCount() {
      const n = G.st.chapter;
      const all = Object.values(G.data.deds).filter((d) => d.ch === n);
      return [all.filter((d) => G.st.deds[d.id]).length, all.length];
    }
    update(dt, isTop) {
      this.t += dt; this.resultT += dt;
      if (!isTop) return;
      const I = G.input, items = this.items();
      if (I.rep('left') || I.pressed('tabL')) { this.f = (this.f + 3) % 4; this.sel = 0; this.scroll = 0; G.audio.page(); }
      if (I.rep('right') || I.pressed('tabR')) { this.f = (this.f + 1) % 4; this.sel = 0; this.scroll = 0; G.audio.page(); }
      if (items.length) {
        if (I.rep('up')) { this.sel = (this.sel + items.length - 1) % items.length; G.audio.move(); }
        if (I.rep('down')) { this.sel = (this.sel + 1) % items.length; G.audio.move(); }
      }
      this.sel = Math.min(this.sel, Math.max(0, items.length - 1));
      const rows = 14;
      if (this.sel < this.scroll) this.scroll = this.sel;
      if (this.sel >= this.scroll + rows) this.scroll = this.sel - rows + 1;
      if (I.pressed('ok') && items[this.sel]) {
        I.consume('ok');
        const id = items[this.sel].id;
        if (!this.a || (this.a && this.b)) { this.a = id; this.b = null; this.result = null; this.msg = null; G.audio.ok(); }
        else if (id === this.a) { this.a = null; G.audio.back(); }
        else { this.b = id; this.evaluate(); }
      }
      if (I.pressed('back') || I.pressed('board')) {
        const viaBoard = I.pressed('board');
        I.consume('back'); I.consume('board');
        if (this.a && !viaBoard) { this.a = this.b = null; this.result = null; G.audio.back(); }   // 먼저 선택 해제
        else { G.audio.back(); G.pop(this); if (this.onClose) this.onClose(); }
      }
    }
    evaluate() {
      const d = G.game.findDed(this.a, this.b);
      this.resultT = 0;
      if (d) {
        if (G.st.deds[d.id]) { this.result = { kind: 'old', d }; this.msg = { who: 'cr', text: '이미 세운 추론이에요. 수첩의 추론 탭에서 볼 수 있어요.' }; G.audio.move(); return; }
        G.game.makeDed(d.id);
        this.result = { kind: 'new', d };
        const line = d.line || ['cr', '연결됐어요! 새 추론이에요.'];
        this.msg = { who: line[0], text: line[1] };
        return;
      }
      // 가능성은 있는데 아직 조건 부족
      const near = Object.values(G.data.deds).find((x) => ((x.a === this.a && x.b === this.b) || (x.a === this.b && x.b === this.a)));
      G.audio.error();
      const key = [this.a, this.b].sort().join('+');
      G.st.tried[key] = (G.st.tried[key] || 0) + 1;
      this.result = { kind: 'fail' };
      if (near) { this.msg = { who: 'bg', text: '뭔가 걸리긴 하는데… 아직 확인할 게 남은 것 같아.' }; return; }
      const f = G.u.pick(FAIL);
      this.msg = { who: f[0], text: f[1] };
    }

    draw(ctx) {
      G.uiTransform(ctx);
      // 코르크 보드
      if (!this.cork) this.cork = makeCork();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.cork, 0, 0, G.W, G.H);
      ctx.strokeStyle = '#4a3322'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, G.W - 6, G.H - 6);
      ctx.strokeStyle = '#6e4e30'; ctx.lineWidth = 2; ctx.strokeRect(6, 6, G.W - 12, G.H - 12);
      G.text(ctx, '추리 보드', 14, 11, { size: 12, bold: true, color: '#f4ead0', shadow: true });
      const [made, total] = this.chapterCount();
      G.text(ctx, (G.game.chapter().no || '') + ' 추론 ' + made + ' / ' + total, 84, 14, { size: 8, color: '#f4e2b8', shadow: true });

      // 목록 (종이)
      const lx = 12, ly = 30, lw = 186, lh = 226;
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(lx + 3, ly + 3, lw, lh);
      ctx.fillStyle = '#f1e6c8'; ctx.fillRect(lx, ly, lw, lh);
      let fx = lx + 6;
      FILTERS.forEach((f, i) => {
        ctx.font = G.font(8, true); const w = ctx.measureText(f.name).width + 10;
        ctx.fillStyle = i === this.f ? '#b8372e' : 'rgba(90,70,50,0.2)'; ctx.fillRect(fx, ly + 4, w, 12);
        G.text(ctx, f.name, fx + 5, ly + 6, { size: 8, bold: true, color: i === this.f ? '#fff4e0' : '#5a4632' });
        fx += w + 3;
      });
      const items = this.items();
      if (!items.length) G.text(ctx, '아직 카드가 없다.', lx + 10, ly + 30, { size: 8, color: '#8a7350' });
      for (let i = 0; i < 14 && i + this.scroll < items.length; i++) {
        const it = items[i + this.scroll], y = ly + 22 + i * 14.4;
        const sel = i + this.scroll === this.sel;
        if (sel) { ctx.fillStyle = 'rgba(232,180,80,0.4)'; ctx.fillRect(lx + 3, y - 2, lw - 6, 13); }
        ctx.drawImage(G.art.iconFor(it.d), lx + 6, y - 1, 11, 11);
        const pinned = it.id === this.a || it.id === this.b;
        const name = it.d.name;
        G.text(ctx, name.length > 18 ? name.slice(0, 17) + '…' : name, lx + 20, y, { size: 8, bold: sel || pinned, color: pinned ? '#b8372e' : '#2a221c' });
        if (pinned) { ctx.fillStyle = '#c8372e'; ctx.beginPath(); ctx.arc(lx + lw - 10, y + 4, 3, 0, Math.PI * 2); ctx.fill(); }
      }

      // 카드 두 장
      const cA = { x: 214, y: 34, w: 118, h: 92 }, cB = { x: 346, y: 34, w: 118, h: 92 };
      const hov = items[this.sel] && items[this.sel].id;
      const showA = this.a || hov, showB = this.a ? (this.b || (hov !== this.a ? hov : null)) : null;
      this.drawCard(ctx, cA, showA, !this.a, -0.03);
      this.drawCard(ctx, cB, showB, !this.b, 0.03);
      // 실
      if (this.a && (this.b || showB)) {
        const ok = this.result && (this.result.kind === 'new' || this.result.kind === 'old');
        const fail = this.result && this.result.kind === 'fail';
        ctx.save();
        ctx.strokeStyle = ok ? '#f0d050' : fail ? 'rgba(200,55,46,0.45)' : this.b ? '#c8372e' : 'rgba(200,55,46,0.4)';
        ctx.lineWidth = ok ? 2 : 1.5;
        if (!this.b) ctx.setLineDash([3, 3]);
        if (fail) ctx.setLineDash([2, 4]);
        const sag = fail ? 26 + Math.sin(this.resultT * 8) * 3 : 18;
        ctx.beginPath(); ctx.moveTo(cA.x + cA.w / 2, cA.y + 5); ctx.quadraticCurveTo((cA.x + cB.x + cB.w) / 2, cA.y + sag, cB.x + cB.w / 2, cB.y + 5); ctx.stroke();
        ctx.restore();
      }
      [cA, cB].forEach((c, i) => { if (i === 0 ? showA : showB) { ctx.fillStyle = '#c8372e'; ctx.beginPath(); ctx.arc(c.x + c.w / 2, c.y + 5, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#f08a7a'; ctx.fillRect(c.x + c.w / 2 - 1.5, c.y + 3, 1.5, 1.5); } });

      // 결과 패널
      const rx = 212, ry = 138, rw = 254, rh = 104;
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(rx + 3, ry + 3, rw, rh);
      ctx.fillStyle = '#f4ecd4'; ctx.fillRect(rx, ry, rw, rh);
      let yy = ry + 7;
      if (this.result && this.result.kind === 'new') {
        const d = this.result.d;
        const glow = Math.min(1, this.resultT * 2);
        ctx.fillStyle = `rgba(240,208,80,${0.35 * glow})`; ctx.fillRect(rx, ry, rw, 18);
        G.text(ctx, '★ 새 추론', rx + 8, yy, { size: 8, bold: true, color: '#b8862a' });
        G.text(ctx, d.name, rx + 58, yy, { size: 9, bold: true, color: '#2a221c' }); yy += 15;
        G.wrap(ctx, d.desc, rw - 16, 8).slice(0, 5).forEach((l) => { G.text(ctx, l, rx + 8, yy, { size: 8, color: '#2a221c' }); yy += 11; });
      } else if (!this.a) {
        G.text(ctx, '첫 번째 카드를 고르세요 (Space)', rx + 8, yy, { size: 8.5, bold: true, color: '#6e5236' }); yy += 14;
      } else if (!this.b) {
        G.text(ctx, '연결할 두 번째 카드를 고르세요', rx + 8, yy, { size: 8.5, bold: true, color: '#6e5236' }); yy += 14;
      }
      if (this.msg) {
        const my = ry + rh - 40;
        ctx.drawImage(G.art.portrait(this.msg.who, this.result && this.result.kind === 'new' ? 'smile' : 'n'), rx + 6, my + 2, 32, 32);
        const lines = G.wrap(ctx, this.msg.text, rw - 50, 8);
        lines.slice(0, 3).forEach((l, i) => G.text(ctx, l, rx + 42, my + 4 + i * 11, { size: 8, color: '#3a2a1a' }));
      }
      G.text(ctx, '↑↓ 카드 · ←→ 분류 · Space 고정/연결 · Esc 해제/닫기', 340, G.H - 18, { size: 7, color: '#f4e2b8', align: 'center', shadow: true });
    }
    drawCard(ctx, c, id, ghost, rot) {
      ctx.save();
      ctx.translate(c.x + c.w / 2, c.y + c.h / 2); ctx.rotate(rot); ctx.translate(-c.w / 2, -c.h / 2);
      if (!id) {
        ctx.strokeStyle = 'rgba(255,240,210,0.35)'; ctx.setLineDash([4, 3]); ctx.strokeRect(0.5, 0.5, c.w - 1, c.h - 1);
        G.text(ctx, '빈 자리', c.w / 2, c.h / 2 - 4, { size: 8, color: 'rgba(255,240,210,0.6)', align: 'center' });
        ctx.restore(); return;
      }
      const d = G.game.item(id);
      ctx.globalAlpha = ghost ? 0.7 : 1;
      G.panel(ctx, 0, 0, c.w, c.h, 'card');
      ctx.fillStyle = d.kind === '추론' ? '#e8c76a' : d.kind === '증언' ? '#7fa9c8' : '#c88a6a'; ctx.fillRect(0, 0, c.w, 3);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(G.art.iconFor(d), 6, 10, 24, 24);
      G.text(ctx, d.kind, 34, 11, { size: 7, color: '#8a7350', bold: true });
      const nl = G.wrap(ctx, d.name, c.w - 38, 8.5, true);
      nl.slice(0, 2).forEach((l, i) => G.text(ctx, l, 34, 20 + i * 10, { size: 8.5, bold: true, color: '#2a221c' }));
      const texts = G.game.clueTexts(id);
      const desc = texts[texts.length - 1] || '';
      G.wrap(ctx, desc, c.w - 12, 7).slice(0, 4).forEach((l, i) => G.text(ctx, l, 6, 44 + i * 9.5, { size: 7, color: '#4a3a2a' }));
      ctx.restore();
    }
  }

  function makeCork() {
    const c = G.art.mk(G.W, G.H), P = G.art.pen(c), R = G.u.rng(77);
    P.r(0, 0, G.W, G.H, '#9a7148');
    P.speck(R, 9000, ['#8a6340', '#a77d52', '#7d5838', '#b08a5c'], 0, 0, G.W, G.H);
    // 압정 자국과 낡은 메모
    for (let i = 0; i < 40; i++) P.p(Math.floor(R() * G.W), Math.floor(R() * G.H), '#5a3f26');
    return c;
  }

  G.BoardScene = BoardScene;
})();
