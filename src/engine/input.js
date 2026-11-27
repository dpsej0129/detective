'use strict';
/* =========================================================================
 * 입력: 키보드 → 동작(action) 매핑, 눌림/유지/자동반복
 * ========================================================================= */
(function () {
  const G = window.G;
  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    Space: 'ok', Enter: 'ok', NumpadEnter: 'ok', KeyZ: 'ok',
    Escape: 'back', KeyX: 'back', Backspace: 'back',
    KeyN: 'note', Tab: 'note', KeyB: 'board', KeyP: 'people', KeyH: 'hint', KeyM: 'map',
    ShiftLeft: 'run', ShiftRight: 'run', KeyQ: 'tabL', KeyE: 'tabR',
    PageUp: 'pgup', PageDown: 'pgdn',
    F2: 'dbg1', F3: 'dbg2', F4: 'dbg3', F6: 'dbg4', F7: 'dbg5',
  };
  const DIRS = ['up', 'down', 'left', 'right'];
  const held = {}, pressed = {}, repeat = {}, holdT = {};
  let dirOrder = [];   // 마지막으로 누른 방향이 우선
  let tapped = null;   // 이번 프레임에 눌렀다 뗀 방향 (짧은 탭도 한 칸 이동)

  function down(e) {
    const a = KEYMAP[e.code];
    if (!a) return;
    e.preventDefault();
    if (e.repeat) return;
    if (!held[a]) { pressed[a] = true; holdT[a] = 0; }
    held[a] = true;
    if (DIRS.includes(a)) { dirOrder = dirOrder.filter((d) => d !== a); dirOrder.push(a); tapped = a; }
    if (G.audio) G.audio.unlock();
  }
  function up(e) {
    const a = KEYMAP[e.code];
    if (!a) return;
    e.preventDefault();
    held[a] = false;
    if (DIRS.includes(a)) dirOrder = dirOrder.filter((d) => d !== a);
  }
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', () => {
    for (const k in held) held[k] = false;
    dirOrder = [];
  });

  G.input = {
    held: (a) => !!held[a],
    pressed: (a) => !!pressed[a],
    /* 메뉴용: 처음 눌림 + 길게 누르면 자동 반복 */
    rep: (a) => !!pressed[a] || !!repeat[a],
    consume(a) { if (a) { pressed[a] = false; repeat[a] = false; } else { for (const k in pressed) pressed[k] = false; for (const k in repeat) repeat[k] = false; } },
    dir() { return dirOrder.length ? dirOrder[dirOrder.length - 1] : tapped; },
    tappedDir() { return tapped; },
    update(dt) {
      for (const a in held) {
        repeat[a] = false;
        if (!held[a]) continue;
        const before = holdT[a] || 0;
        holdT[a] = before + dt;
        const D = 0.3, R = 0.075;
        if (holdT[a] > D) {
          const n0 = Math.floor((before - D) / R), n1 = Math.floor((holdT[a] - D) / R);
          if (before <= D || n1 > n0) repeat[a] = true;
        }
      }
    },
    endFrame() { for (const k in pressed) pressed[k] = false; tapped = null; },
    /* 테스트·자동화를 위한 가짜 입력 */
    tap(a) { pressed[a] = true; },
  };
})();
