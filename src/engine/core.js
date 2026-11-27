'use strict';
/* =========================================================================
 * 달무리 — 엔진 코어
 * 전역 네임스페이스(G), 데이터 정의 API, 유틸, 장면(scene) 스택, 조건식, 텍스트 도구
 * 일반 <script>로 로드되므로 file:// 에서도 동작한다.
 * ========================================================================= */
(function () {
  const G = (window.G = window.G || {});

  G.W = 480;            // 가상 해상도 (가로)
  G.H = 270;            // 가상 해상도 (세로)
  G.TS = 16;            // 타일 크기(px)
  G.FONT = '"Apple SD Gothic Neo","Malgun Gothic","맑은 고딕","Noto Sans KR","Noto Sans CJK KR",' +
    '"NanumGothic","Nanum Gothic","WenQuanYi Zen Hei",sans-serif';
  G.PHASES = ['아침', '낮', '저녁', '밤'];
  G.PHASE_CLOCK = ['07:00', '11:00', '17:00', '20:00'];
  G.DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  G.DEBUG = /[?&]debug/.test(location.search);

  /* ---------------- 데이터 저장소 & 정의 API ---------------- */
  G.data = { chars: {}, clues: {}, deds: {}, maps: {}, dlg: {}, chapters: {}, views: {}, banter: [] };
  G.def = {
    char(id, d) { d.id = id; G.data.chars[id] = d; return d; },
    clue(id, d) {
      d.id = id;
      d.kind = d.kind || (id[0] === 'T' ? '증언' : '물증');
      G.data.clues[id] = d; return d;
    },
    ded(id, d) { d.id = id; d.kind = '추론'; G.data.deds[id] = d; return d; },
    map(id, d) { d.id = id; G.data.maps[id] = d; return d; },
    dlg(id, steps) { G.data.dlg[id] = steps; return steps; },
    dlgs(obj) { Object.assign(G.data.dlg, obj); },
    chapter(n, d) { d.n = n; G.data.chapters[n] = d; return d; },
    view(id, fn) { G.data.views[id] = fn; },
    banter(list) { G.data.banter.push(...list); },
  };

  /* ---------------- 유틸 ---------------- */
  G.u = {
    clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
    lerp: (a, b, t) => a + (b - a) * t,
    ease: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    rng(seed) {
      let s = (seed >>> 0) || 0x9e3779b9;
      return () => {
        s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
        return s / 4294967296;
      };
    },
    hash(str) {
      let h = 2166136261;
      str = String(str);
      for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
      return h >>> 0;
    },
    pick(arr, r) { return arr[Math.floor((r ? r() : Math.random()) * arr.length)]; },
    copy(o) { return JSON.parse(JSON.stringify(o)); },
  };

  /* ---------------- 이벤트 버스 ---------------- */
  const handlers = {};
  G.on = (name, fn) => { (handlers[name] = handlers[name] || []).push(fn); };
  G.emit = (name, ...args) => {
    (handlers[name] || []).forEach((fn) => {
      try { fn(...args); } catch (e) { console.error('[event ' + name + ']', e); }
    });
  };

  /* ---------------- 장면 스택 ----------------
   * scene: { update(dt, isTop), draw(ctx), enter(), exit(), opaque }
   * 맨 위 장면만 입력을 받는다. opaque 장면 아래는 그리지 않는다. */
  G.scenes = [];
  G.push = (s) => { G.scenes.push(s); if (s.enter) s.enter(); return s; };
  G.pop = (s) => {
    const i = s ? G.scenes.lastIndexOf(s) : G.scenes.length - 1;
    if (i >= 0) { const [r] = G.scenes.splice(i, 1); if (r.exit) r.exit(); return r; }
    return null;
  };
  G.top = () => G.scenes[G.scenes.length - 1];
  G.clearScenes = () => { while (G.scenes.length) G.pop(); };
  G.findScene = (pred) => G.scenes.find(pred);

  /* ---------------- 조건식 ----------------
   * 문자열: 'C1-02 & !flag_x | phase:낮'
   *   C1-02 / T1-04 / R1-3   : 단서·추론 보유
   *   T2-01@3               : 증언 단계 3 이상
   *   phase:낮 / phase:2     : 현재 시간대
   *   ch:1, ch>=2           : 챕터
   *   map:town              : 현재 맵
   *   met:dc                : 만난 인물
   *   obj:id / done:id      : 목표 진행 중 / 완료
   *   quiz:1.Q2             : 퀴즈 정답
   *   그 외                 : 플래그
   * 함수: (G) => boolean, 배열: 모두 참 */
  function atom(a) {
    const st = G.st;
    if (!st) return false;
    let m;
    if ((m = /^([CT]\d-\d+)@(\d+)$/.exec(a))) {
      const c = st.clues[m[1]]; return !!c && (c.stage || 0) >= +m[2];
    }
    if (/^[CT]\d-\d+$/.test(a)) return !!st.clues[a];
    if (/^R\d-\d+$/.test(a)) return !!st.deds[a];
    if ((m = /^phase:(.+)$/.exec(a))) {
      const v = m[1];
      return /^\d$/.test(v) ? st.phase === +v : G.PHASES[st.phase] === v;
    }
    if ((m = /^ch(>=|<=|>|<|:)(\d+)$/.exec(a))) {
      const n = +m[2], c = st.chapter;
      return m[1] === ':' ? c === n : m[1] === '>=' ? c >= n : m[1] === '<=' ? c <= n : m[1] === '>' ? c > n : c < n;
    }
    if ((m = /^map:(.+)$/.exec(a))) return st.map === m[1];
    if ((m = /^met:(.+)$/.exec(a))) return !!st.met[m[1]];
    if ((m = /^obj:(.+)$/.exec(a))) return st.obj.active.includes(m[1]);
    if ((m = /^done:(.+)$/.exec(a))) return !!st.obj.done[m[1]];
    if ((m = /^quiz:(\d+)\.(\w+)$/.exec(a))) {
      const q = st.quiz[m[1]]; return !!(q && q[m[2]] && q[m[2]].ok);
    }
    if (a === 'true') return true;
    if (a === 'false') return false;
    return !!st.flags[a];
  }
  G.cond = function cond(c) {
    if (c == null || c === '') return true;
    if (typeof c === 'function') { try { return !!c(G); } catch (e) { console.error(e); return false; } }
    if (Array.isArray(c)) return c.every(cond);
    return String(c).split('|').some((part) =>
      part.split('&').every((raw) => {
        let s = raw.trim(), neg = false;
        while (s[0] === '!') { neg = !neg; s = s.slice(1).trim(); }
        const v = atom(s);
        return neg ? !v : v;
      })
    );
  };

  /* ---------------- 텍스트 ---------------- */
  G.font = (size, bold) => (bold ? 'bold ' : '') + size + 'px ' + G.FONT;
  G.text = function (ctx, s, x, y, o) {
    o = o || {};
    ctx.font = G.font(o.size || 9, o.bold);
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = o.base || 'top';
    if (o.shadow) {
      ctx.fillStyle = o.shadow === true ? 'rgba(0,0,0,0.55)' : o.shadow;
      ctx.fillText(s, x + 0.7, y + 0.7);
    }
    if (o.outline) {
      ctx.lineWidth = o.outlineW || 2; ctx.strokeStyle = o.outline; ctx.lineJoin = 'round';
      ctx.strokeText(s, x, y);
    }
    ctx.fillStyle = o.color || '#2a221c';
    ctx.fillText(s, x, y);
  };
  /* 한글 줄바꿈: 공백 단위로 끊되, 너무 긴 단어는 글자 단위로 끊는다 */
  G.wrap = function (ctx, s, maxW, size, bold) {
    ctx.font = G.font(size || 9, bold);
    const out = [];
    String(s).split('\n').forEach((para) => {
      if (para === '') { out.push(''); return; }
      const words = para.split(' ');
      let line = '';
      for (const w of words) {
        const test = line ? line + ' ' + w : w;
        if (ctx.measureText(test).width <= maxW) { line = test; continue; }
        if (line) out.push(line);
        if (ctx.measureText(w).width <= maxW) { line = w; continue; }
        line = '';
        for (const ch of w) {
          if (ctx.measureText(line + ch).width > maxW) { out.push(line); line = ch; } else line += ch;
        }
      }
      out.push(line);
    });
    return out;
  };

  /* ---------------- UI 패널 ---------------- */
  G.panel = function (ctx, x, y, w, h, kind) {
    kind = kind || 'dark';
    ctx.save();
    if (kind === 'dark') {
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x + 2, y + 2, w, h);
      ctx.fillStyle = 'rgba(28,22,18,0.92)'; ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#cdb98c'; ctx.lineWidth = 1; ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
      ctx.strokeStyle = 'rgba(205,185,140,0.35)'; ctx.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7);
    } else if (kind === 'paper') {
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x + 3, y + 3, w, h);
      ctx.fillStyle = '#eee2c0'; ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#8a7350'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    } else if (kind === 'card') {
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x + 2, y + 2, w, h);
      ctx.fillStyle = '#f3ead2'; ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#a58c62'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    } else if (kind === 'glass') {
      ctx.fillStyle = 'rgba(20,16,14,0.72)'; ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = 'rgba(220,200,150,0.55)'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    }
    ctx.restore();
  };

  /* 선택 커서(▶) */
  G.cursor = function (ctx, x, y, color, t) {
    const off = Math.sin((t || performance.now() / 1000) * 8) > 0 ? 1 : 0;
    ctx.fillStyle = color || '#e8c76a';
    ctx.beginPath(); ctx.moveTo(x + off, y); ctx.lineTo(x + off + 5, y + 3.5); ctx.lineTo(x + off, y + 7); ctx.closePath(); ctx.fill();
  };
})();
