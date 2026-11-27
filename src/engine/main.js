'use strict';
/* =========================================================================
 * 시작점: 캔버스 크기 맞추기, 메인 루프, 부팅
 * 월드는 480×270 픽셀 캔버스에 그린 뒤 확대, 글자 UI는 화면 해상도로 선명하게 그린다.
 * ========================================================================= */
(function () {
  const G = window.G;

  const screen = document.getElementById('screen');
  const ctx = screen.getContext('2d');
  G.screen = screen; G.ctx = ctx;
  G.wcanvas = G.art.mk(G.W, G.H); G.wctx = G.wcanvas.getContext('2d'); G.wctx.imageSmoothingEnabled = false;
  G.lcanvas = G.art.mk(G.W, G.H); G.lctx = G.lcanvas.getContext('2d');
  G.view = { S: 1, ox: 0, oy: 0 };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const cw = Math.floor(window.innerWidth * dpr), ch = Math.floor(window.innerHeight * dpr);
    if (screen.width !== cw || screen.height !== ch) { screen.width = cw; screen.height = ch; }
    const S = Math.min(cw / G.W, ch / G.H);
    G.view.S = S;
    G.view.ox = Math.floor((cw - G.W * S) / 2);
    G.view.oy = Math.floor((ch - G.H * S) / 2);
  }
  window.addEventListener('resize', resize);
  resize();

  G.uiTransform = function (c) { c.setTransform(G.view.S, 0, 0, G.view.S, G.view.ox, G.view.oy); c.imageSmoothingEnabled = false; };
  G.blitWorld = function (c) { G.blitImage(c, G.wcanvas); };
  G.blitImage = function (c, img) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = false;
    c.drawImage(img, G.view.ox, G.view.oy, G.W * G.view.S, G.H * G.view.S);
  };

  let last = performance.now();
  let errorShown = false;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    try {
      G.input.update(dt);
      G.fx.update(dt);
      const top = G.top();
      for (const s of G.scenes.slice()) if (s.update) s.update(dt, s === top);
      // 그리기
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#0d0b0a'; ctx.fillRect(0, 0, screen.width, screen.height);
      let start = 0;
      for (let i = G.scenes.length - 1; i >= 0; i--) if (G.scenes[i].opaque || G.scenes[i] === G.world) { start = i; break; }
      for (let i = start; i < G.scenes.length; i++) { ctx.save(); G.scenes[i].draw(ctx); ctx.restore(); }
      G.uiTransform(ctx);
      G.fx.draw(ctx);
      G.input.endFrame();
    } catch (e) {
      console.error(e);
      if (!errorShown) { errorShown = true; G.fx.toast('오류: ' + (e.message || e), 'question', '#ff8a7a'); }
      G.input.endFrame();
    }
    requestAnimationFrame(frame);
  }

  G.boot = function () {
    // 데이터 검증 (개발용 경고)
    for (const id in G.data.deds) {
      const d = G.data.deds[id];
      [d.a, d.b].forEach((x) => { if (!G.data.clues[x] && !G.data.deds[x]) console.warn('추론', id, '의 재료가 없음:', x); });
    }
    G.st = G.game.attachSettings(G.game.newState());
    G.push(new G.TitleScene());
    G.fx.fade = 1; G.fx.fadeTo(0, 0.8);
    requestAnimationFrame(frame);
    G.booted = true;
  };
})();
