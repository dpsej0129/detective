'use strict';
/* =========================================================================
 * 메뉴: 일시정지 메뉴, 저장/불러오기 슬롯, 설정, 조작법, 전체 지도
 * ========================================================================= */
(function () {
  const G = window.G;

  /* 공통 세로 목록 메뉴 */
  class ListMenu {
    constructor(title, opts, o) { this.title = title; this.opts = opts; this.sel = 0; this.o = o || {}; this.t = 0; }
    update(dt, isTop) {
      this.t += dt;
      if (!isTop) return;
      const I = G.input, n = this.opts.length;
      if (I.rep('up')) { do { this.sel = (this.sel + n - 1) % n; } while (this.opts[this.sel].disabled && n > 1 && this.opts.some((o) => !o.disabled)); G.audio.move(); }
      if (I.rep('down')) { do { this.sel = (this.sel + 1) % n; } while (this.opts[this.sel].disabled && n > 1 && this.opts.some((o) => !o.disabled)); G.audio.move(); }
      const cur = this.opts[this.sel];
      if (cur && cur.left && I.rep('left')) { cur.left(); G.audio.move(); }
      if (cur && cur.right && I.rep('right')) { cur.right(); G.audio.move(); }
      if (I.pressed('ok')) { I.consume('ok'); if (cur && !cur.disabled) { G.audio.ok(); cur.do && cur.do(this); } else G.audio.error(); }
      if (I.pressed('back')) { I.consume('back'); G.audio.back(); this.close(); }
    }
    close() { G.pop(this); if (this.o.onClose) this.o.onClose(); }
    draw(ctx) {
      G.uiTransform(ctx);
      if (!this.o.noDim) { ctx.fillStyle = 'rgba(8,6,4,0.55)'; ctx.fillRect(0, 0, G.W, G.H); }
      const w = this.o.w || 200, rowH = this.o.rowH || 16;
      const h = this.opts.length * rowH + 34 + (this.o.footer ? 12 : 0);
      const x = this.o.x !== undefined ? this.o.x : (G.W - w) / 2, y = this.o.y !== undefined ? this.o.y : (G.H - h) / 2;
      G.panel(ctx, x, y, w, h, 'dark');
      G.text(ctx, this.title, x + w / 2, y + 9, { size: 10, bold: true, color: '#e8c76a', align: 'center' });
      this.opts.forEach((o, i) => {
        const yy = y + 28 + i * rowH, sel = i === this.sel;
        if (sel) { ctx.fillStyle = 'rgba(232,199,106,0.14)'; ctx.fillRect(x + 6, yy - 2, w - 12, rowH - 1); G.cursor(ctx, x + 11, yy + 2); }
        const label = typeof o.t === 'function' ? o.t() : o.t;
        G.text(ctx, label, x + 22, yy, { size: 9, color: o.disabled ? '#7a705e' : sel ? '#f8e8b8' : '#f4ead0' });
        if (o.value) G.text(ctx, '◀ ' + o.value() + ' ▶', x + w - 12, yy, { size: 9, color: sel ? '#e8c76a' : '#cdb98c', align: 'right' });
        if (o.sub) G.text(ctx, typeof o.sub === 'function' ? o.sub() : o.sub, x + w - 12, yy + 1, { size: 7, color: '#a89c84', align: 'right' });
      });
      if (this.o.footer) G.text(ctx, this.o.footer, x + w / 2, y + h - 13, { size: 7, color: '#a89c84', align: 'center' });
    }
  }
  G.ListMenu = ListMenu;

  /* ---------------- 일시정지 메뉴 ---------------- */
  class MenuScene extends ListMenu {
    constructor() {
      super('수사 메뉴', [
        { t: '계속하기', do: (m) => m.close() },
        { t: '수사 수첩', sub: 'N', do: () => G.push(new G.NotebookScene({})) },
        { t: '추리 보드', sub: 'B', do: () => G.push(new G.BoardScene()) },
        { t: '인물 파일', sub: 'P', do: () => G.push(new G.PeopleScene()) },
        { t: '지도', sub: 'M', do: () => G.push(new G.MapScene()) },
        { t: '동료에게 힌트 듣기', sub: 'H', do: (m) => { m.close(); G.game.hint(); } },
        { t: '저장하기', do: () => G.push(new SlotScene('save')) },
        { t: '불러오기', do: () => G.push(new SlotScene('load')) },
        { t: '설정', do: () => G.push(new SettingsScene()) },
        { t: '조작법', do: () => G.push(new HelpScene()) },
        { t: '타이틀로', do: () => G.push(new ConfirmScene('저장하지 않은 진행은 사라집니다. 타이틀로 갈까요?', () => G.game.toTitle())) },
      ], { w: 190, footer: G.game.dateLabel() ? '플레이 ' + fmtTime(G.st ? G.st.playtime : 0) : '' });
    }
  }
  G.MenuScene = MenuScene;

  function fmtTime(s) { s = Math.floor(s || 0); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return (h ? h + '시간 ' : '') + m + '분'; }
  G.fmtTime = fmtTime;

  /* ---------------- 확인 창 ---------------- */
  class ConfirmScene extends ListMenu {
    constructor(q, yes) {
      super(q, [{ t: '예', do: (m) => { m.close(); yes(); } }, { t: '아니요', do: (m) => m.close() }], { w: 300 });
      this.sel = 1;
    }
  }
  G.ConfirmScene = ConfirmScene;

  /* ---------------- 저장 / 불러오기 ---------------- */
  class SlotScene extends ListMenu {
    constructor(mode, onDone) {
      const slots = mode === 'save' ? G.save.SLOTS.filter((s) => s !== 'auto') : G.save.SLOTS;
      const opts = slots.map((s) => {
        const info = G.save.info(s);
        return {
          slot: s,
          t: G.save.slotName(s),
          info,
          disabled: mode === 'load' && !info,
          do: (m) => {
            if (mode === 'save') {
              const go = () => { G.save.write(s); m.refresh(); };
              if (info) G.push(new ConfirmScene('이 칸에 덮어쓸까요?', go)); else go();
            } else {
              G.save.load(s);
            }
          },
        };
      });
      super(mode === 'save' ? '저장하기' : '불러오기', opts, { w: 300, rowH: 34, onClose: onDone, footer: G.save.available() ? 'localStorage에 저장됩니다' : '⚠ 이 브라우저에서는 저장소를 쓸 수 없습니다' });
      this.mode = mode;
      if (mode === 'load') { const f = this.opts.findIndex((o) => !o.disabled); this.sel = Math.max(0, f); }
    }
    refresh() { this.opts.forEach((o) => { o.info = G.save.info(o.slot); o.disabled = this.mode === 'load' && !o.info; }); }
    draw(ctx) {
      super.draw(ctx);
      const w = 300, rowH = 34, h = this.opts.length * rowH + 46;
      const x = (G.W - w) / 2, y = (G.H - h) / 2;
      this.opts.forEach((o, i) => {
        const yy = y + 28 + i * rowH + 12;
        const t = o.info ? o.info.label : '— 비어 있음 —';
        G.text(ctx, t, x + 22, yy, { size: 7.5, color: o.info ? '#cdb98c' : '#7a705e' });
        if (o.info) {
          let d = '';
          try { const dt = new Date(o.info.savedAt); d = (dt.getMonth() + 1) + '/' + dt.getDate() + ' ' + String(dt.getHours()).padStart(2, '0') + ':' + String(dt.getMinutes()).padStart(2, '0'); } catch (e) { d = ''; }
          G.text(ctx, d + ' · 플레이 ' + fmtTime(o.info.playtime) + ' · 수첩 ' + o.info.clues, x + 22, yy + 9, { size: 7, color: '#a89c84' });
        }
      });
    }
  }
  G.SlotScene = SlotScene;

  /* ---------------- 설정 ---------------- */
  const SPEED = ['느림', '보통', '빠름', '즉시'];
  class SettingsScene extends ListMenu {
    constructor() {
      const s = G.game.settings;
      const toggle = (k) => ({ left: () => { s[k] = !s[k]; G.game.saveSettings(); }, right: () => { s[k] = !s[k]; G.game.saveSettings(); }, value: () => (s[k] ? '켜기' : '끄기'), do: () => { s[k] = !s[k]; G.game.saveSettings(); } });
      super('설정', [
        { t: '글자 속도', value: () => SPEED[s.textSpeed], left: () => { s.textSpeed = (s.textSpeed + 3) % 4; G.game.saveSettings(); }, right: () => { s.textSpeed = (s.textSpeed + 1) % 4; G.game.saveSettings(); }, do: () => { s.textSpeed = (s.textSpeed + 1) % 4; G.game.saveSettings(); } },
        Object.assign({ t: '효과음' }, toggle('sound')),
        Object.assign({ t: '조사 지점 반짝임' }, toggle('sparkle')),
        Object.assign({ t: '필름 색감 효과' }, toggle('fx')),
        Object.assign({ t: '조작 안내 표시' }, toggle('keys')),
        { t: '닫기', do: (m) => m.close() },
      ], { w: 250, footer: '← → 로 바꾸기' });
    }
  }
  G.SettingsScene = SettingsScene;

  /* ---------------- 조작법 ---------------- */
  class HelpScene {
    constructor(onClose) { this.onClose = onClose; }
    update(dt, isTop) {
      if (!isTop) return;
      const I = G.input;
      if (I.pressed('ok') || I.pressed('back')) { I.consume('ok'); I.consume('back'); G.audio.back(); G.pop(this); if (this.onClose) this.onClose(); }
    }
    draw(ctx) {
      G.uiTransform(ctx);
      ctx.fillStyle = 'rgba(8,6,4,0.7)'; ctx.fillRect(0, 0, G.W, G.H);
      const x = 60, y = 24, w = G.W - 120, h = G.H - 48;
      G.panel(ctx, x, y, w, h, 'paper');
      G.text(ctx, '조작법', G.W / 2, y + 10, { size: 12, bold: true, color: '#2a221c', align: 'center' });
      const rows = [
        ['방향키 / WASD', '이동 (Shift를 누르고 있으면 달리기)'],
        ['Space / Enter / Z', '조사 · 대화 · 다음 대사 · 결정'],
        ['Esc / X', '취소 · 메뉴'],
        ['N (Tab)', '수사 수첩 — 물증·증언·추론·목표'],
        ['B', '추리 보드 — 카드 두 장을 연결해 추론 만들기'],
        ['P', '인물 파일 — 프로필·알리바이·관계도'],
        ['M', '지도 — 동네 전체와 목표 위치'],
        ['H', '동료에게 힌트 (누를수록 구체적, 3단계)'],
        ['← → / Q E', '수첩·보드에서 분류 바꾸기'],
        ['PgUp / PgDn', '긴 설명 스크롤'],
      ];
      rows.forEach((r, i) => {
        const yy = y + 34 + i * 16;
        G.text(ctx, r[0], x + 20, yy, { size: 9, bold: true, color: '#b8372e' });
        G.text(ctx, r[1], x + 130, yy, { size: 9, color: '#2a221c' });
      });
      G.text(ctx, '심문 중 "단서 제시"를 고르면 수첩이 열립니다. 거짓말과 어긋나는 단서를 내미세요.', G.W / 2, y + h - 30, { size: 8, color: '#6e5236', align: 'center' });
      G.text(ctx, 'Space / Esc 닫기', G.W / 2, y + h - 15, { size: 7, color: '#8a7350', align: 'center' });
    }
  }
  G.HelpScene = HelpScene;

  /* ---------------- 전체 지도 ---------------- */
  class MapScene {
    constructor() { this.t = 0; }
    update(dt, isTop) {
      this.t += dt;
      if (!isTop) return;
      const I = G.input;
      if (I.pressed('ok') || I.pressed('back') || I.pressed('map')) { I.consume('ok'); I.consume('back'); I.consume('map'); G.audio.back(); G.pop(this); }
    }
    draw(ctx) {
      G.uiTransform(ctx);
      ctx.fillStyle = 'rgba(8,6,4,0.8)'; ctx.fillRect(0, 0, G.W, G.H);
      const w = G.world;
      const town = G.getMap(w && w.map && w.map.interior ? 'town' : (w ? w.mapId : 'town'));
      if (!town) return;
      town.renderBase();
      const mini = town.renderMini();
      const sc = Math.min((G.W - 40) / town.w, (G.H - 62) / town.h);
      const mw = town.w * sc, mh = town.h * sc, mx = (G.W - mw) / 2, my = 26;
      G.text(ctx, town.name + ' 지도', G.W / 2, 8, { size: 11, bold: true, color: '#e8c76a', align: 'center' });
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#efe4c4'; ctx.fillRect(mx - 4, my - 4, mw + 8, mh + 8);
      ctx.drawImage(mini, mx, my, mw, mh);
      ctx.fillStyle = 'rgba(240,225,190,0.25)'; ctx.fillRect(mx, my, mw, mh);
      for (const b of town.buildings) {
        if (!b.name) continue;
        const cx = mx + (b.x + b.w / 2) * sc, cy = my + (b.y + b.h / 2) * sc;
        G.text(ctx, b.short || b.name, cx, cy - 4, { size: 7, bold: true, color: '#1e1814', align: 'center', outline: '#f4ead0', outlineW: 2 });
      }
      const blink = Math.floor(this.t * 2.5) % 2 === 0;
      const inTown = w && w.mapId === town.id;
      for (const o of G.game.activeObjectives()) {
        let pos = null;
        if (inTown) pos = w.markerPos(o.def.marker);
        else if (o.def.marker) { const tm = typeof o.def.marker === 'string' ? o.def.marker : o.def.marker.map; const d = town.doors.find((d) => d.to === tm || (G.data.maps[tm] && G.data.maps[tm].parent === d.to)); if (d) pos = [d.x + 0.5, d.y + 0.5]; }
        if (pos) { ctx.fillStyle = blink ? '#ff5a3a' : '#ffb08a'; ctx.beginPath(); ctx.arc(mx + pos[0] * sc, my + pos[1] * sc, 3.5, 0, Math.PI * 2); ctx.fill(); }
      }
      let pp = null;
      if (inTown) pp = [w.player.x + 0.5, w.player.y + 0.5];
      else if (w && w.map) { const d = town.doors.find((d) => d.to === w.mapId || (w.map.def.parent && d.to === w.map.def.parent)); if (d) pp = [d.x + 0.5, d.y + 1.5]; }
      if (pp) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(mx + pp[0] * sc, my + pp[1] * sc, 3, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#2f56a0'; ctx.beginPath(); ctx.arc(mx + pp[0] * sc, my + pp[1] * sc, 1.5, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = 'rgba(8,6,4,0.9)'; ctx.fillRect(0, G.H - 24, G.W, 24);
      const lx = G.W / 2 - 60, ly = G.H - 15;
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(lx, ly, 3, 0, Math.PI * 2); ctx.fill();
      G.text(ctx, '현재 위치', lx + 7, ly - 5, { size: 8, color: '#f4ead0' });
      ctx.fillStyle = '#ff5a3a'; ctx.beginPath(); ctx.arc(lx + 70, ly, 3.5, 0, Math.PI * 2); ctx.fill();
      G.text(ctx, '목표', lx + 77, ly - 5, { size: 8, color: '#f4ead0' });
    }
  }
  G.MapScene = MapScene;
})();
