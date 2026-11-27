'use strict';
/* =========================================================================
 * 화면 전역 효과: 페이드, 토스트(단서 획득 알림), 타이틀 카드, 팁, 화면 흔들림
 * 모든 장면 위에 그려진다.
 * ========================================================================= */
(function () {
  const G = window.G;
  const fx = (G.fx = {
    fade: 0, fadeTarget: 0, fadeSpeed: 3, fadeCb: null, fadeColor: '#0d0b0a',
    toasts: [], card: null, tip: null, shakeT: 0, flashT: 0,
  });

  fx.fadeTo = function (target, dur, cb) {
    fx.fadeTarget = target;
    fx.fadeSpeed = 1 / Math.max(0.01, dur || 0.35);
    fx.fadeCb = cb || null;
    if (Math.abs(fx.fade - target) < 0.001) { fx.fade = target; const c = fx.fadeCb; fx.fadeCb = null; if (c) c(); }
  };
  fx.fading = () => Math.abs(fx.fade - fx.fadeTarget) > 0.001;

  fx.toast = function (text, icon, color) {
    fx.toasts.push({ text, icon, color: color || '#e8c76a', t: 0, life: 3.2 });
    if (fx.toasts.length > 4) fx.toasts.shift();
  };
  fx.showCard = function (title, sub, dur, cb) { fx.card = { title, sub, t: 0, dur: dur || 2.2, cb }; };
  fx.showTip = function (text, dur) { fx.tip = { text, t: 0, dur: dur || 6 }; };
  fx.hideTip = function () { fx.tip = null; };
  fx.shake = function (t) { fx.shakeT = Math.max(fx.shakeT, t || 0.3); };
  fx.flash = function (t) { fx.flashT = t || 0.25; };

  /* 전체 화면 UI(수첩·보드 등)가 열려 있으면 토스트를 잠시 숨겨 둔다 */
  fx.toastVisible = function () {
    const t = G.top();
    return !G.world || !t || t === G.world || t instanceof G.ScriptScene;
  };
  fx.update = function (dt) {
    if (fx.fade !== fx.fadeTarget) {
      const d = fx.fadeSpeed * dt;
      fx.fade = fx.fade < fx.fadeTarget ? Math.min(fx.fadeTarget, fx.fade + d) : Math.max(fx.fadeTarget, fx.fade - d);
      if (fx.fade === fx.fadeTarget && fx.fadeCb) { const c = fx.fadeCb; fx.fadeCb = null; c(); }
    }
    if (fx.toastVisible()) fx.toasts.forEach((t) => (t.t += dt));
    fx.toasts = fx.toasts.filter((t) => t.t < t.life);
    if (fx.card) { fx.card.t += dt; if (fx.card.t >= fx.card.dur) { const c = fx.card.cb; fx.card = null; if (c) c(); } }
    if (fx.tip && (!G.world || G.top() === G.world)) { fx.tip.t += dt; if (fx.tip.t >= fx.tip.dur) fx.tip = null; }
    if (fx.shakeT > 0) fx.shakeT -= dt;
    if (fx.flashT > 0) fx.flashT -= dt;
  };

  fx.draw = function (ctx) {
    // 팁 (상단 중앙)
    if (fx.tip && (!G.world || G.top() === G.world)) {
      const a = Math.min(1, fx.tip.t * 4, (fx.tip.dur - fx.tip.t) * 3);
      ctx.save(); ctx.globalAlpha = a;
      const lines = G.wrap(ctx, fx.tip.text, 300, 8);
      const h = lines.length * 11 + 10, w = 316, x = (G.W - w) / 2, y = G.H - 20 - h;
      G.panel(ctx, x, y, w, h, 'glass');
      lines.forEach((l, i) => G.text(ctx, l, G.W / 2, y + 6 + i * 11, { size: 8, color: '#f4ead0', align: 'center' }));
      ctx.restore();
    }
    // 토스트 (미니맵 아래, 오른쪽 위에서 아래로 쌓임)
    let ty = 74;
    for (let i = fx.toasts.length - 1; i >= 0 && fx.toastVisible(); i--) {
      const t = fx.toasts[i];
      const slide = Math.min(1, t.t * 6), out = Math.min(1, (t.life - t.t) * 3);
      ctx.save(); ctx.globalAlpha = out;
      ctx.font = G.font(8, true);
      const w = Math.max(120, ctx.measureText(t.text).width + 34), h = 20;
      const x = G.W - 8 - w * slide;
      G.panel(ctx, x, ty, w, h, 'dark');
      if (t.icon) { ctx.imageSmoothingEnabled = false; ctx.drawImage(G.art.icon(t.icon), x + 6, ty + 2, 16, 16); }
      G.text(ctx, t.text, x + 26, ty + 6, { size: 8, bold: true, color: t.color });
      ctx.restore();
      ty += 23;
    }
    // 타이틀 카드
    if (fx.card) {
      const c = fx.card, a = Math.min(1, c.t * 3, (c.dur - c.t) * 3);
      ctx.save(); ctx.globalAlpha = Math.max(0, a);
      ctx.fillStyle = 'rgba(10,8,6,0.55)'; ctx.fillRect(0, 108, G.W, 54);
      ctx.fillStyle = '#cdb98c'; ctx.fillRect(0, 108, G.W, 1); ctx.fillRect(0, 161, G.W, 1);
      G.text(ctx, c.title, G.W / 2, 116, { size: 18, bold: true, color: '#f4ead0', align: 'center', shadow: true });
      if (c.sub) G.text(ctx, c.sub, G.W / 2, 142, { size: 9, color: '#d8c49a', align: 'center' });
      ctx.restore();
    }
    if (fx.flashT > 0) { ctx.fillStyle = `rgba(255,250,235,${Math.min(0.8, fx.flashT * 3)})`; ctx.fillRect(0, 0, G.W, G.H); }
    // 페이드
    if (fx.fade > 0) {
      ctx.fillStyle = fx.fadeColor; ctx.globalAlpha = fx.fade; ctx.fillRect(-10, -10, G.W + 20, G.H + 20); ctx.globalAlpha = 1;
    }
  };
})();
