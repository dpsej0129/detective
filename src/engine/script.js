'use strict';
/* =========================================================================
 * 스크립트 실행기 + 대화창
 * 대사 데이터는 '단계(step)' 배열이다.
 *   ['cr', '대사']             — 말하기 (cr:smile 처럼 표정 지정 가능)
 *   '지문'                     — 나레이션
 *   { menu:[{t, if, once, do, end}], exit:'그만두기', id }   — 반복 선택지 (심문 메뉴)
 *   { choice:[{t, if, do}] }   — 한 번 고르는 선택지
 *   { present:{ 'C1-02':[...], 'C1-07|R1-4':[...] }, wrong:[...], prompt }  — 단서 제시
 *   { if, then, else }  { give:'C1-01', stage }  { ded:'R1-3' }  { set:'flag' } { unset }
 *   { obj:'id' } { objDone:'id' } { run:'dlgId' } { fn:(G, sc)=>{} }
 *   { advance:true } { wait:0.5 } { fade:'out'|'in' } { title, sub } { sfx } { warp:{map, spawn} }
 *   { quiz:n } { view:'id', caption } { move:'id', path:'UULL' } { face:'id', dir } { tip } { toast }
 *   { save:'auto' } { chapter:n } { open:'note'|'board'|'people' } { pager:'1103 2200' } { end:true }
 * ========================================================================= */
(function () {
  const G = window.G;
  const SPEEDS = [22, 40, 75, 9999];

  function speakerInfo(raw) {
    let id = raw, expr = 'n';
    if (raw.includes(':')) [id, expr] = raw.split(':');
    if (id === 'me') id = 'dy';
    const ch = G.data.chars[id];
    if (id === 'narr') return { id, narr: true };
    if (id === '?' || id === 'unknown') return { id: '?', name: '???', color: '#9a8f80', expr };
    if (!ch) return { id, name: id, color: '#cdb98c', expr };
    return { id, name: ch.name, color: ch.color || '#cdb98c', expr, voice: ch.voice || 1, ch };
  }

  class ScriptScene {
    constructor(steps, ctx, onEnd) {
      this.stack = [{ steps, i: 0 }];
      this.ctx = ctx || {};
      this.onEnd = onEnd;
      this.wait = null;
      this.box = null;
      this.menu = null;
      this.timer = 0;
      this.t = 0;
      this.ended = false;
      this.blipN = 0;
    }

    /* ---------- 흐름 ---------- */
    push(steps) { if (steps && steps.length) this.stack.push({ steps, i: 0 }); }
    resume() { this.wait = null; }
    finish() {
      if (this.ended) return;
      this.ended = true;
      G.pop(this);
      if (G.world) { G.world.refreshNPCs(); }
      G.game.checkObjectives();
      if (this.onEnd) this.onEnd();
      G.emit('scriptEnd');
    }
    nextStep() {
      while (this.stack.length) {
        const f = this.stack[this.stack.length - 1];
        if (f.i < f.steps.length) return f.steps[f.i++];
        this.stack.pop();
      }
      return null;
    }

    update(dt, isTop) {
      this.t += dt;
      if (this.box) this._typeUpdate(dt);
      if (!isTop || this.ended) return;
      if (this.wait) { this._handleWait(dt); return; }
      let guard = 0;
      while (!this.wait && !this.ended && guard++ < 300) {
        const s = this.nextStep();
        if (s === null) { this.finish(); return; }
        this.exec(s);
      }
    }

    _handleWait(dt) {
      const I = G.input;
      const w = this.wait;
      if (w === 'say') {
        if (I.pressed('ok')) {
          I.consume('ok');
          if (this.box.shown < this.box.text.length) this.box.shown = this.box.text.length;
          else { G.audio.page(); this.resume(); }
        }
      } else if (w === 'menu') {
        const m = this.menu;
        if (I.rep('up')) { m.sel = (m.sel + m.opts.length - 1) % m.opts.length; G.audio.move(); }
        if (I.rep('down')) { m.sel = (m.sel + 1) % m.opts.length; G.audio.move(); }
        if (I.pressed('ok')) {
          I.consume('ok'); G.audio.ok();
          const o = m.opts[m.sel];
          this.menu = null; this.resume();
          if (o._exit) return;
          if (m.id && o.once !== false && o.t) G.st.menuSeen[m.id + '::' + o.t] = true;
          const steps = (o.do || []).slice();
          if (m.loop && !o.end) steps.push({ __menu: m.src });
          this.push(steps);
        } else if (I.pressed('back') && m.loop && m.exitIdx >= 0) {
          I.consume('back'); G.audio.back(); this.menu = null; this.resume();
        }
      } else if (w === 'time') {
        this.timer -= dt;
        if (this.timer <= 0 || (this.skippable && I.pressed('ok'))) { I.consume('ok'); this.resume(); }
      } else if (w === 'fade') {
        if (!G.fx.fading()) this.resume();
      } else if (w === 'card') {
        if (!G.fx.card) this.resume();
      } else if (w === 'move') {
        if (!this.moving || this.moving.every((a) => !a.moving && !(a.path && a.path.length))) { this.moving = null; this.resume(); }
      } else if (w === 'pager') {
        if (I.pressed('ok')) { I.consume('ok'); this.pager = null; this.resume(); }
      }
      // 'scene' 은 콜백으로 재개
    }

    /* ---------- 단계 실행 ---------- */
    exec(s) {
      const g = G.game;
      if (typeof s === 'string') return this.say('narr', s);
      if (Array.isArray(s)) return this.say(s[0], s[1], s[2]);
      if (typeof s === 'function') { const r = s(G, this); if (Array.isArray(r)) this.push(r); return; }
      if (s.__menu) return this.showMenu(s.__menu, true);
      if ('if' in s && ('then' in s || 'else' in s)) { this.push(G.cond(s.if) ? s.then : s.else); return; }
      if (s.menu) return this.showMenu(s, true);
      if (s.choice) return this.showMenu(s, false);
      if (s.present) return this.present(s);
      if (s.give) { (Array.isArray(s.give) ? s.give : [s.give]).forEach((id) => g.give(id, s.stage, s.quiet)); return; }
      if (s.ded) { g.makeDed(s.ded, s.quiet); return; }
      if (s.set) { if (typeof s.set === 'string') g.flag(s.set, true); else for (const k in s.set) g.flag(k, s.set[k]); return; }
      if (s.unset) { (Array.isArray(s.unset) ? s.unset : [s.unset]).forEach((k) => g.flag(k, false)); return; }
      if (s.obj) { g.activate(s.obj, s.quiet); return; }
      if (s.objDone) { (Array.isArray(s.objDone) ? s.objDone : [s.objDone]).forEach((id) => { if (G.st.obj.active.includes(id) || !G.st.obj.done[id]) g.completeObj(id, s.quiet); }); return; }
      if (s.meet) { g.meet(s.meet); return; }
      if (s.run) { const d = G.data.dlg[s.run]; if (d) this.push(typeof d === 'function' ? d(G) : d); else console.warn('대사 없음', s.run); return; }
      if (s.fn) { const r = s.fn(G, this); if (r === 'wait') this.wait = 'scene'; else if (Array.isArray(r)) this.push(r); return; }
      if (s.advance) { this.wait = 'scene'; this.box = null; g.advancePhase(() => this.resume()); return; }
      if (s.wait !== undefined) { this.wait = 'time'; this.timer = s.wait; this.skippable = !!s.skip; return; }
      if (s.fade) { this.box = null; G.fx.fadeTo(s.fade === 'out' ? 1 : 0, s.t || 0.4); this.wait = 'fade'; return; }
      if (s.title) { this.box = null; G.fx.showCard(s.title, s.sub, s.t || 2.2); this.wait = 'card'; return; }
      if (s.sfx) { if (G.audio[s.sfx]) G.audio[s.sfx](); return; }
      if (s.toast) { G.fx.toast(s.toast, s.icon || 'notebook', s.color); return; }
      if (s.tip) { G.fx.showTip(s.tip, s.t || 7); return; }
      if (s.shake) { G.fx.shake(s.shake); return; }
      if (s.flash) { G.fx.flash(s.flash); return; }
      if (s.warp) {
        const w = s.warp; this.box = null;
        if (s.fade === false) { G.world.setMap(w.map, w.spawn || [w.x, w.y], w.dir); return; }
        this.wait = 'scene';
        G.fx.fadeTo(1, 0.3, () => { G.world.setMap(w.map, w.spawn || [w.x, w.y], w.dir); G.fx.fadeTo(0, 0.4, () => this.resume()); });
        return;
      }
      if (s.quiz !== undefined) { this.box = null; this.wait = 'scene'; G.push(new G.QuizScene(s.quiz, () => this.resume())); return; }
      if (s.view) { this.wait = 'scene'; G.push(new G.ViewScene(s.view, s.caption, () => this.resume())); return; }
      if (s.open) {
        this.wait = 'scene';
        const done = () => this.resume();
        const sc = s.open === 'board' ? new G.BoardScene(done) : s.open === 'people' ? new G.PeopleScene(done) : new G.NotebookScene({ onClose: done, tab: s.tab });
        G.push(sc); return;
      }
      if (s.move) {
        const who = Array.isArray(s.move) ? s.move : [s.move];
        const actors = who.map((id) => G.world && G.world.actorById(id)).filter(Boolean);
        actors.forEach((a, i) => a.walkPath(Array.isArray(s.path) ? s.path[i] : s.path, s.speed));
        if (s.wait !== false) { this.moving = actors; this.wait = 'move'; }
        return;
      }
      if (s.face) {
        const a = G.world && G.world.actorById(s.face);
        if (a) a.dir = s.dir === 'player' ? G.world.dirTo(a, G.world.player) : s.dir;
        return;
      }
      if (s.team) { if (G.world) G.world.teamVisible = s.team !== 'hide'; if (s.team === 'gather' && G.world) G.world.gatherTeam(); return; }
      if (s.save) { G.save.write(s.save, true); return; }
      if (s.chapter) { this.finish(); G.game.startChapter(s.chapter); return; }
      if (s.pager) { G.audio.pager(); this.pager = { text: s.pager, who: s.who, t: 0 }; this.wait = 'pager'; return; }
      if (s.end) { this.stack = []; return; }
      if (s.npcRefresh) { if (G.world) G.world.refreshNPCs(); return; }
      if (s.mover) { if (G.world) G.world.addMover(s.mover); return; }
      console.warn('알 수 없는 단계', s);
    }

    /* ---------- 말하기 ---------- */
    say(who, text, opts) {
      const info = speakerInfo(who);
      if (info.ch && !info.ch.team && info.id !== 'dy') G.game.meet(info.id);
      // {변수} 치환
      text = String(text).replace(/\{(\w+)\}/g, (_, k) => (G.st.flags[k] !== undefined ? G.st.flags[k] : ''));
      this.box = { info, text, shown: 0, acc: 0, opts: opts || {}, lines: null };
      if (G.game.settings.textSpeed === 3) this.box.shown = text.length;
      this.wait = 'say';
    }
    _typeUpdate(dt) {
      const b = this.box;
      if (b.shown >= b.text.length) return;
      const sp = SPEEDS[G.game.settings.textSpeed] || 40;
      b.acc += dt * sp;
      while (b.acc >= 1 && b.shown < b.text.length) {
        b.acc -= 1;
        const ch = b.text[b.shown++];
        if (',.?!…'.includes(ch)) b.acc -= 4;
        if (ch !== ' ' && ++this.blipN % 2 === 0 && !b.info.narr) G.audio.blip(b.info.voice || 1);
      }
    }

    /* ---------- 선택지 ---------- */
    showMenu(src, loop) {
      const list = src.menu || src.choice;
      const id = src.id;
      const opts = list.filter((o) => G.cond(o.if) && !(o.once && id && G.st.menuSeen[id + '::' + o.t]));
      let exitIdx = -1;
      if (src.exit) { opts.push({ t: src.exit, _exit: true }); exitIdx = opts.length - 1; }
      if (!opts.length) return;
      this.menu = { src, opts, sel: 0, loop: loop && !!src.menu, id, exitIdx, prompt: src.prompt };
      if (src.prompt) { this.say(src.prompt[0], src.prompt[1]); this.box.shown = this.box.text.length; }
      this.wait = 'menu';
    }

    /* ---------- 단서 제시 ---------- */
    present(s) {
      this.wait = 'scene';
      const map = s.present;
      G.push(new G.NotebookScene({
        pick: true,
        prompt: s.prompt || '무엇을 제시할까?',
        onPick: (id) => {
          this.resume();
          if (!id) { if (s.cancel) this.push(s.cancel); return; }
          for (const k in map) {
            if (k.split('|').map((x) => x.trim()).includes(id)) { this.push(map[k]); return; }
          }
          this.push(s.wrong || G.game.wrongPresent(this.ctx.npc, id));
        },
      }));
    }

    /* ---------- 그리기 ---------- */
    draw(ctx) {
      G.uiTransform(ctx);
      if (this.pager) this._drawPager(ctx);
      if (this.box) this._drawBox(ctx);
      if (this.menu) this._drawMenu(ctx);
    }

    _drawBox(ctx) {
      const b = this.box, info = b.info;
      const x = 8, y = 196, w = G.W - 16, h = 68;
      G.panel(ctx, x, y, w, h, 'dark');
      let tx = x + 12, tw = w - 24;
      if (!info.narr) {
        // 초상화
        const px = x + 8, py = y + 9;
        ctx.fillStyle = A_rgba(info.color, 0.25); ctx.fillRect(px - 1, py - 1, 52, 52);
        ctx.fillStyle = '#1a1512'; ctx.fillRect(px, py, 50, 50);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(G.art.portrait(info.id, info.expr), px + 1, py + 1, 48, 48);
        ctx.strokeStyle = info.color; ctx.lineWidth = 1; ctx.strokeRect(px - 0.5, py - 0.5, 51, 51);
        tx = x + 68; tw = w - 80;
        // 이름표
        ctx.font = G.font(9, true);
        const nw = ctx.measureText(info.name).width + 14;
        ctx.fillStyle = 'rgba(28,22,18,0.95)'; ctx.fillRect(tx - 4, y - 11, nw, 13);
        ctx.fillStyle = info.color; ctx.fillRect(tx - 4, y - 11, 2, 13);
        G.text(ctx, info.name, tx + 3, y - 9, { size: 9, bold: true, color: info.color });
      }
      if (!b.lines || b.linesW !== tw) { b.lines = G.wrap(ctx, b.text, tw, 10); b.linesW = tw; }
      let left = b.shown;
      const col = info.narr ? '#d8ccb0' : '#f4ead0';
      for (let i = 0; i < b.lines.length && i < 4; i++) {
        const L = b.lines[i];
        const part = L.slice(0, Math.max(0, left));
        left -= L.length + (i < b.lines.length - 1 ? 1 : 0);
        G.text(ctx, part, tx, y + 10 + i * 14, { size: 10, color: col });
        if (left <= 0) break;
      }
      if (b.shown >= b.text.length && this.wait === 'say' && Math.floor(this.t * 3) % 2 === 0) {
        ctx.fillStyle = '#e8c76a';
        ctx.beginPath(); ctx.moveTo(x + w - 18, y + h - 13); ctx.lineTo(x + w - 10, y + h - 13); ctx.lineTo(x + w - 14, y + h - 8); ctx.fill();
      }
    }

    _drawMenu(ctx) {
      const m = this.menu;
      ctx.font = G.font(9);
      const w = Math.min(300, Math.max(150, ...m.opts.map((o) => ctx.measureText(o.t).width + 34)));
      const rowH = 15, h = m.opts.length * rowH + 12;
      const x = G.W - 12 - w, y = 190 - h;
      G.panel(ctx, x, y, w, h, 'dark');
      m.opts.forEach((o, i) => {
        const yy = y + 7 + i * rowH;
        const sel = i === m.sel;
        if (sel) { ctx.fillStyle = 'rgba(232,199,106,0.15)'; ctx.fillRect(x + 5, yy - 1, w - 10, rowH - 1); G.cursor(ctx, x + 9, yy + 3); }
        const seen = m.id && G.st.menuSeen[m.id + '::' + o.t];
        G.text(ctx, o.t, x + 20, yy + 1, { size: 9, color: o._exit ? '#a89c84' : sel ? '#f8e8b8' : seen ? '#b8ac94' : '#f4ead0' });
      });
    }

    _drawPager(ctx) {
      const p = this.pager;
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, G.W, G.H);
      const x = G.W / 2 - 80, y = 60;
      ctx.fillStyle = '#1e1e1e'; ctx.fillRect(x, y, 160, 70); ctx.fillStyle = '#2e2e2e'; ctx.fillRect(x + 4, y + 4, 152, 62);
      ctx.fillStyle = '#9ab89a'; ctx.fillRect(x + 14, y + 14, 132, 30);
      ctx.fillStyle = 'rgba(0,0,0,0.08)'; for (let i = 0; i < 132; i += 3) ctx.fillRect(x + 14 + i, y + 14, 1, 30);
      ctx.font = 'bold 20px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#1e2a1e';
      ctx.fillText(p.text, G.W / 2, y + 30);
      G.text(ctx, p.who ? p.who + '의 삐삐' : '삐삐', G.W / 2, y + 50, { size: 8, color: '#bbb', align: 'center' });
      G.text(ctx, 'Space', G.W / 2, y + 76, { size: 8, color: '#e8c76a', align: 'center' });
    }
  }

  function A_rgba(hex, a) { try { return G.art.rgba(hex, a); } catch (e) { return 'rgba(200,180,140,' + a + ')'; } }

  G.ScriptScene = ScriptScene;

  /* 엉뚱한 단서를 제시했을 때 */
  G.game.wrongPresent = function (npcId) {
    const ch = npcId && G.data.chars[npcId];
    const npcLine = ch && ch.wrong ? G.u.pick(ch.wrong) : '…그게 무슨 상관이죠?';
    const team = [
      ['tp', '반장님, 이건 좀… 아닌 것 같은데요?'],
      ['cr', '메모했습니다. "반장님, 엉뚱한 증거 제시."'],
      ['bg', '어허, 그걸 왜 보여줘. 다시 생각해 봐.'],
      ['tp', '(속닥) 반장님 그거 아까 제가 주운 껌 종이 아니죠?'],
    ];
    return npcId ? [[npcId, npcLine], G.u.pick(team)] : [G.u.pick(team)];
  };
})();
