'use strict';
/* =========================================================================
 * 저장: localStorage (자동 저장 1칸 + 수동 3칸)
 * 모든 접근은 try/catch — 실패해도 게임은 멈추지 않고 안내만 띄운다.
 * ========================================================================= */
(function () {
  const G = window.G;
  const PREFIX = 'dalmuri.save.';
  const SLOTS = ['auto', 'slot1', 'slot2', 'slot3'];

  function storage() {
    try {
      const s = window.localStorage;
      const k = PREFIX + '__test';
      s.setItem(k, '1'); s.removeItem(k);
      return s;
    } catch (e) { return null; }
  }

  G.save = {
    SLOTS,
    available() { return !!storage(); },
    snapshot() {
      const st = G.st;
      if (G.world && G.world.player) {
        st.map = G.world.mapId; st.x = G.world.player.x; st.y = G.world.player.y; st.dir = G.world.player.dir;
      }
      const data = JSON.parse(JSON.stringify(st));
      data.savedAt = new Date().toISOString();
      data.label = (G.game.chapter().no || st.chapter + '장') + ' · ' + G.game.dateLabel() + ' ' + G.game.phaseName() + ' · ' + G.game.mapName(st.map);
      return data;
    },
    write(slot, quiet) {
      try {
        const s = storage();
        if (!s) throw new Error('저장소를 사용할 수 없음');
        s.setItem(PREFIX + slot, JSON.stringify(G.save.snapshot()));
        if (!quiet) { G.audio.ok(); G.fx.toast(slot === 'auto' ? '자동 저장됨' : '저장 완료 · ' + G.save.slotName(slot), 'notebook', '#b8e0a8'); }
        else if (slot === 'auto') G.fx.toast('자동 저장됨', 'notebook', '#b8e0a8');
        return true;
      } catch (e) {
        console.warn('저장 실패', e);
        G.fx.toast('저장 실패 (게임은 계속됩니다)', 'question', '#e0a0a0');
        return false;
      }
    },
    read(slot) {
      try {
        const s = storage(); if (!s) return null;
        const raw = s.getItem(PREFIX + slot);
        if (!raw) return null;
        const data = JSON.parse(raw);
        if (!data || data.v !== 1 || !data.clues || !data.flags) return null;
        // 이전 버전·누락 필드 보정
        data.obj = data.obj || { active: [], done: {} };
        data.hints = data.hints || { lv: {}, used: 0, l3: 0 };
        data.quiz = data.quiz || {}; data.met = data.met || {}; data.menuSeen = data.menuSeen || {}; data.tried = data.tried || {}; data.deds = data.deds || {};
        delete data.settings;
        return data;
      } catch (e) { console.warn('불러오기 실패', e); return null; }
    },
    info(slot) {
      const d = G.save.read(slot);
      if (!d) return null;
      return { label: d.label || '', savedAt: d.savedAt, playtime: d.playtime || 0, clues: Object.keys(d.clues).length + Object.keys(d.deds).length };
    },
    load(slot) {
      const d = G.save.read(slot);
      if (!d) { G.audio.error(); G.fx.toast('불러올 수 없는 저장입니다', 'question', '#e0a0a0'); return false; }
      G.game.resume(d);
      return true;
    },
    remove(slot) { try { const s = storage(); if (s) s.removeItem(PREFIX + slot); } catch (e) { /* 무시 */ } },
    slotName(slot) { return slot === 'auto' ? '자동 저장 (챕터 시작)' : '수동 저장 ' + slot.slice(-1); },
    any() { return SLOTS.some((s) => !!G.save.info(s)); },
  };
})();
