'use strict';
/* =========================================================================
 * 캐릭터 픽셀아트: 걷기 스프라이트(16×24, 4방향×3프레임), 초상화(48×48, 표정), 단서 아이콘
 * 인물 데이터의 look 명세만으로 생성된다.
 *   look = { skin, hair, hairStyle, top, topStyle, bottom, bottomStyle, shoes,
 *            glasses, hat, hatColor, height, belly, beard, old, lip, acc:[...] , accent }
 * ========================================================================= */
(function () {
  const G = window.G;
  const A = G.art;
  const S = A.shade;
  const EYE = '#2a1f1a';

  function metrics(look) {
    if (look.height === 'tall') return { hT: 1, tT: 10, lT: 17 };
    if (look.height === 'short') return { hT: 4, tT: 13, lT: 18 };
    return { hT: 2, tT: 11, lT: 18 };
  }

  /* ---------------- 스프라이트 ---------------- */
  function drawLegs(P, L, m, dir, f) {
    const pants = L.bottom || '#3a3a44', shoe = L.shoes || '#2a2420';
    const bs = L.bottomStyle;
    const legEnd = 21;
    const lift = (side) => (f === 1 && side === 0) || (f === 2 && side === 1) ? 1 : 0;
    if (dir === 'left' || dir === 'right') {
      // 옆모습: 앞다리·뒷다리를 프레임마다 벌린다
      const pos = f === 0 ? [6, 7] : f === 1 ? [5, 8] : [8, 5];
      pos.forEach((x, i) => {
        const col = bs === 'skirt' ? (L.skin) : pants;
        P.r(x, m.lT, 3, legEnd - m.lT, i === 1 ? S(col, -0.18) : col);
        P.r(x, legEnd, 3, 2, shoe);
      });
    } else {
      [[5, 0], [8, 1]].forEach(([x, side]) => {
        const up = lift(side);
        const col = bs === 'skirt' ? L.skin : pants;
        P.r(x, m.lT, 3, legEnd - m.lT - up, col);
        if (bs === 'monpe') P.r(x - (side ? 0 : 1), m.lT, 4, legEnd - m.lT - up - 1, col);
        P.r(x, legEnd - up, 3, 2, shoe);
      });
    }
    if (bs === 'skirt') P.r(4, m.lT, 8, 3, pants);
  }

  function drawTorso(P, L, m, dir, f) {
    const top = L.top || '#5a6a7a', ts = L.topStyle;
    const side = dir === 'left' || dir === 'right';
    const x0 = side ? 5 : 4, w = side ? 6 : 8;
    let bottom = m.lT;
    if (ts === 'coat' || ts === 'longcoat') bottom = m.lT + 2;
    P.r(x0, m.tT, w, bottom - m.tT, top);
    if (L.belly) P.r(x0 - (side ? 0 : 1), m.tT + 2, w + (side ? 1 : 2), 3, top);
    P.r(x0 + w - 1, m.tT, 1, bottom - m.tT, S(top, -0.22));
    P.r(x0, m.tT, w, 1, S(top, 0.15));
    const sleeve = L.sleeve || top;
    // 팔
    const sw = f === 1 ? 1 : f === 2 ? -1 : 0;
    if (side) {
      const ax = dir === 'left' ? 7 + (sw > 0 ? -1 : sw < 0 ? 1 : 0) : 8 - (sw > 0 ? -1 : sw < 0 ? 1 : 0);
      P.r(ax, m.tT + 1, 2, 5, S(sleeve, -0.1));
      P.r(ax, m.tT + 6, 2, 1, L.skin);
    } else {
      P.r(3, m.tT + 1 + (dir === 'down' ? sw : -sw) * 0, 1, 5, sleeve);
      P.r(12, m.tT + 1, 1, 5, S(sleeve, -0.15));
      P.p(3, m.tT + 6 + (sw > 0 ? -1 : 0), L.skin); P.p(12, m.tT + 6 + (sw < 0 ? -1 : 0), L.skin);
    }
    if (dir !== 'down') return;
    const c = m.tT;
    switch (ts) {
      case 'coat': case 'longcoat':
        P.p(6, c, S(top, -0.3)); P.p(9, c, S(top, -0.3)); P.r(4, c + 4, 8, 1, S(top, -0.25)); P.p(7, c + 2, S(top, -0.35)); P.p(7, c + 6, S(top, -0.35)); break;
      case 'suit':
        P.r(7, c, 2, 3, '#f0ece0'); P.r(7, c + 1, 2, 4, L.tie || '#8a2a2a'); break;
      case 'shirt':
        P.r(7, c, 2, 1, '#f0ece0'); break;
      case 'jacket': case 'denim':
        P.r(7, c + 1, 1, bottom - c - 1, S(top, -0.3)); P.r(4, c + 5, 8, 1, S(top, -0.2)); break;
      case 'apron':
        P.r(5, c + 1, 6, bottom - c, L.apron || '#efe9d8'); P.r(5, c + 3, 6, 1, S(L.apron || '#efe9d8', -0.15)); break;
      case 'vest':
        P.r(6, c, 4, bottom - c, L.shirt || '#e8e2d0'); P.p(7, c + 2, S(top, -0.3)); break;
      case 'uniform':
        P.p(5, c + 1, '#d9c46a'); P.r(4, c + 5, 8, 1, '#1e1e24'); P.p(8, c + 5, '#d9c46a'); P.r(7, c, 2, 1, '#e8e2d0'); break;
      case 'running':
        P.r(6, c, 4, bottom - c, '#ece8de'); break;
      case 'hanbok':
        P.r(4, c, 8, bottom - c, '#ece8de'); P.r(7, c + 1, 2, 3, L.accent || '#b8372e'); P.r(3, c + 1, 1, 5, '#ece8de'); P.r(12, c + 1, 1, 5, '#d8d2c4'); break;
      case 'work':
        P.r(4, c + 2, 8, 1, '#d9c46a'); P.r(7, c, 2, bottom - c, S(top, -0.2)); break;
    }
  }

  function drawHead(P, L, m, dir) {
    const h = m.hT, skin = L.skin || '#e8c098', hair = L.hair || '#2a2420';
    const hs = L.hairStyle || 'short';
    const side = dir === 'left' || dir === 'right';
    const hx = side ? 4 : 4, hw = side ? 7 : 8;
    // 목
    P.r(7, m.tT - 1, 2, 1, S(skin, -0.12));
    // 머리 바탕
    P.r(hx, h + 1, hw, 7, skin); P.r(hx + 1, h, hw - 2, 9, skin);
    const bald = hs === 'bald' || hs === 'balding' || hs === 'buzz';
    if (dir === 'up') {
      if (!bald) { P.r(hx, h, hw, 8, hair); P.r(hx + 1, h - 1, hw - 2, 1, hair); }
      else { P.r(hx, h + 3, 1, 4, hs === 'buzz' ? S(hair, 0.15) : hair); P.r(hx + hw - 1, h + 3, 1, 4, hair); if (hs === 'buzz') P.r(hx + 1, h, hw - 2, 7, S(hair, 0.25)); if (hs === 'balding') P.r(hx + 1, h + 4, hw - 2, 3, hair); }
      if (hs === 'ponytail') { P.r(7, h + 7, 2, 4, hair); P.p(7, h + 6, L.accent || '#b8372e'); }
      if (hs === 'bun' || hs === 'grandma') P.el(8, h + 1, 2, 2, S(hair, -0.08));
      if (hs === 'wave') { P.r(3, h + 1, 10, 9, hair); }
      if (hs === 'bob') P.r(hx, h, hw, 9, hair);
    } else if (dir === 'down') {
      const eyeY = h + 5;
      switch (hs) {
        case 'bald': P.p(6, h + 1, S(skin, 0.3)); P.r(hx, h + 3, 1, 3, hair); P.r(hx + hw - 1, h + 3, 1, 3, hair); break;
        case 'balding': P.r(hx, h + 2, 1, 4, hair); P.r(hx + hw - 1, h + 2, 1, 4, hair); P.r(6, h, 4, 1, hair); P.p(9, h + 1, S(skin, 0.3)); break;
        case 'buzz': P.r(hx + 1, h, hw - 2, 2, S(hair, 0.25)); P.r(hx, h + 1, 1, 2, S(hair, 0.25)); P.r(hx + hw - 1, h + 1, 1, 2, S(hair, 0.25)); break;
        case 'spiky': P.r(hx, h, hw, 3, hair); P.p(5, h - 1, hair); P.p(7, h - 1, hair); P.p(9, h - 1, hair); P.p(11, h - 1, hair); P.r(hx, h + 3, 1, 2, hair); P.r(hx + hw - 1, h + 3, 1, 2, hair); P.p(6, h + 3, hair); P.p(9, h + 3, hair); break;
        case 'parted': P.r(hx, h, hw, 3, hair); P.r(hx, h + 3, 1, 3, hair); P.r(hx + hw - 1, h + 3, 1, 3, hair); P.r(5, h + 3, 3, 1, hair); P.p(9, h + 1, S(hair, 0.3)); break;
        case 'slick': P.r(hx, h, hw, 3, hair); P.r(hx, h + 3, 1, 2, hair); P.r(hx + hw - 1, h + 3, 1, 2, hair); P.p(6, h + 1, S(hair, 0.35)); P.p(7, h + 1, S(hair, 0.35)); break;
        case 'ponytail': P.r(hx, h, hw, 3, hair); P.r(hx, h + 3, 1, 3, hair); P.r(hx + hw - 1, h + 3, 1, 3, hair); P.r(5, h + 3, 2, 1, hair); break;
        case 'bun': case 'grandma': P.r(hx, h, hw, 3, hair); P.r(hx, h + 3, 1, 2, hair); P.r(hx + hw - 1, h + 3, 1, 2, hair); P.p(8, h + 1, S(hair, -0.15)); if (hs === 'grandma') P.p(6, h + 1, S(hair, -0.15)); break;
        case 'wave': P.r(3, h, 10, 3, hair); P.r(3, h + 3, 2, 7, hair); P.r(11, h + 3, 2, 7, hair); P.p(5, h + 3, hair); P.p(10, h + 3, hair); P.p(4, h + 10, hair); P.p(11, h + 10, hair); break;
        case 'bob': P.r(hx, h, hw, 3, hair); P.r(hx, h + 3, 1, 5, hair); P.r(hx + hw - 1, h + 3, 1, 5, hair); P.r(5, h + 3, 6, 1, hair); break;
        case 'perm': P.r(hx, h, hw, 3, hair); P.r(hx, h + 3, 1, 3, hair); P.r(hx + hw - 1, h + 3, 1, 3, hair); for (let x = hx; x < hx + hw; x += 2) P.p(x, h, S(hair, 0.25)); break;
        default: P.r(hx, h, hw, 3, hair); P.r(hx, h + 3, 1, 3, hair); P.r(hx + hw - 1, h + 3, 1, 3, hair); P.p(6, h + 3, hair); break;
      }
      // 눈
      P.p(6, eyeY, EYE); P.p(9, eyeY, EYE);
      if (L.old) { P.p(5, eyeY + 1, S(skin, -0.2)); P.p(10, eyeY + 1, S(skin, -0.2)); }
      if (L.beard === 'stubble') { P.r(5, h + 7, 6, 2, S(skin, -0.25)); }
      if (L.beard === 'mustache') { P.r(6, h + 7, 4, 1, hair); }
      if (L.lip) P.r(7, h + 7, 2, 1, L.lip);
      if (L.glasses) {
        const gc = L.glasses === 'horn' ? '#3a2a1a' : L.glasses === 'gold' ? '#c9a84a' : L.glasses === 'sun' ? '#1a1a1a' : '#4a4a4a';
        P.r(5, eyeY, 6, 1, gc); P.p(6, eyeY, L.glasses === 'sun' ? '#000' : '#9fc0d0'); P.p(9, eyeY, L.glasses === 'sun' ? '#000' : '#9fc0d0');
        P.p(5, eyeY - 1, gc); P.p(10, eyeY - 1, gc);
      }
    } else {
      // 옆모습 (왼쪽 기준, 오른쪽은 좌우반전)
      if (!bald) {
        P.r(6, h, 5, 4, hair); P.r(8, h + 4, 3, 3, hair); P.r(5, h, 2, 2, hair);
        if (hs === 'wave') P.r(7, h, 5, 10, hair);
        if (hs === 'bob') P.r(7, h + 4, 4, 4, hair);
        if (hs === 'ponytail') { P.r(11, h + 3, 1, 4, hair); P.p(11, h + 2, L.accent || '#b8372e'); }
        if (hs === 'bun' || hs === 'grandma') P.el(11, h + 2, 1, 1, S(hair, -0.1));
        if (hs === 'spiky') { P.p(6, h - 1, hair); P.p(8, h - 1, hair); P.p(10, h - 1, hair); }
      } else {
        P.r(9, h + 3, 2, 3, hs === 'buzz' ? S(hair, 0.25) : hair);
        if (hs === 'buzz') P.r(5, h, 6, 2, S(hair, 0.25));
      }
      P.p(5, h + 5, EYE); P.p(3, h + 6, skin);
      if (L.beard === 'stubble') P.r(4, h + 7, 4, 2, S(skin, -0.25));
      if (L.beard === 'mustache') P.r(4, h + 7, 2, 1, hair);
      if (L.glasses) { const gc = L.glasses === 'horn' ? '#3a2a1a' : L.glasses === 'gold' ? '#c9a84a' : '#4a4a4a'; P.r(4, h + 5, 4, 1, gc); P.p(5, h + 5, '#9fc0d0'); }
    }
    // 모자
    const hat = L.hat;
    if (hat) {
      const hc = L.hatColor || (hat === 'helmet' ? '#e6c22a' : hat === 'police' ? '#2a3350' : hat === 'driver' ? '#2a3350' : '#b8372e');
      P.r(3, h - 1, 10, 3, hc); P.r(4, h - 2, 8, 1, hc); P.r(4, h - 1, 3, 1, S(hc, 0.25));
      if (dir === 'down') {
        if (hat !== 'capBack') P.r(4, h + 2, 8, 1, S(hc, -0.4));
        if (hat === 'police') P.p(8, h - 1, '#d9c46a');
        if (hat === 'capBack') P.r(7, h + 2, 2, 1, S(hc, -0.3));
      } else if (dir === 'up') {
        if (hat === 'capBack') P.r(4, h + 2, 8, 1, S(hc, -0.4));
      } else {
        if (hat !== 'capBack') P.r(2, h + 2, 5, 1, S(hc, -0.4)); else P.r(10, h + 2, 3, 1, S(hc, -0.4));
      }
    }
  }

  function drawAcc(P, L, m, dir) {
    const acc = L.acc || [];
    if (dir === 'down') {
      if (acc.includes('camera')) { P.ln(5, m.tT, 7, m.tT + 3, '#2a2a2a'); P.ln(10, m.tT, 8, m.tT + 3, '#2a2a2a'); P.r(6, m.tT + 3, 4, 3, '#1e1e1e'); P.p(8, m.tT + 4, '#8fa9b8'); }
      if (acc.includes('notebook')) { P.r(11, m.tT + 4, 3, 4, '#f0ead8'); P.p(12, m.tT + 4, '#b8372e'); }
      if (acc.includes('bag')) { P.ln(4, m.tT, 11, m.tT + 6, '#7a5634'); P.r(10, m.tT + 5, 4, 4, '#8a6a45'); }
      if (acc.includes('chain')) { P.r(6, m.tT, 4, 1, '#d9c46a'); }
      if (acc.includes('cane')) { P.r(13, m.tT + 4, 1, 10, '#6e4e30'); }
      if (acc.includes('towel')) { P.r(3, m.tT + 4, 2, 3, '#f4f0e6'); }
    } else if (dir === 'up') {
      if (acc.includes('bag')) { P.ln(4, m.tT, 11, m.tT + 6, '#7a5634'); }
    } else {
      if (acc.includes('camera')) { P.r(3, m.tT + 3, 3, 3, '#1e1e1e'); }
      if (acc.includes('bag')) { P.r(8, m.tT + 4, 4, 4, '#8a6a45'); }
      if (acc.includes('cane')) { P.r(3, m.tT + 4, 1, 10, '#6e4e30'); }
    }
  }

  function spriteFrame(L, dir, f) {
    const c = A.mk(16, 24), P = A.pen(c);
    const m = metrics(L);
    const base = dir === 'right' ? 'left' : dir;
    P.x.fillStyle = 'rgba(0,0,0,0.25)'; P.el(8, 22, 5, 1, 'rgba(0,0,0,0.25)');
    drawLegs(P, L, m, base, f);
    drawTorso(P, L, m, base, f);
    drawHead(P, L, m, base);
    drawAcc(P, L, m, base);
    if (dir === 'right') {
      const c2 = A.mk(16, 24), x = c2.getContext('2d');
      x.translate(16, 0); x.scale(-1, 1); x.drawImage(c, 0, 0);
      return c2;
    }
    return c;
  }

  const spriteCache = {};
  A.sprite = function (id, look) {
    if (spriteCache[id]) return spriteCache[id];
    const L = look || (G.data.chars[id] && G.data.chars[id].look) || {};
    const out = {};
    ['down', 'up', 'left', 'right'].forEach((d) => { out[d] = [0, 1, 2].map((f) => spriteFrame(L, d, f)); });
    spriteCache[id] = out;
    return out;
  };

  /* ---------------- 초상화 (48×48) ---------------- */
  function faceRows(P, skin) {
    const rows = [];
    for (let y = 9; y <= 35; y++) {
      let hw;
      if (y < 13) hw = 6 + (y - 9) * 1.3;
      else if (y < 28) hw = 11;
      else hw = 11 - (y - 27) * 0.75;
      hw = Math.round(hw);
      rows.push([y, hw]);
      P.r(24 - hw, y, hw * 2, 1, skin);
    }
    // 그늘
    rows.forEach(([y, hw]) => { if (y > 12) P.r(24 + hw - 2, y, 2, 1, S(skin, -0.1)); });
    return rows;
  }

  function portraitHair(P, L, back) {
    const hair = L.hair || '#2a2420', hs = L.hairStyle || 'short', hl = S(hair, 0.18), hd = S(hair, -0.2);
    if (back) {   // 머리 뒤쪽 (얼굴보다 먼저)
      if (hs === 'wave') { P.el(24, 26, 17, 18, hair); P.speck(G.u.rng(3), 40, [hl, hd], 7, 10, 34, 34); }
      if (hs === 'bob') { P.r(11, 12, 26, 24, hair); P.r(11, 34, 26, 2, hd); }
      if (hs === 'ponytail') { P.r(34, 14, 6, 18, hair); P.r(35, 14, 2, 18, hl); }
      if (hs === 'bun' || hs === 'grandma') P.el(24, 6, 6, 4, hd);
      return;
    }
    switch (hs) {
      case 'bald':
        P.p(19, 11, '#fff8'); P.r(18, 12, 4, 1, S(L.skin, 0.35)); P.r(12, 18, 3, 8, hair); P.r(33, 18, 3, 8, hair); break;
      case 'balding':
        P.r(12, 16, 3, 10, hair); P.r(33, 16, 3, 10, hair); P.r(19, 9, 10, 2, hair); P.r(21, 11, 6, 1, hair); P.r(27, 12, 3, 1, S(L.skin, 0.3)); break;
      case 'buzz':
        P.r(14, 8, 20, 6, S(hair, 0.2)); P.r(12, 12, 3, 8, S(hair, 0.2)); P.r(33, 12, 3, 8, S(hair, 0.2));
        P.speck(G.u.rng(9), 30, [S(hair, 0.35), hair], 13, 8, 22, 6); break;
      case 'spiky':
        P.r(12, 7, 24, 9, hair);
        for (let x = 12; x < 36; x += 4) { P.r(x, 3, 2, 4, hair); P.p(x + 2, 5, hair); }
        P.r(12, 16, 3, 7, hair); P.r(33, 16, 3, 7, hair); P.r(16, 15, 4, 3, hair); P.r(24, 15, 5, 3, hair);
        P.r(15, 8, 6, 1, hl); break;
      case 'parted':
        P.r(12, 6, 24, 9, hair); P.r(11, 10, 3, 14, hair); P.r(34, 10, 3, 14, hair);
        P.r(14, 15, 10, 3, hair); P.r(14, 18, 5, 1, hair); P.r(28, 15, 6, 2, hair);
        P.r(25, 7, 1, 7, hl); P.r(16, 8, 7, 1, hl); break;
      case 'slick':
        P.r(12, 6, 24, 8, hair); P.r(12, 12, 3, 10, hair); P.r(33, 12, 3, 10, hair); P.r(14, 13, 20, 2, hair);
        P.r(17, 8, 8, 1, hl); P.r(28, 8, 4, 1, hl); P.r(20, 6, 1, 7, S(L.skin, -0.1)); break;
      case 'ponytail':
        P.r(12, 6, 24, 8, hair); P.r(11, 10, 3, 16, hair); P.r(34, 10, 3, 14, hair); P.r(14, 14, 9, 3, hair); P.r(29, 14, 5, 2, hair);
        P.r(15, 8, 8, 1, hl); P.r(34, 12, 3, 2, L.accent || '#b8372e'); break;
      case 'bun': case 'grandma':
        P.r(12, 7, 24, 7, hair); P.r(11, 11, 3, 10, hair); P.r(34, 11, 3, 10, hair); P.r(14, 13, 20, 2, hair);
        for (let x = 14; x < 34; x += 3) P.p(x, 9, hd);
        if (hs === 'grandma') { P.r(18, 4, 12, 3, L.accent || '#7a6a9a'); } break;
      case 'wave':
        P.el(24, 12, 14, 7, hair); P.r(9, 12, 6, 26, hair); P.r(33, 12, 6, 26, hair); P.r(14, 13, 8, 5, hair); P.r(28, 13, 6, 4, hair);
        P.speck(G.u.rng(5), 30, [hl, hd], 9, 6, 30, 30); P.r(15, 8, 8, 1, hl); break;
      case 'bob':
        P.r(11, 6, 26, 9, hair); P.r(11, 14, 4, 20, hair); P.r(33, 14, 4, 20, hair); P.r(15, 14, 18, 4, hair);
        P.r(15, 8, 9, 1, hl); P.r(11, 33, 26, 1, hd); break;
      case 'perm':
        P.r(12, 6, 24, 9, hair); P.r(11, 10, 3, 12, hair); P.r(34, 10, 3, 12, hair);
        for (let y = 6; y < 15; y += 2) for (let x = 12 + (y % 4 ? 1 : 0); x < 36; x += 3) P.p(x, y, hl);
        P.r(15, 14, 18, 2, hair); break;
      default:
        P.r(12, 6, 24, 9, hair); P.r(11, 10, 3, 13, hair); P.r(34, 10, 3, 13, hair); P.r(14, 14, 7, 3, hair); P.r(26, 14, 7, 2, hair);
        P.r(16, 8, 7, 1, hl);
    }
  }

  function portraitHat(P, L) {
    const hat = L.hat; if (!hat) return;
    const hc = L.hatColor || (hat === 'helmet' ? '#e6c22a' : hat === 'police' || hat === 'driver' ? '#2a3350' : '#b8372e');
    if (hat === 'helmet') {
      P.el(24, 11, 14, 8, hc); P.r(9, 14, 30, 3, S(hc, -0.25)); P.r(17, 5, 8, 2, S(hc, 0.3)); P.r(22, 3, 4, 10, S(hc, 0.12));
    } else if (hat === 'capBack') {
      P.el(24, 10, 13, 6, hc); P.r(11, 11, 26, 4, hc); P.r(21, 14, 6, 2, S(hc, -0.3)); P.r(17, 6, 6, 1, S(hc, 0.3));
    } else {
      P.r(11, 5, 26, 9, hc); P.r(10, 8, 28, 5, hc); P.r(13, 13, 22, 3, '#151515'); P.r(12, 4, 24, 2, S(hc, 0.15));
      if (hat === 'police') { P.r(21, 6, 6, 5, '#d9c46a'); P.r(22, 7, 4, 3, '#b8372e'); P.r(10, 11, 28, 1, '#d9c46a'); }
      if (hat === 'driver') { P.r(10, 11, 28, 1, '#c9c5bb'); }
    }
  }

  function portraitClothes(P, L) {
    const top = L.top || '#5a6a7a', ts = L.topStyle, skin = L.skin;
    // 목
    P.r(20, 33, 8, 6, S(skin, -0.12));
    // 어깨
    const y0 = 38;
    P.r(8, y0 + 2, 32, 8, top); P.r(10, y0, 28, 2, top); P.r(6, y0 + 4, 36, 6, top);
    if (L.belly) P.r(4, y0 + 6, 40, 4, top);
    P.r(8, y0, 32, 1, S(top, 0.2));
    switch (ts) {
      case 'coat': case 'longcoat':
        P.r(14, y0, 6, 10, S(top, -0.15)); P.r(28, y0, 6, 10, S(top, -0.15)); P.ln(20, y0, 23, 47, S(top, -0.4)); P.ln(28, y0, 25, 47, S(top, -0.4));
        P.r(21, y0, 6, 4, L.shirt || '#e8e2d0'); break;
      case 'suit':
        P.r(20, y0, 8, 10, L.shirt || '#f0ece0'); P.r(23, y0 + 1, 2, 9, L.tie || '#8a2a2a'); P.r(22, y0, 4, 2, L.tie || '#8a2a2a');
        P.ln(19, y0, 23, 47, S(top, -0.3)); P.ln(28, y0, 25, 47, S(top, -0.3)); break;
      case 'shirt':
        P.r(19, y0 - 1, 4, 3, S(top, 0.25)); P.r(25, y0 - 1, 4, 3, S(top, 0.25)); P.r(23, y0, 2, 10, S(top, -0.15)); break;
      case 'jacket':
        P.r(17, y0 - 1, 14, 3, S(top, -0.2)); P.r(23, y0 + 1, 2, 9, S(top, -0.35)); P.r(19, y0, 10, 2, L.shirt || '#d8d2c4'); break;
      case 'denim':
        P.r(17, y0 - 1, 14, 3, S(top, 0.15)); P.r(23, y0 + 1, 2, 9, S(top, -0.3)); P.r(14, y0 + 4, 5, 3, S(top, -0.15)); P.r(29, y0 + 4, 5, 3, S(top, -0.15)); P.r(20, y0, 8, 2, L.shirt || '#3a3a3a'); break;
      case 'apron':
        P.r(16, y0 + 2, 16, 8, L.apron || '#efe9d8'); P.r(16, y0 + 2, 1, 8, S(L.apron || '#efe9d8', -0.2)); P.r(31, y0 + 2, 1, 8, S(L.apron || '#efe9d8', -0.2));
        P.r(19, y0 - 1, 10, 3, L.shirt || S(top, 0.2)); break;
      case 'vest':
        P.r(19, y0, 10, 10, L.shirt || '#e8e2d0'); P.ln(19, y0, 22, 47, S(top, -0.3)); P.ln(28, y0, 25, 47, S(top, -0.3));
        P.r(13, y0 + 5, 4, 3, S(top, -0.2)); P.r(31, y0 + 5, 4, 3, S(top, -0.2)); break;
      case 'uniform':
        P.r(19, y0 - 1, 4, 3, S(top, 0.2)); P.r(25, y0 - 1, 4, 3, S(top, 0.2)); P.r(23, y0, 2, 10, S(top, -0.3));
        P.r(13, y0 + 3, 5, 3, '#d9c46a'); P.r(31, y0 + 2, 4, 2, '#c9c5bb'); P.r(10, y0 + 1, 6, 2, S(top, -0.2)); P.r(32, y0 + 1, 6, 2, S(top, -0.2)); break;
      case 'running':
        P.r(16, y0, 16, 10, '#ece8de'); P.r(19, y0, 10, 2, S(skin, -0.1)); P.r(14, y0, 3, 10, S(top, -0.1)); P.r(31, y0, 3, 10, S(top, -0.1)); break;
      case 'hanbok':
        P.r(8, y0, 32, 10, '#ece8de'); P.ln(18, y0, 26, 46, '#c9c3b4'); P.r(24, y0 + 4, 3, 6, L.accent || '#b8372e'); P.r(27, y0 + 5, 4, 2, L.accent || '#b8372e'); break;
      case 'work':
        P.r(8, y0 + 4, 32, 2, '#d9c46a'); P.r(19, y0 - 1, 10, 3, S(top, -0.2)); P.r(23, y0, 2, 10, S(top, -0.3)); break;
    }
    const acc = L.acc || [];
    if (acc.includes('camera')) { P.ln(15, y0, 20, 45, '#2a2a2a'); P.ln(33, y0, 28, 45, '#2a2a2a'); P.r(18, 43, 12, 5, '#1e1e1e'); P.el(24, 45, 2, 2, '#4a5a68'); P.p(23, 44, '#9fc0d0'); P.r(19, 43, 3, 1, '#555'); }
    if (acc.includes('chain')) { P.r(19, y0, 10, 1, '#d9c46a'); P.p(24, y0 + 1, '#d9c46a'); }
    if (acc.includes('bag')) { P.ln(10, y0 + 1, 34, 47, '#7a5634'); P.ln(11, y0 + 1, 35, 47, '#8a6a45'); }
    if (acc.includes('notebook')) { P.r(33, 41, 7, 7, '#f0ead8'); P.r(33, 41, 7, 1, '#b8372e'); P.r(34, 43, 5, 1, '#999'); }
    if (acc.includes('towel')) { P.r(9, 39, 8, 4, '#f4f0e6'); P.r(9, 42, 8, 1, '#d8d2c4'); }
  }

  function portraitFace(P, L, expr) {
    const skin = L.skin || '#e8c098', hair = L.hair || '#2a2420';
    const brow = L.brow || (L.hairStyle === 'bald' || L.old ? S(hair, -0.1) : S(hair, -0.15));
    const lx = 16, rx = 27, ey = 21;
    // 귀
    P.r(11, 20, 3, 7, S(skin, -0.08)); P.r(34, 20, 3, 7, S(skin, -0.12)); P.p(12, 22, S(skin, -0.25)); P.p(35, 22, S(skin, -0.3));
    if (L.earring) { P.r(12, 27, 2, 2, L.earring); P.r(35, 27, 2, 2, L.earring); }
    // 눈썹
    const bOff = { angry: [1, -1], sad: [-1, 1], surprise: [-1, -1], think: [0, -1], shock: [-1, -1] }[expr] || [0, 0];
    const by = 17;
    P.r(lx, by - (expr === 'surprise' || expr === 'shock' ? 1 : 0), 5, 1, brow); P.r(rx, by - (expr === 'surprise' || expr === 'shock' ? 1 : 0), 5, 1, brow);
    if (bOff[0]) { P.p(lx + (bOff[0] > 0 ? 4 : 0), by + 1, brow); P.p(rx + (bOff[0] > 0 ? 0 : 4), by + 1, brow); }
    if (L.thickBrow) { P.r(lx, by + 1, 5, 1, brow); P.r(rx, by + 1, 5, 1, brow); }
    // 눈
    const narrow = L.eye === 'narrow' || L.old;
    const drawEye = (x) => {
      if (expr === 'smile') { P.r(x, ey + 1, 5, 1, EYE); P.p(x, ey + 2, EYE); P.p(x + 4, ey + 2, EYE); return; }
      if (expr === 'sad') { P.r(x, ey + 1, 5, 1, EYE); P.r(x + 1, ey + 2, 3, 1, EYE); return; }
      if (narrow && expr !== 'surprise' && expr !== 'shock') { P.r(x, ey + 1, 5, 1, EYE); P.r(x + 1, ey + 2, 3, 1, '#4a3a30'); return; }
      P.r(x, ey, 5, 1, EYE);
      P.r(x, ey + 1, 5, 2, '#f4efe6');
      const iy = expr === 'shock' ? ey + 1 : ey + 1;
      P.r(x + 1 + (expr === 'think' ? 1 : 0), iy, 3, expr === 'surprise' || expr === 'shock' ? 2 : 2, L.iris || '#3a2a20');
      P.p(x + 1 + (expr === 'think' ? 1 : 0), iy, '#f8f4ec');
      if (expr === 'surprise' || expr === 'shock') P.r(x, ey + 3, 5, 1, '#f4efe6');
      if (expr === 'angry') { P.r(x, ey, 5, 1, EYE); P.p(x + (x === lx ? 4 : 0), ey + 1, EYE); }
    };
    drawEye(lx); drawEye(rx);
    if (L.old) { P.r(lx, ey + 4, 4, 1, S(skin, -0.16)); P.r(rx + 1, ey + 4, 4, 1, S(skin, -0.16)); P.ln(18, 29, 20, 31, S(skin, -0.16)); P.ln(30, 29, 28, 31, S(skin, -0.16)); P.r(19, 14, 10, 1, S(skin, -0.1)); }
    // 안경
    if (L.glasses) {
      const gc = L.glasses === 'horn' ? '#3a2a1a' : L.glasses === 'gold' ? '#b8963a' : L.glasses === 'sun' ? '#151515' : '#4a4a4a';
      if (L.glasses === 'sun') { P.r(lx - 1, ey - 1, 7, 5, gc); P.r(rx - 1, ey - 1, 7, 5, gc); P.p(lx, ey, '#555'); }
      else {
        P.o(lx - 1, ey - 1, 7, 5, gc); P.o(rx - 1, ey - 1, 7, 5, gc);
        if (L.glasses === 'horn') { P.r(lx - 1, ey - 1, 7, 2, gc); P.r(rx - 1, ey - 1, 7, 2, gc); }
        if (L.glasses === 'round') { P.p(lx - 1, ey - 1, skin); P.p(lx + 5, ey - 1, skin); P.p(rx - 1, ey - 1, skin); P.p(rx + 5, ey - 1, skin); P.p(lx - 1, ey + 3, skin); P.p(lx + 5, ey + 3, skin); P.p(rx - 1, ey + 3, skin); P.p(rx + 5, ey + 3, skin); }
        P.r(lx + 6, ey, 4, 1, gc);
        P.p(lx, ey, 'rgba(255,255,255,0.6)'); P.p(rx, ey, 'rgba(255,255,255,0.6)');
      }
    }
    // 코
    P.r(23, 25, 2, 2, S(skin, -0.14)); P.r(22, 27, 4, 1, S(skin, -0.2));
    // 수염
    if (L.beard === 'stubble') { P.speck(G.u.rng(4), 40, [S(skin, -0.28), S(skin, -0.22)], 15, 28, 18, 8); }
    if (L.beard === 'mustache') { P.r(19, 28, 10, 2, hair); P.p(18, 30, hair); P.p(29, 30, hair); }
    // 입
    const mc = L.lip || '#8a4a3a';
    switch (expr) {
      case 'smile': P.r(20, 30, 8, 1, mc); P.p(19, 29, mc); P.p(28, 29, mc); if (!L.beard) P.r(21, 31, 6, 1, '#d8a090'); break;
      case 'angry': P.r(20, 31, 8, 1, mc); P.p(19, 32, mc); P.p(28, 32, mc); break;
      case 'sad': P.r(21, 31, 6, 1, mc); P.p(20, 32, mc); P.p(27, 32, mc); break;
      case 'surprise': case 'shock': P.r(22, 30, 4, 3, '#5a2a22'); P.r(22, 30, 4, 1, mc); break;
      case 'think': P.r(22, 31, 5, 1, mc); break;
      default: P.r(21, 31, 6, 1, mc);
    }
    if (expr === 'sweat' || expr === 'shock') { P.r(36, 12, 2, 4, '#9fd0f0'); P.r(37, 16, 1, 1, '#9fd0f0'); P.p(36, 12, '#fff'); }
    if (L.blush || expr === 'smile' && L.lip) { P.r(15, 26, 4, 1, 'rgba(225,120,110,0.45)'); P.r(29, 26, 4, 1, 'rgba(225,120,110,0.45)'); }
  }

  const portraitCache = {};
  A.portrait = function (id, expr) {
    expr = expr || 'n';
    const key = id + ':' + expr;
    if (portraitCache[key]) return portraitCache[key];
    const ch = G.data.chars[id];
    const c = A.mk(48, 48), P = A.pen(c);
    if (!ch || id === '?') {   // 실루엣
      P.el(24, 22, 11, 13, '#1a1614'); P.r(8, 38, 32, 10, '#1a1614'); P.r(20, 32, 8, 7, '#1a1614');
      P.r(22, 14, 4, 2, '#3a332e'); P.r(23, 19, 2, 6, '#3a332e'); P.r(23, 27, 2, 2, '#3a332e');
    } else {
      const L = ch.look;
      portraitHair(P, L, true);
      faceRows(P, L.skin || '#e8c098');
      portraitClothes(P, L);
      portraitFace(P, L, expr);
      portraitHair(P, L, false);
      portraitHat(P, L);
    }
    portraitCache[key] = c;
    return c;
  };

  /* ---------------- 단서 아이콘 (16×16) ---------------- */
  const ICONS = {
    ashtray(P) { P.el(8, 10, 6, 3, '#7aa0ae'); P.el(8, 9, 5, 2, '#b8d4dc'); P.el(8, 9, 3, 1, '#7aa0ae'); P.p(12, 8, '#8a2a2a'); P.p(13, 9, '#8a2a2a'); },
    foot(P) { P.r(4, 3, 5, 7, '#6a5238'); P.r(5, 11, 3, 3, '#6a5238'); P.r(9, 6, 4, 6, '#7d6243'); P.p(5, 5, '#b8a888'); P.p(7, 7, '#b8a888'); },
    video(P) { P.r(2, 4, 12, 8, '#1e1e1e'); P.r(3, 5, 10, 3, '#e8e2d0'); P.el(5, 10, 1, 1, '#777'); P.el(11, 10, 1, 1, '#777'); P.r(2, 3, 12, 1, '#d4a017'); },
    vcr(P) { P.r(1, 5, 14, 6, '#1e1e1e'); P.r(2, 7, 6, 2, '#2a4a2a'); P.r(3, 7, 1, 2, '#5af05a'); P.r(5, 7, 2, 2, '#5af05a'); P.r(10, 7, 4, 1, '#555'); },
    calendar(P) { P.r(3, 2, 10, 12, '#f6f2e6'); P.r(3, 2, 10, 3, '#c8372e'); for (let y = 6; y < 13; y += 2) for (let x = 4; x < 12; x += 2) P.p(x, y, '#777'); P.o(7, 7, 3, 3, '#c8372e'); },
    envelope(P) { P.r(2, 4, 12, 8, '#e8dcbc'); P.ln(2, 4, 8, 8, '#a8986c'); P.ln(13, 4, 8, 8, '#a8986c'); P.r(9, 9, 4, 2, '#c8372e'); },
    cig(P) { P.r(2, 9, 10, 2, '#f4f0e6'); P.r(9, 9, 3, 2, '#d8a050'); P.r(2, 9, 1, 2, '#c8372e'); P.p(13, 7, '#bbb'); P.p(14, 5, '#ccc'); },
    paper(P) { P.r(3, 2, 10, 12, '#f6f2e6'); P.o(3, 2, 10, 12, '#a8986c'); for (let y = 5; y < 12; y += 2) P.r(5, y, 6, 1, '#888'); P.el(11, 11, 1, 1, '#c8372e'); },
    photo(P) { P.r(2, 3, 12, 10, '#f4f0e6'); P.r(3, 4, 10, 7, '#3a2a20'); P.r(4, 7, 4, 4, '#d86a2a'); P.r(5, 6, 2, 2, '#f0a050'); P.ln(10, 4, 13, 11, '#f4f0e6'); },
    photoTorn(P) { P.r(3, 3, 9, 9, '#3a2a20'); P.r(4, 7, 4, 4, '#d86a2a'); P.r(5, 6, 2, 2, '#f0a050'); P.ln(12, 3, 9, 8, '#f4f0e6'); P.ln(9, 8, 12, 12, '#f4f0e6'); P.r(3, 12, 9, 1, '#f4f0e6'); },
    pager(P) { P.r(3, 4, 10, 8, '#2a2a2a'); P.r(4, 5, 8, 3, '#8ab08a'); P.r(5, 6, 6, 1, '#2a3a2a'); P.r(5, 9, 2, 2, '#555'); P.r(9, 9, 2, 2, '#555'); },
    person(P) { P.el(8, 5, 3, 3, '#7a5a3a'); P.r(4, 9, 8, 5, '#7a5a3a'); P.r(10, 2, 5, 4, '#f4f0e6'); P.p(11, 3, '#555'); P.p(13, 3, '#555'); P.p(11, 6, '#f4f0e6'); },
    bulb(P) { P.el(8, 6, 4, 4, '#f0d050'); P.el(7, 5, 1, 1, '#fff8d0'); P.r(6, 10, 4, 3, '#999'); P.r(6, 11, 4, 1, '#777'); P.p(2, 3, '#f0d050'); P.p(14, 3, '#f0d050'); P.p(1, 7, '#f0d050'); P.p(15, 7, '#f0d050'); },
    bottle(P) { P.r(4, 5, 4, 9, '#5a9a6a'); P.r(5, 2, 2, 3, '#5a9a6a'); P.r(9, 8, 4, 6, '#d8e8e0'); P.r(4, 8, 4, 3, '#e8e2d0'); },
    pill(P) { P.r(3, 3, 10, 10, '#f0ead8'); P.r(3, 3, 10, 2, '#5a7ac8'); P.el(8, 9, 2, 2, '#f4f0e6'); P.ln(3, 13, 6, 10, '#5a4a3a'); P.ln(6, 10, 4, 13, '#3a2a1a'); },
    cap(P) { P.el(8, 8, 5, 5, '#1e1e1e'); P.el(8, 8, 3, 3, '#2e2e2e'); P.r(6, 8, 5, 1, '#555'); },
    chip(P) { P.el(6, 9, 3, 3, '#b8372e'); P.el(10, 7, 3, 3, '#2f56a0'); P.el(10, 7, 1, 1, '#f4f0e6'); P.r(2, 12, 8, 3, '#f0ead8'); },
    notebook(P) { P.r(3, 2, 10, 12, '#6e4e30'); P.r(4, 3, 8, 10, '#e8dcbc'); P.r(3, 2, 1, 12, '#4a331f'); P.r(5, 5, 6, 1, '#888'); P.r(5, 7, 5, 1, '#888'); },
    sched(P) { P.r(2, 2, 12, 12, '#f0ead8'); P.r(2, 2, 12, 3, '#2f8a5a'); for (let y = 6; y < 13; y += 2) { P.r(3, y, 4, 1, '#555'); P.r(9, y, 4, 1, '#555'); } },
    fax(P) { P.r(2, 7, 12, 6, '#c9c5bb'); P.r(4, 2, 8, 6, '#f6f2e6'); P.r(5, 4, 6, 1, '#888'); P.r(3, 9, 3, 2, '#555'); },
    tape(P) { P.r(2, 4, 12, 8, '#d8d2c4'); P.r(3, 5, 10, 3, '#b8372e'); P.el(5, 9, 1, 1, '#333'); P.el(11, 9, 1, 1, '#333'); P.r(6, 9, 4, 2, '#555'); },
    news(P) { P.r(2, 3, 12, 10, '#e8e0c8'); P.r(3, 4, 10, 2, '#333'); P.r(3, 7, 4, 5, '#999'); P.r(8, 7, 5, 1, '#777'); P.r(8, 9, 5, 1, '#777'); P.r(8, 11, 4, 1, '#777'); },
    key(P) { P.el(5, 8, 3, 3, '#d9c46a'); P.el(5, 8, 1, 1, '#6e5236'); P.r(8, 8, 6, 1, '#d9c46a'); P.r(12, 9, 1, 2, '#d9c46a'); P.r(10, 9, 1, 2, '#d9c46a'); },
    camera(P) { P.r(2, 5, 12, 8, '#1e1e1e'); P.r(4, 4, 4, 1, '#333'); P.el(8, 9, 3, 3, '#4a5a68'); P.el(8, 9, 1, 1, '#9fc0d0'); P.r(11, 6, 2, 1, '#ddd'); },
    acid(P) { P.r(4, 4, 8, 10, '#8a7a5a'); P.r(5, 2, 6, 2, '#333'); P.r(5, 7, 6, 4, '#f0ead8'); P.r(6, 8, 4, 1, '#c8372e'); },
    letter(P) { P.r(3, 2, 10, 12, '#f4ecd8'); P.r(5, 4, 6, 1, '#4a3a8a'); P.r(5, 6, 5, 1, '#4a3a8a'); P.r(5, 8, 6, 1, '#4a3a8a'); P.r(5, 10, 3, 1, '#4a3a8a'); },
    phone(P) { P.r(3, 6, 10, 7, '#1e1e1e'); P.r(2, 4, 12, 3, '#2e2e2e'); P.el(8, 10, 2, 2, '#777'); },
    window(P) { P.r(2, 2, 12, 12, '#6e5236'); P.r(3, 3, 10, 10, '#e8dcbc'); P.r(3, 3, 10, 4, '#f4ecd8'); P.r(8, 3, 1, 10, '#6e5236'); },
    yeontan(P) { P.r(3, 5, 10, 9, '#1e1e1e'); P.el(8, 5, 5, 2, '#3a3a3a'); P.p(6, 5, '#777'); P.p(10, 5, '#777'); P.p(8, 4, '#777'); P.p(8, 6, '#777'); },
    receipt(P) { P.r(4, 1, 8, 14, '#f6f2e6'); for (let y = 3; y < 12; y += 2) P.r(5, y, 6, 1, '#888'); P.ln(4, 15, 6, 13, '#f6f2e6'); P.r(9, 12, 2, 2, '#c8372e'); },
    question(P) { P.r(5, 3, 6, 2, '#e8c76a'); P.r(10, 4, 2, 4, '#e8c76a'); P.r(7, 7, 3, 2, '#e8c76a'); P.r(7, 10, 3, 2, '#e8c76a'); P.r(7, 13, 3, 2, '#e8c76a'); },
  };
  const iconCache = {};
  A.icon = function (name) {
    if (iconCache[name]) return iconCache[name];
    const c = A.mk(16, 16);
    (ICONS[name] || ICONS.question)(A.pen(c));
    iconCache[name] = c;
    return c;
  };
  A.iconFor = function (item) {
    if (!item) return A.icon('question');
    if (item.icon) return A.icon(item.icon);
    return A.icon(item.kind === '증언' ? 'person' : item.kind === '추론' ? 'bulb' : 'paper');
  };
})();
