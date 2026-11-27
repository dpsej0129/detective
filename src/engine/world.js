'use strict';
/* =========================================================================
 * 탐색 화면: 플레이어 이동(격자), 동료 따라오기, NPC, 조사, 문, 트리거,
 *            조명(시간대·가로등·형광등), 색보정, 라벨, HUD, 미니맵
 * ========================================================================= */
(function () {
  const G = window.G;
  const TS = G.TS;
  const DIRS = G.DIRS;
  const LETTER = { U: 'up', D: 'down', L: 'left', R: 'right' };

  /* ======================= 배우(Actor) ======================= */
  class Actor {
    constructor(id, look) {
      this.id = id;
      this.sprite = G.art.sprite(id, look);
      this.x = 0; this.y = 0; this.px = 0; this.py = 0;
      this.dir = 'down'; this.moving = false; this.mt = 0;
      this.fx = 0; this.fy = 0; this.speed = 6.5; this.anim = 0; this.step = 0;
      this.path = null; this.turnT = 0; this.sinceMove = 1; this.visible = true;
    }
    place(x, y, dir) { this.x = x; this.y = y; this.px = x * TS; this.py = y * TS; this.moving = false; if (dir) this.dir = dir; }
    startMove(nx, ny, speed) {
      this.fx = this.x; this.fy = this.y;
      const dx = nx - this.x, dy = ny - this.y;
      if (dx || dy) this.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      this.x = nx; this.y = ny; this.moving = true; this.mt = 0; this.speed = speed || this.speed;
      this.step = (this.step + 1) % 2;
    }
    walkPath(path, speed) {
      this.path = String(path || '').toUpperCase().split('').filter((c) => LETTER[c]);
      this.pathSpeed = speed || 4.5;
    }
    update(dt, world) {
      if (this.moving) {
        this.mt += dt * this.speed;
        this.anim += dt * this.speed;
        if (this.mt >= 1) {
          this.mt = 1; this.moving = false; this.sinceMove = 0;
          this.px = this.x * TS; this.py = this.y * TS;
        } else {
          this.px = G.u.lerp(this.fx, this.x, this.mt) * TS;
          this.py = G.u.lerp(this.fy, this.y, this.mt) * TS;
        }
      } else {
        this.sinceMove += dt;
        if (this.path && this.path.length) {
          const d = LETTER[this.path.shift()];
          const [dx, dy] = DIRS[d];
          this.dir = d;
          if (!world || !world.map.blocked(this.x + dx, this.y + dy) || this.ghost) this.startMove(this.x + dx, this.y + dy, this.pathSpeed);
        }
      }
    }
    frame() {
      if (!this.moving) return 0;
      return this.mt < 0.5 ? (this.step ? 1 : 2) : 0;
    }
    draw(ctx, camX, camY) {
      if (!this.visible) return;
      const img = this.sprite[this.dir][this.frame()];
      ctx.drawImage(img, Math.round(this.px - camX), Math.round(this.py - camY - 8));
    }
  }
  G.Actor = Actor;

  /* ======================= 탐색 장면 ======================= */
  const TEAM = ['bg', 'cr', 'tp'];

  class WorldScene {
    constructor() {
      this.player = new Actor('dy');
      this.team = TEAM.map((id) => new Actor(id));
      this.teamVisible = true;
      this.npcs = [];
      this.cam = { x: 0, y: 0 };
      this.t = 0;
      this.particles = [];
      this.movers = [];
      this.banner = null;
      this.focus = null;
      this.mapId = null;
      this.map = null;
      this.grain = null;
      this.vignette = null;
      this.lastHintNag = 0;
    }

    actorById(id) {
      if (id === 'player' || id === 'dy') return this.player;
      const t = this.team.find((a) => a.id === id);
      if (t) return t;
      return this.npcs.find((n) => n.id === id) || null;
    }
    dirTo(a, b) {
      const dx = b.x - a.x, dy = b.y - a.y;
      return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    }

    /* ---------- 맵 ---------- */
    setMap(id, spawn, dir) {
      const map = G.getMap(id);
      if (!map) return false;
      this.map = map; this.mapId = id; G.st.map = id;
      map.renderBase();
      let x, y, d = dir;
      if (Array.isArray(spawn)) { x = spawn[0]; y = spawn[1]; }
      else {
        const sp = map.spawns[spawn || 'entry'] || map.spawns.entry || map.spawns.start || { x: 1, y: 1 };
        x = sp.x; y = sp.y; d = d || sp.dir;
      }
      this.player.place(x, y, d || this.player.dir);
      this.gatherTeam();
      this.npcs = [];
      this.refreshNPCs();
      this.particles = []; this.movers = [];
      this.updateCamera();
      this.banner = { text: map.name, t: 0 };
      G.st.x = x; G.st.y = y; G.st.dir = this.player.dir;
      G.emit('enterMap', id);
      return true;
    }
    gatherTeam() { this.team.forEach((a) => a.place(this.player.x, this.player.y, this.player.dir)); }

    /* 현재 챕터·시간대에 맞는 NPC 배치 */
    refreshNPCs() {
      if (!this.map) return;
      const ch = G.game.chapter();
      const seen = new Set();
      const want = [];
      for (const e of ch.npcs || []) {
        if (e.map !== this.mapId || seen.has(e.id)) continue;
        if (G.st.flags['hide_' + e.id]) continue;
        if (!G.cond(e.when)) continue;
        seen.add(e.id); want.push(e);
      }
      const keep = [];
      for (const e of want) {
        let a = this.npcs.find((n) => n.id === e.id && n.entry === e);
        if (!a) {
          a = new Actor(e.id, e.look);
          a.place(e.x, e.y, e.dir || 'down');
          a.entry = e; a.homeDir = e.dir || 'down';
        }
        keep.push(a);
      }
      this.npcs = keep;
    }

    chapterObjects() {
      const ch = G.game.chapter();
      return (ch.objects || []).filter((o) => o.map === this.mapId && G.cond(o.when));
    }
    chapterProps() { return this.chapterObjects().filter((o) => o.prop); }
    triggers() { return (G.game.chapter().triggers || []).filter((t) => t.map === this.mapId); }

    npcAt(x, y) { return this.npcs.find((n) => n.x === x && n.y === y && n.entry.solid !== false); }
    dynSolidAt(x, y) {
      for (const o of this.chapterObjects()) if (o.solid && covers(o, x, y)) return true;
      for (const p of this.map.props) if (p.when && G.cond(p.when) && propCovers(p, x, y, true)) return true;
      return false;
    }
    blocked(x, y) { return this.map.blocked(x, y) || !!this.npcAt(x, y) || this.dynSolidAt(x, y) || (this.player.x === x && this.player.y === y); }

    /* ---------- 조사 대상 찾기 ---------- */
    interactAt(x, y, dir) {
      const npc = this.npcAt(x, y) || this.npcs.find((n) => n.x === x && n.y === y);
      if (npc) return { kind: 'npc', npc };
      for (const o of this.chapterObjects()) if ((o.run || o.talk || o.look) && covers(o, x, y)) return { kind: 'obj', obj: o };
      for (const o of this.map.objects) if (G.cond(o.when) && covers(o, x, y)) return { kind: 'obj', obj: o };
      for (const p of this.map.props) if (p.opts.look && G.cond(p.when) && propCovers(p, x, y)) {
        // 카운터 너머의 NPC
        if (p.opts.reach || (p.def && p.def.wide)) { const [dx, dy] = DIRS[dir]; const n2 = this.npcs.find((n) => n.x === x + dx && n.y === y + dy); if (n2) return { kind: 'npc', npc: n2 }; }
        return { kind: 'prop', prop: p };
      }
      for (const p of this.map.props) if ((p.opts.reach || (p.def && p.def.wide)) && propCovers(p, x, y)) {
        const [dx, dy] = DIRS[dir]; const n2 = this.npcs.find((n) => n.x === x + dx && n.y === y + dy); if (n2) return { kind: 'npc', npc: n2 };
      }
      const mate = this.teamVisible && this.team.find((a) => a.x === x && a.y === y && !(a.x === this.player.x && a.y === this.player.y));
      if (mate) return { kind: 'team', who: mate };
      return null;
    }

    doInteract(it) {
      const g = G.game;
      if (it.kind === 'npc') {
        const n = it.npc, e = n.entry;
        if (!e.noTurn) n.dir = this.dirTo(n, this.player);
        g.meet(n.id);
        let talk = e.talk;
        if (typeof talk === 'function') talk = talk(G);
        if (typeof talk === 'string') talk = G.data.dlg[talk];
        if (!talk) { const ch = G.data.chars[n.id]; talk = [[n.id, (ch && ch.idle && G.u.pick(ch.idle)) || '…']]; }
        g.run(talk, { npc: n.id }, () => { if (!e.noTurn) n.dir = n.homeDir; });
      } else if (it.kind === 'obj') {
        const o = it.obj;
        let s = o.run || o.talk || o.look;
        if (typeof s === 'function') s = s(G);
        if (typeof s === 'string') s = G.data.dlg[s] || [['narr', s]];
        g.run(s, { obj: o.id });
      } else if (it.kind === 'prop') {
        const l = it.prop.opts.look;
        g.run(typeof l === 'string' ? (G.data.dlg[l] || [['narr', l]]) : l);
      } else if (it.kind === 'team') {
        const a = it.who; a.dir = this.dirTo(a, this.player);
        g.teamTalk(a.id);
      }
    }

    /* ---------- 갱신 ---------- */
    update(dt, isTop) {
      this.t += dt;
      G.st.playtime += dt;
      const p = this.player;
      const I = G.input;
      const free = isTop && !G.game.busy();

      if (free && !p.moving) {
        if (G.game.flushQueue()) return;
        if (I.pressed('back')) { I.consume('back'); G.audio.ok(); G.push(new G.MenuScene()); return; }
        if (I.pressed('note')) { I.consume('note'); G.audio.page(); G.push(new G.NotebookScene({})); return; }
        if (I.pressed('board')) { I.consume('board'); G.audio.page(); G.push(new G.BoardScene()); return; }
        if (I.pressed('people')) { I.consume('people'); G.audio.page(); G.push(new G.PeopleScene()); return; }
        if (I.pressed('map')) { I.consume('map'); G.audio.page(); G.push(new G.MapScene()); return; }
        if (I.pressed('hint')) { I.consume('hint'); G.game.hint(); return; }
        if (G.DEBUG) this.debugKeys();
        if (I.pressed('ok')) {
          I.consume('ok');
          const [dx, dy] = DIRS[p.dir];
          const it = this.interactAt(p.x + dx, p.y + dy, p.dir);
          if (it) { this.doInteract(it); return; }
        }
        this.movePlayer(dt);
      }
      p.update(dt, this);
      for (const a of this.team) a.update(dt, this);
      for (const n of this.npcs) {
        n.update(dt, this);
        if (n.entry.wander && !n.moving && !(n.path && n.path.length) && isTop && Math.random() < dt * 0.25) {
          const d = G.u.pick(['up', 'down', 'left', 'right']); const [dx, dy] = DIRS[d];
          const nx = n.x + dx, ny = n.y + dy, e = n.entry;
          if (Math.abs(nx - e.x) <= e.wander && Math.abs(ny - e.y) <= e.wander && !this.blocked(nx, ny) && !this.team.some((a) => a.x === nx && a.y === ny)) n.startMove(nx, ny, 3);
          else n.dir = d;
        } else if (n.entry.look4 && !n.moving && Math.random() < dt * 0.3) n.dir = G.u.pick(['up', 'down', 'left', 'right']);
      }
      this.updateMovers(dt);
      this.updateParticles(dt);
      this.updateCamera();
      if (this.banner) { this.banner.t += dt; if (this.banner.t > 3) this.banner = null; }
      // 도착 처리
      if (p.moving === false && p._arrivePending) { p._arrivePending = false; this.onArrive(); }
      // 포커스 (조사 가능 표시)
      if (!p.moving) { const [dx, dy] = DIRS[p.dir]; this.focus = this.interactAt(p.x + dx, p.y + dy, p.dir); } else this.focus = null;
      if (isTop) G.game.checkObjectives();
    }

    movePlayer(dt) {
      const p = this.player, I = G.input;
      const d = I.dir();
      if (!d) { p.turnT = 0; return; }
      const tap = !G.input.held(d);   // 짧은 탭: 방향이 다르면 돌기만, 같으면 한 칸
      if (p.dir !== d && (p.sinceMove > 0.06 || tap)) { p.dir = d; p.turnT = tap ? 0 : 0.085; return; }
      if (p.turnT > 0) { p.turnT -= dt; if (p.turnT > 0) return; }
      p.dir = d;
      const [dx, dy] = DIRS[d];
      const nx = p.x + dx, ny = p.y + dy;
      const door = this.map.doorAt(nx, ny);
      if (door) {
        if (!G.cond(door.when)) {
          G.audio.error();
          const msg = door.closed || '문이 잠겨 있다.';
          G.game.run(typeof msg === 'string' ? (G.data.dlg[msg] || [['narr', msg]]) : msg);
          return;
        }
        if (!G.data.maps[door.to]) { G.audio.error(); G.fx.toast('준비 중인 장소입니다 (다음 단계에서 제작)', 'question', '#e0a0a0'); return; }
      }
      if (!door && this.blocked(nx, ny)) return;
      const speed = I.held('run') ? 10 : 6.5;
      const ox = p.x, oy = p.y;
      p.startMove(nx, ny, speed);
      p._arrivePending = true;
      // 동료: 앞사람이 있던 자리로
      let tx = ox, ty = oy;
      for (const a of this.team) {
        const px = a.x, py = a.y;
        if (a.x !== tx || a.y !== ty) a.startMove(tx, ty, speed);
        tx = px; ty = py;
      }
    }

    onArrive() {
      const p = this.player;
      G.st.x = p.x; G.st.y = p.y; G.st.dir = p.dir;
      const door = this.map.doorAt(p.x, p.y);
      if (door) { G.game.warp(door.to, door.spawn || 'entry', { dir: door.dir }); return; }
      for (const t of this.triggers()) {
        if (!covers(t, p.x, p.y)) continue;
        if (t.once !== false && G.st.flags['trig_' + t.id]) continue;
        if (!G.cond(t.when)) continue;
        if (t.once !== false) G.st.flags['trig_' + t.id] = true;
        G.game.run(t.run);
        return;
      }
    }

    debugKeys() {
      const I = G.input;
      if (I.pressed('dbg1')) { this.showDebug = !this.showDebug; }
      if (I.pressed('dbg2')) { Object.keys(G.data.clues).filter((id) => +id[1] === G.st.chapter).forEach((id) => G.game.give(id, 9, true)); G.fx.toast('[디버그] 이 장의 단서 전부 지급'); }
      if (I.pressed('dbg3')) { G.game.advancePhase(); }
      if (I.pressed('dbg4')) { G.push(new G.QuizScene(G.st.chapter, () => {})); }
      if (I.pressed('dbg5')) { G.game.startChapter(Math.min(4, G.st.chapter + 1)); }
    }

    /* ---------- 연출용 이동체 / 입자 ---------- */
    addMover(m) { this.movers.push(Object.assign({ t: 0 }, m)); }
    updateMovers(dt) {
      for (const m of this.movers) { m.t += dt; m.x += (m.vx || 0) * dt; m.y += (m.vy || 0) * dt; }
      this.movers = this.movers.filter((m) => m.t < (m.life || 8));
    }
    updateParticles(dt) {
      for (const e of this.map.emitters) {
        e.t += dt;
        if (e.type === 'smoke' && e.t > 0.35 && (G.st.phase < 3 || G.st.chapter >= 0)) {
          e.t = 0;
          this.particles.push({ x: e.x + (Math.random() - 0.5) * 4, y: e.y, vx: 4 + Math.random() * 4, vy: -10 - Math.random() * 4, r: 2, life: 0, max: 3.5 });
        }
      }
      for (const q of this.particles) { q.life += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.r += dt * 2.2; }
      this.particles = this.particles.filter((q) => q.life < q.max);
    }

    updateCamera() {
      const p = this.player, m = this.map;
      const mw = m.w * TS, mh = m.h * TS;
      let cx = p.px + 8 - G.W / 2, cy = p.py + 8 - G.H / 2 + 10;
      cx = mw <= G.W ? (mw - G.W) / 2 : G.u.clamp(cx, 0, mw - G.W);
      cy = mh <= G.H ? (mh - G.H) / 2 - 6 : G.u.clamp(cy, 0, mh - G.H);
      this.cam.x = cx; this.cam.y = cy;
    }

    /* ======================= 그리기 ======================= */
    draw(ctx) {
      const W = G.wctx, m = this.map;
      if (!m) return;
      let camX = Math.round(this.cam.x), camY = Math.round(this.cam.y);
      if (G.fx.shakeT > 0) { camX += Math.round((Math.random() - 0.5) * 4); camY += Math.round((Math.random() - 0.5) * 4); }
      W.setTransform(1, 0, 0, 1, 0, 0);
      W.globalCompositeOperation = 'source-over';
      W.fillStyle = '#0d0b0a'; W.fillRect(0, 0, G.W, G.H);
      W.drawImage(m.baseCanvas, -camX, -camY);

      // 조건부 납작 소품 (현장 표식 등)
      const cprops = this.chapterProps();
      for (const o of cprops) { const d = G.art.PROPS[o.prop]; if (d && (d.flat || d.wall)) m._drawProp(W, { type: o.prop, x: o.x, y: o.y, opts: o.propOpts || {} }, camX, camY); }
      for (const p of m.dynProps) if ((p.def.flat || p.def.wall) && G.cond(p.when)) m._drawProp(W, p, camX, camY);

      // y 정렬 그리기
      const list = [];
      for (const p of m.dynProps) if (!(p.def.flat || p.def.wall) && G.cond(p.when)) list.push({ y: p.y * TS + 15, z: 0, f: () => m._drawProp(W, p, camX, camY) });
      for (const o of cprops) { const d = G.art.PROPS[o.prop]; if (d && !(d.flat || d.wall)) list.push({ y: o.y * TS + 15, z: 0, f: () => m._drawProp(W, { type: o.prop, x: o.x, y: o.y, opts: o.propOpts || {} }, camX, camY) }); }
      for (const n of this.npcs) list.push({ y: n.py + 15, z: 1, f: () => n.draw(W, camX, camY) });
      if (this.teamVisible) this.team.forEach((a, i) => list.push({ y: a.py + 15, z: 1 - (i + 1) * 0.1, f: () => a.draw(W, camX, camY) }));
      list.push({ y: this.player.py + 15, z: 2, f: () => this.player.draw(W, camX, camY) });
      for (const mv of this.movers) list.push({ y: mv.y + 15, z: 0, f: () => { const pc = G.art.prop(mv.prop, mv.opts || {}); if (pc) W.drawImage(pc.canvas, Math.round(mv.x - camX), Math.round(mv.y + 16 - pc.H - camY)); } });
      list.sort((a, b) => a.y - b.y || a.z - b.z);
      list.forEach((d) => d.f());

      // 전깃줄
      if (m.wires.length) {
        W.strokeStyle = 'rgba(30,28,26,0.75)'; W.lineWidth = 1;
        for (const [a, b] of m.wires) {
          const x1 = a[0] * TS + 1 - camX, y1 = (a[1] - 3) * TS + 7 - camY, x2 = b[0] * TS + 1 - camX, y2 = (b[1] - 3) * TS + 7 - camY;
          [0, 13].forEach((ox) => { W.beginPath(); W.moveTo(x1 + ox, y1); W.quadraticCurveTo((x1 + x2) / 2 + ox, Math.max(y1, y2) + 14, x2 + ox, y2); W.stroke(); });
        }
      }
      // 연기
      for (const q of this.particles) {
        W.fillStyle = `rgba(210,205,195,${0.45 * (1 - q.life / q.max)})`;
        W.beginPath(); W.arc(q.x - camX, q.y - camY, q.r, 0, Math.PI * 2); W.fill();
      }

      this.drawLighting(W, camX, camY);
      this.drawGrading(W);

      // 화면에 확대해서 옮기기
      G.blitWorld(ctx);

      // ---- 선명한 UI 레이어 ----
      G.uiTransform(ctx);
      this.drawLabels(ctx, camX, camY);
      this.drawFocus(ctx, camX, camY);
      this.drawHUD(ctx);
      if (this.showDebug) this.drawDebug(ctx);
    }

    ambient() {
      const ph = G.st.phase, a = this.map.ambient;
      if (a === 'outdoor') return ['#fff0d2', '#fbf1da', '#e9b48c', '#2c3462'][ph];
      if (a === 'fluorescent') return ph === 3 ? '#d4e2da' : '#eef1e4';
      if (a === 'warm') return ph === 3 ? '#e8cfa6' : '#f6e6c6';
      if (a === 'dark') return '#1c1a24';
      if (a === 'red') return '#b4402e';
      if (a === 'neon') return '#c8c0f0';
      return '#ffffff';
    }
    drawLighting(W, camX, camY) {
      const m = this.map, ph = G.st.phase, amb = this.ambient();
      const dark = (m.ambient === 'outdoor' && ph >= 2) || m.ambient === 'dark' || m.ambient === 'red';
      const L = G.lctx;
      L.globalCompositeOperation = 'source-over';
      L.fillStyle = amb; L.fillRect(0, 0, G.W, G.H);
      if (m.ambient === 'fluorescent') {   // 형광등 깜빡임
        const fl = Math.sin(this.t * 37) > 0.995 || (Math.floor(this.t * 9) % 53 === 0) ? 0.12 : 0;
        if (fl) { L.fillStyle = `rgba(0,0,0,${fl})`; L.fillRect(0, 0, G.W, G.H); }
      }
      if (dark) {
        L.globalCompositeOperation = 'lighter';
        const lightOn = m.ambient !== 'outdoor' || ph === 3 || (ph === 2);
        const k = m.ambient === 'outdoor' && ph === 2 ? 0.45 : 1;
        if (lightOn) for (const l of m.lights) {
          if (l.when && !G.cond(l.when)) continue;
          const x = l.x - camX, y = l.y - camY;
          if (x < -l.r || y < -l.r || x > G.W + l.r || y > G.H + l.r) continue;
          let inten = (l.i || 1) * k;
          if (l.neon) inten *= 0.75 + Math.sin(this.t * 3 + l.x) * 0.15;
          radial(L, x, y, l.r, l.col, inten);
        }
        // 창문 불빛
        if (m.ambient === 'outdoor' && ph === 3) for (const w of m.windows) if (w.lit) radial(L, w.x + w.w / 2 - camX, w.y + w.h / 2 - camY, 22, '#ffcf8a', 0.45);
        // 플레이어 주변 (손전등)
        const pr = m.ambient === 'dark' ? 70 : 44;
        radial(L, this.player.px + 8 - camX, this.player.py + 4 - camY, pr, m.ambient === 'dark' ? '#e8e0c8' : '#6a5a48', m.ambient === 'dark' ? 1 : 0.55);
      }
      W.globalCompositeOperation = 'multiply';
      W.drawImage(G.lcanvas, 0, 0);
      W.globalCompositeOperation = 'source-over';
      // 밤 창문 자체를 밝게
      if (m.ambient === 'outdoor' && ph === 3) {
        for (const w of m.windows) if (w.lit) { W.fillStyle = 'rgba(240,200,120,0.85)'; W.fillRect(w.x - camX, w.y - camY, w.w, w.h); }
      }
    }
    drawGrading(W) {
      if (!G.game.settings.fx) return;
      W.globalCompositeOperation = 'multiply';
      W.fillStyle = '#f4e6c6'; W.fillRect(0, 0, G.W, G.H);
      W.globalCompositeOperation = 'source-over';
      if (!this.vignette) this.vignette = makeVignette();
      W.drawImage(this.vignette, 0, 0);
      if (!this.grain) this.grain = makeGrain();
      W.globalAlpha = 0.07;
      const ox = Math.floor(Math.random() * 128), oy = Math.floor(Math.random() * 128);
      W.drawImage(this.grain, -ox, -oy); W.drawImage(this.grain, 256 - ox, -oy); W.drawImage(this.grain, -ox, 256 - oy); W.drawImage(this.grain, 256 - ox, 256 - oy);
      W.drawImage(this.grain, 512 - ox, -oy); W.drawImage(this.grain, 512 - ox, 256 - oy);
      W.globalAlpha = 1;
    }

    drawLabels(ctx, camX, camY) {
      const night = this.map.ambient === 'outdoor' && G.st.phase === 3;
      for (const l of this.map.labels) {
        if (l.when && !G.cond(l.when)) continue;
        const x = l.px - camX, y = l.py - camY;
        if (x < -80 || x > G.W + 80 || y < -20 || y > G.H + 20) continue;
        ctx.save();
        if (night && l.neon) { ctx.shadowColor = l.neonCol || '#a89aff'; ctx.shadowBlur = 6; }
        const dim = night && l.sign && !l.neon ? 0.7 : 1;
        ctx.globalAlpha = dim;
        G.text(ctx, l.text, x, y - (l.size || 7) / 2 - 0.5, { size: l.size || 7, bold: l.bold !== false, color: l.color || '#f4efe2', align: 'center', shadow: l.sign ? 'rgba(0,0,0,0.5)' : true });
        ctx.restore();
      }
      if (this.banner) {
        const a = Math.min(1, this.banner.t * 3, (3 - this.banner.t) * 2);
        ctx.save(); ctx.globalAlpha = Math.max(0, a);
        ctx.font = G.font(11, true);
        const w = ctx.measureText(this.banner.text).width + 40;
        ctx.fillStyle = 'rgba(20,16,12,0.7)'; ctx.fillRect(G.W / 2 - w / 2, 26, w, 20);
        ctx.fillStyle = '#cdb98c'; ctx.fillRect(G.W / 2 - w / 2, 26, w, 1); ctx.fillRect(G.W / 2 - w / 2, 45, w, 1);
        G.text(ctx, this.banner.text, G.W / 2, 30, { size: 11, bold: true, color: '#f4ead0', align: 'center' });
        ctx.restore();
      }
    }

    drawFocus(ctx, camX, camY) {
      // 아직 조사하지 않은 단서 지점 반짝임
      if (G.game.settings.sparkle) {
        for (const o of this.chapterObjects()) {
          if (!o.clue || G.game.has(o.clue)) continue;
          const ph = (this.t * 1.6 + (o.x * 7 + o.y * 3) * 0.13) % 2.2;
          if (ph > 0.7) continue;
          const a = Math.sin((ph / 0.7) * Math.PI);
          const x = o.x * TS + (o.w || 1) * 8 - camX, y = o.y * TS + 4 - camY - (o.sy || 0);
          ctx.save(); ctx.globalAlpha = a * 0.9; ctx.fillStyle = '#fff4c8';
          ctx.fillRect(x - 0.5, y - 3, 1, 7); ctx.fillRect(x - 3, y - 0.5, 7, 1);
          ctx.restore();
        }
      }
      const f = this.focus;
      if (!f || G.top() !== this) return;
      let x, y, label;
      if (f.kind === 'npc') { x = f.npc.px + 8 - camX; y = f.npc.py - 14 - camY; const ch = G.data.chars[f.npc.id]; label = (G.st.met[f.npc.id] && ch) ? ch.name : '???'; }
      else if (f.kind === 'team') { x = f.who.px + 8 - camX; y = f.who.py - 14 - camY; label = G.data.chars[f.who.id].name; }
      else { const o = f.obj || f.prop; x = o.x * TS + ((o.w || (o.opts && o.opts.w) || (o.def && o.def.w) || 1) * 8) - camX; y = o.y * TS - 6 - camY - (o.sy || 0); label = (f.obj && f.obj.name) || (f.prop && f.prop.opts.name) || '조사'; }
      const bob = Math.sin(this.t * 5) > 0 ? 0 : 1;
      ctx.font = G.font(7, true);
      const w = ctx.measureText(label).width + 22;
      ctx.fillStyle = 'rgba(20,16,12,0.85)'; ctx.fillRect(x - w / 2, y - 12 + bob, w, 11);
      ctx.fillStyle = '#e8c76a'; ctx.fillRect(x - w / 2 + 2, y - 10 + bob, 13, 7);
      G.text(ctx, 'SP', x - w / 2 + 3.2, y - 9.8 + bob, { size: 5, bold: true, color: '#2a221c' });
      G.text(ctx, label, x - w / 2 + 18, y - 10.5 + bob, { size: 7, bold: true, color: '#f4ead0' });
    }

    drawHUD(ctx) {
      const st = G.st;
      // 날짜·시간대
      const ph = st.phase;
      G.panel(ctx, 6, 6, 128, 30, 'glass');
      ctx.imageSmoothingEnabled = false;
      drawPhaseIcon(ctx, 12, 11, ph);
      G.text(ctx, G.game.dateLabel() + '  ' + G.PHASES[ph], 32, 9, { size: 9, bold: true, color: '#f4ead0' });
      G.text(ctx, (G.game.chapter().no || '') + ' · ' + G.game.mapName(), 32, 22, { size: 7, color: '#cdb98c' });
      // 목표
      const objs = G.game.activeObjectives().slice(0, 2);
      if (objs.length) {
        let y = 40;
        objs.forEach((o) => {
          const t = G.game.objText(o.id);
          const lines = G.wrap(ctx, t, 168, 8);
          const h = lines.length * 10 + 6;
          ctx.fillStyle = 'rgba(20,16,12,0.62)'; ctx.fillRect(6, y, 180, h);
          ctx.fillStyle = '#e8c76a'; ctx.fillRect(6, y, 2, h);
          lines.forEach((l, i) => G.text(ctx, (i === 0 ? '◆ ' : '   ') + l, 11, y + 3 + i * 10, { size: 8, color: '#f4ead0' }));
          y += h + 2;
        });
      }
      // 미니맵
      this.drawMinimap(ctx);
      // 조작 안내
      if (G.game.settings.keys) {
        const s = 'Space 조사 · N 수첩 · B 추리보드 · P 인물 · H 힌트 · M 지도 · Esc 메뉴';
        ctx.font = G.font(7);
        const w = ctx.measureText(s).width + 10;
        ctx.fillStyle = 'rgba(20,16,12,0.5)'; ctx.fillRect(G.W - w - 6, G.H - 14, w, 11);
        G.text(ctx, s, G.W - w - 1, G.H - 12.5, { size: 7, color: '#d8ccb0' });
      }
    }

    drawMinimap(ctx) {
      const m = this.map, mini = m.renderMini();
      const boxW = 84, boxH = 62;
      const x0 = G.W - boxW - 6, y0 = 6;
      ctx.fillStyle = 'rgba(20,16,12,0.75)'; ctx.fillRect(x0, y0, boxW, boxH);
      const sc = Math.min((boxW - 6) / m.w, (boxH - 6) / m.h);
      const mw = m.w * sc, mh = m.h * sc;
      const mx = x0 + (boxW - mw) / 2, my = y0 + (boxH - mh) / 2;
      ctx.imageSmoothingEnabled = false;
      ctx.globalAlpha = 0.9; ctx.drawImage(mini, mx, my, mw, mh); ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(205,185,140,0.6)'; ctx.lineWidth = 1; ctx.strokeRect(x0 + 0.5, y0 + 0.5, boxW - 1, boxH - 1);
      // 목표 표시
      const blink = Math.floor(this.t * 2.5) % 2 === 0;
      for (const o of G.game.activeObjectives()) {
        const pos = this.markerPos(o.def.marker);
        if (!pos) continue;
        ctx.fillStyle = blink ? '#ff6a4a' : '#ffb08a';
        ctx.fillRect(mx + pos[0] * sc - 1.5, my + pos[1] * sc - 1.5, 3, 3);
      }
      // 플레이어
      ctx.fillStyle = '#ffffff'; ctx.fillRect(mx + this.player.x * sc - 1.5, my + this.player.y * sc - 1.5, 3, 3);
      ctx.fillStyle = '#2f56a0'; ctx.fillRect(mx + this.player.x * sc - 0.5, my + this.player.y * sc - 0.5, 1, 1);
    }

    /* 목표 위치 → 현재 맵 좌표 (다른 맵이면 그쪽으로 가는 문) */
    markerPos(mk) {
      if (!mk) return null;
      const m = this.map;
      let tm, tx, ty;
      if (typeof mk === 'string') { tm = mk; } else { tm = mk.map; tx = mk.x; ty = mk.y; }
      if (typeof mk === 'function') return this.markerPos(mk(G));
      if (tm === this.mapId) return tx !== undefined ? [tx + 0.5, ty + 0.5] : null;
      // 같은 맵에 그 맵으로 가는 문이 있으면
      const d = m.doors.find((d) => d.to === tm);
      if (d) return [d.x + 0.5, d.y + 0.5];
      // 실내라면 출구
      if (m.interior) { const ex = m.doors.find((d) => G.data.maps[d.to] && !G.data.maps[d.to].interior) || m.doors[0]; if (ex) return [ex.x + 0.5, ex.y + 0.5]; }
      // 마을에서 다른 건물의 하위 공간: 부모 문을 찾는다
      const parent = G.data.maps[tm] && G.data.maps[tm].parent;
      if (parent) return this.markerPos(parent);
      return null;
    }

    drawDebug(ctx) {
      const p = this.player;
      G.panel(ctx, 6, 150, 160, 40, 'glass');
      G.text(ctx, `${this.mapId} (${p.x},${p.y}) ${p.dir}`, 10, 154, { size: 8, color: '#9f9' });
      G.text(ctx, `ch${G.st.chapter} ph${G.st.phase} clues ${Object.keys(G.st.clues).length} deds ${Object.keys(G.st.deds).length}`, 10, 166, { size: 8, color: '#9f9' });
      G.text(ctx, 'F2 표시 F3 단서 F4 시간 F6 퀴즈 F7 다음장', 10, 178, { size: 7, color: '#9f9' });
    }
  }

  function covers(o, x, y) { return x >= o.x && x < o.x + (o.w || 1) && y >= o.y - ((o.h || 1) - 1) && y <= o.y; }
  function propCovers(p, x, y, solidOnly) {
    const d = p.def; if (!d) return false;
    const w = p.opts.w || d.w;
    if (x < p.x || x >= p.x + w) return false;
    if (solidOnly) { const mode = p.opts.solid || d.solid || 'base'; if (mode === 'none' || d.flat || d.wall) return false; return mode === 'all' ? y <= p.y && y > p.y - d.h : y === p.y; }
    return y <= p.y && y > p.y - Math.max(1, Math.ceil((d.ph || d.h * TS) / TS));
  }
  function radial(L, x, y, r, col, inten) {
    const g = L.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, G.art.rgba(col, Math.min(1, inten)));
    g.addColorStop(0.45, G.art.rgba(col, Math.min(1, inten) * 0.45));
    g.addColorStop(1, G.art.rgba(col, 0));
    L.fillStyle = g; L.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function makeVignette() {
    const c = G.art.mk(G.W, G.H), x = c.getContext('2d');
    const g = x.createRadialGradient(G.W / 2, G.H / 2, G.H * 0.45, G.W / 2, G.H / 2, G.W * 0.62);
    g.addColorStop(0, 'rgba(30,20,10,0)'); g.addColorStop(1, 'rgba(30,20,10,0.42)');
    x.fillStyle = g; x.fillRect(0, 0, G.W, G.H);
    return c;
  }
  function makeGrain() {
    const c = G.art.mk(256, 256), x = c.getContext('2d');
    const img = x.createImageData(256, 256);
    for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
    x.putImageData(img, 0, 0);
    return c;
  }
  function drawPhaseIcon(ctx, x, y, ph) {
    if (ph === 3) {
      ctx.fillStyle = '#e8e0b0'; ctx.beginPath(); ctx.arc(x + 8, y + 8, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(28,22,18,1)'; ctx.beginPath(); ctx.arc(x + 11, y + 6, 6, 0, Math.PI * 2); ctx.fill();
    } else {
      const col = ['#f0c860', '#f8e080', '#f09050'][ph];
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + 8, y + 8, ph === 2 ? 6 : 5, 0, Math.PI * 2); ctx.fill();
      if (ph !== 2) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.fillRect(x + 8 + Math.cos(a) * 7 - 0.75, y + 8 + Math.sin(a) * 7 - 0.75, 1.5, 1.5); }
      else { ctx.fillStyle = 'rgba(28,22,18,1)'; ctx.fillRect(x, y + 9, 16, 8); }
    }
  }

  G.WorldScene = WorldScene;

  /* 동료와 대화: 힌트·잡담 */
  G.game.teamTalk = function (id) {
    const lines = G.data.banter.filter((b) => (!b.who || b.who === id) && G.cond(b.if));
    const chat = lines.length ? G.u.pick(lines).lines : [[id, '…반장님, 뭐 시키실 거 있어요?']];
    G.game.run([
      { choice: [
        { t: '막혔어. 힌트 좀 줘.', do: [{ fn: () => { G.game.hint(); } }] },
        { t: '잡담', do: chat },
        { t: '아니야, 가자.', do: [] },
      ] },
    ]);
  };
})();
