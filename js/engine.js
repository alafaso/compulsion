const Engine = (() => {

  const W = 1280, H = 720;
  let renderer, scene, camera, canvas;
  let bgA, bgB, frontBg, backBg;
  const layers = {};
  const tweens = [];
  const sprites = new Set();
  let t = 0, last = 0, shakeAmp = 0;
  let dead = false;

  function easeInOut(u) { return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; }
  function easeOut(u) { return 1 - Math.pow(1 - u, 3); }

  function to(obj, props, dur = 400, opts = {}) {
    const tw = {
      obj, dur, t: 0,
      ease: opts.ease || easeInOut,
      from: {}, to: props,
      onDone: opts.onDone || null
    };
    for (const k in props) tw.from[k] = obj[k];
    tweens.push(tw);
    return tw;
  }

  function stopFor(obj) {
    for (let i = tweens.length - 1; i >= 0; i--) {
      if (tweens[i].obj === obj) tweens.splice(i, 1);
    }
  }

  function stepTweens(dt) {
    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      tw.t += dt * 1000;
      const u = Math.min(1, tw.t / tw.dur);
      const e = tw.ease(u);
      for (const k in tw.to) {
        tw.obj[k] = tw.from[k] + (tw.to[k] - tw.from[k]) * e;
      }
      if (u >= 1) {
        tweens.splice(i, 1);
        if (tw.onDone) tw.onDone();
      }
    }
  }

  function placeX(x, w) { return x + w / 2; }
  function placeY(y, h) { return H - y - h / 2; }

  const BG_SIZE = {
    "rooms/cryo_room": [1322, 744, 360],
    "rooms/corridor": [1502, 920],
    "rooms/bathroom": [1322, 744, 360],
    "rooms/greenhouse": [1322, 744, 360],
    "rooms/quarters": [1322, 744, 360],
    "ui/title_screen": [1280, 261, 185]
  };

  const BG_BACKDROP = {};

  let backdrop = null;

  function setBackdrop(color, fade) {
    if (!color) {
      if (backdrop) {
        const b = backdrop;
        backdrop = null;
        to(b.material, { opacity: 0 }, fade, {
          onDone: () => {
            scene.remove(b);
            b.geometry.dispose();
            b.material.dispose();
          }
        });
      }
      return;
    }
    if (!backdrop) {
      backdrop = new THREE.Mesh(
        new THREE.PlaneGeometry(W + 32, H + 32),
        new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0, depthWrite: false })
      );
      backdrop.position.set(W / 2, H / 2, 0.45);
      scene.add(backdrop);
    } else {
      backdrop.material.color.set(color);
    }
    to(backdrop.material, { opacity: 1 }, fade);
  }

  function makePlane(key, w, h, z) {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      map: Assets.tex(key), transparent: true, depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.z = z;
    return mesh;
  }

  function setBg(key, fade = 600) {
    if (!key) {
      const old = frontBg;
      frontBg = null;
      if (dead) {
        document.getElementById("stage-rect").style.backgroundImage = "";
        document.getElementById("stage-rect").style.backgroundColor = "";
        return;
      }
      setBackdrop(null, fade);
      if (old) {
        to(old.material, { opacity: 0 }, fade, {
          onDone: () => {
            scene.remove(old);
            old.geometry.dispose();
            old.material.dispose();
          }
        });
      }
      return;
    }
    if (dead) {
      const rect = document.getElementById("stage-rect");
      rect.style.backgroundImage = "url('" + Assets.url(key) + "')";
      rect.style.backgroundColor = BG_BACKDROP[key] || "";
      return;
    }
    const size = BG_SIZE[key] || [W, H];
    const ph = size[1];
    setBackdrop(BG_BACKDROP[key] || null, fade);
    const incoming = makePlane(key, size[0], ph, 0.5);
    incoming.position.x = W / 2;
    incoming.position.y = size[2] != null ? size[2] : (ph > H ? H + (ph - H) * 0.25 - ph / 2 : H / 2);
    incoming.material.opacity = 0;
    scene.add(incoming);
    const outgoing = frontBg;
    frontBg = incoming;
    to(incoming.material, { opacity: 1 }, fade);
    if (outgoing) {
      to(outgoing.material, { opacity: 0 }, fade, {
        onDone: () => {
          scene.remove(outgoing);
          outgoing.geometry.dispose();
          outgoing.material.dispose();
        }
      });
    }
  }

  function sprite(key, opts = {}) {
    if (dead) {
      return {
        key, x: 0, y: 0, w: 0, h: 0,
        setPos() {}, opacity() {}, swap() {}, show() {}, hide() {},
        moveTo(x, y, d, done) { if (done) done(); },
        scaleTo() {}, pulse() {}, remove() {}
      };
    }
    const w = opts.w || 512, h = opts.h || 512;
    const z = opts.z != null ? opts.z : 12;
    const mesh = makePlane(key, w, h, z);
    mesh.material.opacity = opts.opacity != null ? opts.opacity : 1;
    const sx = opts.x != null ? opts.x : W / 2 - w / 2;
    const sy = opts.y != null ? opts.y : H / 2 - h / 2;
    mesh.position.x = placeX(sx, w);
    mesh.position.y = placeY(sy, h);
    (layers[opts.layer] || layers.actors).add(mesh);
    const handle = {
      mesh, w, h, x: sx, y: sy, key,
      setPos(x, y) {
        this.x = x; this.y = y;
        mesh.position.x = placeX(x, w);
        mesh.position.y = placeY(y, h);
      },
      opacity(v) { mesh.material.opacity = v; },
      swap(nextKey, w2, h2) {
        if (w2 == null) w2 = this.w;
        if (h2 == null) h2 = this.h;
        if (w2 !== this.w || h2 !== this.h) {
          mesh.geometry.dispose();
          mesh.geometry = new THREE.PlaneGeometry(w2, h2);
          this.w = w2; this.h = h2;
        }
        mesh.material.map = Assets.tex(nextKey);
        mesh.material.needsUpdate = true;
        this.key = nextKey;
      },
      show(fade = 250) {
        stopFor(mesh.material);
        if (fade <= 0) { mesh.material.opacity = 1; return; }
        to(mesh.material, { opacity: 1 }, fade);
      },
      hide(fade = 250) {
        stopFor(mesh.material);
        if (fade <= 0) { mesh.material.opacity = 0; return; }
        to(mesh.material, { opacity: 0 }, fade);
      },
      moveTo(x, y, dur = 300, done) {
        stopFor(mesh.position);
        const fx = { x: this.x, y: this.y };
        const proxy = {
          get x() { return fx.x; }, set x(v) { fx.x = v; },
          get y() { return fx.y; }, set y(v) { fx.y = v; }
        };
        const tw = to(proxy, { x, y }, dur, {
          ease: easeOut,
          onDone: () => { if (done) done(); }
        });
        const step = () => {
          handle.setPos(proxy.x, proxy.y);
          if (tweens.includes(tw)) requestAnimationFrame(step);
        };
        step();
      },
      scaleTo(sx2, sy2, dur = 250) {
        to(mesh.scale, { x: sx2, y: sy2 }, dur);
      },
      pulse(amount = 1.12, dur = 220) {
        to(mesh.scale, { x: amount, y: amount }, dur, {
          onDone: () => to(mesh.scale, { x: 1, y: 1 }, dur)
        });
      },
      remove() {
        stopFor(mesh.material);
        stopFor(mesh.position);
        (layers[opts.layer] || layers.actors).remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
        sprites.delete(handle);
      }
    };
    sprites.add(handle);
    return handle;
  }

  function shake(amp = 14) {
    shakeAmp = Math.max(shakeAmp, amp);
  }

  function blur(on) {
    canvas.style.filter = on ? "blur(7px) brightness(0.85)" : "";
    canvas.style.transition = "filter 1.1s ease";
  }

  function resize() {
    const s = Math.min(window.innerWidth / W, window.innerHeight / H);
    document.documentElement.style.setProperty("--s", s);
  }

  function init(canvasEl) {
    canvas = canvasEl;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    } catch (e) {
      dead = true;
      canvas.style.display = "none";
      resize();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W, H, false);
    scene = new THREE.Scene();
    camera = new THREE.OrthographicCamera(0, W, H, 0, -400, 400);
    camera.position.z = 100;
    layers.bg = new THREE.Group();
    layers.props = new THREE.Group();
    layers.actors = new THREE.Group();
    layers.hands = new THREE.Group();
    scene.add(layers.bg, layers.props, layers.actors, layers.hands);
    frontBg = null;
    window.addEventListener("resize", resize);
    resize();
    requestAnimationFrame(loop);
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    t += dt;
    stepTweens(dt);
    if (!dead) {
      shakeAmp *= Math.pow(0.0025, dt);
      const sx = (Math.random() - 0.5) * shakeAmp;
      const sy = (Math.random() - 0.5) * shakeAmp;
      camera.position.x = Math.sin(t * 0.4) * 5 + sx;
      camera.position.y = Math.cos(t * 0.31) * 4 + sy;
      renderer.render(scene, camera);
    }
    requestAnimationFrame(loop);
  }

  function clearLayer(name) {
    const g = layers[name];
    if (!g) return;
    [...g.children].forEach(m => {
      g.remove(m);
      m.geometry.dispose();
      m.material.dispose();
    });
  }

  return { W, H, init, setBg, sprite, shake, blur, to, stopFor, easeOut, clearLayer, isDead: () => dead };
})();
