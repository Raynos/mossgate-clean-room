// The trailer's title card, in the page (after trailer/capture.js): the
// game's name over a slow camera move the adapter stages
// (adapter.trailer.cardScene). The logo is page markup, so the card is
// recorded as screenshots, one per frame: its CSS animations are paused and
// set by hand every frame, so the motion stays at 30 fps at any speed.
// Restyle .tcard here to match the game's own title screen.
//
//   CARD.setup()   stage the scene and the logo; CARD.status: running, ready, error
//                  (a promise, resolved when it is ready or failed)
//   CARD.step(i)   advance to frame i (two 60 Hz steps a frame) and pose the
//                  logo; CARD.status: stepping, ready (a promise of it)
(() => {
  const H = window.__media, M = window.MEDIA, A = window.MEDIA_ADAPTER, T = window.TRAILER;
  // the default card, or a variant from adapter.trailer.cards, laid over it: { title, sub, end, flash, css, hour,
  // scene(M, A) } (`flash: false` drops the white flash, which reads as a flat white frame in a cut; `css` comes
  // after the card's own style; `scene` replaces cardScene)
  let W = (A.trailer && A.trailer.card) || { title: 'THE GAME', sub: '', end: '' };
  const esc = (s) => String(s || '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
  const C = (window.CARD = {
    status: 'idle', error: '', frame: 0, anims: [],
    /** resolves when the card is ready (or failed); CARD.status says which */
    async setup(variant) {
      C.status = 'running';
      try {
        if (variant) {
          const V = A.trailer.cards && A.trailer.cards[variant];
          if (!V) throw new Error('no card variant ' + variant + ' in adapter.trailer.cards');
          W = { ...W, ...V };
        }
        await T.boot({ card: true });
        if (A.trailer.hud) A.trailer.hud(false);
        if (W.hour !== undefined && A.hour) { await A.hour(W.hour); if (A.settle) await A.settle(); }
        await (W.scene || A.trailer.cardScene)(M, A);
        const css = document.createElement('style');
        // styled like the game's own title (index.html .b-logo): the gold spaced kicker, the italic serif
        // name with its warm glow, the gold rule, the line under it
        css.textContent = '.tcard{position:fixed;inset:0;z-index:99999;pointer-events:none;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#fff4d6;background:radial-gradient(ellipse at 50% 50%,rgba(8,10,6,.45),rgba(8,10,6,.12) 60%,rgba(8,10,6,0) 85%)}'
          + ' .tcard .tc-sub{font:800 clamp(13px,1.9vw,22px) Nunito,system-ui,sans-serif;letter-spacing:.42em;text-transform:uppercase;color:#ffd978;text-shadow:0 2px 8px rgba(10,8,4,.9);animation:tc-fade .8s .1s both}'
          + ' .tcard .tc-title{margin-top:1.4vh;font:italic 800 clamp(48px,9.6vw,132px)/.95 Alegreya,Georgia,serif;color:#fff4d6;text-shadow:0 5px 12px rgba(20,12,6,.85),0 0 60px rgba(255,190,90,.5);animation:tc-in .7s cubic-bezier(.2,1.3,.4,1) both}'
          + ' .tcard .tc-rule{width:min(46vw,560px);height:3px;margin:2.4vh auto 0;background:linear-gradient(90deg,transparent,#ffd978,transparent);animation:tc-grow .9s .35s both}'
          + ' .tcard .tc-end{margin-top:2.2vh;font:italic 600 clamp(16px,2.3vw,30px) Alegreya,Georgia,serif;color:#fff4d6;text-shadow:0 2px 8px #000,0 0 20px rgba(0,0,0,.6);animation:tc-fade .8s .7s both}'
          + ' .tcard .tc-flash{position:absolute;inset:0;background:#fff8e6;animation:tc-flash .6s ease-out both}'
          + ' @media (orientation:portrait){.tcard .tc-title{font-size:15vw}.tcard .tc-sub{font-size:3.3vw}.tcard .tc-end{font-size:4.6vw}.tcard .tc-rule{width:70vw}}'
          + ' @keyframes tc-flash{0%{opacity:.9}100%{opacity:0}}'
          + ' @keyframes tc-in{0%{transform:scale(1.18);opacity:0;filter:blur(6px)}40%{opacity:1}100%{transform:scale(1);opacity:1;filter:blur(0)}}'
          + ' @keyframes tc-grow{0%{transform:scaleX(0);opacity:0}100%{transform:scaleX(1);opacity:1}}'
          + ' @keyframes tc-fade{0%{opacity:0;transform:translateY(6px)}100%{opacity:1;transform:none}}' + (W.css || '');
        document.head.appendChild(css);
        const root = document.createElement('div'); root.className = 'tcard';
        root.innerHTML = `<div class="tc-sub">${esc(W.sub)}</div><div class="tc-title">${esc(W.title)}</div><div class="tc-rule"></div><div class="tc-end">${esc(W.end)}</div>${W.flash === false ? '' : '<div class="tc-flash"></div>'}`;
        document.body.appendChild(root);
        await M.secs(0.5);
        H.freeze();
        C.anims = document.getAnimations().filter((a) => root.contains(a.effect && a.effect.target));
        for (const a of C.anims) a.pause();
        C.frame = 0; C.pose(0);
        C.status = 'ready';
      } catch (e) { C.status = 'error'; C.error = String((e && e.stack) || e); }
    },
    /** every logo animation at time t (ms) */
    pose(f) { const t = (f / 30) * 1000; for (const a of C.anims) a.currentTime = t; },
    /** resolves when frame i is posed (CARD.status back to ready) */
    step(i) {
      C.status = 'stepping';
      const target = H.frame + 2 * Math.max(0, i - C.frame);
      C.frame = i;
      return new Promise((resolve) => {
        // requestAnimationFrame is the frozen pump here: wait for the style change on a timer
        // a wall-clock timer: the adapter moves setTimeout onto the game's clock, which is frozen here
        const wait = window.__realSetTimeout || setTimeout;
        const done = () => { C.pose(i); wait(() => { C.status = 'ready'; resolve(i); }, 40); };
        if (H.frame >= target) { done(); return; }
        H.post = ((post) => (f) => { post(f); if (H.frame >= target) { H.freeze(); H.post = post; done(); } })(H.post);
        H.thaw();
      });
    },
  });
})();
