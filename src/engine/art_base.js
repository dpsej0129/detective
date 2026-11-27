'use strict';
/* =========================================================================
 * 픽셀아트 기반: 그리기 도구, 색 유틸, 바닥 타일, 건물 외관
 * 모든 그래픽은 코드로 그린다 (외부 이미지 없음).
 * ========================================================================= */
(function () {
  const G = window.G;
  const A = (G.art = G.art || {});
  const TS = 16;

  /* ---------------- 캔버스 & 펜 ---------------- */
  A.mk = function (w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, w); c.height = Math.max(1, h);
    return c;
  };
  A.pen = function (c) {
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    const P = {
      c, x,
      r(a, b, w, h, col) { if (!col || w <= 0 || h <= 0) return; x.fillStyle = col; x.fillRect(a | 0, b | 0, w | 0, h | 0); },
      p(a, b, col) { x.fillStyle = col; x.fillRect(a | 0, b | 0, 1, 1); },
      o(a, b, w, h, col) { x.fillStyle = col; x.fillRect(a, b, w, 1); x.fillRect(a, b + h - 1, w, 1); x.fillRect(a, b, 1, h); x.fillRect(a + w - 1, b, 1, h); },
      el(cx, cy, rx, ry, col) {
        x.fillStyle = col;
        for (let yy = -ry; yy <= ry; yy++) {
          const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (yy * yy) / ((ry + 0.5) * (ry + 0.5)))));
          x.fillRect(cx - w, cy + yy, w * 2 + 1, 1);
        }
      },
      ln(x0, y0, x1, y1, col) {
        x.fillStyle = col;
        let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx + dy;
        for (let i = 0; i < 400; i++) {
          x.fillRect(x0, y0, 1, 1);
          if (x0 === x1 && y0 === y1) break;
          const e2 = 2 * e;
          if (e2 >= dy) { e += dy; x0 += sx; }
          if (e2 <= dx) { e += dx; y0 += sy; }
        }
      },
      speck(R, n, cols, x0, y0, w, h) {
        x0 = x0 || 0; y0 = y0 || 0; w = w || TS; h = h || TS;
        for (let i = 0; i < n; i++) P.p(x0 + Math.floor(R() * w), y0 + Math.floor(R() * h), cols[Math.floor(R() * cols.length)]);
      },
    };
    return P;
  };

  /* ---------------- 색 ---------------- */
  function parse(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  }
  function toHex(r, g, b) {
    const c = (v) => Math.max(0, Math.min(255, Math.round(v)));
    return '#' + ((1 << 24) | (c(r) << 16) | (c(g) << 8) | c(b)).toString(16).slice(1);
  }
  A.shade = function (hex, amt) {
    const [r, g, b] = parse(hex);
    if (amt < 0) return toHex(r * (1 + amt), g * (1 + amt), b * (1 + amt));
    return toHex(r + (255 - r) * amt, g + (255 - g) * amt, b + (255 - b) * amt);
  };
  A.mix = function (h1, h2, t) {
    const a = parse(h1), b = parse(h2);
    return toHex(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
  };
  A.rgba = function (hex, a) { const [r, g, b] = parse(hex); return `rgba(${r},${g},${b},${a})`; };

  /* ---------------- 바닥 타일 ---------------- */
  const TILES = (A.TILES = {});
  function T(name, def) { def.name = name; TILES[name] = def; }

  function crack(P, R, col) {
    let x = Math.floor(R() * 12) + 2, y = Math.floor(R() * 12) + 2;
    for (let i = 0; i < 6; i++) { P.p(x, y, col); x += Math.floor(R() * 3) - 1; y += R() < 0.6 ? 1 : 0; }
  }
  function bricks(P, R, bw, bh, cols, mortar, rare, rareCol) {
    P.r(0, 0, TS, TS, mortar);
    for (let row = 0; row * bh < TS; row++) {
      const off = row % 2 ? Math.floor(bw / 2) : 0;
      for (let bx = -off; bx < TS; bx += bw) {
        let col = cols[Math.floor(R() * cols.length)];
        if (rare && R() < rare) col = rareCol;
        P.r(bx, row * bh, bw - 1, bh - 1, col);
      }
    }
  }

  /* --- 바깥 --- */
  T('asphalt', { mini: '#4f4d4a', draw(P, R) {
    P.r(0, 0, TS, TS, '#4f4d4a'); P.speck(R, 26, ['#5a5855', '#454341', '#5f5c57', '#4a4845']);
    if (R() < 0.18) crack(P, R, '#3d3b39');
  } });
  T('roadLine', { mini: '#4f4d4a', draw(P, R) { TILES.asphalt.draw(P, R); P.r(2, 7, 11, 2, '#c8b35c'); P.speck(R, 4, ['#a38f4b'], 2, 7, 11, 2); } });
  T('roadEdge', { mini: '#4f4d4a', draw(P, R) { TILES.asphalt.draw(P, R); P.r(0, 1, 16, 1, '#bdb7a6'); } });
  T('roadEdgeB', { mini: '#4f4d4a', draw(P, R) { TILES.asphalt.draw(P, R); P.r(0, 14, 16, 1, '#bdb7a6'); } });
  T('crosswalk', { mini: '#8a8780', draw(P, R) {
    TILES.asphalt.draw(P, R); P.r(1, 0, 6, 16, '#d6d0be'); P.r(9, 0, 6, 16, '#d6d0be'); P.speck(R, 10, ['#b9b3a2', '#8d8a83'], 0, 0, 16, 16);
  } });
  T('sidewalk', { mini: '#9a9182', draw(P, R) {
    bricks(P, R, 8, 4, ['#a39a88', '#978e7c', '#9d9482'], '#7b7367', 0.1, '#a66f5e');
    P.speck(R, 6, ['#8a8273', '#b0a795']);
  } });
  T('curb', { mini: '#a9a295', draw(P, R) { TILES.sidewalk.draw(P, R); P.r(0, 13, 16, 3, '#b8b1a2'); P.r(0, 15, 16, 1, '#7a7468'); } });
  T('cement', { mini: '#ada490', draw(P, R) {
    P.r(0, 0, TS, TS, '#b0a793'); P.speck(R, 22, ['#a49b87', '#bab19d', '#9e9582']);
    if (R() < 0.3) P.r(0, 15, 16, 1, '#a1987f');
    if (R() < 0.15) crack(P, R, '#8f8673');
    if (R() < 0.08) P.r(Math.floor(R() * 10) + 2, Math.floor(R() * 10) + 2, 3, 2, '#8d8573');
  } });
  T('cementD', { mini: '#9b927f', draw(P, R) {
    P.r(0, 0, TS, TS, '#9d9481'); P.speck(R, 24, ['#918875', '#a89f8b', '#877f6d']);
    if (R() < 0.2) P.el(4 + Math.floor(R() * 8), 4 + Math.floor(R() * 8), 2, 1, '#8a826f');
  } });
  T('dirt', { mini: '#8a6d4c', draw(P, R) {
    P.r(0, 0, TS, TS, '#8a6d4c'); P.speck(R, 30, ['#7d6243', '#967a58', '#735a3e', '#9c8461']);
    if (R() < 0.3) P.r(Math.floor(R() * 13), Math.floor(R() * 13), 2, 2, '#a59378');
  } });
  T('mud', { mini: '#6f5a40', draw(P, R) {
    P.r(0, 0, TS, TS, '#75603f'); P.speck(R, 30, ['#6a5638', '#806a48', '#5e4c33']);
    if (R() < 0.3) P.el(8, 8, 4, 2, '#5e4b33');
  } });
  T('field', { mini: '#b49a6e', draw(P, R) { P.r(0, 0, TS, TS, '#b49a6e'); P.speck(R, 24, ['#a88e63', '#c0a77a', '#9e8459']); } });
  T('fieldLine', { mini: '#c9b58c', draw(P, R) { TILES.field.draw(P, R); P.r(0, 7, 16, 2, '#e2dccb'); } });
  T('grass', { mini: '#7a8550', draw(P, R) {
    P.r(0, 0, TS, TS, '#7c8750'); P.speck(R, 20, ['#6f7a45', '#8a9358', '#66703f']);
    for (let i = 0; i < 4; i++) { const x = Math.floor(R() * 14), y = Math.floor(R() * 13) + 2; P.p(x, y, '#5c6638'); P.p(x + 1, y - 1, '#5c6638'); P.p(x + 2, y, '#5c6638'); }
    if (R() < 0.25) P.p(Math.floor(R() * 16), Math.floor(R() * 16), '#c9a945');
  } });
  T('gravel', { mini: '#8e877a', draw(P, R) { P.r(0, 0, TS, TS, '#8e877a'); P.speck(R, 50, ['#a29b8d', '#7a7468', '#b3ad9f', '#6f6a5f']); } });
  T('stairs', { mini: '#bdb4a0', draw(P, R) {
    P.r(0, 0, TS, TS, '#aba28e');
    for (let i = 0; i < 4; i++) { P.r(0, i * 4, 16, 1, '#cfc6b2'); P.r(0, i * 4 + 3, 16, 1, '#857d6b'); }
    P.speck(R, 8, ['#9a917e', '#bdb4a0']);
  } });
  T('blockWall', { mini: '#7d7970', solid: true, draw(P, R) {
    bricks(P, R, 8, 5, ['#959188', '#8b877e', '#9b978d'], '#6d6a63');
    P.r(0, 0, 16, 2, '#b5b1a7'); P.r(0, 2, 16, 1, '#77736b');
    P.speck(R, 6, ['#7f7b73', '#a7a399']);
  } });
  T('brickWall', { mini: '#7f4535', solid: true, draw(P, R) {
    bricks(P, R, 6, 3, ['#8e4e3c', '#7f4334', '#985643'], '#b09a80');
    P.r(0, 0, 16, 2, '#a86a55');
  } });
  T('fence', { mini: '#c6cac6', solid: true, draw(P, R) {   // 공사장 가림막
    P.r(0, 0, 16, 16, '#c8ccc8');
    for (let x = 1; x < 16; x += 4) P.r(x, 0, 1, 16, '#aeb2ae');
    P.r(0, 6, 16, 4, '#3c6fa3'); P.r(0, 6, 16, 1, '#5d8bbd');
    P.r(0, 15, 16, 1, '#8a8e8a'); P.speck(R, 6, ['#b8a888', '#9aa09a']);
  } });
  T('rail', { mini: '#6b8a5e', solid: true, draw(P, R) {   // 학교 철제 펜스
    TILES.field.draw(P, R);
    P.r(0, 3, 16, 2, '#3f6b48'); P.r(0, 12, 16, 1, '#3f6b48');
    for (let x = 1; x < 16; x += 3) P.r(x, 1, 1, 13, '#4d7f56');
  } });
  T('bush', { mini: '#4f6338', solid: true, draw(P, R) {
    TILES.grass.draw(P, R);
    P.el(8, 9, 7, 6, '#465a30'); P.el(6, 7, 4, 3, '#56703b'); P.el(11, 8, 3, 3, '#5a733e');
    P.speck(R, 8, ['#3a4c27', '#6b8547'], 2, 4, 12, 10);
  } });
  T('pit', { mini: '#2b2724', solid: true, draw(P, R) {
    P.r(0, 0, 16, 16, '#2e2925'); P.speck(R, 16, ['#3a342e', '#25211e']);
  } });
  T('pitEdge', { mini: '#5a4c3c', solid: true, draw(P, R) {
    P.r(0, 0, 16, 16, '#2e2925'); P.r(0, 0, 16, 4, '#6a5a46'); P.r(0, 4, 16, 1, '#1f1b18'); P.speck(R, 10, ['#3a342e']);
  } });
  T('ramp', { mini: '#6e5d48', draw(P, R) {
    P.r(0, 0, 16, 16, '#6e5d48');
    for (let i = 0; i < 4; i++) P.r(0, i * 4 + 2, 16, 1, '#55483a');
    P.speck(R, 10, ['#7b6a53', '#5f513f']);
  } });
  T('void', { mini: '#0d0b0a', solid: true, draw(P) { P.r(0, 0, 16, 16, '#151210'); } });

  /* --- 실내 바닥 --- */
  T('jangpan', { mini: '#d2ae5b', draw(P, R) {   // 노란 장판
    P.r(0, 0, 16, 16, '#d6b35f');
    P.speck(R, 10, ['#cca856', '#ddbd6c']);
    P.p(4, 4, '#c9a552'); P.p(12, 4, '#c9a552'); P.p(4, 12, '#c9a552'); P.p(12, 12, '#c9a552'); P.p(8, 8, '#c9a552');
    P.r(0, 15, 16, 1, '#c29d4c');
  } });
  T('wood', { mini: '#916339', draw(P, R) {
    for (let i = 0; i < 4; i++) {
      P.r(0, i * 4, 16, 4, R() < 0.5 ? '#9a6b3f' : '#8e623a');
      P.r(0, i * 4 + 3, 16, 1, '#6e4a2b');
      P.p(Math.floor(R() * 16), i * 4 + 3, '#9a6b3f');
      if (R() < 0.5) P.r(Math.floor(R() * 12), i * 4 + 1, 3, 1, '#a57446');
    }
  } });
  T('tileW', { mini: '#d6d1c3', draw(P, R) {
    P.r(0, 0, 16, 16, '#b9b3a3');
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) P.r(x * 8, y * 8, 7, 7, R() < 0.15 ? '#d2cdbe' : '#dcd7c9');
  } });
  T('tileBlue', { mini: '#7fa9b8', draw(P, R) {
    P.r(0, 0, 16, 16, '#5f8a99');
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) P.r(x * 4, y * 4, 3, 3, R() < 0.1 ? '#8fb7c4' : '#7fa9b8');
  } });
  T('check', { mini: '#7a766f', draw(P) {
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) P.r(x * 8, y * 8, 8, 8, (x + y) % 2 ? '#3b3a40' : '#c9c2b0');
  } });
  T('carpet', { mini: '#7a2f2f', draw(P, R) {
    P.r(0, 0, 16, 16, '#7a2f2f'); P.speck(R, 14, ['#6d2929', '#863834']);
    P.p(3, 3, '#a0503e'); P.p(11, 11, '#a0503e'); P.p(11, 3, '#5f2424'); P.p(3, 11, '#5f2424');
  } });
  T('concrete', { mini: '#8c877c', draw(P, R) { P.r(0, 0, 16, 16, '#8c877c'); P.speck(R, 24, ['#827d72', '#979287', '#7a756b']); } });
  T('lino', { mini: '#5f7f63', draw(P, R) {   // 관공서 초록 바닥
    P.r(0, 0, 16, 16, '#5f7f63'); P.r(0, 15, 16, 1, '#557359'); P.r(15, 0, 1, 16, '#557359'); P.speck(R, 6, ['#668a6a', '#587a5c']);
  } });
  T('darkFloor', { mini: '#2a2422', draw(P, R) { P.r(0, 0, 16, 16, '#2a2422'); P.speck(R, 10, ['#332c29', '#241f1d']); } });
  T('mat', { mini: '#6a4e36', draw(P, R) {   // 현관 매트
    P.r(0, 0, 16, 16, '#8c877c'); P.r(1, 2, 14, 12, '#6a4e36'); P.speck(R, 20, ['#5d432e', '#77583d'], 1, 2, 14, 12);
  } });
  T('genkan', { mini: '#9a958a', draw(P, R) {  // 신발 벗는 곳
    P.r(0, 0, 16, 16, '#9a958a'); P.speck(R, 20, ['#8d887d', '#a6a196']); P.r(0, 0, 16, 2, '#6e5232');
  } });
  T('wall', { mini: '#3a312a', solid: true, draw(P) { P.r(0, 0, 16, 16, '#3a312a'); } });  // 실내 벽 (맵 렌더러가 따로 그림)

  /* 타일 캔버스 캐시 (변형 4종) */
  const tileCache = {};
  A.tile = function (name, variant) {
    const key = name + ':' + (variant || 0);
    if (tileCache[key]) return tileCache[key];
    const def = TILES[name] || TILES.void;
    const c = A.mk(TS, TS);
    def.draw(A.pen(c), G.u.rng(G.u.hash(key) + 17));
    tileCache[key] = c;
    return c;
  };

  /* 실내 벽: 아래가 바닥이면 '벽면', 아니면 '벽 윗면' */
  const WALLSTYLES = {
    paper: { cap: '#3b322b', face: '#d8cdb0', pat: '#cbbf9f', base: '#6e5236', trim: '#a8956e' },
    office: { cap: '#33302c', face: '#e2ddcf', pat: '#d5d0c0', base: '#4c6b52', lower: '#5e8064', trim: '#a9b6a4' },
    tile: { cap: '#3a3836', face: '#e4e0d4', pat: '#cfcabb', base: '#7c8f96', trim: '#b6c2c6', tiles: true },
    dark: { cap: '#1e1a18', face: '#4a3f38', pat: '#40362f', base: '#2a2320', trim: '#5a4c43' },
    wood: { cap: '#3a2a1c', face: '#8a6441', pat: '#7d5a3a', base: '#4f3826', trim: '#a37b52', planks: true },
    cafe: { cap: '#2e2222', face: '#b08a6a', pat: '#9f7b5e', base: '#5a2f2f', trim: '#c9a27a' },
    neon: { cap: '#151325', face: '#2c2848', pat: '#373260', base: '#191630', trim: '#6a5fd0' },
    red: { cap: '#1a0e0e', face: '#3a1c1c', pat: '#331818', base: '#220f0f', trim: '#5a2a2a' },
  };
  A.drawWall = function (P, isFace, style, R) {
    const s = WALLSTYLES[style] || WALLSTYLES.paper;
    if (!isFace) {
      P.r(0, 0, 16, 16, s.cap);
      P.r(0, 0, 16, 1, A.shade(s.cap, 0.15));
      return;
    }
    P.r(0, 0, 16, 16, s.face);
    if (s.tiles) {
      for (let y = 0; y < 16; y += 4) { P.r(0, y, 16, 1, s.pat); }
      for (let x = 0; x < 16; x += 4) P.r(x, 0, 1, 16, s.pat);
    } else if (s.planks) {
      for (let x = 0; x < 16; x += 4) P.r(x, 0, 1, 16, s.pat);
    } else {
      for (let y = 2; y < 12; y += 4) for (let x = (y / 4) % 2 ? 2 : 0; x < 16; x += 4) P.p(x, y, s.pat);
    }
    if (s.lower) P.r(0, 9, 16, 5, s.lower);
    P.r(0, 0, 16, 2, s.cap);
    P.r(0, 13, 16, 3, s.base);
    P.r(0, 13, 16, 1, s.trim);
  };

  /* ---------------- 건물 외관 ----------------
   * b = { x, y, w, h, fh(앞면 높이), roof, wall, sign:{text,bg,fg}, door:{dx}, windows:[dx...], shutter }
   * 위쪽 (h - fh)줄은 지붕, 아래쪽 fh줄은 정면 벽. 반환: 창문 사각형 목록(밤 불빛용) */
  const ROOF = {
    slate(P, R, w, h) {
      P.r(0, 0, w, h, '#7d8590');
      for (let x = 0; x < w; x += 3) { P.r(x, 0, 1, h, '#6c7480'); P.r(x + 1, 0, 1, h, '#8b929c'); }
      for (let i = 0; i < Math.floor(w * h / 220); i++) P.r(Math.floor(R() * (w - 3)), Math.floor(R() * (h - 2)), 3, 2, '#8a6a50');
      for (let i = 0; i < Math.floor(w / 26); i++) {   // 지붕 누르는 폐타이어
        const cx = 6 + Math.floor(R() * (w - 12)), cy = 4 + Math.floor(R() * Math.max(1, h - 8));
        P.el(cx, cy, 3, 3, '#2a2a2a'); P.el(cx, cy, 1, 1, '#7d8590');
      }
      P.r(0, h - 2, w, 2, '#5b626c');
    },
    tile(P, R, w, h) {
      P.r(0, 0, w, h, '#8a4a3a');
      for (let y = 0; y < h; y += 4) {
        P.r(0, y + 3, w, 1, '#6e392c');
        for (let x = (y / 4) % 2 ? 2 : 0; x < w; x += 4) { P.p(x, y + 1, '#a35f4a'); P.p(x + 1, y + 2, '#7a4132'); }
      }
      P.r(0, 0, w, 2, '#a35f4a'); P.r(0, h - 2, w, 2, '#5a2f24');
    },
    flat(P, R, w, h, b) {
      P.r(0, 0, w, h, '#a8a196'); P.speck(R, Math.floor(w * h / 14), ['#9d968b', '#b2ab9f', '#968f84'], 0, 0, w, h);
      P.o(0, 0, w, h, '#c6c0b4'); P.o(1, 1, w - 2, h - 2, '#8c867b');
      if (b.tank !== false && w >= 48 && h >= 20) {   // 옥상 초록 물탱크
        const tx = w - 22, ty = 4;
        P.el(tx + 8, ty + 8, 7, 6, '#2f5f45'); P.el(tx + 8, ty + 7, 6, 5, '#3f7f5f'); P.el(tx + 6, ty + 5, 2, 1, '#6aa585');
      }
      if (w >= 40 && R() < 0.6) {   // TV 안테나
        const ax = 6 + Math.floor(R() * 10);
        P.r(ax, 3, 1, 10, '#555'); P.r(ax - 4, 5, 9, 1, '#555'); P.r(ax - 3, 8, 7, 1, '#555');
      }
      if (b.laundry) { P.r(8, h - 10, w - 30, 1, '#ddd'); for (let x = 10; x < w - 24; x += 7) P.r(x, h - 9, 4, 5, ['#c85a5a', '#e8e2d0', '#5a7ac8'][x % 3]); }
    },
    container(P, R, w, h) {
      P.r(0, 0, w, h, '#3d6fa0'); for (let x = 0; x < w; x += 4) P.r(x, 0, 1, h, '#335f8a');
      P.o(0, 0, w, h, '#2a4f75');
    },
    school(P, R, w, h) {
      ROOF.flat(P, R, w, h, { tank: false });
      for (let x = 12; x < w - 12; x += 60) { P.r(x, 4, 18, 10, '#7f7a70'); P.r(x + 1, 5, 16, 8, '#958f84'); }
    },
  };
  const WALL = {
    cement: { base: '#c7bda8', dark: '#a9a08b', trim: '#8f8774' },
    tileW: { base: '#e2ddd0', dark: '#c9c3b4', trim: '#9e988a', grid: '#cfc9bb' },
    brick: { base: '#9a5a45', dark: '#80483a', trim: '#6a3a2e', brick: true },
    police: { base: '#e6e4de', dark: '#cfccc4', trim: '#8f8c84', stripe: '#2f56a0' },
    container: { base: '#3d6fa0', dark: '#335f8a', trim: '#24486d', ribs: true },
    school: { base: '#e0d3b0', dark: '#c9bc98', trim: '#9e9274' },
    wood: { base: '#8a6441', dark: '#74532f', trim: '#4f3826', planks: true },
    house: { base: '#cfc4ac', dark: '#b6ab93', trim: '#8f8670' },
  };

  function windowAt(P, x, y, w, h, lit) {
    P.r(x - 1, y - 1, w + 2, h + 2, '#3a3a38');
    P.r(x, y, w, h, lit ? '#e8c87a' : '#56697c');
    if (!lit) { P.r(x, y, w, 1, '#7d92a6'); P.p(x + 1, y + 1, '#9fb3c4'); }
    P.r(x + Math.floor(w / 2), y, 1, h, '#3a3a38');
  }

  A.drawBuilding = function (ctx, b, seed) {
    const R = G.u.rng(G.u.hash('b' + b.x + ',' + b.y) + (seed || 0));
    const W = b.w * TS, H = b.h * TS, fh = b.fh || 2;
    const roofH = (b.h - fh) * TS, frontY = roofH, frontH = fh * TS;
    const c = A.mk(W, H), P = A.pen(c);
    const wins = [];
    // 지붕
    if (roofH > 0) {
      const rc = A.mk(W, roofH);
      (ROOF[b.roof] || ROOF.flat)(A.pen(rc), R, W, roofH, b);
      P.x.drawImage(rc, 0, 0);
    }
    // 정면 벽
    const ws = WALL[b.wall] || WALL.cement;
    P.r(0, frontY, W, frontH, ws.base);
    if (ws.grid) { for (let y = frontY; y < H; y += 4) P.r(0, y, W, 1, ws.grid); for (let x = 0; x < W; x += 6) P.r(x, frontY, 1, frontH, ws.grid); }
    if (ws.brick) { for (let y = frontY; y < H; y += 3) { P.r(0, y, W, 1, ws.dark); for (let x = (y / 3) % 2 ? 0 : 3; x < W; x += 6) P.r(x, y, 1, 3, ws.dark); } }
    if (ws.ribs || ws.planks) for (let x = 0; x < W; x += 4) P.r(x, frontY, 1, frontH, ws.dark);
    P.speck(R, Math.floor(W * frontH / 30), [ws.dark], 0, frontY, W, frontH);
    P.r(0, frontY, W, 2, A.shade(ws.base, -0.35));   // 처마 그림자
    P.r(0, H - 2, W, 2, ws.trim);
    if (ws.stripe) P.r(0, frontY + frontH - 9, W, 3, ws.stripe);

    // 간판
    let signRect = null;
    if (b.sign) {
      const sy = frontY + 3, sh = 10, sx = 4, sw = W - 8;
      P.r(sx - 1, sy - 1, sw + 2, sh + 2, '#2a2420');
      P.r(sx, sy, sw, sh, b.sign.bg || '#2f5d8a');
      P.r(sx, sy, sw, 1, A.shade(b.sign.bg || '#2f5d8a', 0.25));
      signRect = { x: sx, y: sy, w: sw, h: sh };
    }
    // 창문
    const doorDx = b.door ? b.door.dx : -1;
    const rowsY = [];
    for (let i = 0; i < fh; i++) rowsY.push(frontY + i * TS);
    const winList = b.windows || (() => { const l = []; for (let i = 1; i < b.w - 1; i += 2) if (i !== doorDx) l.push(i); return l; })();
    rowsY.forEach((ry, ri) => {
      const isLast = ri === fh - 1;
      if (ri === 0 && b.sign) return;   // 간판 줄
      winList.forEach((dx) => {
        if (isLast && Math.abs(dx - doorDx) < 1) return;
        const wx = dx * TS + 3, wy = ry + 4, ww = 10, wh = isLast ? 8 : 7;
        if (wy + wh > H - 2) return;
        if (b.shopfront && isLast) {
          P.r(dx * TS + 1, ry + 3, 14, 11, '#3a3a38'); P.r(dx * TS + 2, ry + 4, 12, 9, '#6d8296');
          P.r(dx * TS + 2, ry + 4, 12, 1, '#94a8ba'); P.r(dx * TS + 3, ry + 9, 10, 3, b.goods || '#c9a46a');
          wins.push({ x: dx * TS + 2, y: ry + 4, w: 12, h: 9 });
        } else {
          windowAt(P, wx, wy, ww, wh, false);
          wins.push({ x: wx, y: wy, w: ww, h: wh });
        }
      });
    });
    // 문
    if (b.door) {
      const dx = b.door.dx * TS, dy = H - TS;
      const st = b.door.style || 'glass';
      if (st === 'glass') {
        P.r(dx + 1, dy, 14, 16, '#3a3a38'); P.r(dx + 2, dy + 1, 12, 15, '#7c93a6');
        P.r(dx + 2, dy + 1, 12, 1, '#a6b9c8'); P.r(dx + 7, dy + 1, 1, 15, '#3a3a38'); P.p(dx + 6, dy + 9, '#d9c46a'); P.p(dx + 9, dy + 9, '#d9c46a');
      } else if (st === 'wood') {
        P.r(dx + 2, dy, 12, 16, '#4f3826'); P.r(dx + 3, dy + 1, 10, 15, '#7a5634'); P.r(dx + 3, dy + 7, 10, 1, '#5e4228'); P.p(dx + 11, dy + 9, '#d9c46a');
      } else if (st === 'iron') {   // 철대문 (주택)
        P.r(dx + 1, dy, 14, 16, '#2f4a3a'); for (let x = dx + 2; x < dx + 15; x += 3) P.r(x, dy + 1, 1, 15, '#3f6a52'); P.r(dx + 1, dy + 6, 14, 1, '#1f2f26');
      } else if (st === 'shutter') {
        P.r(dx, dy, 16, 16, '#8e9196'); for (let y = dy; y < dy + 16; y += 2) P.r(dx, y, 16, 1, '#74777c');
      } else if (st === 'container') {
        P.r(dx + 2, dy + 1, 12, 15, '#2a4f75'); P.r(dx + 3, dy + 2, 10, 5, '#8fb0c8'); P.p(dx + 11, dy + 10, '#ccc');
      }
      // 계단턱
      P.r(dx, H - 2, 16, 2, '#8f8774');
    }
    if (b.shutterAll) {   // 셔터 내려간 가게
      P.r(2, frontY + TS, W - 4, TS - 2, '#8e9196');
      for (let y = frontY + TS; y < H - 2; y += 2) P.r(2, y, W - 4, 1, '#74777c');
    }
    return { canvas: c, wins, signRect };
  };
})();
