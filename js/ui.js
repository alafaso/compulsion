const UI = (() => {

  const $ = id => document.getElementById(id);
  let els = {};
  let playerName = "____";
  let typing = false;
  let fullText = "";
  let advanceResolve = null;
  let locked = false;
  let choiceEls = [];

  function init() {
    els = {
      dialogue: $("dialogue"), speaker: $("speaker"), text: $("text"),
      hint: $("advance-hint"), hearts: $("hearts"), day: $("day-label"),
      clock: $("clock-label"), checklistBtn: $("checklist-btn"),
      checklistPanel: $("checklist-panel"), checklistRows: $("checklist-rows"),
      actions: $("actions"), navL: $("nav-left"), navR: $("nav-right"),
      title: $("title-screen"), nameScreen: $("name-screen"),
      card: $("card-screen"), cardText: $("card-text"),
      gameover: $("gameover-screen"), victory: $("victory-screen"),
      eyelidTop: $("eyelid-top"), eyelidBottom: $("eyelid-bottom"),
      vignette: $("vignette"), flash: $("flash"), darkness: $("darkness"),
      particles: $("particles"), nameInput: $("name-input")
    };
    els.dialogue.addEventListener("click", advance);
    document.addEventListener("keydown", e => {
      if (e.code === "Space" || e.code === "Enter") {
        if (document.activeElement === els.nameInput) return;
        e.preventDefault();
        advance();
      }
    });
    Assets.applyCursor();
  }

  function lock(v) { locked = v; }

  function advance() {
    if (locked) return;
    if (typing) {
      typing = false;
      els.text.textContent = fullText;
      els.text.classList.add("done");
      return;
    }
    if (advanceResolve) {
      const r = advanceResolve;
      advanceResolve = null;
      r();
    }
  }

  function setName(name) { playerName = name; }

  function wrap(t, text) {
    if (t === "say") return "\u201C" + text + "\u201D";
    if (t === "think") return "\u2018" + text + "\u2019";
    return text;
  }

  function speakerFor(t, screen) {
    if (screen) return "CRYOPOD SCREEN";
    if (t === "say") return "YOU";
    return "";
  }

  function line(raw, opts = {}) {
    return new Promise(resolve => {
      const t = raw.t || "action";
      els.dialogue.classList.remove("hidden");
      els.speaker.textContent = opts.speaker != null ? opts.speaker : raw.speaker != null ? raw.speaker : speakerFor(t, raw.screen);
      els.dialogue.classList.toggle("centered", !els.speaker.textContent);
      els.text.className = t === "screen" ? "say screen" : t;
      const substituted = raw.text.replace("{name}", playerName);
      fullText = wrap(t === "screen" ? "say" : t, substituted);
      els.text.classList.remove("done");
      els.text.textContent = "";
      typing = true;
      els.hint.style.opacity = "0";
      const chars = [...fullText];
      let i = 0;
      const speed = t === "action" ? 16 : 22;
      const typeNext = () => {
        if (!typing) return;
        const ch = chars[i++];
        els.text.textContent += ch;
        if (i < chars.length) {
          const pause = /[.!?…,]/.test(ch) ? speed * 6 : speed;
          setTimeout(typeNext, pause);
        } else {
          typing = false;
          els.text.classList.add("done");
          els.hint.style.opacity = "1";
        }
      };
      typeNext();
      advanceResolve = () => {
        els.hint.style.opacity = "0";
        resolve();
      };
    });
  }

  function hideDialogue() {
    els.dialogue.classList.add("hidden");
  }

  function choice(options) {
    return new Promise(resolve => {
      els.actions.classList.add("choice-pos");
      els.actions.innerHTML = "";
      options.forEach((opt, i) => {
        const b = document.createElement("button");
        b.className = "action-btn choice-btn" + (opt.cls ? " " + opt.cls : "");
        b.textContent = opt.label;
        b.onclick = () => {
          els.actions.innerHTML = "";
          els.actions.classList.remove("choice-pos");
          resolve(i);
        };
        els.actions.appendChild(b);
      });
    });
  }

  function namePrompt(defaultValue) {
    return new Promise(resolve => {
      els.nameScreen.classList.remove("hidden");
      const frame = document.getElementById("frame");
      if (frame) frame.style.background = "#000";
      els.nameInput.value = "";
      els.nameInput.placeholder = defaultValue || "your name";
      setTimeout(() => els.nameInput.focus(), 60);
      const done = () => {
        const v = els.nameInput.value.trim() || "____";
        els.nameScreen.classList.add("hidden");
        els.nameInput.onkeydown = null;
        resolve(v);
      };
      $("name-btn").onclick = done;
      els.nameInput.onkeydown = e => {
        if (e.key === "Enter") done();
      };
    });
  }

  function showScreen(id) {
    ["title-screen", "name-screen", "card-screen", "gameover-screen", "victory-screen"]
      .forEach(s => $(s).classList.toggle("hidden", s !== id));
    const frame = document.getElementById("frame");
    if (frame) frame.style.background = (id === "victory-screen" || id === "gameover-screen" || id === "title-screen") ? "#fff" : "#000";
  }
  function hideScreens() {
    showScreen(null);
  }

  function title(onBegin) {
    showScreen("title-screen");
    $("begin-btn").onclick = onBegin;
  }

  function card(text, holdMs = 1400) {
    return new Promise(resolve => {
      els.cardText.textContent = text;
      showScreen("card-screen");
      els.cardText.style.animation = "none";
      void els.cardText.offsetWidth;
      els.cardText.style.animation = "";
      setTimeout(() => {
        hideScreens();
        resolve();
      }, holdMs);
    });
  }

  function gameOver(onRetry, onDay5, onTitle) {
    showScreen("gameover-screen");
    $("retry-btn").onclick = onRetry;
    const d5 = $("gameover-day5-btn");
    d5.classList.toggle("hidden", !onDay5);
    d5.onclick = onDay5 || null;
    $("gameover-title-btn").onclick = onTitle;
  }

  function victory(onAgain) {
    showScreen("victory-screen");
    $("victory-again-btn").onclick = onAgain;
  }

  function hearts(n, max) {
    els.hearts.innerHTML = "";
    for (let i = 0; i < max; i++) {
      const d = document.createElement("div");
      d.className = "heart" + (i < n ? "" : " empty");
      els.hearts.appendChild(d);
    }
  }

  function day(n) {
    els.day.textContent = "DAY " + n;
  }

  function clock(phase) {
    els.clock.textContent = phase;
  }

  function checklistBtn(show) {
    els.checklistBtn.classList.toggle("hidden", !show);
    els.checklistBtn.onclick = () => toggleChecklist();
  }

  function toggleChecklist(force) {
    const show = force != null ? force : els.checklistPanel.classList.contains("hidden");
    els.checklistPanel.classList.toggle("hidden", !show);
    if (show) els.dialogue.classList.add("hidden");
  }

  function checklist(rows) {
    els.checklistRows.innerHTML = "";
    rows.forEach(row => {
      const r = document.createElement("div");
      r.className = "check-row";
      const icon = document.createElement("div");
      icon.className = "check-icon" + (row.done ? " done" : row.miss ? " miss" : "");
      const label = document.createElement("div");
      label.textContent = row.label;
      r.appendChild(icon);
      r.appendChild(label);
      if (row.count != null) {
        const c = document.createElement("div");
        c.className = "check-count";
        c.textContent = row.count + "/" + row.max;
        r.appendChild(c);
      }
      if (row.onTravel) {
        r.style.cursor = "pointer";
        r.onclick = row.onTravel;
      } else {
        r.style.opacity = "0.9";
      }
      els.checklistRows.appendChild(r);
    });
  }

  function actions(defs) {
    els.actions.classList.remove("choice-pos");
    els.actions.innerHTML = "";
    (defs || []).forEach(d => {
      const b = document.createElement("button");
      b.className = "action-btn" + (d.cls ? " " + d.cls : "") + (d.small ? " small" : "");
      b.textContent = d.label;
      b.onclick = () => { if (!locked) d.fn(); };
      els.actions.appendChild(b);
    });
  }

  function clearActions() { els.actions.innerHTML = ""; }

  function nav(left, right) {
    setNav(els.navL, left);
    setNav(els.navR, right);
  }

  function setNav(el, def) {
    el.classList.toggle("hidden", !def);
    if (def) el.onclick = () => { if (!locked) def.fn(); };
  }

  function wait(ms) {
    return new Promise(r => setTimeout(r, ms));
  }

  function blinkOnce() {
    const dur = 230;
    els.eyelidTop.animate(
      [{ height: "0%" }, { height: "51%", offset: 0.42 }, { height: "51%", offset: 0.58 }, { height: "0%" }],
      { duration: dur, easing: "ease-in-out" }
    );
    els.eyelidBottom.animate(
      [{ height: "0%" }, { height: "51%", offset: 0.42 }, { height: "51%", offset: 0.58 }, { height: "0%" }],
      { duration: dur, easing: "ease-in-out" }
    );
    return wait(dur);
  }

  function eyesClosed() {
    els.eyelidTop.style.height = "52%";
    els.eyelidBottom.style.height = "52%";
  }

  function eyesOpen() {
    const anim = (el, from) =>
      el.animate([{ height: from }, { height: "0%" }], { duration: 900, easing: "ease-out", fill: "forwards" });
    anim(els.eyelidTop, "52%");
    anim(els.eyelidBottom, "52%");
    return wait(950);
  }

  function damage() {
    els.vignette.style.opacity = "1";
    setTimeout(() => { els.vignette.style.opacity = "0"; }, 380);
  }

  function flash() {
    els.flash.style.opacity = "1";
    setTimeout(() => { els.flash.style.opacity = "0"; }, 140);
  }

  function darkness(on, level = 0.92) {
    els.darkness.style.opacity = on ? level : "0";
  }

  function toast(text) {
    const d = document.createElement("div");
    d.className = "toast";
    d.textContent = text;
    els.particles.appendChild(d);
    setTimeout(() => d.remove(), 2600);
  }

  function particle(kind, x, y) {
    const s = document.createElement("span");
    s.className = "particle";
    const drift = () => 30 + Math.random() * 60;
    if (kind === "drop") {
      const size = 4 + Math.random() * 7;
      s.style.width = size + "px";
      s.style.height = size * 1.6 + "px";
      s.style.background = "rgba(140,205,255,0.85)";
      s.style.left = x + (Math.random() - 0.5) * 70 + "px";
      s.style.top = y + "px";
      els.particles.appendChild(s);
      s.animate(
        [{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(90px)", opacity: 0 }],
        { duration: 500 + Math.random() * 300, easing: "ease-in" }
      ).onfinish = () => s.remove();
    } else if (kind === "foam") {
      const size = 5 + Math.random() * 12;
      s.style.width = size + "px";
      s.style.height = size + "px";
      s.style.background = "rgba(255,255,255,0.9)";
      s.style.left = x + (Math.random() - 0.5) * 120 + "px";
      s.style.top = y + (Math.random() - 0.5) * 40 + "px";
      els.particles.appendChild(s);
      s.animate(
        [
          { transform: "translate(0,0) scale(1)", opacity: 1 },
          { transform: "translate(" + (Math.random() - 0.5) * 90 + "px," + (-40 - Math.random() * 50) + "px) scale(0.4)", opacity: 0 }
        ],
        { duration: 700 + Math.random() * 400, easing: "ease-out" }
      ).onfinish = () => s.remove();
    } else if (kind === "sparkle") {
      const size = 26 + Math.random() * 26;
      s.style.width = size + "px";
      s.style.height = size + "px";
      s.style.borderRadius = "0";
      s.style.background = "radial-gradient(circle, rgba(210,240,255,0.95), rgba(210,240,255,0) 70%)";
      s.style.left = x + (Math.random() - 0.5) * 90 + "px";
      s.style.top = y + (Math.random() - 0.5) * 70 + "px";
      els.particles.appendChild(s);
      s.animate(
        [
          { transform: "scale(0.2) rotate(0deg)", opacity: 0 },
          { transform: "scale(1.15) rotate(90deg)", opacity: 1, offset: 0.4 },
          { transform: "scale(0.5) rotate(140deg)", opacity: 0 }
        ],
        { duration: 750, easing: "ease-out" }
      ).onfinish = () => s.remove();
    }
  }

  function burst(kind, x, y, n, gapMs = 40) {
    for (let i = 0; i < n; i++) {
      setTimeout(() => particle(kind, x, y), i * gapMs);
    }
  }

  function slash(x, y) {
    const img = document.createElement("img");
    img.onerror = () => { img.src = Assets.dataUrl("fx/attack_slash"); };
    img.src = Assets.url("fx/attack_slash");
    img.style.cssText = "position:absolute;pointer-events:none;width:340px;height:340px;z-index:47;";
    img.style.left = (x - 170) + "px";
    img.style.top = (y - 170) + "px";
    els.particles.appendChild(img);
    img.animate(
      [
        { opacity: 0, transform: "scale(0.6) rotate(-14deg)" },
        { opacity: 1, transform: "scale(1.05) rotate(0deg)", offset: 0.35 },
        { opacity: 0, transform: "scale(1.25) rotate(10deg)" }
      ],
      { duration: 420, easing: "ease-out" }
    ).onfinish = () => img.remove();
  }

  return {
    init, line, hideDialogue, choice, namePrompt, setName,
    title, card, gameOver, victory, showScreen, hideScreens,
    hearts, day, clock, checklist, checklistBtn, toggleChecklist,
    actions, clearActions, nav, lock, wait,
    blinkOnce, eyesOpen, eyesClosed, damage, flash, darkness, toast, burst, slash
  };
})();
