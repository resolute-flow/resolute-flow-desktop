/* Os efeitos do site, dentro do app: luz ambiente que respira, lanterna que
   segue o ponteiro, onda no clique e o som de cada interação. Nada aqui
   intercepta o mouse — é só pintura e áudio. */
(function () {
  var RF = (window.RF = window.RF || {});
  var INTERACTIVE = 'button, a, [role="switch"], [data-sfx], .tab-main, .rail-btn';

  var mounted = false;

  function applyFxFlag() {
    document.documentElement.setAttribute("data-fx", RF.fxPrefs.enabled() ? "on" : "off");
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    applyFxFlag();

    var layer = document.getElementById("fx");
    var frame = 0;
    var lastEl = null;
    var x = 0;
    var y = 0;

    var paint = function () {
      frame = 0;
      if (!layer) return;
      layer.style.setProperty("--mx", x + "px");
      layer.style.setProperty("--my", y + "px");
    };

    window.addEventListener(
      "pointermove",
      function (event) {
        x = event.clientX;
        y = event.clientY;
        if (!frame) frame = window.requestAnimationFrame(paint);
      },
      { passive: true }
    );

    window.addEventListener(
      "pointerover",
      function (event) {
        if (!(event.target instanceof Element)) return;
        var el = event.target.closest(INTERACTIVE);
        if (!el || el === lastEl) return;
        lastEl = el;
        if (el.dataset.sfx === "none" || el.hasAttribute("disabled")) return;
        RF.sfx("hover");
      },
      { passive: true }
    );

    window.addEventListener(
      "pointerout",
      function (event) {
        if (!(event.target instanceof Element)) return;
        if (event.target.closest(INTERACTIVE) === lastEl) lastEl = null;
      },
      { passive: true }
    );

    window.addEventListener(
      "pointerdown",
      function (event) {
        RF.primeAudio();
        if (!(event.target instanceof Element)) return;
        var el = event.target.closest(INTERACTIVE);
        if (el && !el.hasAttribute("disabled")) RF.sfx(el.dataset.sfx || "tap");
        if (!RF.fxPrefs.enabled() || event.isPrimary === false) return;

        var wave = document.createElement("span");
        wave.className = "rf-ripple";
        wave.style.left = event.clientX + "px";
        wave.style.top = event.clientY + "px";
        document.body.appendChild(wave);
        window.setTimeout(function () {
          wave.remove();
        }, 640);
      },
      { passive: true }
    );

    window.addEventListener("keydown", function (event) {
      if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) RF.sfx("key");
    });

    window.addEventListener("rf:prefs", applyFxFlag);
  }

  RF.fx = { mount: mount, apply: applyFxFlag };
})();