'use strict';
/* =========================================================================
 * 게임 상태와 진행 규칙
 *  - G.st : 저장되는 상태 전부
 *  - 단서/증언 획득, 추론 생성, 목표, 시간대, 힌트, 챕터 시작, 스크립트 실행
 * ========================================================================= */
(function () {
  const G = window.G;
  const SETTINGS_KEY = 'dalmuri.settings';

  function loadSettings() {
    const def = { textSpeed: 2, sound: true, sparkle: true, fx: true, keys: true };
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) return Object.assign(def, JSON.parse(raw));
    } catch (e) { /* 저장소 사용 불가 */ }
    return def;
  }

  const game = (G.game = {
    _q: [],
    settings: loadSettings(),
  });

  game.saveSettings = function () {
    try { window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(game.settings)); } catch (e) { /* 무시 */ }
  };

  game.newState = function () {
    return {
      v: 1, chapter: 1, phase: 0, map: 'town', x: 0, y: 0, dir: 'down',
      flags: {}, clues: {}, deds: {}, order: 0,
      obj: { active: [], done: {} },
      quiz: {}, hints: { lv: {}, used: 0, l3: 0 },
      met: {}, menuSeen: {}, tried: {}, playtime: 0,
    };
  };
  game.attachSettings = function (st) {
    Object.defineProperty(st, 'settings', { get: () => game.settings, enumerable: false, configurable: true });
    return st;
  };

  game.chapter = () => G.data.chapters[G.st.chapter] || {};
  game.dateLabel = () => (game.chapter().date || '');
  game.phaseName = () => G.PHASES[G.st.phase] || '';
  game.mapName = (id) => { const d = G.data.maps[id || G.st.map]; return d ? d.name : ''; };
  game.has = (id) => !!(G.st.clues[id] || G.st.deds[id]);
  game.item = (id) => G.data.clues[id] || G.data.deds[id];
  G.has = game.has;

  game.flag = function (name, v) {
    if (v === undefined) return G.st.flags[name];
    if (v === false || v === null) delete G.st.flags[name]; else G.st.flags[name] = v;
    G.emit('flag', name);
  };

  /* ---------------- 단서 / 증언 ---------------- */
  game.give = function (id, stage, quiet) {
    const def = G.data.clues[id];
    if (!def) { console.warn('정의되지 않은 단서', id); return false; }
    const st = G.st;
    const rec = st.clues[id];
    if (!rec) {
      st.clues[id] = { order: ++st.order, ch: st.chapter, phase: st.phase, map: st.map, stage: stage || 0, seen: false };
      if (!quiet) {
        G.audio.clue();
        G.fx.toast((def.kind === '증언' ? '증언 기록 · ' : '단서 획득 · ') + def.name, def.icon || (def.kind === '증언' ? 'person' : 'paper'));
      }
      G.emit('clue', id);
      return true;
    }
    if (stage !== undefined && stage > (rec.stage || 0)) {
      rec.stage = stage; rec.seen = false;
      if (!quiet) { G.audio.page(); G.fx.toast('수첩 갱신 · ' + def.name, def.icon || 'person', '#cfe0a0'); }
      G.emit('clue', id);
      return true;
    }
    return false;
  };
  /* 증언의 현재 단계까지의 문단 */
  game.clueTexts = function (id) {
    const def = game.item(id); if (!def) return [];
    const rec = G.st.clues[id] || G.st.deds[id];
    if (def.stages) return def.stages.slice(0, ((rec && rec.stage) || 0) + 1);
    return [def.desc || ''];
  };

  /* ---------------- 추론 ---------------- */
  game.findDed = function (a, b) {
    for (const id in G.data.deds) {
      const d = G.data.deds[id];
      if (!G.cond(d.avail)) continue;
      if ((d.a === a && d.b === b) || (d.a === b && d.b === a)) return d;
    }
    return null;
  };
  game.makeDed = function (id, quiet) {
    const d = G.data.deds[id];
    if (!d || G.st.deds[id]) return false;
    G.st.deds[id] = { order: ++G.st.order, ch: G.st.chapter, phase: G.st.phase, map: G.st.map, seen: false };
    if (!quiet) { G.audio.ded(); G.fx.toast('새 추론 · ' + d.name, 'bulb', '#f0d878'); }
    G.emit('ded', id);
    if (d.onMake) game.queue(d.onMake);
    return true;
  };

  /* ---------------- 목표 ---------------- */
  game.objDef = (id) => (game.chapter().objectives || {})[id];
  game.activate = function (id, quiet) {
    const ids = Array.isArray(id) ? id : [id];
    ids.forEach((i) => {
      const st = G.st;
      if (!game.objDef(i)) { console.warn('정의되지 않은 목표', i); return; }
      if (st.obj.done[i] || st.obj.active.includes(i)) return;
      st.obj.active.push(i);
      if (!quiet) G.fx.toast('새 목표 · ' + game.objText(i), 'notebook', '#a8d0f0');
    });
  };
  game.objText = function (id) {
    const d = game.objDef(id); if (!d) return '';
    let t = typeof d.text === 'function' ? d.text(G) : d.text;
    if (d.progress) t += ' ' + d.progress(G);
    return t;
  };
  game.completeObj = function (id, quiet) {
    const st = G.st, d = game.objDef(id);
    st.obj.active = st.obj.active.filter((x) => x !== id);
    if (st.obj.done[id]) return;
    st.obj.done[id] = true;
    if (!quiet) { G.audio.ok(); G.fx.toast('목표 완료 · ' + (d ? (typeof d.text === 'function' ? d.text(G) : d.text) : id), 'notebook', '#b8e0a8'); }
    if (d && d.next) game.activate(d.next);
    if (d && d.onDone) game.queue(d.onDone);
    G.emit('objdone', id);
  };
  game.checkObjectives = function () {
    const st = G.st; if (!st) return;
    for (const id of st.obj.active.slice()) {
      const d = game.objDef(id);
      if (d && d.done && G.cond(d.done)) game.completeObj(id);
    }
    // 감시 규칙: 조건이 처음 참이 되면 한 번 실행 (chapter.watch)
    for (const w of game.chapter().watch || []) {
      const key = 'w' + st.chapter + '_' + w.id;
      if (st.flags[key] || !G.cond(w.when)) continue;
      st.flags[key] = true;
      if (w.run) game.queue(w.run);
    }
  };
  game.activeObjectives = () => G.st.obj.active.map((id) => ({ id, def: game.objDef(id) })).filter((o) => o.def);

  /* ---------------- 시간대 ---------------- */
  game.unmetForPhase = function () {
    const ph = (game.chapter().phases || [])[G.st.phase] || {};
    const req = ph.require || [];
    return req.filter((r) => (typeof r === 'string' && game.objDef(r) ? !G.st.obj.done[r] : !G.cond(r)))
      .map((r) => (typeof r === 'string' && game.objDef(r) ? game.objText(r) : (ph.requireText || '아직 할 일이 남았다.')));
  };
  game.canAdvance = function () {
    const ch = game.chapter();
    const ph = (ch.phases || [])[G.st.phase] || {};
    if (ph.final || G.st.phase >= 3) return false;
    return game.unmetForPhase().length === 0;
  };
  game.advancePhase = function (cb) {
    const st = G.st;
    if (st.phase >= 3) { if (cb) cb(); return; }
    G.fx.fadeTo(1, 0.5, () => {
      st.phase += 1;
      if (G.world) G.world.refreshNPCs();
      G.fx.fadeTo(0, 0.6);
      G.fx.showCard(G.PHASES[st.phase] + ' · ' + G.PHASE_CLOCK[st.phase], game.dateLabel() + '  ' + (game.chapter().title || ''), 2.2, () => {
        const ph = (game.chapter().phases || [])[st.phase];
        if (ph && ph.onEnter) game.queue(ph.onEnter);
        if (cb) cb();
      });
    });
  };

  /* ---------------- 힌트 ---------------- */
  const HINT_SPEAKERS = ['bg', 'tp', 'cr'];
  game.hintTarget = function () {
    return game.activeObjectives().find((o) => o.def.hints && o.def.hints.length);
  };
  game.hint = function () {
    const tgt = game.hintTarget();
    if (!tgt) {
      const lines = G.data.banter.filter((b) => G.cond(b.if));
      const b = lines.length ? G.u.pick(lines) : { lines: [['cr', '지금은 딱히 막힌 게 없어 보여요, 반장님.']] };
      game.run(b.lines);
      return;
    }
    const lv = G.st.hints.lv[tgt.id] || 0;
    const hints = tgt.def.hints;
    const idx = Math.min(lv, hints.length - 1);
    const h = hints[idx];
    const who = Array.isArray(h) ? h[0] : HINT_SPEAKERS[idx] || 'cr';
    const text = Array.isArray(h) ? h[1] : h;
    G.st.hints.lv[tgt.id] = lv + 1;
    G.st.hints.used += 1;
    if (idx === 2 && lv === 2) G.st.hints.l3 += 1;
    const tag = ['narr', `— 힌트 ${idx + 1}단계 / ${hints.length} · ${game.objText(tgt.id)} —`];
    game.run([tag, [who, text], ...(idx < hints.length - 1 ? [] : [['narr', '(마지막 단계 힌트입니다.)']])]);
  };

  /* ---------------- 만남 ---------------- */
  game.meet = function (id) {
    if (!G.st.met[id] && G.data.chars[id] && !G.data.chars[id].team) {
      G.st.met[id] = true;
      G.emit('meet', id);
    }
  };

  /* ---------------- 스크립트 실행 ---------------- */
  game.run = function (steps, ctx, onEnd) {
    if (typeof steps === 'string') steps = G.data.dlg[steps] || [['narr', '(대사 없음: ' + steps + ')']];
    if (typeof steps === 'function') steps = steps(G);
    if (!steps || !steps.length) { if (onEnd) onEnd(); return null; }
    return G.push(new G.ScriptScene(steps, ctx || {}, onEnd));
  };
  game.queue = function (steps) { if (steps) game._q.push(steps); };
  game.flushQueue = function () {
    if (!game._q.length) return false;
    const s = game._q.shift();
    game.run(s);
    return true;
  };
  game.busy = () => G.fx.fading() || !!G.fx.card;

  /* ---------------- 장면 전환 ---------------- */
  game.warp = function (mapId, spawn, opts) {
    opts = opts || {};
    const go = () => {
      const ok = G.world.setMap(mapId, spawn, opts.dir);
      if (!ok) G.fx.toast('준비 중인 장소입니다 (다음 단계에서 제작)', 'question', '#e0a0a0');
      if (opts.fade !== false) G.fx.fadeTo(0, 0.35, opts.cb); else if (opts.cb) opts.cb();
    };
    if (opts.fade === false) go();
    else { G.audio.door(); G.fx.fadeTo(1, 0.25, go); }
  };

  /* ---------------- 새 게임 / 챕터 ---------------- */
  game.newGame = function () {
    G.st = game.newState();
    game.attachSettings(G.st);
    game.startChapter(1);
  };
  game.startChapter = function (n) {
    const st = G.st;
    const ch = G.data.chapters[n];
    if (!ch) { G.fx.toast(n + '장은 아직 제작 중입니다.', 'question', '#e0a0a0'); return; }
    st.chapter = n; st.phase = 0;
    st.obj = { active: [], done: {} };
    G.clearScenes();
    G.fx.fade = 1; G.fx.fadeTo(0, 0.5);
    G.push(new G.BriefingScene(ch, () => {
      G.clearScenes();
      G.world = new G.WorldScene();
      G.push(G.world);
      const s = ch.start || { map: 'town', spawn: 'start' };
      G.world.setMap(s.map, s.spawn || [s.x, s.y], s.dir);
      if (ch.onStart) game.queue(ch.onStart);
      G.save.write('auto', true);
      G.fx.fadeTo(0, 0.8);
    }));
  };
  /* 저장 불러온 뒤 월드로 복귀 */
  game.resume = function (state) {
    G.st = game.attachSettings(state);
    G.clearScenes();
    G.world = new G.WorldScene();
    G.push(G.world);
    G.world.setMap(state.map, [state.x, state.y], state.dir);
    G.fx.fade = 1; G.fx.fadeTo(0, 0.6);
    G.fx.showCard(game.dateLabel() + ' · ' + game.phaseName(), (game.chapter().no || '') + ' ' + (game.chapter().title || ''), 1.8);
  };
  game.toTitle = function () {
    G.fx.fadeTo(1, 0.4, () => { G.clearScenes(); G.world = null; G.push(new G.TitleScene()); G.fx.fadeTo(0, 0.6); });
  };
})();
