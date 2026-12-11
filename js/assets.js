const Assets = (() => {

  const PATHS = {
    "player/hands_idle": "assets/player/hands_idle.png",
    "player/hands_watering": "assets/player/hands_watering.png",
    "player/hands_brushing": "assets/player/hands_brushing.png",
    "player/hand_switch": "assets/player/hands_switch.png",
    "player/hands_fighting": "assets/player/hands_idle.png",
    "player/cryo_wake": "assets/player/cryo_wake.png",
    "aliens/hugger_idle": "assets/aliens/hugger_idle.png",
    "aliens/hugger_walk": "assets/aliens/hugger_walk.png",
    "aliens/hugger_attack": "assets/aliens/hugger_attack.png",
    "aliens/baby_xeno_idle": "assets/aliens/baby_xeno_idle.png",
    "aliens/baby_xeno_walk": "assets/aliens/baby_xeno_walk.png",
    "aliens/baby_xeno_attack": "assets/aliens/baby_xeno_attack.png",
    "boss/boss_idle": "assets/boss/boss_idle.png",
    "boss/boss_walk": "assets/boss/boss_walk.png",
    "boss/boss_attack": "assets/boss/boss_attack.png",
    "boss/boss_hurt": "assets/boss/boss_hurt.png",
    "boss/boss_defeated": "assets/boss/boss_defeated.png",
    "rooms/cryo_room": "assets/rooms/cryo_room.png",
    "rooms/greenhouse": "assets/rooms/greenhouse.png",
    "rooms/bathroom": "assets/rooms/bathroom.png",
    "rooms/quarters": "assets/rooms/quarters.png",
    "rooms/corridor": "assets/rooms/corridor.png",
    "rooms/boss_arena": "assets/rooms/corridor.png",
    "props/sink_mirror": "assets/props/sink_mirror.png",
    "props/switch_on": "assets/props/light_switch_on.png",
    "props/switch_off": "assets/props/light_switch_off.png",
    "props/plant_wilting": "assets/props/alien_plant_wilting.png",
    "props/plant_healthy": "assets/props/alien_plant_healthy.png",
    "props/darkness_overlay": "assets/props/darkness_overlay.png",
    "ui/title_screen": "assets/ui/title_screen.png",
    "ui/task_list": "assets/ui/task_list.png",
    "ui/checkmark": "assets/ui/checkmark.png",
    "ui/cross": "assets/ui/cross.png",
    "ui/heart": "assets/ui/heart.png",
    "ui/heart_empty": "assets/ui/heart_empty.png",
    "ui/day_counter": "assets/ui/day_counter.png",
    "ui/clock": "assets/ui/clock.png",
    "ui/dialogue_box": "assets/ui/dialogue_box.png",
    "ui/game_over": "assets/ui/game_over.png",
    "ui/victory": "assets/ui/victory.png",
    "ui/cursor": "assets/ui/cursor.png",
    "fx/blink_eyelids": "assets/fx/blink_eyelids.png",
    "fx/damage_vignette": "assets/fx/damage_vignette.png",
    "fx/hit_flash": "assets/fx/hit_flash.png",
    "fx/sparkle_clean": "assets/fx/sparkle_clean.png",
    "fx/attack_slash": "assets/fx/attack_slash.png",
    "fx/water_drops": "assets/fx/water_drops.png",
    "fx/brush_foam": "assets/fx/brush_foam.png"
  };

  const VER = 4;
  Object.keys(PATHS).forEach(k => { PATHS[k] += "?v=" + VER; });

  const texCache = new Map();
  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin("anonymous");

  let loadFailWarned = false;

  function load(key) {
    if (texCache.has(key)) return texCache.get(key);
    const canvas = Placeholders.make(key);
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    const entry = { tex, real: false, done: null };
    texCache.set(key, entry);
    const path = PATHS[key];
    if (path) {
      entry.done = new Promise(resolve => {
        loader.load(
          path,
          loaded => {
            const canvas = tex.image;
            const ctx = canvas.getContext("2d");
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(loaded.image, 0, 0, canvas.width, canvas.height);
            tex.needsUpdate = true;
            entry.real = true;
            resolve();
          },
          undefined,
          () => {
            entry.failed = true;
            if (!loadFailWarned && typeof UI !== "undefined") {
              loadFailWarned = true;
              UI.toast("Some art failed to load. Serve the folder (e.g. python3 -m http.server) instead of opening the file directly.");
            }
            resolve();
          }
        );
      });
    }
    return entry;
  }

  function tex(key) {
    return load(key).tex;
  }

  function isReal(key) {
    const e = texCache.get(key);
    return !!(e && e.real);
  }

  const dataCache = new Map();

  function dataUrl(key) {
    if (dataCache.has(key)) return dataCache.get(key);
    const u = Placeholders.make(key).toDataURL();
    dataCache.set(key, u);
    return u;
  }

  function url(key) {
    return PATHS[key] || null;
  }

  function applyCursor() {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = 32; c.height = 32;
      c.getContext("2d").drawImage(img, 0, 0, 32, 32);
      const link = document.createElement("link");
      link.rel = "icon";
      link.href = c.toDataURL();
      document.head.appendChild(link);
    };
    img.src = PATHS["ui/cursor"];
  }

  function preload(keys) {
    keys.forEach(load);
  }

  function whenReady(keys) {
    return Promise.all(keys.map(k => {
      const e = load(k);
      return e.done || Promise.resolve();
    }));
  }

  return { tex, isReal, url, dataUrl, preload, whenReady, applyCursor, PATHS };
})();
