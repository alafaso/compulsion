const Placeholders = (() => {

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const SIZES = {
    "rooms/cryo_room": [1280, 720],
    "rooms/greenhouse": [1280, 720],
    "rooms/bathroom": [1280, 720],
    "rooms/quarters": [1280, 720],
    "rooms/corridor": [1280, 720],
    "rooms/boss_arena": [1280, 720],
    "player/hands_idle": [640, 380],
    "player/hands_watering": [640, 380],
    "player/hands_brushing": [640, 380],
    "player/hand_switch": [640, 380],
    "player/hands_fighting": [640, 380],
    "boss/boss_idle": [420, 620],
    "boss/boss_walk": [420, 620],
    "boss/boss_attack": [460, 620],
    "boss/boss_hurt": [420, 620],
    "boss/boss_defeated": [420, 620],
    "ui/cursor": [32, 32],
    "fx/water_drops": [256, 256],
    "fx/brush_foam": [256, 256],
    "fx/sparkle_clean": [256, 256],
    "fx/attack_slash": [512, 512]
  };

  function painterFor(key) {
    if (key.startsWith("rooms/")) return PAINT_ROOM[key.slice(6)];
    if (key.startsWith("aliens/")) return PAINT_ALIEN[key.slice(7)];
    if (key.startsWith("boss/")) return PAINT_BOSS[key.slice(5)];
    if (key.startsWith("player/")) return PAINT_HANDS[key.slice(7)];
    if (key.startsWith("props/")) return PAINT_PROP[key.slice(6)];
    if (key.startsWith("ui/")) return PAINT_UI[key.slice(3)];
    if (key.startsWith("fx/")) return PAINT_FX[key.slice(3)];
    return null;
  }

  function bg(ctx, w, h, stops, y0 = 0, y1 = 1) {
    const g = ctx.createLinearGradient(0, h * y0, 0, h * y1);
    stops.forEach(s => g.addColorStop(s[0], s[1]));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  function edges(ctx, w, h, strength = 0.55) {
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.72);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0," + strength + ")");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  function panel(ctx, x, y, w, h, fill, stroke) {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 3;
    roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function glow(ctx, x, y, r, color, a = 0.5) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = a;
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  }

  function stars(ctx, w, h, n, rand) {
    for (let i = 0; i < n; i++) {
      ctx.globalAlpha = 0.3 + rand() * 0.7;
      ctx.fillStyle = "#cfe4ff";
      const r = rand() * 1.8 + 0.4;
      ctx.beginPath();
      ctx.arc(rand() * w, rand() * h, r, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function label(ctx, w, h, key) {
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = "#ffffff";
    ctx.font = "200 12px 'hardcover-vf', sans-serif";
    ctx.fillText("placeholder \u00b7 " + key, 12, h - 12);
    ctx.globalAlpha = 1;
  }

  const PAINT_ROOM = {
    "cryo_room": (ctx, w, h, rand) => {
      bg(ctx, w, h, [[0, "#1a222c"], [1, "#0b0f14"]]);
      ctx.fillStyle = "#141b23";
      ctx.fillRect(0, h * 0.72, w, h * 0.28);
      for (let i = 0; i < 4; i++) {
        const x = w * (0.14 + i * 0.21);
        panel(ctx, x, h * 0.16, w * 0.115, h * 0.6, "#23303d", "#3c5468");
        glow(ctx, x + w * 0.0575, h * 0.42, w * 0.05, "rgba(120,200,255,0.35)", 0.8);
        ctx.strokeStyle = "rgba(140,210,255,0.5)";
        ctx.lineWidth = 2;
        roundRect(ctx, x + 8, h * 0.2, w * 0.115 - 16, h * 0.44, 30);
        ctx.stroke();
      }
      const cx = w * 0.82, cy = h * 0.16, r = w * 0.032;
      ctx.fillStyle = "#0d1319";
      ctx.strokeStyle = "#8fa7ba";
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
      ctx.strokeStyle = "#dfe7ef";
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + r * 0.55, cy - r * 0.2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx - r * 0.15, cy - r * 0.75); ctx.stroke();
      ctx.strokeStyle = "rgba(150,220,255,0.5)";
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(0, h * 0.08); ctx.lineTo(w, h * 0.08); ctx.stroke();
      edges(ctx, w, h);
      label(ctx, w, h, "cryo_room");
    },
    "bathroom": (ctx, w, h, rand) => {
      bg(ctx, w, h, [[0, "#1c2430"], [1, "#0c1016"]]);
      const mx = w * 0.34, my = h * 0.14, mw = w * 0.32, mh = h * 0.42;
      ctx.fillStyle = "#0a0e13";
      ctx.strokeStyle = "#5b7288";
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.ellipse(mx + mw / 2, my + mh / 2, mw / 2, mh / 2, 0, 0, 7); ctx.fill(); ctx.stroke();
      glow(ctx, mx + mw / 2, my + mh * 0.42, mw * 0.32, "rgba(180,220,255,0.16)", 0.9);
      panel(ctx, w * 0.3, h * 0.6, w * 0.4, h * 0.1, "#2b3947", "#41586c");
      ctx.fillStyle = "#161e26";
      ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.615, w * 0.09, h * 0.035, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#2b3947";
      ctx.fillRect(w * 0.58, h * 0.52, 14, h * 0.08);
      ctx.fillStyle = "#7fd0b4";
      roundRect(ctx, w * 0.575, h * 0.5, 20, 26, 6); ctx.fill();
      ctx.fillStyle = "#1a222c";
      ctx.fillRect(0, h * 0.78, w, h * 0.22);
      edges(ctx, w, h);
      label(ctx, w, h, "bathroom");
    },
    "corridor": (ctx, w, h, rand) => {
      bg(ctx, w, h, [[0, "#0e141b"], [1, "#080c11"]]);
      ctx.strokeStyle = "#31424f";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.1); ctx.lineTo(w * 0.36, h * 0.3);
      ctx.moveTo(w, h * 0.1); ctx.lineTo(w * 0.64, h * 0.3);
      ctx.moveTo(0, h * 0.86); ctx.lineTo(w * 0.36, h * 0.68);
      ctx.moveTo(w, h * 0.86); ctx.lineTo(w * 0.64, h * 0.68);
      ctx.stroke();
      ctx.fillStyle = "#12181f";
      ctx.fillRect(w * 0.36, h * 0.3, w * 0.28, h * 0.38);
      for (let i = 0; i < 3; i++) {
        const y = h * (0.2 + i * 0.09);
        ctx.strokeStyle = "rgba(150,220,255,0.35)";
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(w * 0.3, y); ctx.lineTo(w * 0.7, y); ctx.stroke();
      }
      ctx.fillStyle = "#39526b";
      for (let i = 0; i < 3; i++) {
        const s = 1 - i * 0.22;
        roundRect(ctx, w * 0.5 - 44 * s, h * 0.38 + i * 12, 88 * s, 120 * s, 6); ctx.fill();
      }
      ctx.fillStyle = "rgba(120,200,255,0.16)";
      roundRect(ctx, w * 0.5 - 16, h * 0.52, 32, 44, 4); ctx.fill();
      edges(ctx, w, h, 0.65);
      label(ctx, w, h, "corridor");
    },
    "boss_arena": (ctx, w, h, rand) => {
      bg(ctx, w, h, [[0, "#05070c"], [1, "#000"]]);
      stars(ctx, 0, 0, 40, rand);
      glow(ctx, w * 0.5, h * 0.52, w * 0.3, "rgba(200,40,40,0.13)", 1);
      ctx.strokeStyle = "rgba(120,150,180,0.18)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.ellipse(w * 0.5, h * 0.78, w * 0.06 * (i + 1), h * 0.035 * (i + 1) * 0.5, 0, 0, 7);
        ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(w * 0.5, h * 0.7); ctx.lineTo(w * 0.5, 0); ctx.stroke();
      label(ctx, w, h, "boss_arena");
    }
  };

  function potPlant(ctx, w, h, wilted, rand) {
    const px = w * 0.5, py = h * 0.72;
    ctx.fillStyle = "#4a3b30";
    roundRect(ctx, px - w * 0.2, py, w * 0.4, h * 0.26, 8); ctx.fill();
    ctx.fillStyle = "#332820";
    ctx.fillRect(px - w * 0.23, py - 6, w * 0.46, 14);
    const leaf = wilted ? "#6f8a5c" : "#5fd6a2";
    ctx.strokeStyle = leaf;
    ctx.lineWidth = w * 0.05;
    ctx.lineCap = "round";
    const fronds = 5;
    for (let i = 0; i < fronds; i++) {
      const t = i / (fronds - 1) - 0.5;
      const len = h * (wilted ? 0.3 : 0.52) * (0.8 + rand() * 0.35);
      const tipx = px + t * w * (wilted ? 0.42 : 0.34);
      const tipy = wilted ? py - len * 0.35 + Math.abs(t) * h * 0.16 : py - len;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.quadraticCurveTo(px + t * w * 0.2, py - len * 0.6, tipx, tipy);
      ctx.stroke();
      if (!wilted) {
        ctx.fillStyle = "rgba(160,255,220,0.8)";
        ctx.beginPath(); ctx.arc(tipx, tipy, w * 0.02, 0, 7); ctx.fill();
      }
    }
    ctx.lineCap = "butt";
  }

  const PAINT_PROP = {
    "alien_plant_healthy": (ctx, w, h, rand) => potPlant(ctx, w, h, false, rand),
    "alien_plant_wilting": (ctx, w, h, rand) => potPlant(ctx, w, h, true, rand),
    "watering_can": (ctx, w, h) => {
      ctx.fillStyle = "#8fa3b5";
      roundRect(ctx, w * 0.18, h * 0.34, w * 0.5, h * 0.42, 10); ctx.fill();
      ctx.strokeStyle = "#8fa3b5";
      ctx.lineWidth = w * 0.05;
      ctx.beginPath();
      ctx.moveTo(w * 0.66, h * 0.44);
      ctx.lineTo(w * 0.9, h * 0.28);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(w * 0.32, h * 0.34, w * 0.1, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = "#5d7183";
      roundRect(ctx, w * 0.86, h * 0.24, w * 0.1, h * 0.12, 4); ctx.fill();
    },
    "sink_mirror": (ctx, w, h) => {
      ctx.fillStyle = "#0a0e13";
      ctx.strokeStyle = "#5b7288";
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.4, w * 0.3, h * 0.3, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#2b3947";
      roundRect(ctx, w * 0.25, h * 0.72, w * 0.5, h * 0.16, 8); ctx.fill();
    },
    "toothbrush": (ctx, w, h) => {
      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      ctx.rotate(-0.5);
      ctx.fillStyle = "#cfe0ee";
      roundRect(ctx, -w * 0.3, -h * 0.04, w * 0.6, h * 0.08, 6); ctx.fill();
      ctx.fillStyle = "#7fd0b4";
      roundRect(ctx, w * 0.12, -h * 0.06, w * 0.2, h * 0.12, 4); ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(w * (0.15 + i * 0.035), -h * 0.06);
        ctx.lineTo(w * (0.15 + i * 0.035), -h * 0.1);
        ctx.stroke();
      }
      ctx.restore();
    },
    "light_switch_on": (ctx, w, h) => switchPaint(ctx, w, h, true),
    "light_switch_off": (ctx, w, h) => switchPaint(ctx, w, h, false),
    "cryo_pod": (ctx, w, h) => {
      ctx.fillStyle = "#23303d";
      roundRect(ctx, w * 0.2, h * 0.08, w * 0.6, h * 0.84, 40); ctx.fill();
      ctx.strokeStyle = "#8fd0e8";
      ctx.lineWidth = 5;
      roundRect(ctx, w * 0.26, h * 0.14, w * 0.48, h * 0.72, 32); ctx.stroke();
      glow(ctx, w * 0.5, h * 0.5, w * 0.2, "rgba(120,200,255,0.4)", 0.9);
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.font = "200 20px 'hardcover-vf', sans-serif";
      ctx.fillText("CRYO", w * 0.44, h * 0.94);
    }
  };

  function switchPaint(ctx, w, h, on) {
    ctx.fillStyle = "#39424e";
    roundRect(ctx, w * 0.2, h * 0.08, w * 0.6, h * 0.84, 10); ctx.fill();
    ctx.fillStyle = on ? "#ffd27a" : "#20262e";
    roundRect(ctx, w * 0.32, on ? h * 0.14 : h * 0.5, w * 0.36, h * 0.36, 8); ctx.fill();
    if (on) glow(ctx, w * 0.5, h * 0.32, w * 0.3, "rgba(255,200,110,0.5)", 0.9);
  }

  const PAINT_ALIEN = {
    "hugger_idle": (c, w, h, r) => hugger(c, w, h, r, 0),
    "hugger_walk": (c, w, h, r) => hugger(c, w, h, r, 1),
    "hugger_attack": (c, w, h, r) => hugger(c, w, h, r, 2),
    "baby_xeno_idle": (c, w, h, r) => xeno(c, w, h, r, 0),
    "baby_xeno_walk": (c, w, h, r) => xeno(c, w, h, r, 1),
    "baby_xeno_attack": (c, w, h, r) => xeno(c, w, h, r, 2)
  };

  function hugger(ctx, w, h, rand, pose) {
    ctx.strokeStyle = "#c8a86b";
    ctx.lineWidth = w * 0.045;
    ctx.lineCap = "round";
    for (let i = 0; i < 8; i++) {
      const t = i / 7 - 0.5;
      const lift = pose === 2 ? 0.55 : pose === 1 ? 0.18 * (i % 2) : 0.05;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, h * 0.62);
      ctx.quadraticCurveTo(
        w * 0.5 + t * w * 0.9, h * (0.62 - lift),
        w * 0.5 + t * w * 1.3, h * (0.92 - lift * 1.4)
      );
      ctx.stroke();
    }
    ctx.fillStyle = "#d8bc82";
    ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.58, w * 0.3, h * 0.2, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#1a1206";
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(w * (0.38 + i * 0.06), h * 0.56, w * 0.012, h * (pose === 2 ? 0.07 : 0.035), 0, 0, 7);
      ctx.fill();
    }
    ctx.lineCap = "butt";
  }

  function xeno(ctx, w, h, rand, pose) {
    ctx.strokeStyle = "#20262c";
    ctx.lineWidth = w * 0.05;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(w * 0.62, h * 0.62);
    ctx.quadraticCurveTo(w * 0.95, h * 0.5, w * 0.9, h * 0.22);
    ctx.stroke();
    ctx.fillStyle = "#161b20";
    ctx.beginPath();
    ctx.ellipse(w * 0.45, h * 0.6, w * 0.26, h * 0.16, pose === 2 ? -0.2 : 0, 0, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(w * 0.26, h * 0.44, w * 0.15, h * 0.11, -0.35, 0, 7);
    ctx.fill();
    const open = pose === 2;
    ctx.strokeStyle = "#5a6672";
    ctx.lineWidth = w * 0.035;
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.moveTo(w * 0.42, h * 0.56);
      ctx.lineTo(w * (0.3 + i * 0.16), h * (open ? 0.3 : 0.44));
      ctx.stroke();
    }
    ctx.fillStyle = "#8fd0e8";
    ctx.beginPath(); ctx.arc(w * 0.24, h * 0.42, w * 0.018, 0, 7); ctx.fill();
    ctx.lineCap = "butt";
  }

  const PAINT_BOSS = {
    "boss_idle": (c, w, h, r) => bossPaint(c, w, h, r, 0),
    "boss_walk": (c, w, h, r) => bossPaint(c, w, h, r, 1),
    "boss_attack": (c, w, h, r) => bossPaint(c, w, h, r, 2),
    "boss_hurt": (c, w, h, r) => bossPaint(c, w, h, r, 3),
    "boss_defeated": (c, w, h, r) => bossPaint(c, w, h, r, 4)
  };

  function bossPaint(ctx, w, h, rand, pose) {
    ctx.save();
    if (pose === 3) ctx.rotate(0.08);
    if (pose === 4) ctx.globalAlpha = 0.4;
    const cx = w * 0.5;
    ctx.fillStyle = "#232a33";
    ctx.strokeStyle = "#4a5a6a";
    ctx.lineWidth = 4;
    roundRect(ctx, cx - w * 0.17, h * 0.3, w * 0.34, h * 0.55, 22);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#2b333d";
    ctx.beginPath(); ctx.ellipse(cx, h * 0.2, w * 0.15, h * 0.13, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "#4a5a6a"; ctx.stroke();
    const eyeY = h * 0.19;
    glow(ctx, cx - w * 0.055, eyeY, w * 0.05, "rgba(255,190,120,0.8)", 1);
    glow(ctx, cx + w * 0.075, eyeY + h * 0.015, w * 0.05, "rgba(255,190,120,0.8)", 1);
    ctx.fillStyle = "#ffd9a0";
    ctx.beginPath(); ctx.arc(cx - w * 0.055, eyeY, w * 0.016, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + w * 0.075, eyeY + h * 0.015, w * 0.016, 0, 7); ctx.fill();
    if (pose === 2) {
      ctx.strokeStyle = "#2b333d";
      ctx.lineWidth = w * 0.09;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx + w * 0.16, h * 0.38);
      ctx.lineTo(cx + w * 0.34, h * 0.14);
      ctx.stroke();
      ctx.lineCap = "butt";
    }
    if (pose === 4) {
      for (let i = 0; i < 24; i++) {
        ctx.fillStyle = "rgba(150,200,230," + (0.2 + rand() * 0.5) + ")";
        ctx.beginPath();
        ctx.arc(cx + (rand() - 0.5) * w, h * (rand()), 2 + rand() * 4, 0, 7);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function hand(ctx, x, y, s, skin, tool) {
    ctx.fillStyle = skin;
    roundRect(ctx, x - s * 0.5, y, s, s * 1.35, s * 0.4); ctx.fill();
    ctx.strokeStyle = skin;
    ctx.lineWidth = s * 0.32;
    ctx.lineCap = "round";
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x - s * 0.32 + i * s * 0.22, y + s * 0.2);
      ctx.lineTo(x - s * 0.36 + i * s * 0.24, y - s * (0.45 + (i === 1 ? 0.12 : 0)));
      ctx.stroke();
    }
    if (tool === "can") {
      ctx.fillStyle = "#8fa3b5";
      roundRect(ctx, x + s * 0.2, y - s * 0.6, s * 1.1, s * 0.9, 8); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + s * 1.2, y - s * 0.35);
      ctx.lineTo(x + s * 1.75, y - s * 0.75);
      ctx.stroke();
    }
    if (tool === "brush") {
      ctx.fillStyle = "#cfe0ee";
      roundRect(ctx, x - s * 0.1, y - s * 0.85, s * 0.32, s * 1.0, 6); ctx.fill();
      ctx.fillStyle = "#7fd0b4";
      roundRect(ctx, x - s * 0.06, y - s * 1.05, s * 0.24, s * 0.24, 4); ctx.fill();
    }
    if (tool === "fist") {
      ctx.fillStyle = skin;
      roundRect(ctx, x - s * 0.55, y - s * 0.5, s * 1.1, s * 0.95, s * 0.35); ctx.fill();
    }
    ctx.lineCap = "butt";
  }

  const PAINT_HANDS = {
    "hands_idle": (ctx, w, h) => {
      const skin = "#d9a986";
      hand(ctx, w * 0.26, h * 0.55, w * 0.2, skin);
      hand(ctx, w * 0.74, h * 0.55, w * 0.2, skin);
    },
    "hands_watering": (ctx, w, h) => {
      hand(ctx, w * 0.4, h * 0.5, w * 0.2, "#d9a986", "can");
      hand(ctx, w * 0.72, h * 0.58, w * 0.2, "#d9a986");
    },
    "hands_brushing": (ctx, w, h) => {
      hand(ctx, w * 0.55, h * 0.5, w * 0.2, "#d9a986", "brush");
    },
    "hand_switch": (ctx, w, h) => {
      hand(ctx, w * 0.5, h * 0.52, w * 0.2, "#d9a986");
    },
    "hands_fighting": (ctx, w, h) => {
      hand(ctx, w * 0.3, h * 0.6, w * 0.24, "#d9a986", "fist");
      hand(ctx, w * 0.7, h * 0.66, w * 0.24, "#d9a986", "fist");
    }
  };

  const PAINT_UI = {
    "heart": (ctx, w, h) => {
      ctx.fillStyle = "#e0483e";
      heartPath(ctx, w, h);
      ctx.fill();
    },
    "heart_empty": (ctx, w, h) => {
      ctx.strokeStyle = "#5a6672";
      ctx.lineWidth = w * 0.07;
      heartPath(ctx, w, h);
      ctx.stroke();
    },
    "checkmark": (ctx, w, h) => {
      ctx.strokeStyle = "#7fd28a";
      ctx.lineWidth = w * 0.16;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(w * 0.2, h * 0.52);
      ctx.lineTo(w * 0.42, h * 0.74);
      ctx.lineTo(w * 0.8, h * 0.26);
      ctx.stroke();
      ctx.lineCap = "butt";
    },
    "cross": (ctx, w, h) => {
      ctx.strokeStyle = "#e0483e";
      ctx.lineWidth = w * 0.16;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(w * 0.24, h * 0.24); ctx.lineTo(w * 0.76, h * 0.76);
      ctx.moveTo(w * 0.76, h * 0.24); ctx.lineTo(w * 0.24, h * 0.76);
      ctx.stroke();
      ctx.lineCap = "butt";
    },
    "clock": (ctx, w, h) => {
      ctx.fillStyle = "#0d1319";
      ctx.strokeStyle = "#8fa7ba";
      ctx.lineWidth = w * 0.05;
      ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.45, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#dfe7ef";
      ctx.beginPath();
      ctx.moveTo(w / 2, h / 2); ctx.lineTo(w * 0.76, h * 0.45);
      ctx.moveTo(w / 2, h / 2); ctx.lineTo(w * 0.44, h * 0.18);
      ctx.stroke();
    },
    "cursor": (ctx, w, h) => {
      ctx.strokeStyle = "#dfe7ef";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, w * 0.3, 0, 7);
      ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, w);
      ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2);
      ctx.stroke();
    },
    "task_list": (ctx, w, h) => {},
    "dialogue_box": (ctx, w, h) => {},
    "day_counter": (ctx, w, h) => {},
    "title_screen": (ctx, w, h, rand) => {
      bg(ctx, w, h, [[0, "#04070c"], [1, "#0a1220"]]);
      stars(ctx, w, h, 140, rand);
      glow(ctx, w * 0.72, h * 0.4, w * 0.12, "rgba(110,220,190,0.5)", 1);
      ctx.fillStyle = "#7fd0b4";
      ctx.beginPath(); ctx.arc(w * 0.72, h * 0.4, w * 0.055, 0, 7); ctx.fill();
    },
    "game_over": (ctx, w, h, rand) => {
      bg(ctx, w, h, [[0, "#1c0503"], [1, "#000"]]);
      for (let i = 0; i < 60; i++) {
        ctx.fillStyle = "rgba(160,20,20," + (0.05 + rand() * 0.15) + ")";
        ctx.fillRect(rand() * w, rand() * h, rand() * 120, 2);
      }
    },
    "victory": (ctx, w, h, rand) => {
      bg(ctx, w, h, [[0, "#0a1016"], [0.6, "#12283a"], [1, "#1d3a4e"]]);
      stars(ctx, w, h * 0.6, 120, rand);
      glow(ctx, w * 0.5, h * 0.75, w * 0.35, "rgba(190,230,255,0.35)", 1);
    }
  };

  function heartPath(ctx, w, h) {
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h * 0.85);
    ctx.bezierCurveTo(w * -0.1, h * 0.45, w * 0.18, h * 0.05, w * 0.5, h * 0.32);
    ctx.bezierCurveTo(w * 0.82, h * 0.05, w * 1.1, h * 0.45, w * 0.5, h * 0.85);
    ctx.closePath();
  }

  const PAINT_FX = {
    "water_drops": (ctx, w, h, rand) => {
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = "rgba(120,200,255," + (0.4 + rand() * 0.6) + ")";
        ctx.beginPath();
        ctx.ellipse(rand() * w, rand() * h, 3 + rand() * 4, 6 + rand() * 8, 0, 0, 7);
        ctx.fill();
      }
    },
    "brush_foam": (ctx, w, h, rand) => {
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = "rgba(255,255,255," + (0.3 + rand() * 0.6) + ")";
        ctx.beginPath();
        ctx.arc(rand() * w, rand() * h, 3 + rand() * 9, 0, 7);
        ctx.fill();
      }
    },
    "sparkle_clean": (ctx, w, h) => {
      ctx.strokeStyle = "#cfeeff";
      ctx.lineWidth = w * 0.03;
      ctx.lineCap = "round";
      const cx = w / 2, cy = h / 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - h * 0.42); ctx.lineTo(cx, cy + h * 0.42);
      ctx.moveTo(cx - w * 0.42, cy); ctx.lineTo(cx + w * 0.42, cy);
      ctx.moveTo(cx - w * 0.2, cy - h * 0.2); ctx.lineTo(cx + w * 0.2, cy + h * 0.2);
      ctx.moveTo(cx + w * 0.2, cy - h * 0.2); ctx.lineTo(cx - w * 0.2, cy + h * 0.2);
      ctx.stroke();
      ctx.lineCap = "butt";
    },
    "attack_slash": (ctx, w, h) => {
      ctx.strokeStyle = "rgba(255,255,255,0.95)";
      ctx.lineWidth = w * 0.035;
      ctx.lineCap = "round";
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(w * (0.1 + i * 0.06), h * 0.85);
        ctx.quadraticCurveTo(w * (0.4 + i * 0.05), h * 0.1, w * (0.85 + i * 0.03), h * 0.2);
        ctx.stroke();
      }
      ctx.lineCap = "butt";
    },
    "damage_vignette": (ctx, w, h) => {},
    "hit_flash": (ctx, w, h) => {},
    "blink_eyelids": (ctx, w, h) => {}
  };

  function make(key) {
    const [w, h] = SIZES[key] || [512, 512];
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    const rand = mulberry32(hash(key));
    const painter = painterFor(key);
    if (painter) painter(ctx, w, h, rand);
    else {
      bg(ctx, w, h, [[0, "#20242c"], [1, "#101318"]]);
      label(ctx, w, h, key);
    }
    return canvas;
  }

  return { make };
})();
