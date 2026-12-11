const Game = (() => {

  const $ = id => document.getElementById(id);
  const wait = ms => UI.wait(ms);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];

  const S = {
    day: 1,
    hearts: 3,
    name: "____",
    prog: null,
    room: "cryo",
    busy: false,
    blinking: false,
    blinkStreak: 0,
    blinkResets: 0,
    blinkTimer: null,
    blinkAttacked: false,
    lightToggles: 0,
    reviewOpen: false,
    reviewMarks: {},
    bossHits: 0,
    fightOver: false,
    hands: null,
    switchOpen: false,
    plantOpen: false,
    midDayShown: false,
    boss: null
  };

  const ROOM_BG = {
    cryo: "rooms/cryo_room",
    corridor: "rooms/corridor",
    greenhouse: "rooms/greenhouse",
    bathroom: "rooms/bathroom",
    quarters: "rooms/quarters",
    arena: null
  };

  const CHECKLIST_TASKS = ["water", "brush", "lights", "blink"];

  const SWITCH_HOTSPOT = { x: 925, y: 262, w: 90, h: 130 };
  const PLANT_HOTSPOT = { x: 480, y: 285, w: 110, h: 100 };
  const BED_HOTSPOT = { x: 520, y: 370, w: 280, h: 200 };

  function init() {
    UI.init();
    Engine.init($("stage"));
    const hotspot = $("switch-hotspot");
    hotspot.style.left = SWITCH_HOTSPOT.x + "px";
    hotspot.style.top = SWITCH_HOTSPOT.y + "px";
    hotspot.style.width = SWITCH_HOTSPOT.w + "px";
    hotspot.style.height = SWITCH_HOTSPOT.h + "px";
    hotspot.onclick = () => safe(openSwitchView);
    $("switch-flick-btn").onclick = () => flickSwitch();
    $("switch-back-btn").onclick = () => closeSwitchView();
    const plantSpot = $("plant-hotspot");
    plantSpot.style.left = PLANT_HOTSPOT.x + "px";
    plantSpot.style.top = PLANT_HOTSPOT.y + "px";
    plantSpot.style.width = PLANT_HOTSPOT.w + "px";
    plantSpot.style.height = PLANT_HOTSPOT.h + "px";
    plantSpot.onclick = () => safe(openPlantView);
    $("plant-water-btn").onclick = () => safe(doWater);
    $("plant-back-btn").onclick = () => closePlantView();
    const bedSpot = $("bed-hotspot");
    bedSpot.style.left = BED_HOTSPOT.x + "px";
    bedSpot.style.top = BED_HOTSPOT.y + "px";
    bedSpot.style.width = BED_HOTSPOT.w + "px";
    bedSpot.style.height = BED_HOTSPOT.h + "px";
    bedSpot.onclick = () => safe(endDayBed);
    Assets.preload([
      "rooms/cryo_room", "rooms/corridor", "rooms/bathroom",
      "rooms/greenhouse", "rooms/quarters",
      "player/hands_idle", "aliens/hugger_idle", "aliens/baby_xeno_idle",
      "aliens/hugger_walk", "aliens/hugger_attack",
      "aliens/baby_xeno_walk", "aliens/baby_xeno_attack",
      "boss/boss_idle", "boss/boss_walk", "boss/boss_attack",
      "boss/boss_hurt", "boss/boss_defeated"
    ]);
    const params = new URLSearchParams(location.search);
    const jumpDay = parseInt(params.get("day"), 10);
    if (jumpDay >= 1 && jumpDay <= 7) {
      S.name = params.get("name") || "____";
      UI.setName(S.name);
      startDay(jumpDay);
      return;
    }
    Assets.whenReady(["ui/title_screen"]).then(titleScreen);
  }

  function titleScreen() {
    UI.title(async () => {
      const name = await UI.namePrompt("your name");
      S.name = name;
      UI.setName(name);
      runIntro();
    });
  }

  async function runIntro() {
    UI.hideScreens();
    UI.hideDialogue();
    Engine.setBg(null, 900);
    Engine.clearLayer("props");
    Engine.clearLayer("actors");
    Engine.blur(true);
    UI.eyesClosed();
    await wait(500);
    await UI.eyesOpen();
    Engine.blur(false);
    const intro = SCRIPT.INTRO;
    for (let i = 0; i < intro.length; i++) {
      const ln = intro[i];
      if (i === 4) {
        await Assets.whenReady(["rooms/cryo_room"]);
        Engine.setBg("rooms/cryo_room", 1500);
      }
      if (ln.t === "choice") {
        const c = await UI.choice([{ label: ln.yes }, { label: ln.no, cls: "dim" }]);
        if (c === 1) {
          Engine.clearLayer("props");
          Engine.clearLayer("actors");
          hideHands();
          titleScreen();
          return;
        }
        continue;
      }
      await UI.line(ln);
    }
    startDay(1);
  }

  const HAND_SLOTS = {
    "player/hands_brushing": { x: 0, y: 280 }
  };

  function handSlot(key) {
    return HAND_SLOTS[key] || { x: 320, y: 375 };
  }

  function showHands(key) {
    if (S.hands) S.hands.remove();
    const p = handSlot(key);
    S.hands = Engine.sprite(key, { x: p.x, y: p.y, w: 640, h: 380, z: 40, layer: "hands", opacity: 0 });
    S.hands.show(300);
  }

  function swapHands(key) {
    if (!S.hands) {
      showHands(key);
      return;
    }
    const p = handSlot(key);
    S.hands.moveTo(p.x, p.y, 220);
    S.hands.swap(key);
  }

  function hideHands() {
    if (S.hands) S.hands.hide(200);
  }

  function freshProg() {
    const p = {};
    SCRIPT.TASK_ORDER.forEach(id => {
      p[id] = { count: 0, done: false, missed: false };
    });
    return p;
  }

  async function startDay(n) {
    if (n > 7) {
      await bossEnter();
      return;
    }
    S.day = n;
    S.prog = freshProg();
    S.hearts = 3;
    S.blinkStreak = 0;
    S.blinkResets = 0;
    S.blinkAttacked = false;
    S.blinking = false;
    S.lightToggles = 0;
    S.reviewOpen = false;
    S.reviewMarks = {};
    S.fightOver = false;
    S.switchOpen = false;
    S.plantOpen = false;
    S.midDayShown = false;
    $("switch-view").classList.add("hidden");
    $("plant-view").classList.add("hidden");
    S.bossHits = 0;
    UI.hideScreens();
    UI.hideDialogue();
    hideHands();
    UI.darkness(false);
    UI.lock(false);
    UI.day(n);
    UI.clock("MORNING");
    UI.hearts(S.hearts, 3);
    Engine.clearLayer("props");
    Engine.clearLayer("actors");
    Engine.setBg(null, 700);
    await UI.card("DAY " + n, 1500);
    const conf = SCRIPT.DAYS[n];
    if (conf.corridor) {
      enterRoom("corridor");
      UI.nav(null, null);
      UI.actions([]);
      for (const ln of conf.lines) await UI.line(ln);
      const bw = 252, bh = 600;
      const boss = Engine.sprite("boss/boss_idle", { x: 640 - bw / 2, y: 110, w: bw, h: bh, z: 45, layer: "actors" });
      for (const ln of conf.bossLines) await UI.line(ln);
      UI.hideDialogue();
      hideHands();
      await bossFight(boss);
      return;
    }
    for (const ln of conf.lines) {
      await UI.line(ln);
    }
    if (conf.boss) {
      await bossEnter();
      return;
    }
    UI.checklistBtn(true);
    enterRoom("cryo");
  }

  function tasksRemaining() {
    return SCRIPT.TASK_ORDER.filter(id => {
      if (id === "review") return false;
      return !S.prog[id].done;
    });
  }

  function reviewAvailable() {
    return tasksRemaining().length === 0 && !S.prog.review.done;
  }

  function enterRoom(room) {
    if (S.room === "quarters" && room !== "quarters") {
      resetBlink(true);
    }
    if (S.room === "bathroom" && room !== "bathroom") {
      UI.darkness(false);
      closeSwitchView();
    }
    if (S.room === "greenhouse" && room !== "greenhouse") {
      closePlantView();
    }
    S.room = room;
    Engine.clearLayer("props");
    Engine.clearLayer("actors");
    Engine.setBg(ROOM_BG[room], 450);
    showHands("player/hands_idle");
    $("switch-hotspot").classList.toggle("hidden", room !== "bathroom");
    $("plant-hotspot").classList.toggle("hidden", room !== "greenhouse");
    const tasksDone = CHECKLIST_TASKS.every(id => S.prog[id].done);
    $("bed-hotspot").classList.toggle("hidden", !(room === "quarters" && tasksDone));
    if (room === "cryo") {
      UI.nav({ fn: () => safe(() => enterRoom("corridor")) }, null);
      UI.actions([{ label: "CORRIDOR", fn: () => safe(() => enterRoom("corridor")) }]);
    } else if (room === "corridor") {
      UI.nav({ fn: () => safe(() => enterRoom("cryo")) }, null);
      UI.actions([
        { label: "GREENHOUSE", cls: "small", fn: () => safe(() => enterRoom("greenhouse")) },
        { label: "BATHROOM", cls: "small", fn: () => safe(() => enterRoom("bathroom")) },
        { label: "QUARTERS", cls: "small", fn: () => safe(() => enterRoom("quarters")) }
      ]);
    } else if (room === "greenhouse") {
      UI.nav({ fn: () => safe(() => enterRoom("corridor")) }, null);
      UI.actions([]);
    } else if (room === "bathroom") {
      const done = S.prog.lights.done;
      const off = !done && S.lightToggles > 0 && S.lightToggles % 2 === 0;
      UI.darkness(done || off, done ? 0.92 : 0.55);
      UI.nav({ fn: () => safe(() => enterRoom("corridor")) }, null);
      UI.actions([]);
    } else if (room === "quarters") {
      UI.nav({ fn: () => safe(() => enterRoom("corridor")) }, null);
      UI.actions([]);
    }
    refreshUI();
  }

  function safe(fn) {
    if (S.busy || S.reviewOpen) return;
    fn();
  }

  function refreshClock() {
    if (!S.prog) return;
    const done = CHECKLIST_TASKS.filter(id => S.prog[id].done).length;
    UI.clock(["MORNING", "MIDDAY", "AFTERNOON", "EVENING", "NIGHT"][done] || "NIGHT");
  }

  function refreshUI() {
    refreshClock();
    if (S.reviewOpen || !S.prog) return;
    const rows = CHECKLIST_TASKS.map(id => {
      const def = SCRIPT.TASKS[id];
      const pr = S.prog[id];
      const quota = def.quota(S.day);
      return {
        label: def.label,
        count: Math.min(pr.count, quota),
        max: quota,
        done: pr.done,
        miss: pr.missed,
        onTravel: !pr.done && !S.busy
          ? () => safe(() => enterRoom(def.room))
          : null
      };
    });
    UI.checklist(rows);
    if (S.room === "greenhouse") {
      UI.actions([{ label: "WATER \u00b7 " + Math.min(S.prog.water.count, 5) + "/5", cls: S.prog.water.done ? "done" : "", fn: () => safe(openPlantView) }]);
    } else if (S.room === "bathroom") {
      const q = SCRIPT.TASKS.brush.quota(S.day);
      UI.actions([
        { label: "BRUSH \u00b7 " + Math.min(S.prog.brush.count, q) + "/" + q, cls: S.prog.brush.done ? "done" : "", fn: () => safe(doBrush) },
        { label: "SWITCH \u00b7 " + Math.min(S.prog.lights.count, 4) + "/4", cls: S.prog.lights.done ? "done" : "", fn: () => safe(openSwitchView) }
      ]);
    } else if (S.room === "quarters") {
      const defs = [
        { label: "BLINK" + (S.blinkStreak > 0 ? " \u00b7 " + S.blinkStreak + "/12" : ""), cls: S.prog.blink.done ? "done" : "", fn: () => safe(doBlink) }
      ];
      if (reviewAvailable()) {
        defs.push({ label: "REVIEW", cls: "danger", fn: () => safe(openReview) });
      }
      UI.actions(defs);
    }
  }

  function openPlantView() {
    S.plantOpen = true;
    $("plant-view").classList.remove("hidden");
    renderPlantView();
  }

  function closePlantView() {
    S.plantOpen = false;
    $("plant-view").classList.add("hidden");
  }

  function renderPlantView() {
    $("plant-img").src = Assets.url(S.prog.water.done ? "props/plant_healthy" : "props/plant_wilting");
  }

  async function doWater() {
    const pr = S.prog.water;
    if (pr.done) {
      closePlantView();
      attack(SCRIPT.OVERWATER);
      return;
    }
    if (S.plantOpen) {
      const handsImg = $("plant-hands");
      handsImg.src = Assets.url("player/hands_watering");
      handsImg.classList.remove("hidden");
      if (S.hands) S.hands.hide(150);
      setTimeout(() => {
        handsImg.classList.add("hidden");
        if (S.hands) S.hands.show(150);
      }, 450);
    } else {
      swapHands("player/hands_watering");
      setTimeout(() => swapHands("player/hands_idle"), 450);
    }
    pr.count++;
    if (pr.count >= 5) {
      pr.done = true;
      if (S.plantOpen) renderPlantView();
      UI.burst("sparkle", 640, 340, 8, 70);
      await wait(350);
      endTaskCheck();
    }
    refreshUI();
  }

  async function doBrush() {
    const pr = S.prog.brush;
    const q = SCRIPT.TASKS.brush.quota(S.day);
    if (pr.done) {
      attack(SCRIPT.OVERBRUSH);
      return;
    }
    swapHands("player/hands_brushing");
    UI.burst("foam", 640, 300, 12, 45);
    pr.count++;
    if (pr.count >= q) {
      pr.done = true;
      await wait(300);
      swapHands("player/hands_idle");
      endTaskCheck();
    } else if (pr.count % 2 === 0) {
      await wait(150);
    }
    refreshUI();
  }

  function openSwitchView() {
    S.switchOpen = true;
    $("switch-view").classList.remove("hidden");
    renderSwitchView();
  }

  function closeSwitchView() {
    S.switchOpen = false;
    $("switch-view").classList.add("hidden");
  }

  function renderSwitchView() {
    const on = S.lightToggles % 2 === 1;
    $("switch-img").src = Assets.url(on ? "props/switch_on" : "props/switch_off");
    $("switch-flick-btn").textContent = on ? "FLICK OFF" : "FLICK ON";
  }

  async function flickSwitch() {
    if (S.busy) return;
    const pr = S.prog.lights;
    if (pr.done) {
      closeSwitchView();
      UI.darkness(false);
      await attack(SCRIPT.LIGHTS_ON_LATE);
      setTimeout(() => UI.darkness(true, 0.92), 750);
      return;
    }
    if (S.switchOpen) {
      const handsImg = $("switch-hands");
      handsImg.src = Assets.url("player/hand_switch");
      handsImg.classList.remove("hidden");
      if (S.hands) S.hands.hide(150);
      setTimeout(() => {
        handsImg.classList.add("hidden");
        if (S.hands) S.hands.show(150);
      }, 450);
    } else {
      swapHands("player/hand_switch");
      setTimeout(() => swapHands("player/hands_idle"), 350);
    }
    S.lightToggles++;
    const nowOn = S.lightToggles % 2 === 1;
    if (nowOn) {
      UI.darkness(false);
    } else {
      pr.count++;
      UI.darkness(true, pr.count >= 4 ? 0.92 : 0.55);
      if (pr.count >= 4) {
        pr.done = true;
        closeSwitchView();
        await wait(300);
        endTaskCheck();
      }
    }
    refreshUI();
    if (S.switchOpen) renderSwitchView();
  }

  async function doBlink() {
    const pr = S.prog.blink;
    if (S.blinking) return;
    if (pr.done) {
      await attack(pick(SCRIPT.ATTACKS));
      return;
    }
    if (S.blinkStreak === 0 && S.blinkResets >= 3 && !S.blinkAttacked) {
      S.blinkAttacked = true;
      await attack(pick(SCRIPT.ATTACKS));
    }
    S.blinking = true;
    S.blinkStreak++;
    const n = S.blinkStreak;
    await UI.blinkOnce();
    S.blinking = false;
    if (S.blinkStreak !== n) return;
    if (S.blinkStreak >= 12) {
      pr.done = true;
      S.blinkStreak = 0;
      if (S.blinkTimer) clearTimeout(S.blinkTimer);
      endTaskCheck();
    } else {
      if (S.blinkTimer) clearTimeout(S.blinkTimer);
      S.blinkTimer = setTimeout(() => {
        if (S.prog.blink.done || S.blinkStreak === 0) return;
        S.blinkStreak = 0;
        S.blinkResets++;
        refreshUI();
      }, 3000);
    }
    refreshUI();
  }

  function resetBlink(silent) {
    if (S.blinkStreak > 0) {
      S.blinkStreak = 0;
      S.blinkResets++;
      if (S.blinkTimer) clearTimeout(S.blinkTimer);
    }
  }

  async function endTaskCheck() {
    const conf = SCRIPT.DAYS[S.day];
    const doneCount = CHECKLIST_TASKS.filter(id => S.prog[id].done).length;
    if (conf && conf.midDay && doneCount >= 3 && !S.midDayShown) {
      S.midDayShown = true;
      closeSwitchView();
      closePlantView();
      for (const ln of conf.midDay) await UI.line(ln);
      UI.hideDialogue();
    }
    if (reviewAvailable()) {
      closeSwitchView();
      closePlantView();
      await UI.line({ t: "think", text: "Review and rest now." });
      await UI.line({ t: "think", text: "You\u2019re done for the night. Rest now." });
      UI.hideDialogue();
      enterRoom("quarters");
      await UI.line({ t: "think", text: "Click on your bed to go to sleep." });
      UI.hideDialogue();
    }
    refreshUI();
  }

  async function openReview() {
    S.reviewOpen = true;
    S.reviewMarks = {};
    UI.actions([]);
    UI.nav(null, null);
    UI.checklistBtn(false);
    UI.toggleChecklist(true);
    renderReview();
  }

  function renderReview() {
    const panel = $("checklist-panel");
    const old = $("review-foot");
    if (old) old.remove();
    const rows = CHECKLIST_TASKS.map(id => ({
      id,
      def: SCRIPT.TASKS[id],
      pr: S.prog[id],
      checked: !!S.reviewMarks[id]
    }));
    const container = $("checklist-rows");
    container.innerHTML = "";
    rows.forEach(r => {
      const div = document.createElement("div");
      div.className = "check-row";
      const icon = document.createElement("div");
      icon.className = "check-icon" + (r.checked ? " done" : "");
      const label = document.createElement("div");
      label.textContent = r.def.label;
      div.appendChild(icon);
      div.appendChild(label);
      const btn = document.createElement("button");
      btn.className = "action-btn small" + (r.checked ? " done" : "");
      btn.style.marginLeft = "auto";
      btn.style.minWidth = "96px";
      btn.textContent = r.checked ? "CHECKED" : "CHECK";
      btn.onclick = async () => {
        if (S.busy) return;
        if (!r.pr.done) {
          await attack("You checked a task that was not done. It felt wrong the moment you pressed it.");
          if (S.hearts > 0) renderReview();
          return;
        }
        S.reviewMarks[r.id] = true;
        renderReview();
      };
      div.appendChild(btn);
      container.appendChild(div);
    });
    const allChecked = rows.every(r => S.reviewMarks[r.id]);
    if (allChecked) S.prog.review.done = true;
    const foot = document.createElement("div");
    foot.id = "review-foot";
    foot.style.cssText = "display:flex;flex-direction:column;gap:8px;margin-top:10px;";
    if (allChecked) {
      const go = document.createElement("button");
      go.className = "action-btn";
      go.textContent = SCRIPT.REVIEW_SLEEP;
      go.onclick = () => finishReview();
      foot.appendChild(go);
    }
    const back = document.createElement("button");
    back.className = "action-btn small dim";
    back.textContent = "BACK";
    back.onclick = () => closeReview();
    foot.appendChild(back);
    const leave = document.createElement("button");
    leave.className = "action-btn small danger";
    leave.textContent = SCRIPT.REVIEW_LEAVE_WRONG;
    leave.onclick = () => finishReviewWrong();
    foot.appendChild(leave);
    panel.appendChild(foot);
    $("checklist-hint").textContent = allChecked
      ? "Everything is checked. It feels right."
      : "Not every line feels true yet.";
  }

  function closeReview() {
    S.reviewOpen = false;
    const old = $("review-foot");
    if (old) old.remove();
    $("checklist-hint").textContent = "Do not mess them up.";
    UI.checklistBtn(true);
    UI.toggleChecklist(false);
    enterRoom(S.room);
  }

  async function finishReview() {
    S.reviewOpen = false;
    const old = $("review-foot");
    if (old) old.remove();
    $("checklist-hint").textContent = "Do not mess them up.";
    S.prog.review.done = true;
    UI.checklistBtn(true);
    UI.toggleChecklist(false);
    enterRoom(S.room);
  }

  async function finishReviewWrong() {
    S.reviewOpen = false;
    const old = $("review-foot");
    if (old) old.remove();
    $("checklist-hint").textContent = "Do not mess them up.";
    UI.checklistBtn(true);
    UI.toggleChecklist(false);
    enterRoom(S.room);
  }

  async function endDayBed() {
    if (S.busy || S.reviewOpen) return;
    if (!S.prog.review.done) {
      const missed = tasksRemaining();
      for (const id of missed) {
        S.prog[id].missed = true;
        await attack("You left " + SCRIPT.TASKS[id].label.toLowerCase() + " undone. The ship noticed.");
        if (S.hearts <= 0) return;
      }
      S.prog.review.done = true;
    }
    await sleepSequence();
  }

  async function sleepSequence() {
    UI.actions([]);
    UI.checklistBtn(false);
    UI.toggleChecklist(false);
    UI.darkness(true, 1);
    await wait(700);
    await wait(2100);
    UI.darkness(false);
    startDay(S.day + 1);
  }

  async function attack(reason) {
    if (S.busy) return;
    S.busy = true;
    UI.lock(true);
    const kind = S.day >= 3 ? "hugger" : "baby_xeno";
    const idle = "aliens/" + kind + "_idle";
    const walk = "aliens/" + kind + "_walk";
    const lunge = "aliens/" + kind + "_attack";
    const fromLeft = Math.random() < 0.5;
    const w = kind === "hugger" ? 360 : 150;
    const h = kind === "hugger" ? 247 : 273;
    const y = kind === "hugger" ? 236 : 223;
    const spr = Engine.sprite(idle, {
      x: fromLeft ? -w : 1280, y, w, h, z: 45, layer: "actors"
    });
    spr.swap(walk);
    const targetX = 640 - w / 2;
    await new Promise(resolve => spr.moveTo(targetX, y, 520, resolve));
    spr.swap(lunge);
    spr.pulse(1.25, 130);
    Engine.shake(20);
    UI.damage();
    S.hearts--;
    UI.hearts(Math.max(0, S.hearts), 3);
    await wait(650);
    spr.swap(idle);
    spr.moveTo(fromLeft ? -w : 1280, y, 420);
    spr.hide(400);
    await wait(450);
    spr.remove();
    UI.lock(false);
    S.busy = false;
    if (SCRIPT.DAYS[S.day] && SCRIPT.DAYS[S.day].attackTalk) {
      for (const ln of SCRIPT.DAYS[S.day].attackTalk) await UI.line(ln);
      UI.hideDialogue();
    }
    refreshUI();
    if (S.hearts <= 0) {
      gameOverScreen();
    }
  }

  function gameOverScreen() {
    UI.lock(true);
    UI.actions([]);
    UI.checklistBtn(false);
    UI.toggleChecklist(false);
    hideHands();
    UI.gameOver(
      () => {
        UI.lock(false);
        startDay(S.day);
      },
      S.day === 5
        ? () => {
            UI.lock(false);
            startDay(5);
          }
        : null,
      () => location.reload()
    );
  }

  async function bossEnter() {
    UI.checklistBtn(false);
    UI.toggleChecklist(false);
    UI.actions([]);
    UI.nav(null, null);
    hideHands();
    UI.darkness(true, 1);
    await wait(900);
    Engine.setBg(null, 900);
    await wait(900);
    UI.darkness(false);
    for (const ln of SCRIPT.BOSS.enter) {
      await UI.line(ln);
    }
    bossFight();
  }

  async function bossFight(existing) {
    S.hearts = 3;
    S.bossHits = 0;
    S.fightOver = false;
    S.busy = false;
    UI.hearts(3, 3);
    showHands("player/hands_fighting");
    const bw = 252, bh = 600;
    const boss = existing || Engine.sprite("boss/boss_idle", {
      x: 640 - bw / 2, y: 110, w: bw, h: bh, z: 45, layer: "actors"
    });
    S.boss = boss;
    let phase = "open";

    const overlay = document.createElement("div");
    overlay.id = "boss-hit-zone";
    overlay.style.cssText = "position:absolute;left:" + (640 - bw / 2) + "px;top:" + (720 - 110 - bh) + "px;width:" + bw + "px;height:" + bh + "px;z-index:56;cursor:pointer;";
    overlay.onclick = () => punch();
    $("stage-rect").appendChild(overlay);

    const punch = () => {
      if (S.busy || S.fightOver) return;
      if (phase === "open") {
        phase = "resolve";
        S.bossHits++;
        UI.flash();
        Engine.shake(10);
        boss.swap("boss/boss_hurt");
        boss.pulse(0.92, 140);
        setTimeout(() => {
          phase = "open";
          if (S.fightOver) return;
          boss.swap("boss/boss_idle");
          if (S.bossHits >= 5) {
            bossDefeated(boss, overlay);
          }
        }, 900);
      }
    };

    const telegraph = async () => {
      if (S.fightOver || S.hearts <= 0) return;
      phase = "telegraph";
      boss.swap("boss/boss_attack");
      boss.scaleTo(1.08, 1.08, 180);
      await wait(950);
      if (S.fightOver) return;
      boss.scaleTo(1, 1, 120);
      await hurtPlayer();
      if (S.fightOver) return;
      boss.swap("boss/boss_idle");
      phase = "open";
      await wait(2000);
      if (S.fightOver || phase !== "open") return;
      phase = "idle";
      scheduleNext(1000);
    };

    const scheduleNext = ms => {
      if (S.fightOver) return;
      setTimeout(() => {
        if (!S.fightOver && S.hearts > 0) telegraph();
      }, ms + 500 + Math.random() * 800);
    };

    const hurtPlayer = async () => {
      Engine.shake(18);
      UI.damage();
      S.hearts--;
      UI.hearts(Math.max(0, S.hearts), 3);
      await wait(550);
      if (S.hearts <= 0) {
        S.fightOver = true;
        boss.remove();
        overlay.remove();
        gameOverScreen();
      }
    };

    scheduleNext(1800);
  }

  async function bossDefeated(boss, overlay) {
    S.fightOver = true;
    if (overlay) overlay.remove();
    boss.swap("boss/boss_defeated", 700, 216);
    boss.mesh.position.z = 35;
    boss.setPos(640 - 180, 252);
    UI.flash();
    await UI.line({ t: "say", text: "Geez\u2026" });
    await UI.line({ t: "say", text: "I guess that\u2019s that, then\u2026" });
    await UI.line({ t: "say", text: "Looks like I\u2019m free." });
    UI.hideDialogue();
    await wait(1200);
    UI.victory(() => location.reload());
  }

  return { init };
})();

window.addEventListener("DOMContentLoaded", () => Game.init());
