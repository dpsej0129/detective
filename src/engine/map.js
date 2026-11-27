'use strict';
/* =========================================================================
 * 맵: 정의(def) → 타일·건물·소품·문·조사 지점·조명·라벨
 *  def = { name, interior, ambient, wallStyle, floor,
 *          grid:[...], legend:{ch: tile | {tile, prop, opts, door, spawn}},   // 문자 격자 방식
 *          w, h, base, build(b) }                                            // 코드 빌더 방식
 * ========================================================================= */
(function () {
  const G = window.G;
  const A = G.art;
  const TS = G.TS;

  class GameMap {
    constructor(def) {
      this.def = def;
      this.id = def.id;
      this.name = def.name || def.id;
      this.interior = !!def.interior;
      this.ambient = def.ambient || (def.interior ? 'fluorescent' : 'outdoor');
      this.wallStyle = def.wallStyle || 'paper';
      this.props = []; this.buildings = []; this.doors = []; this.objects = [];
      this.labels = []; this.lights = []; this.spawns = {}; this.wires = []; this.emitters = []; this.windows = [];
      if (def.grid) this._parseGrid(def);
      else { this.w = def.w; this.h = def.h; this.tiles = new Array(this.w * this.h).fill(def.base || 'grass'); }
      if (def.build) def.build(this._builder());
      this._computeSolid();
      this.baseCanvas = null;
      this.miniCanvas = null;
    }

    _parseGrid(def) {
      const rows = def.grid;
      this.h = rows.length;
      this.w = Math.max(...rows.map((r) => r.length));
      this.tiles = new Array(this.w * this.h).fill('void');
      const legend = Object.assign({ '#': 'wall', '.': def.floor || 'jangpan', ' ': 'void' }, def.legend || {});
      rows.forEach((row, y) => {
        for (let x = 0; x < this.w; x++) {
          const ch = row[x] || ' ';
          let L = legend[ch];
          if (L === undefined) L = def.floor || 'jangpan';
          if (typeof L === 'string') { this.tiles[y * this.w + x] = L; continue; }
          this.tiles[y * this.w + x] = L.tile || def.floor || 'jangpan';
          if (L.prop) this.props.push(this._mkProp(L.prop, x, y, L.opts || {}));
          if (L.door) this.doors.push(Object.assign({ x, y }, L.door));
          if (L.spawn) this.spawns[L.spawn] = { x, y, dir: L.dir || 'up' };
        }
      });
    }

    _mkProp(type, x, y, opts) {
      const def = A.PROPS[type];
      return { type, x, y, opts: opts || {}, def, when: opts && opts.when, id: opts && opts.id };
    }

    _builder() {
      const m = this;
      const b = {
        map: m,
        fill(x, y, w, h, tile) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) b.set(i, j, tile); },
        set(x, y, tile) { if (x >= 0 && y >= 0 && x < m.w && y < m.h) m.tiles[y * m.w + x] = tile; },
        rect(x, y, w, h, tile) { b.fill(x, y, w, 1, tile); b.fill(x, y + h - 1, w, 1, tile); b.fill(x, y, 1, h, tile); b.fill(x + w - 1, y, 1, h, tile); },
        building(o) {
          m.buildings.push(o);
          if (o.door && o.door.to) {
            const d = Object.assign({ x: o.x + o.door.dx, y: o.y + o.h - 1 }, o.door);
            m.doors.push(d);
            m.spawns[o.id || d.to] = { x: d.x, y: d.y + 1, dir: 'down' };
          }
          return o;
        },
        prop(type, x, y, opts) { const p = m._mkProp(type, x, y, opts); m.props.push(p); return p; },
        door(o) { m.doors.push(o); return o; },
        spawn(name, x, y, dir) { m.spawns[name] = { x, y, dir: dir || 'down' }; },
        obj(o) { m.objects.push(o); return o; },
        label(x, y, text, o) { m.labels.push(Object.assign({ tx: x, ty: y, text }, o || {})); },
        light(x, y, r, col, i) { m.lights.push({ x: x * TS + 8, y: y * TS + 8, r, col, i: i || 1 }); },
        emitter(x, y, type) { m.emitters.push({ x: x * TS + 8, y: y * TS, type, t: 0 }); },
        wire(a, b2) { m.wires.push([a, b2]); },
      };
      return b;
    }

    tile(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 'void' : this.tiles[y * this.w + x]; }
    inside(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }

    _computeSolid() {
      const s = (this.solid = new Uint8Array(this.w * this.h));
      for (let i = 0; i < s.length; i++) { const t = A.TILES[this.tiles[i]]; if (!t || t.solid) s[i] = 1; }
      for (const o of this.buildings) for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) if (this.inside(x, y)) s[y * this.w + x] = 1;
      // 소품 충돌은 조건부일 수 있으므로 별도 배열로
      this.propSolid = new Uint8Array(this.w * this.h);
      for (const p of this.props) {
        if (p.when) continue;
        this._markProp(p, this.propSolid);
      }
      for (const d of this.doors) if (this.inside(d.x, d.y)) s[d.y * this.w + d.x] = 0;
    }
    _markProp(p, arr) {
      const def = p.def; if (!def) return;
      const mode = p.opts.solid || def.solid || 'base';
      if (mode === 'none' || def.flat || def.wall) return;
      const w = p.opts.w || def.w, h = def.h;
      for (let i = 0; i < w; i++) {
        if (mode === 'all') { for (let j = 0; j < h; j++) if (this.inside(p.x + i, p.y - j)) arr[(p.y - j) * this.w + p.x + i] = 1; }
        else if (this.inside(p.x + i, p.y)) arr[p.y * this.w + p.x + i] = 1;
      }
    }

    blocked(x, y, dynSolid) {
      if (!this.inside(x, y)) return true;
      const i = y * this.w + x;
      return !!(this.solid[i] || this.propSolid[i] || (dynSolid && dynSolid[i]));
    }
    doorAt(x, y) { return this.doors.find((d) => d.x === x && d.y === y); }

    /* 정적 바닥 레이어 (타일 + 건물 + 조건 없는 납작 소품) */
    renderBase() {
      if (this.baseCanvas) return this.baseCanvas;
      const c = A.mk(this.w * TS, this.h * TS), x = c.getContext('2d');
      x.imageSmoothingEnabled = false;
      const R = G.u.rng(G.u.hash(this.id));
      for (let ty = 0; ty < this.h; ty++) for (let tx = 0; tx < this.w; tx++) {
        const t = this.tile(tx, ty);
        if (t === 'wall') {
          const below = this.tile(tx, ty + 1);
          const face = below !== 'wall' && below !== 'void';
          const tc = A.mk(TS, TS); A.drawWall(A.pen(tc), face, this.wallStyle, R);
          x.drawImage(tc, tx * TS, ty * TS);
        } else {
          x.drawImage(A.tile(t, G.u.hash(tx * 7 + ',' + ty * 13) % 4), tx * TS, ty * TS);
        }
      }
      this.windows = [];
      for (const b of this.buildings) {
        const r = A.drawBuilding(x, b);
        x.drawImage(r.canvas, b.x * TS, b.y * TS);
        r.wins.forEach((w) => this.windows.push({ x: b.x * TS + w.x, y: b.y * TS + w.y, w: w.w, h: w.h, lit: (G.u.hash(b.x + ':' + w.x + ':' + w.y) % 3) !== 0 && !b.dark }));
        if (b.sign && r.signRect) {
          this.labels.push({ px: b.x * TS + r.signRect.x + r.signRect.w / 2, py: b.y * TS + r.signRect.y + r.signRect.h / 2, text: b.sign.text,
            color: b.sign.fg || '#f4efe2', size: b.sign.size || 7, bold: true, sign: true, neon: b.sign.neon, bg: b.sign.bg });
          if (b.sign.neon) this.lights.push({ x: b.x * TS + r.signRect.x + r.signRect.w / 2, y: b.y * TS + r.signRect.y + 6, r: 40, col: b.sign.neonCol || '#8a7aff', i: 0.8, neon: true });
        }
      }
      // 소품: 조건 없는 납작/벽 소품은 굽고, 나머지는 동적 목록으로
      this.dynProps = [];
      for (const p of this.props) {
        if (!p.def) continue;
        if (!p.when && (p.def.flat || p.def.wall)) this._drawProp(x, p, 0, 0);
        else this.dynProps.push(p);
        if (p.def.lights) p.def.lights(p.opts).forEach((l) => this.lights.push({ x: p.x * TS + l.dx - (p.def.pad || 0), y: (p.y + 1) * TS - (p.def.ph || p.def.h * TS) + l.dy, r: l.r, col: l.col, i: l.i, when: p.when }));
      }
      // 라벨 좌표 정리
      for (const l of this.labels) if (l.px === undefined) { l.px = l.tx * TS + 8; l.py = l.ty * TS + 8; }
      this.baseCanvas = c;
      return c;
    }

    _drawProp(ctx, p, camX, camY) {
      const pc = A.prop(p.type, p.opts);
      if (!pc) return;
      const px = p.x * TS - pc.pad - camX;
      const py = (p.y + 1) * TS - pc.H - camY + (p.opts.oy || 0);
      ctx.drawImage(pc.canvas, Math.round(px + (p.opts.ox || 0)), Math.round(py));
    }

    renderMini() {
      if (this.miniCanvas) return this.miniCanvas;
      const c = A.mk(this.w, this.h), x = c.getContext('2d');
      for (let ty = 0; ty < this.h; ty++) for (let tx = 0; tx < this.w; tx++) {
        const t = A.TILES[this.tile(tx, ty)];
        x.fillStyle = (t && t.mini) || '#111'; x.fillRect(tx, ty, 1, 1);
      }
      for (const b of this.buildings) {
        x.fillStyle = b.mini || (b.roof === 'slate' ? '#6c7480' : b.roof === 'tile' ? '#8a4a3a' : b.roof === 'container' ? '#3d6fa0' : '#b9b2a4');
        x.fillRect(b.x, b.y, b.w, b.h);
        if (b.door && b.id) { x.fillStyle = '#e8c76a'; x.fillRect(b.x + b.door.dx, b.y + b.h - 1, 1, 1); }
      }
      this.miniCanvas = c;
      return c;
    }
  }
  G.GameMap = GameMap;

  /* 맵 인스턴스 캐시 */
  const instances = {};
  G.getMap = function (id) {
    if (instances[id]) return instances[id];
    const def = G.data.maps[id];
    if (!def) return null;
    instances[id] = new GameMap(def);
    return instances[id];
  };
})();
