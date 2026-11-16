/* Seller Pro immersive HUB effects.
 * UI-only enhancements: business actions, authentication, and data remain untouched.
 * Works without external animation libraries.
 */
(function () {
  "use strict";

  function startImmersiveHub() {
    var hero = document.querySelector(".hero");
    var side = document.querySelector(".hero-side");
    var originalLogo = side && side.querySelector(".hero-monogram");
    var topbar = document.querySelector(".topbar");
    if (!hero || !side || !originalLogo || document.getElementById("spMascot")) return;

    var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    var reducedMotion = motionQuery.matches;
    var isSmallScreen = window.matchMedia("(max-width: 720px)");
    var scene = document.createElement("div");
    scene.className = "sp-robot-scene";
    scene.innerHTML = [
      '<span class="sp-orbit" aria-hidden="true"></span>',
      '<span class="sp-orbit second" aria-hidden="true"></span>',
      '<span class="sp-bot-glow" aria-hidden="true"></span>',
      '<span class="sp-mini-star one" aria-hidden="true">✦</span>',
      '<span class="sp-mini-star two" aria-hidden="true">✧</span>',
      '<span class="sp-mini-star three" aria-hidden="true">✦</span>',
      '<button type="button" id="spMascot" class="sp-mascot-button" aria-label="Interagir com o assistente animado da Seller Pro">',
        '<span class="sp-bot" aria-hidden="true">',
          '<span class="sp-antenna"></span>',
          '<span class="sp-bot-head"><span class="sp-face">',
            '<span class="sp-eye left"></span><span class="sp-eye right"></span>',
            '<span class="sp-cheek left"></span><span class="sp-cheek right"></span>',
            '<span class="sp-smile"></span>',
          '</span></span>',
          '<span class="sp-bot-arm left"></span><span class="sp-bot-arm right"></span>',
          '<span class="sp-bot-body"><span class="sp-bot-core"></span></span>',
          '<span class="sp-bot-foot left"></span><span class="sp-bot-foot right"></span>',
        '</span>',
      '</button>',
      '<span class="sp-speech" id="spMascotSpeech">Oi! Sou seu guia no HUB. Explore comigo ✨</span>'
    ].join("");
    originalLogo.replaceWith(scene);

    var mascot = scene.querySelector("#spMascot");
    var bot = scene.querySelector(".sp-bot");
    var speech = scene.querySelector("#spMascotSpeech");
    var speechTimer = 0;
    var celebrationTimer = 0;
    var lastHoverTitle = "";
    var lastHoverTime = 0;
    var tips = [
      "Digite na busca para encontrar recursos rapidamente.",
      "Os cards têm atalhos e materiais para cada etapa.",
      "Precisa do ARES? O acesso está logo ali!",
      "Clique em mim para uma surpresa! ✨",
      "Planeje seu dia com a Agenda Seller Pro.",
      "Use Ctrl + K para pesquisar de qualquer ponto."
    ];
    var tipIndex = 0;

    function say(message) {
      if (!speech || !message) return;
      speech.textContent = message;
      if (!reducedMotion) {
        speech.classList.remove("is-updating");
        void speech.offsetWidth;
        speech.classList.add("is-updating");
        window.clearTimeout(speechTimer);
        speechTimer = window.setTimeout(function () {
          speech.classList.remove("is-updating");
        }, 450);
      }
    }

    function confetti() {
      if (reducedMotion) return;
      var colors = ["#ff8e3e", "#ffc18b", "#74e9de", "#a9a1f6", "#ffffff"];
      for (var i = 0; i < 19; i++) {
        var piece = document.createElement("span");
        piece.className = "sp-confetti";
        piece.style.setProperty("--piece-color", colors[i % colors.length]);
        piece.style.setProperty("--tx", (Math.random() * 245 - 122).toFixed(0) + "px");
        piece.style.setProperty("--ty", (Math.random() * -190 - 12).toFixed(0) + "px");
        piece.style.animationDelay = (Math.random() * .16).toFixed(2) + "s";
        scene.appendChild(piece);
        window.setTimeout((function (node) {
          return function () { node.remove(); };
        })(piece), 1320);
      }
    }

    mascot.addEventListener("click", function () {
      mascot.classList.remove("is-celebrating");
      void mascot.offsetWidth;
      mascot.classList.add("is-celebrating");
      say("Uhuul! ✨ Vamos fazer acontecer na Seller Pro!");
      confetti();
      window.clearTimeout(celebrationTimer);
      celebrationTimer = window.setTimeout(function () {
        mascot.classList.remove("is-celebrating");
      }, 1900);
    });

    // Motion-sensitive pointer tracking is limited to the hero to save battery.
    if (!reducedMotion && window.matchMedia("(pointer: fine)").matches) {
      var pointerFrame = 0;
      hero.addEventListener("pointermove", function (event) {
        if (pointerFrame) return;
        var px = event.clientX, py = event.clientY;
        pointerFrame = window.requestAnimationFrame(function () {
          pointerFrame = 0;
          var r = mascot.getBoundingClientRect();
          var cx = r.left + r.width / 2;
          var cy = r.top + r.height / 2;
          var dx = Math.max(-1, Math.min(1, (px - cx) / 230));
          var dy = Math.max(-1, Math.min(1, (py - cy) / 160));
          bot.style.setProperty("--eye-x", (dx * 3.5).toFixed(1) + "px");
          bot.style.setProperty("--eye-y", (dy * 2.7).toFixed(1) + "px");
          bot.style.setProperty("--bot-rotate", (dx * 5).toFixed(1) + "deg");
        });
      }, { passive: true });
      hero.addEventListener("pointerleave", function () {
        bot.style.setProperty("--eye-x", "0px");
        bot.style.setProperty("--eye-y", "0px");
        bot.style.setProperty("--bot-rotate", "0deg");
      });
    }

    function ticker(items, secondary) {
      var container = document.createElement("div");
      container.className = "sp-ticker" + (secondary ? " secondary" : "");
      container.setAttribute("role", "region");
      container.setAttribute("aria-label", secondary ? "Mensagens da operação" : "Áreas de acesso do HUB");

      var label = document.createElement("span");
      label.className = "sp-ticker-label";
      var icon = document.createElement("i");
      icon.className = secondary ? "fa-solid fa-bolt" : "fa-solid fa-satellite-dish";
      icon.setAttribute("aria-hidden", "true");
      label.appendChild(icon);
      label.appendChild(document.createTextNode(secondary ? "Fluxo" : "Em destaque"));
      container.appendChild(label);

      var windowEl = document.createElement("div");
      windowEl.className = "sp-ticker-window";
      var track = document.createElement("div");
      track.className = "sp-ticker-track";
      items.concat(items).forEach(function (item, index) {
        var span = document.createElement("span");
        span.className = "sp-ticker-item";
        span.textContent = item;
        if (index >= items.length) span.setAttribute("aria-hidden", "true");
        track.appendChild(span);
      });
      windowEl.appendChild(track);
      container.appendChild(windowEl);
      return container;
    }

    hero.insertAdjacentElement("afterend", ticker([
      "ARES Suporte", "Loja Pronta", "Planilhas da operação",
      "Academy Support", "FBA & DBA", "ADS e estratégia",
      "SellerPro IA", "Agenda Seller Pro"
    ], false));

    var stats = document.querySelector(".stats");
    if (stats) {
      stats.insertAdjacentElement("afterend", ticker([
        "Tudo em um só lugar", "Mais praticidade nos atendimentos",
        "Sua rotina com menos cliques", "Conhecimento que conecta",
        "Treinamento • Suporte • Operação"
      ], true));
    }

    if (topbar) {
      var live = document.createElement("span");
      live.className = "sp-live-pill";
      live.innerHTML = '<span class="sp-live-dot" aria-hidden="true"></span><span>Central de recursos</span>';
      topbar.insertBefore(live, topbar.querySelector("#openWhatsNew"));
    }

    var searchInput = document.querySelector("#hubSearch");
    if (searchInput) {
      var searchingTimer = 0;
      var hasShownSearchHint = false;
      searchInput.addEventListener("focus", function () {
        scene.classList.add("is-searching");
        say("Qual recurso vamos encontrar hoje? 🔎");
      });
      searchInput.addEventListener("input", function () {
        scene.classList.add("is-searching");
        window.clearTimeout(searchingTimer);
        searchingTimer = window.setTimeout(function () {
          var value = searchInput.value.trim();
          if (!value) {
            say("Busca limpa! Você pode explorar todos os recursos.");
          } else {
            var matches = document.querySelectorAll(".hub-card.search-match").length;
            if (matches) say(matches + (matches === 1 ? " categoria em destaque!" : " categorias em destaque!"));
            else say("Continue explorando — os cards são pesquisáveis.");
          }
        }, 410);
        if (!hasShownSearchHint && searchInput.value.length > 2) hasShownSearchHint = true;
      });
      searchInput.addEventListener("blur", function () { scene.classList.remove("is-searching"); });
    }

    document.querySelectorAll(".hub-card").forEach(function (card) {
      var title = card.querySelector("h3");
      if (!title) return;
      card.addEventListener("mouseenter", function () {
        if (isSmallScreen.matches) return;
        var now = Date.now();
        var name = title.textContent.trim();
        if (now - lastHoverTime < 2600 || lastHoverTitle === name) return;
        lastHoverTime = now;
        lastHoverTitle = name;
        scene.classList.add("is-pointing");
        say("Explore: " + name + " ✨");
        window.setTimeout(function () { scene.classList.remove("is-pointing"); }, 1500);
      }, { passive: true });
      card.addEventListener("focusin", function () {
        if (document.activeElement && document.activeElement.matches(".card-toggle")) {
          say("Abrir opções de " + title.textContent.trim());
        }
      });
    });

    var notifications = document.getElementById("notificationBell");
    if (notifications) notifications.addEventListener("click", function () {
      say("Seus avisos internos estão aqui! 🔔");
    });
    var theme = document.getElementById("themeToggle");
    if (theme) theme.addEventListener("click", function () {
      say("Mudança de clima! O visual acompanha você. ✨");
    });

    // Keyboard shortcut: Ctrl/⌘ + K, or '/' on an unfocused page.
    document.addEventListener("keydown", function (event) {
      var target = event.target;
      var isEditing = target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (searchInput) searchInput.focus();
      } else if (event.key === "/" && !isEditing && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        if (searchInput) searchInput.focus();
      } else if (event.key === "Escape" && searchInput && document.activeElement === searchInput) {
        searchInput.blur();
      }
    });

    // Scroll reveals have a no-JS, no-IntersectionObserver and reduced-motion fallback.
    if (!reducedMotion && "IntersectionObserver" in window) {
      var revealTargets = Array.prototype.slice.call(document.querySelectorAll(
        ".stats .stat, .section-head, .hub-card, .info-card, .sp-ticker"
      ));
      var observer = new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("in-view");
          obs.unobserve(entry.target);
        });
      }, { threshold: .08, rootMargin: "0px 0px 40px 0px" });
      revealTargets.forEach(function (node, index) {
        node.classList.add("sp-reveal");
        node.style.transitionDelay = Math.min(index % 4, 3) * 55 + "ms";
        observer.observe(node);
      });
      document.body.classList.add("sp-animate-ready");
    }

    // Rotating copy only when the tab is visible and no dialog is open.
    if (!reducedMotion) {
      window.setInterval(function () {
        if (document.hidden || document.querySelector(".modal-backdrop.open")) return;
        say(tips[tipIndex % tips.length]);
        tipIndex++;
      }, 8600);
    }

    // Motion changes can be applied by reloading; turning motion off immediately stops CSS.
    if (motionQuery.addEventListener) motionQuery.addEventListener("change", function (event) {
      reducedMotion = event.matches;
      if (reducedMotion) {
        document.body.classList.remove("sp-animate-ready");
        document.querySelectorAll(".sp-reveal").forEach(function (node) {
          node.classList.add("in-view");
        });
      }
    });

    // A discreet greeting replaces no user data and adds no persisted state.
    var hour = new Date().getHours();
    if (hour >= 18) say("Boa noite! Seu HUB está pronto para ajudar. 🌙");
    else if (hour >= 12) say("Boa tarde! Vamos facilitar seu atendimento? ☀️");
    else say("Bom dia! Posso ajudar a encontrar recursos. 🚀");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startImmersiveHub, { once: true });
  } else {
    startImmersiveHub();
  }
})();