(() => {
  const W = 180;
  const H = 144;

  // 4x4 Bayer matrix for authentic pixel-art ordered dithering
  const BAYER_4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];

  // ==========================================================================
  // Retro 16-Bit Color Palettes
  // ==========================================================================
  const PALETTES = {
    cyan: {
      name: "cyber_cyan",
      sky: ["#050814", "#081429", "#0c2240", "#133554", "#184763"],
      moonCore: "#f0fdff",
      moonShade: "#a5f3fc",
      moonHalo: "#22d3ee",
      cloud: "#16304d",
      cloudLit: "#254d73",
      hillBack: "#0a1c2e",
      hillFront: "#071320",
      grassDark: "#0e4d5c",
      grassMid: "#148794",
      grassBright: "#38e8ff",
      stemDark: "#0c4a56",
      stemMid: "#158f99",
      stemLit: "#4de8e0",
      petalOutline: "#082f49",
      petalDark: "#0284c7",
      petalMid: "#22d3ee",
      petalBright: "#a5f3fc",
      petalTip: "#ecfeff",
      coreDark: "#f59e0b",
      coreBright: "#fef08a",
      fireflyA: "#fde047",
      fireflyB: "#38e8ff",
      star: "#e0f2fe",
    },
    sakura: {
      name: "sakura_16bit",
      sky: ["#0b0514", "#180b29", "#2a123d", "#3d1a4f", "#52215c"],
      moonCore: "#fff5fa",
      moonShade: "#fbcfe8",
      moonHalo: "#f472b6",
      cloud: "#311645",
      cloudLit: "#4d2363",
      hillBack: "#1d0f2e",
      hillFront: "#12091f",
      grassDark: "#3b1d4a",
      grassMid: "#6b2d6b",
      grassBright: "#d966a8",
      stemDark: "#3b1c40",
      stemMid: "#7a356f",
      stemLit: "#c768a8",
      petalOutline: "#4a0e32",
      petalDark: "#be185d",
      petalMid: "#f472b6",
      petalBright: "#fbcfe8",
      petalTip: "#fff1f9",
      coreDark: "#f59e0b",
      coreBright: "#fef08a",
      fireflyA: "#fde68a",
      fireflyB: "#ff85c8",
      star: "#fce7f3",
    },
    amethyst: {
      name: "amethyst_retro",
      sky: ["#060414", "#100a2b", "#1c1247", "#291a63", "#38247d"],
      moonCore: "#f5f3ff",
      moonShade: "#c4b5fd",
      moonHalo: "#a855f7",
      cloud: "#221652",
      cloudLit: "#37247a",
      hillBack: "#130d30",
      hillFront: "#0b0720",
      grassDark: "#1c2d59",
      grassMid: "#2b6e8c",
      grassBright: "#67e8f9",
      stemDark: "#241957",
      stemMid: "#5b3cc4",
      stemLit: "#8b6cf6",
      petalOutline: "#2e1065",
      petalDark: "#6d28d9",
      petalMid: "#a855f7",
      petalBright: "#ddd6fe",
      petalTip: "#f5f3ff",
      coreDark: "#06b6d4",
      coreBright: "#a5f3fc",
      fireflyA: "#67e8f9",
      fireflyB: "#d8b4fe",
      star: "#ede9fe",
    },
    gold: {
      name: "golden_dusk",
      sky: ["#0d0705", "#1c1009", "#331c0e", "#4d2914", "#663719"],
      moonCore: "#fffbeb",
      moonShade: "#fde68a",
      moonHalo: "#f59e0b",
      cloud: "#3b2011",
      cloudLit: "#5e331b",
      hillBack: "#1f140a",
      hillFront: "#120c06",
      grassDark: "#2d3b14",
      grassMid: "#4d6b1e",
      grassBright: "#9bc43b",
      stemDark: "#2c3d15",
      stemMid: "#557a22",
      stemLit: "#99cc3b",
      petalOutline: "#451a03",
      petalDark: "#d97706",
      petalMid: "#fbbf24",
      petalBright: "#fef08a",
      petalTip: "#fffbeb",
      coreDark: "#ea580c",
      coreBright: "#ffffff",
      fireflyA: "#fef08a",
      fireflyB: "#fb923c",
      star: "#fef3c7",
    },
  };

  // ==========================================================================
  // DOM Elements
  // ==========================================================================
  const canvas = document.getElementById("pixel-canvas");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const codeLinesEl = document.getElementById("code-lines");
  const codeScrollEl = document.getElementById("code-scroll");
  const consoleLogEl = document.getElementById("console-log");
  const progressFillEl = document.getElementById("progress-fill");
  const runtimeStatsEl = document.getElementById("runtime-stats");
  const statusLedEl = document.getElementById("status-led");
  const metaCoordsEl = document.getElementById("meta-coords");
  const metaFpsEl = document.getElementById("meta-fps");
  const canvasFrameEl = document.getElementById("canvas-frame");

  const btnRun = document.getElementById("btn-run");
  const btnPause = document.getElementById("btn-pause");
  const btnStep = document.getElementById("btn-step");
  const btnSpeed = document.getElementById("btn-speed");
  const btnCrt = document.getElementById("btn-crt");
  const paletteBtns = document.querySelectorAll("[data-palette-btn]");

  // ==========================================================================
  // Pixel Scene Runtime State
  // ==========================================================================
  let currentPaletteKey = "cyan";
  let pal = PALETTES[currentPaletteKey];

  const SPEEDS = [1, 2, 0.5];
  let speedIdx = 0;
  let isPaused = false;
  let programStartMs = performance.now();

  let sceneState = {};
  let stars = [];
  let clouds = [];
  let grassTufts = [];
  let fireflies = [];
  let sparks = [];
  let shootingStar = null;

  function resetSceneState() {
    sceneState = {
      sky: false,
      skyAlpha: 0,
      moon: false,
      moonProgress: 0,
      stars: false,
      starCount: 0,
      clouds: false,
      hills: false,
      grass: false,
      flowers: [
        {
          // Center Hero Flower
          baseX: 90,
          baseY: 126,
          height: 54,
          curve: -3,
          stemActive: false,
          stemProgress: 0,
          leavesActive: false,
          leavesProgress: 0,
          bloomActive: false,
          bloomProgress: 0,
          scale: 1,
          phase: 0,
        },
        {
          // Left Companion
          baseX: 48,
          baseY: 129,
          height: 41,
          curve: -6,
          stemActive: false,
          stemProgress: 0,
          leavesActive: false,
          leavesProgress: 0,
          bloomActive: false,
          bloomProgress: 0,
          scale: 0.85,
          phase: 1.9,
        },
        {
          // Right Companion
          baseX: 132,
          baseY: 128,
          height: 44,
          curve: 6,
          stemActive: false,
          stemProgress: 0,
          leavesActive: false,
          leavesProgress: 0,
          bloomActive: false,
          bloomProgress: 0,
          scale: 0.88,
          phase: 3.7,
        },
      ],
      fireflies: false,
      titleActive: false,
      titleProgress: 0,
      loopActive: false,
    };

    // Deterministic-feel procedural stars
    stars = [];
    for (let i = 0; i < 46; i++) {
      stars.push({
        x: Math.floor(Math.random() * (W - 6)) + 3,
        y: Math.floor(Math.random() * 88) + 4,
        cross: i % 5 === 0,
        phase: Math.random() * Math.PI * 2,
        speed: 1.4 + Math.random() * 2.5,
      });
    }

    clouds = [
      { x: 18, y: 34, w: 26, speed: 1.6 },
      { x: 108, y: 46, w: 32, speed: 1.1 },
      { x: 62, y: 24, w: 20, speed: 0.85 },
    ];

    grassTufts = [];
    for (let x = 4; x < W - 4; x += 6) {
      grassTufts.push({
        x: x + Math.floor(Math.random() * 3),
        y: getHillY(x, false),
        h: 4 + Math.floor(Math.random() * 6),
        lean: Math.random() > 0.5 ? 1 : -1,
        phase: Math.random() * Math.PI * 2,
      });
    }

    fireflies = [];
    for (let i = 0; i < 20; i++) {
      fireflies.push({
        x: Math.random() * W,
        y: 34 + Math.random() * 96,
        vx: (Math.random() - 0.5) * 9,
        vy: -2 - Math.random() * 5,
        phase: Math.random() * Math.PI * 2,
        alt: i % 2 === 0,
      });
    }

    sparks = [];
    shootingStar = null;
  }

  // ==========================================================================
  // Synchronized Executable Code Program (Left Panel <-> Pixel Art Canvas)
  // ==========================================================================
  function kw(t) { return `<span class="tok-kw">${t}</span>`; }
  function fn(t) { return `<span class="tok-fn">${t}</span>`; }
  function str(t) { return `<span class="tok-str">${t}</span>`; }
  function num(t) { return `<span class="tok-num">${t}</span>`; }
  function pr(t) { return `<span class="tok-prop">${t}</span>`; }
  function cmt(t) { return `<span class="tok-cmt">${t}</span>`; }

  const PROGRAM = [
    {
      html: cmt("// Pixel Garden Renderer — 180×144 px"),
      delay: 260,
      action: () => log("boot: PixelCanvas(180, 144) listo", "accent"),
    },
    {
      html: `${kw("const")} canvas = ${fn("createPixelCanvas")}(${num(180)}, ${num(144)});`,
      delay: 340,
      action: () => log("ctx.imageSmoothingEnabled = false"),
    },
    {
      html: `${kw("const")} palette = ${fn("loadPalette")}(${str('"pixel_night"')});`,
      delay: 340,
      action: () => log(`palette = "${pal.name}"`, "accent"),
    },
    {
      html: "",
      delay: 140,
      skipHighlight: true,
    },
    {
      html: cmt("// 1. Atmósfera nocturna con dithering"),
      delay: 240,
    },
    {
      html: `${fn("fillSkyDither")}(canvas, palette.${pr("sky")});`,
      delay: 480,
      action: () => {
        sceneState.sky = true;
        log("sky.fillDither(bayer4x4) -> OK");
      },
    },
    {
      html: `${fn("drawPixelMoon")}({ ${pr("x")}: ${num(142)}, ${pr("y")}: ${num(24)}, ${pr("r")}: ${num(11)} });`,
      delay: 520,
      action: () => {
        sceneState.moon = true;
        log("moon.render(142, 24, halo=true) -> OK");
      },
    },
    {
      html: `${fn("spawnStars")}({ ${pr("count")}: ${num(46)}, ${pr("twinkle")}: ${kw("true")} });`,
      delay: 460,
      action: () => {
        sceneState.stars = true;
        log("stars.spawn(46) -> parpadeo activo");
      },
    },
    {
      html: `${fn("addClouds")}(${num(3)}, { ${pr("drift")}: ${num(1.2)} });`,
      delay: 420,
      action: () => {
        sceneState.clouds = true;
        log("clouds.layer('back') -> 3 nubes");
      },
    },
    {
      html: `${fn("drawMeadow")}(palette.${pr("hills")}, { ${pr("grass")}: ${kw("true")} });`,
      delay: 520,
      action: () => {
        sceneState.hills = true;
        sceneState.grass = true;
        log("terrain.drawHills() + grassTufts -> OK");
      },
    },
    {
      html: "",
      delay: 140,
      skipHighlight: true,
    },
    {
      html: cmt("// 2. Cultivo de flores pixel art"),
      delay: 240,
    },
    {
      html: `${kw("const")} hero = ${fn("plantStem")}({ ${pr("x")}: ${num(90)}, ${pr("h")}: ${num(54)} });`,
      delay: 640,
      action: () => {
        sceneState.flowers[0].stemActive = true;
        log("flower[0].growStem(h=54px)...", "accent");
      },
    },
    {
      html: `hero.${fn("sproutLeaves")}(${str('"pixel_twin"')});`,
      delay: 520,
      action: () => {
        sceneState.flowers[0].leavesActive = true;
        log("flower[0].leaves -> brotando");
      },
    },
    {
      html: `hero.${fn("bloomPetals")}({ ${pr("layers")}: ${num(3)}, ${pr("glow")}: ${kw("true")} });`,
      delay: 680,
      action: () => {
        sceneState.flowers[0].bloomActive = true;
        spawnPixelSpark(90, 72, 12);
        log("flower[0].bloom() -> 100% florecida", "ok");
      },
    },
    {
      html: `${fn("plantCompanion")}({ ${pr("x")}: ${num(48)}, ${pr("h")}: ${num(41)} }).${fn("bloom")}();`,
      delay: 660,
      action: () => {
        const f = sceneState.flowers[1];
        f.stemActive = true;
        f.leavesActive = true;
        f.bloomActive = true;
        spawnPixelSpark(42, 88, 10);
        log("flower[1].bloom(x=48) -> OK", "ok");
      },
    },
    {
      html: `${fn("plantCompanion")}({ ${pr("x")}: ${num(132)}, ${pr("h")}: ${num(44)} }).${fn("bloom")}();`,
      delay: 660,
      action: () => {
        const f = sceneState.flowers[2];
        f.stemActive = true;
        f.leavesActive = true;
        f.bloomActive = true;
        spawnPixelSpark(138, 84, 10);
        log("flower[2].bloom(x=132) -> OK", "ok");
      },
    },
    {
      html: "",
      delay: 140,
      skipHighlight: true,
    },
    {
      html: cmt("// 3. Luciérnagas y bucle en tiempo real"),
      delay: 240,
    },
    {
      html: `${fn("spawnFireflies")}({ ${pr("count")}: ${num(20)}, ${pr("biolum")}: ${kw("true")} });`,
      delay: 520,
      action: () => {
        sceneState.fireflies = true;
        log("fireflies.spawn(20) -> bioluminiscencia ON", "accent");
      },
    },
    {
      html: `${fn("drawTitle")}(${str('"Te amo"')}, { ${pr("color")}: ${str('"#ff77c8"')}, ${pr("glow")}: ${kw("true")} });`,
      delay: 560,
      action: () => {
        sceneState.titleActive = true;
        spawnPixelSpark(62, 19, 14);
        log('title.render("Te amo", "#ff77c8") -> OK', "ok");
      },
    },
    {
      html: `${kw("while")} (garden.${pr("alive")}) {`,
      delay: 300,
      isLoopHeader: true,
      action: () => {
        sceneState.loopActive = true;
        log("runtime: entrando al bucle live @ 60 FPS", "ok");
      },
    },
    {
      html: `  ${fn("swayWind")}(flowers, grass, tick);`,
      delay: 200,
      isLoopBody: true,
    },
    {
      html: `  ${fn("updateFireflies")}(sparks, dt);`,
      delay: 200,
      isLoopBody: true,
    },
    {
      html: `  canvas.${fn("present")}(); ${cmt("// render pixel buffer")}`,
      delay: 200,
      isLoopBody: true,
    },
    {
      html: `}`,
      delay: 100,
      isLoopFooter: true,
    },
  ];

  // Build Code DOM
  const lineElements = [];
  const loopBodyIndices = [];

  PROGRAM.forEach((line, idx) => {
    const li = document.createElement("li");
    li.className = "code-line";
    li.innerHTML = `
      <span class="line-ptr">▶</span>
      <span class="line-num">${String(idx + 1).padStart(2, "0")}</span>
      <span class="line-code">${line.html || " "}</span>
    `;
    codeLinesEl.appendChild(li);
    lineElements.push(li);
    if (line.isLoopBody) loopBodyIndices.push(idx);
  });

  // ==========================================================================
  // Console Logger
  // ==========================================================================
  function log(message, variant = "") {
    const elapsed = ((performance.now() - programStartMs) / 1000).toFixed(1).padStart(4, "0");
    const row = document.createElement("div");
    row.className = `log-entry${variant ? ` log-entry--${variant}` : ""}`;
    row.innerHTML = `<span class="log-time">[${elapsed}s]</span><span class="log-msg">&gt; ${message}</span>`;
    consoleLogEl.appendChild(row);
    while (consoleLogEl.children.length > 40) {
      consoleLogEl.removeChild(consoleLogEl.firstChild);
    }
    consoleLogEl.scrollTop = consoleLogEl.scrollHeight;
  }

  // ==========================================================================
  // Execution Controller (Auto, Pause, Step, Speed)
  // ==========================================================================
  let currentLine = -1;
  let stepTimer = null;
  let loopTickLine = 0;

  function updateHighlights() {
    const totalExecutable = PROGRAM.findIndex((p) => p.isLoopHeader) + 1;
    const progressPct =
      currentLine < 0
        ? 0
        : Math.min(100, Math.round(((currentLine + 1) / totalExecutable) * 100));
    progressFillEl.style.width = `${progressPct}%`;

    lineElements.forEach((el, idx) => {
      el.classList.remove("is-active", "is-done", "is-loop-tick");
      if (sceneState.loopActive) {
        el.classList.add("is-done");
      } else if (idx < currentLine) {
        el.classList.add("is-done");
      } else if (idx === currentLine) {
        el.classList.add("is-active");
      }
    });

    if (sceneState.loopActive) {
      runtimeStatsEl.textContent = `STATE: RUNNING LOOP · ${pal.name.toUpperCase()}`;
    } else if (isPaused) {
      runtimeStatsEl.textContent = `STATE: PAUSED · LINE ${Math.max(0, currentLine + 1)}/${PROGRAM.length}`;
    } else {
      runtimeStatsEl.textContent = `STATE: EXEC · LINE ${Math.max(0, currentLine + 1)}/${PROGRAM.length}`;
    }

    if (currentLine >= 0 && lineElements[currentLine] && !sceneState.loopActive) {
      lineElements[currentLine].scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }

  function executeNextLine() {
    if (sceneState.loopActive) return;

    currentLine++;
    while (currentLine < PROGRAM.length && PROGRAM[currentLine].skipHighlight) {
      currentLine++;
    }

    if (currentLine >= PROGRAM.length) {
      sceneState.loopActive = true;
      updateHighlights();
      return;
    }

    const step = PROGRAM[currentLine];
    if (step.action) step.action();
    updateHighlights();

    if (!sceneState.loopActive && !isPaused) {
      const waitMs = Math.round((step.delay || 350) / SPEEDS[speedIdx]);
      stepTimer = setTimeout(executeNextLine, waitMs);
    }
  }

  function startProgram() {
    clearTimeout(stepTimer);
    resetSceneState();
    consoleLogEl.innerHTML = "";
    programStartMs = performance.now();
    currentLine = -1;
    isPaused = false;
    btnPause.textContent = "⏸ Pausa";
    statusLedEl.classList.remove("is-paused");
    updateHighlights();
    stepTimer = setTimeout(executeNextLine, 220);
  }

  function togglePause() {
    isPaused = !isPaused;
    btnPause.textContent = isPaused ? "▶ Seguir" : "⏸ Pausa";
    statusLedEl.classList.toggle("is-paused", isPaused);
    if (isPaused) {
      clearTimeout(stepTimer);
      log("runtime: ejecución pausada (usa Step para avanzar)");
    } else {
      log("runtime: reanudando ejecución");
      if (!sceneState.loopActive) {
        stepTimer = setTimeout(executeNextLine, 180);
      }
    }
    updateHighlights();
  }

  function stepOnce() {
    clearTimeout(stepTimer);
    if (!isPaused && !sceneState.loopActive) {
      isPaused = true;
      btnPause.textContent = "▶ Seguir";
      statusLedEl.classList.add("is-paused");
    }
    if (sceneState.loopActive) {
      // Pulse one loop iteration step manually
      advanceLoopHighlight();
      return;
    }
    executeNextLine();
  }

  function advanceLoopHighlight() {
    if (!sceneState.loopActive || loopBodyIndices.length === 0) return;
    loopBodyIndices.forEach((idx) => lineElements[idx].classList.remove("is-loop-tick"));
    const activeIdx = loopBodyIndices[loopTickLine % loopBodyIndices.length];
    lineElements[activeIdx].classList.add("is-loop-tick");
    loopTickLine++;
  }

  // ==========================================================================
  // Crisp Pixel Art Drawing Primitives
  // ==========================================================================
  function px(x, y, color) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (ix < 0 || ix >= W || iy < 0 || iy >= H) return;
    ctx.fillStyle = color;
    ctx.fillRect(ix, iy, 1, 1);
  }

  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
  }

  function getHillY(x, back = false) {
    if (back) {
      return Math.floor(114 + Math.sin(x * 0.032 + 0.8) * 6 + Math.cos(x * 0.07) * 2);
    }
    return Math.floor(124 + Math.sin(x * 0.04 + 2.3) * 5 + Math.cos(x * 0.09) * 1.5);
  }

  function drawSky() {
    const bands = pal.sky;
    const bandCount = bands.length;
    for (let y = 0; y < H; y++) {
      const t = (y / (H - 1)) * (bandCount - 1);
      const idx = Math.min(bandCount - 2, Math.floor(t));
      const frac = t - idx;
      const cA = bands[idx];
      const cB = bands[idx + 1];

      for (let x = 0; x < W; x++) {
        const threshold = (BAYER_4[y & 3][x & 3] + 0.5) / 16;
        ctx.fillStyle = frac > threshold ? cB : cA;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  function drawMoon(progress) {
    const cx = 142;
    const cy = 24;
    const maxR = 11;
    const r = Math.max(2, Math.floor(maxR * progress));

    // Dithered moonlight halo
    const haloR = r + 11;
    for (let dy = -haloR; dy <= haloR; dy++) {
      for (let dx = -haloR; dx <= haloR; dx++) {
        const d = Math.hypot(dx, dy);
        if (d > r && d <= haloR) {
          const strength = (1 - (d - r) / (haloR - r)) * 0.45;
          const x = cx + dx;
          const y = cy + dy;
          if (strength > (BAYER_4[y & 3][x & 3] + 0.5) / 16) {
            px(x, y, pal.moonHalo);
          }
        }
      }
    }

    // Moon disc with pixel crescent shading & tiny craters
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const d = Math.hypot(dx, dy);
        if (d <= r) {
          const x = cx + dx;
          const y = cy + dy;
          const isShaded = dx > r * 0.25 && dy > -r * 0.3;
          px(x, y, isShaded ? pal.moonShade : pal.moonCore);
        }
      }
    }

    if (r >= 9) {
      // Subtle pixel craters
      rect(cx - 4, cy - 3, 2, 2, pal.moonShade);
      px(cx + 1, cy + 4, pal.moonShade);
      px(cx - 6, cy + 2, pal.moonShade);
    }
  }

  function drawStars(now) {
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const blink = Math.sin(now * s.speed + s.phase);
      if (blink < -0.55) continue;

      px(s.x, s.y, pal.star);
      if (s.cross && blink > 0.35) {
        px(s.x - 1, s.y, pal.moonHalo);
        px(s.x + 1, s.y, pal.moonHalo);
        px(s.x, s.y - 1, pal.moonHalo);
        px(s.x, s.y + 1, pal.moonHalo);
      }
    }

    // Pixel shooting star
    if (shootingStar) {
      const ss = shootingStar;
      for (let k = 0; k < 7; k++) {
        const sx = Math.floor(ss.x - ss.vx * k * 0.35);
        const sy = Math.floor(ss.y - ss.vy * k * 0.35);
        px(sx, sy, k === 0 ? "#ffffff" : k < 3 ? pal.star : pal.moonHalo);
      }
    }
  }

  function drawClouds() {
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      const x = Math.floor(c.x);
      const y = Math.floor(c.y);
      const w = c.w;

      // Retro stepped pixel cloud silhouette
      rect(x + 4, y - 3, w - 8, 2, pal.cloudLit);
      rect(x + 2, y - 1, w - 4, 3, pal.cloud);
      rect(x, y + 2, w, 3, pal.cloud);
      rect(x + 5, y - 2, Math.floor(w * 0.45), 1, pal.cloudLit);
    }
  }

  function drawHillsAndGrass(now) {
    // Back hill
    for (let x = 0; x < W; x++) {
      const hy = getHillY(x, true);
      rect(x, hy, 1, H - hy, pal.hillBack);
    }

    // Front hill
    for (let x = 0; x < W; x++) {
      const hy = getHillY(x, false);
      rect(x, hy, 1, H - hy, pal.hillFront);
    }

    if (!sceneState.grass) return;

    // Animated pixel grass tufts
    for (let i = 0; i < grassTufts.length; i++) {
      const g = grassTufts[i];
      const sway = Math.round(Math.sin(now * 2.1 + g.phase) * 0.9);
      for (let step = 0; step < g.h; step++) {
        const ratio = step / g.h;
        const gx = g.x + Math.round((g.lean * ratio + sway * ratio) * 1.4);
        const gy = g.y - step;
        const col =
          step === g.h - 1
            ? pal.grassBright
            : step > g.h * 0.45
            ? pal.grassMid
            : pal.grassDark;
        px(gx, gy, col);
      }
    }
  }

  // Hand-crafted pixel leaf sprite
  function drawPixelLeaf(x, y, dir, scale = 1) {
    const pts = [
      [0, 0, 0],
      [1, -1, 1], [2, -1, 1], [3, -2, 1], [4, -2, 2], [5, -3, 2],
      [1, 0, 0], [2, 0, 1], [3, -1, 1], [4, -1, 1], [5, -2, 2], [6, -2, 2],
      [2, 1, 0], [3, 0, 0], [4, 0, 1], [5, -1, 1],
    ];
    const palette = [pal.stemDark, pal.stemMid, pal.stemLit];
    for (let i = 0; i < pts.length; i++) {
      const [ox, oy, cIdx] = pts[i];
      const lx = Math.floor(x + ox * dir * scale);
      const ly = Math.floor(y + oy * scale);
      px(lx, ly, palette[cIdx]);
    }
  }

  // Hand-crafted glowing pixel blossom (stage 0..1 -> bud -> half -> full!)
  function drawPixelFlowerHead(cx, cy, bloomT, scale, now, phase) {
    if (bloomT <= 0.02) return;

    // Soft dithered bioluminescent aura behind blossom
    const auraR = Math.floor((8 + bloomT * 9) * scale);
    const pulse = 0.25 + 0.1 * Math.sin(now * 3.2 + phase);
    for (let dy = -auraR; dy <= auraR; dy++) {
      for (let dx = -auraR; dx <= auraR; dx++) {
        const d = Math.hypot(dx, dy);
        if (d <= auraR) {
          const strength = (1 - d / auraR) * pulse * bloomT;
          const ax = Math.floor(cx + dx);
          const ay = Math.floor(cy + dy);
          if (strength > (BAYER_4[ay & 3][ax & 3] + 0.5) / 16) {
            px(ax, ay, pal.petalMid);
          }
        }
      }
    }

    // Stage 1: Closed Pixel Bud
    if (bloomT < 0.35) {
      rect(cx - 2, cy - 3, 5, 5, pal.petalOutline);
      rect(cx - 1, cy - 4, 3, 5, pal.petalDark);
      rect(cx - 1, cy - 3, 2, 3, pal.petalMid);
      px(cx, cy - 4, pal.petalBright);
      return;
    }

    // Stage 2 & 3: Layered Sculpted Pixel Petals
    const open = Math.min(1, (bloomT - 0.3) / 0.7);
    const spread = Math.floor((4 + open * 7) * scale);
    const lift = Math.floor((3 + open * 5) * scale);

    // Helper to draw a chunky shaded pixel petal oval
    function drawPetal(ox, oy, rx, ry, brightBias = false) {
      const px0 = Math.floor(cx + ox);
      const py0 = Math.floor(cy + oy);
      for (let dy = -ry - 1; dy <= ry + 1; dy++) {
        for (let dx = -rx - 1; dx <= rx + 1; dx++) {
          const nd = (dx * dx) / ((rx + 0.4) * (rx + 0.4)) + (dy * dy) / ((ry + 0.4) * (ry + 0.4));
          if (nd <= 1.28) {
            let col = pal.petalOutline;
            if (nd <= 0.96) {
              if (dy < -ry * 0.35) col = brightBias ? pal.petalTip : pal.petalBright;
              else if (nd < 0.55) col = brightBias ? pal.petalBright : pal.petalMid;
              else col = pal.petalDark;
            }
            px(px0 + dx, py0 + dy, col);
          }
        }
      }
    }

    const rOuterX = Math.max(3, Math.round(4.5 * scale));
    const rOuterY = Math.max(3, Math.round(3.6 * scale));
    const rTopX = Math.max(3, Math.round(3.8 * scale));
    const rTopY = Math.max(4, Math.round(5.4 * scale));

    // Back upper-left & upper-right petals
    drawPetal(-Math.round(spread * 0.52), -Math.round(lift * 0.92), rTopX, rTopY - 1, false);
    drawPetal(Math.round(spread * 0.52), -Math.round(lift * 0.92), rTopX, rTopY - 1, false);

    // Center tall back petal
    drawPetal(0, -Math.round(lift * 1.15), rTopX, rTopY, true);

    // Wide side petals
    drawPetal(-spread, -Math.round(lift * 0.2), rOuterX, rOuterY, false);
    drawPetal(spread, -Math.round(lift * 0.2), rOuterX, rOuterY, false);

    // Front cupped petals
    drawPetal(-Math.round(spread * 0.48), Math.round(lift * 0.35), rOuterX - 1, rOuterY - 1, true);
    drawPetal(Math.round(spread * 0.48), Math.round(lift * 0.35), rOuterX - 1, rOuterY - 1, true);

    // Glowing Pixel Stamen Core
    rect(cx - 2, cy - 2, 5, 4, pal.coreDark);
    rect(cx - 1, cy - 2, 3, 3, pal.coreBright);
    px(cx, cy - 1, "#ffffff");

    // Tiny floating pixel pollen dots right above the core when fully bloomed
    if (open > 0.75) {
      const bob = Math.round(Math.sin(now * 4 + phase));
      px(cx - 3, cy - 6 + bob, pal.fireflyA);
      px(cx + 3, cy - 7 - bob, pal.fireflyB);
    }
  }

  function drawFlowers(now) {
    for (let i = 0; i < sceneState.flowers.length; i++) {
      const f = sceneState.flowers[i];
      if (!f.stemActive) continue;

      const sway = sceneState.loopActive
        ? Math.sin(now * 1.9 + f.phase) * 2.2
        : Math.sin(now * 1.4 + f.phase) * 0.7;

      const curHeight = Math.floor(f.height * f.stemProgress);
      let tipX = f.baseX;
      let tipY = f.baseY;

      // Draw curved pixel stem from bottom up
      for (let step = 0; step <= curHeight; step++) {
        const t = step / Math.max(1, f.height);
        const sx = Math.floor(f.baseX + f.curve * t * t + sway * t * t);
        const sy = f.baseY - step;
        tipX = sx;
        tipY = sy;

        px(sx - 1, sy, pal.stemDark);
        px(sx, sy, pal.stemMid);
        if (step % 2 === 0) px(sx + 1, sy, pal.stemLit);

        // Attach pixel leaves along stem once unlocked
        if (f.leavesActive && f.leavesProgress > 0.1) {
          if (step === Math.floor(f.height * 0.38)) {
            drawPixelLeaf(sx + 1, sy, 1, f.leavesProgress * f.scale);
          }
          if (step === Math.floor(f.height * 0.62)) {
            drawPixelLeaf(sx - 1, sy, -1, f.leavesProgress * f.scale);
          }
        }
      }

      if (f.bloomActive) {
        drawPixelFlowerHead(tipX, tipY - 2, f.bloomProgress, f.scale, now, f.phase);
      }
    }
  }

  function drawFireflies(now) {
    if (!sceneState.fireflies) return;
    for (let i = 0; i < fireflies.length; i++) {
      const ff = fireflies[i];
      const glow = Math.sin(now * 3.8 + ff.phase);
      if (glow < -0.35) continue;

      const fx = Math.floor(ff.x);
      const fy = Math.floor(ff.y);
      const color = ff.alt ? pal.fireflyA : pal.fireflyB;

      px(fx, fy, glow > 0.55 ? "#ffffff" : color);
      if (glow > 0.25) {
        px(fx - 1, fy, color);
        px(fx + 1, fy, color);
        px(fx, fy - 1, color);
        px(fx, fy + 1, color);
      }
    }
  }

  function spawnPixelSpark(x, y, count = 14) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 14 + Math.random() * 28;
      sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 10,
        life: 0.7 + Math.random() * 0.45,
        color: i % 2 === 0 ? pal.fireflyA : pal.fireflyB,
      });
    }
  }

  // Crisp 5x7 Pixel Bitmap Font for "TE AMO" + tiny pixel heart
  const PIXEL_FONT = {
    T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
    E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
    A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
    M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
    O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
    " ": ["000", "000", "000", "000", "000", "000", "000"],
    "♥": ["01010", "11111", "11111", "11111", "01110", "00100", "00000"],
  };

  function drawPixelTitle(now) {
    if (!sceneState.titleActive) return;
    const text = "TE AMO ♥";
    const visibleChars = Math.max(1, Math.ceil(sceneState.titleProgress * text.length));
    const bob = Math.round(Math.sin(now * 2.4) * 0.6);
    let cursorX = 16;
    const baseY = 14 + bob;

    for (let i = 0; i < visibleChars; i++) {
      const ch = text[i];
      const glyph = PIXEL_FONT[ch];
      if (!glyph) continue;
      const isHeart = ch === "♥";

      for (let gy = 0; gy < glyph.length; gy++) {
        for (let gx = 0; gx < glyph[gy].length; gx++) {
          if (glyph[gy][gx] === "1") {
            const x = cursorX + gx;
            const y = baseY + gy;
            // Crisp dark-rose pixel drop shadow
            px(x + 1, y + 1, "#590d38");
            // Main glowing pink pixel with soft light top edge
            if (isHeart) {
              px(x, y, gy <= 1 ? "#ffd6ec" : "#ff4d9e");
            } else {
              px(x, y, gy === 0 ? "#fff0f7" : gy <= 2 ? "#ff9ad5" : "#ff66b8");
            }
          }
        }
      }
      cursorX += glyph[0].length + 2;
    }
  }

  function drawSparks() {
    for (let i = 0; i < sparks.length; i++) {
      const s = sparks[i];
      const sx = Math.floor(s.x);
      const sy = Math.floor(s.y);
      px(sx, sy, s.life > 0.45 ? "#ffffff" : s.color);
      if (s.life > 0.55) {
        px(sx - 1, sy, s.color);
        px(sx + 1, sy, s.color);
      }
    }
  }

  // ==========================================================================
  // Main Render & Update Loop
  // ==========================================================================
  let lastFrame = performance.now();
  let fpsAccumulator = 0;
  let fpsFrames = 0;
  let loopHighlightTimer = 0;
  let nextShootingStar = performance.now() + 3500;

  function tick(nowMs) {
    requestAnimationFrame(tick);

    const dt = Math.min(0.05, (nowMs - lastFrame) / 1000);
    lastFrame = nowMs;
    const now = nowMs * 0.001;

    // FPS counter
    fpsAccumulator += dt;
    fpsFrames++;
    if (fpsAccumulator >= 0.5) {
      metaFpsEl.textContent = `${Math.round(fpsFrames / fpsAccumulator)} FPS`;
      fpsAccumulator = 0;
      fpsFrames = 0;
    }

    // Smoothly animate active growth/bloom properties (even while stepping line-by-line)
    const spd = SPEEDS[speedIdx];
    if (sceneState.moon && sceneState.moonProgress < 1) {
      sceneState.moonProgress = Math.min(1, sceneState.moonProgress + dt * 2.4 * spd);
    }
    if (sceneState.titleActive && sceneState.titleProgress < 1) {
      sceneState.titleProgress = Math.min(1, sceneState.titleProgress + dt * 2.2 * spd);
    }

    for (let i = 0; i < sceneState.flowers.length; i++) {
      const f = sceneState.flowers[i];
      if (f.stemActive && f.stemProgress < 1) {
        f.stemProgress = Math.min(1, f.stemProgress + dt * 1.9 * spd);
      }
      if (f.leavesActive && f.leavesProgress < 1) {
        f.leavesProgress = Math.min(1, f.leavesProgress + dt * 2.4 * spd);
      }
      if (f.bloomActive && f.bloomProgress < 1) {
        f.bloomProgress = Math.min(1, f.bloomProgress + dt * 1.5 * spd);
      }
    }

    if (sceneState.clouds) {
      for (let i = 0; i < clouds.length; i++) {
        clouds[i].x += clouds[i].speed * dt;
        if (clouds[i].x > W + 8) clouds[i].x = -clouds[i].w - 6;
      }
    }

    if (sceneState.stars) {
      if (!shootingStar && nowMs >= nextShootingStar) {
        shootingStar = {
          x: 15 + Math.random() * 90,
          y: 8 + Math.random() * 34,
          vx: 55 + Math.random() * 30,
          vy: 18 + Math.random() * 14,
          life: 0.75,
        };
        nextShootingStar = nowMs + 5000 + Math.random() * 5500;
      }
      if (shootingStar) {
        shootingStar.x += shootingStar.vx * dt;
        shootingStar.y += shootingStar.vy * dt;
        shootingStar.life -= dt;
        if (shootingStar.life <= 0 || shootingStar.x > W + 15) {
          shootingStar = null;
        }
      }
    }

    if (sceneState.fireflies) {
      for (let i = 0; i < fireflies.length; i++) {
        const ff = fireflies[i];
        ff.x += (ff.vx + Math.sin(now * 1.8 + ff.phase) * 5) * dt;
        ff.y += ff.vy * dt;
        if (ff.y < 14) {
          ff.y = 132;
          ff.x = Math.random() * W;
        }
        if (ff.x < 2) ff.x = W - 3;
        if (ff.x > W - 2) ff.x = 3;
      }
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 32 * dt; // subtle pixel gravity
      s.life -= dt;
      if (s.life <= 0) sparks.splice(i, 1);
    }

    if (sceneState.loopActive && !isPaused) {
      loopHighlightTimer += dt;
      if (loopHighlightTimer >= 0.42 / spd) {
        loopHighlightTimer = 0;
        advanceLoopHighlight();
      }
    }

    // Clear & Draw Pixel Layers
    rect(0, 0, W, H, "#04060e");
    if (sceneState.sky) drawSky();
    if (sceneState.stars) drawStars(now);
    if (sceneState.moon) drawMoon(sceneState.moonProgress);
    if (sceneState.clouds) drawClouds();
    if (sceneState.hills) drawHillsAndGrass(now);
    drawFlowers(now);
    drawFireflies(now);
    drawPixelTitle(now);
    drawSparks();
  }

  // ==========================================================================
  // UI Event Listeners
  // ==========================================================================
  btnRun.addEventListener("click", startProgram);
  btnPause.addEventListener("click", togglePause);
  btnStep.addEventListener("click", stepOnce);

  btnSpeed.addEventListener("click", () => {
    speedIdx = (speedIdx + 1) % SPEEDS.length;
    btnSpeed.textContent = `${SPEEDS[speedIdx]}x`;
    log(`runner.speed = ${SPEEDS[speedIdx]}x`);
  });

  btnCrt.addEventListener("click", () => {
    const enabled = canvasFrameEl.classList.toggle("crt-on");
    btnCrt.classList.toggle("is-active", enabled);
    btnCrt.setAttribute("aria-pressed", String(enabled));
  });

  paletteBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.paletteBtn;
      if (!PALETTES[key]) return;
      currentPaletteKey = key;
      pal = PALETTES[key];
      document.body.dataset.palette = key;
      paletteBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      log(`palette.switch("${pal.name}")`, "accent");
      updateHighlights();
    });
  });

  function getCanvasPixelCoords(e) {
    const bounds = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - bounds.left) / bounds.width) * W);
    const y = Math.floor(((e.clientY - bounds.top) / bounds.height) * H);
    return {
      x: Math.max(0, Math.min(W - 1, x)),
      y: Math.max(0, Math.min(H - 1, y)),
    };
  }

  canvas.addEventListener("pointermove", (e) => {
    const { x, y } = getCanvasPixelCoords(e);
    metaCoordsEl.textContent = `px(${String(x).padStart(3, "0")}, ${String(y).padStart(3, "0")})`;
  });

  canvas.addEventListener("pointerleave", () => {
    metaCoordsEl.textContent = "px(--, --)";
  });

  canvas.addEventListener("pointerdown", (e) => {
    const { x, y } = getCanvasPixelCoords(e);
    spawnPixelSpark(x, y, 16);
    log(`spawnSpark(${x}, ${y}) -> +16px`, "accent");
  });

  // Boot!
  resetSceneState();
  startProgram();
  requestAnimationFrame(tick);
})();
