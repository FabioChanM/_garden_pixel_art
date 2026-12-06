(() => {
  const W = 192;
  const H = 128;

  // Matriz Bayer 4x4 para dithering limpio de pixel art
  const BAYER_4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];

  // ==========================================================================
  // Paletas limpias y naturales: Día Soleado <-> Lluvia
  // ==========================================================================
  const PAL_SUN = {
    sky: ["#2c72c4", "#4893db", "#73b6e8", "#a8d8f2", "#daf0fa"],
    sunCore: "#fffdf0",
    sunRing: "#fde27a",
    sunHalo: "#c7e7f7",
    cloudTop: "#ffffff",
    cloudMid: "#e8f3fc",
    cloudShade: "#b3cde3",

    hillFar: "#6c98ab",
    hillFarLit: "#86b1c2",
    hillMid: "#5b9c6e",
    hillMidLit: "#77b585",

    meadowLit: "#93d178",
    meadowMid: "#70b85e",
    meadowBase: "#549c4d",
    meadowShade: "#3d7d3e",
    meadowDeep: "#295931",

    lakeBankDark: "#3a5c41",
    lakeBank: "#567d57",
    lakeDeep: "#1e5b96",
    lakeMid: "#2e7dc2",
    lakeLight: "#5aa7df",
    lakeFoam: "#c4e7fa",
    lakeGlint: "#ffffff",

    reedDark: "#2d5c38",
    reedMid: "#48854e",
    reedLit: "#76b86c",

    barkDark: "#4a3222",
    barkMid: "#6e4c34",
    barkLit: "#91684a",

    leafDeep: "#265732",
    leafDark: "#377842",
    leafMid: "#529e52",
    leafLit: "#7bc268",
    leafTop: "#a8de83",

    ropeDark: "#6e563d",
    ropeLit: "#b59876",
    seatDark: "#4a301e",
    seatMid: "#785135",
    seatLit: "#a87953",
    shadow: "#36693a",
    mote: "#fffce6",
  };

  const PAL_RAIN = {
    sky: ["#1a2536", "#26364d", "#364b66", "#4b627d", "#637b94"],
    sunCore: "#607791",
    sunRing: "#526882",
    sunHalo: "#425670",
    cloudTop: "#6d8299",
    cloudMid: "#475a70",
    cloudShade: "#2c3a4d",

    hillFar: "#33475c",
    hillFarLit: "#455c73",
    hillMid: "#2f524c",
    hillMidLit: "#3f6960",

    meadowLit: "#538556",
    meadowMid: "#3e6e46",
    meadowBase: "#2e5739",
    meadowShade: "#21422c",
    meadowDeep: "#162e21",

    lakeBankDark: "#1d332a",
    lakeBank: "#2d4a3d",
    lakeDeep: "#153352",
    lakeMid: "#204970",
    lakeLight: "#346591",
    lakeFoam: "#7da8cc",
    lakeGlint: "#b8daf2",

    reedDark: "#1a3626",
    reedMid: "#2c5439",
    reedLit: "#487852",

    barkDark: "#2b1d15",
    barkMid: "#422e21",
    barkLit: "#5c4230",

    leafDeep: "#173322",
    leafDark: "#224a2f",
    leafMid: "#32663e",
    leafLit: "#4a8250",
    leafTop: "#679e68",

    ropeDark: "#3d3024",
    ropeLit: "#6e5c4a",
    seatDark: "#291a11",
    seatMid: "#473020",
    seatLit: "#694a33",
    shadow: "#1c3826",
    mote: "#a9cce8",
  };

  function parseHex(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function buildRgbPalette(src) {
    const out = {};
    for (const key in src) {
      out[key] = key === "sky" ? src[key].map(parseHex) : parseHex(src[key]);
    }
    return out;
  }

  const RGB_SUN = buildRgbPalette(PAL_SUN);
  const RGB_RAIN = buildRgbPalette(PAL_RAIN);

  function mixRgb(a, b, t) {
    const r = Math.round(a[0] + (b[0] - a[0]) * t);
    const g = Math.round(a[1] + (b[1] - a[1]) * t);
    const bl = Math.round(a[2] + (b[2] - a[2]) * t);
    return `rgb(${r},${g},${bl})`;
  }

  const PAL = {};
  function updatePalette(rainMix, flashAmt) {
    const t = Math.max(0, Math.min(1, rainMix));
    for (const key in RGB_SUN) {
      if (key === "sky") {
        PAL.sky = RGB_SUN.sky.map((c, idx) => {
          const base = [
            c[0] + (RGB_RAIN.sky[idx][0] - c[0]) * t,
            c[1] + (RGB_RAIN.sky[idx][1] - c[1]) * t,
            c[2] + (RGB_RAIN.sky[idx][2] - c[2]) * t,
          ];
          if (flashAmt > 0.01) {
            return mixRgb(base, [214, 232, 255], flashAmt * 0.42);
          }
          return `rgb(${Math.round(base[0])},${Math.round(base[1])},${Math.round(base[2])})`;
        });
      } else {
        PAL[key] = mixRgb(RGB_SUN[key], RGB_RAIN[key], t);
      }
    }
  }

  // ==========================================================================
  // Referencias del DOM
  // ==========================================================================
  const canvas = document.getElementById("pixel-canvas");
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const codeLinesEl = document.getElementById("code-lines");
  const progressFillEl = document.getElementById("progress-fill");
  const runtimeStatusEl = document.getElementById("runtime-status");
  const consoleLineEl = document.getElementById("console-line");
  const weatherBadgeEl = document.getElementById("weather-badge");
  const btnReplay = document.getElementById("btn-replay");

  // ==========================================================================
  // Estado de la escena y del clima dinámico
  // ==========================================================================
  let scene = {};
  let clouds = [];
  let grassTufts = [];
  let reeds = [];
  let lakeRipples = [];
  let userRipples = [];
  let motes = [];
  let raindrops = [];
  let rainSplashes = [];

  let weather = {
    mode: "sun",
    rainMix: 0,
    nextSwitchIn: 8,
    flash: 0,
    nextFlashIn: 5,
  };

  let swingBoost = 0;
  let swingBoostVel = 0;

  // Geometría del lago (orilla orgánica en el prado)
  function lakeBlend(x) {
    const t = Math.max(0, Math.min(1, (x - 72) / 38));
    return t * t * (3 - 2 * t);
  }

  function getLakeTopY(x) {
    const s = lakeBlend(x);
    return Math.round(79 - s * 11 + Math.sin(x * 0.05) * 1.4);
  }

  function getLakeBottomY(x) {
    const s = lakeBlend(x);
    return Math.round(81 + s * 17 + Math.sin(x * 0.045 + 1.2) * 1.8);
  }

  function getFarHillY(x) {
    return Math.round(54 + Math.sin(x * 0.024 + 0.6) * 5 + Math.cos(x * 0.052) * 2);
  }

  function getMidHillY(x) {
    return Math.round(63 + Math.sin(x * 0.03 + 2.2) * 4 + Math.cos(x * 0.068) * 1.5);
  }

  function getMeadowTopY(x) {
    return Math.round(67 + Math.sin(x * 0.035 + 1.4) * 3.2);
  }

  function getBranchY(x) {
    const bt = Math.max(0, Math.min(1, (x - 33) / 50));
    return Math.round(48 - Math.sin(bt * Math.PI * 0.65) * 4.5);
  }

  function isInsideLake(x, y) {
    if (x < 72 || x >= W) return false;
    return y >= getLakeTopY(x) && y <= getLakeBottomY(x);
  }

  function setWeatherUI(mode) {
    document.body.dataset.weather = mode;
    if (weatherBadgeEl) {
      weatherBadgeEl.textContent = mode === "rain" ? "🌧 Lluvia" : "☀ Soleado";
    }
  }

  function resetScene() {
    scene = {
      sky: false,
      clouds: false,
      hills: false,
      meadow: false,
      lake: false,
      lakeProgress: 0,
      shimmer: false,
      grass: false,
      tree: false,
      treeProgress: 0,
      swing: false,
      swingProgress: 0,
      weatherReady: false,
      loopActive: false,
    };

    weather = {
      mode: "sun",
      rainMix: 0,
      nextSwitchIn: 7.5 + Math.random() * 4.5,
      flash: 0,
      nextFlashIn: 4 + Math.random() * 4,
    };
    setWeatherUI("sun");
    updatePalette(0, 0);

    swingBoost = 0.08;
    swingBoostVel = 0;
    userRipples = [];
    rainSplashes = [];

    clouds = [
      { x: 16, y: 17, w: 28, speed: 1.05 },
      { x: 88, y: 12, w: 34, speed: 0.8 },
      { x: 142, y: 24, w: 24, speed: 1.3 },
      { x: 54, y: 26, w: 24, speed: 0.95, rainOnly: true },
    ];

    grassTufts = [];
    const seeds = [
      [6, 86], [12, 95], [18, 108], [24, 103], [36, 104], [43, 98],
      [50, 91], [58, 106], [64, 96], [10, 118], [26, 117], [42, 119],
      [55, 115], [70, 112], [82, 108], [94, 116], [106, 106], [118, 114],
      [130, 109], [142, 118], [154, 108], [166, 115], [178, 107], [186, 118],
      [16, 78], [46, 82], [60, 84], [78, 121], [114, 123], [150, 122],
      [33, 112], [88, 102], [124, 104], [160, 103], [176, 122], [8, 104],
      [66, 122], [136, 123], [48, 124], [102, 120], [18, 124], [170, 110],
      [39, 91], [21, 92],
    ];
    for (let i = 0; i < seeds.length; i++) {
      const [gx, gy] = seeds[i];
      if (!isInsideLake(gx, gy)) {
        grassTufts.push({
          x: gx,
          y: gy,
          h: 3 + (i % 3),
          lean: i % 2 === 0 ? 1 : -1,
          phase: i * 0.73,
        });
      }
    }

    reeds = [
      { x: 69, y: 84, h: 7, phase: 0.2 },
      { x: 72, y: 87, h: 9, phase: 1.1 },
      { x: 75, y: 90, h: 6, phase: 2.0 },
      { x: 102, y: 97, h: 6, phase: 0.7 },
      { x: 105, y: 98, h: 8, phase: 1.8 },
      { x: 178, y: 99, h: 7, phase: 2.4 },
      { x: 181, y: 99, h: 9, phase: 0.9 },
      { x: 184, y: 98, h: 6, phase: 1.5 },
    ];

    lakeRipples = [
      { x: 96, y: 79, w: 10, phase: 0.0 },
      { x: 122, y: 75, w: 14, phase: 1.4 },
      { x: 148, y: 83, w: 16, phase: 2.7 },
      { x: 112, y: 89, w: 12, phase: 3.9 },
      { x: 168, y: 78, w: 13, phase: 5.1 },
      { x: 136, y: 92, w: 11, phase: 2.1 },
    ];

    motes = [];
    for (let i = 0; i < 12; i++) {
      motes.push({
        x: (i * 17 + 9) % W,
        y: 26 + ((i * 23) % 88),
        vx: 3.2 + (i % 4) * 1.1,
        vy: -0.6 + (i % 3) * 0.4,
        phase: i * 0.9,
      });
    }

    raindrops = [];
    for (let i = 0; i < 52; i++) {
      const front = i % 3 === 0;
      raindrops.push({
        x: Math.random() * (W + 30),
        y: Math.random() * H,
        speed: front ? 124 + Math.random() * 32 : 84 + Math.random() * 24,
        len: front ? 5 : 3,
        front,
      });
    }
  }

  // ==========================================================================
  // Programa sincronizado (Panel de código <-> Lienzo Pixel Art)
  // ==========================================================================
  function kw(t) { return `<span class="tok-kw">${t}</span>`; }
  function fn(t) { return `<span class="tok-fn">${t}</span>`; }
  function str(t) { return `<span class="tok-str">${t}</span>`; }
  function num(t) { return `<span class="tok-num">${t}</span>`; }
  function pr(t) { return `<span class="tok-prop">${t}</span>`; }
  function cmt(t) { return `<span class="tok-cmt">${t}</span>`; }

  const PROGRAM = [
    {
      html: cmt("// prado.js · 192×128 px"),
      delay: 220,
      action: () => setConsole("iniciando lienzo pixel art 192×128..."),
    },
    {
      html: `${kw("const")} ctx = ${fn("createCanvas")}(${num(192)}, ${num(128)});`,
      delay: 280,
      action: () => setConsole("ctx.imageSmoothingEnabled = false"),
    },
    {
      html: `${kw("const")} pal = ${fn("loadColors")}(${str('"natural"')});`,
      delay: 280,
      action: () => setConsole('colores naturales cargados -> OK'),
    },
    { html: "", delay: 100, skipHighlight: true },
    {
      html: cmt("// 1. Cielo, sol y colinas"),
      delay: 200,
    },
    {
      html: `${fn("drawSky")}(ctx, pal.${pr("sky")});`,
      delay: 380,
      action: () => {
        scene.sky = true;
        setConsole("cielo despejado y sol cálido -> OK");
      },
    },
    {
      html: `${fn("drawClouds")}(${num(4)}, { ${pr("drift")}: ${num(1.0)} });`,
      delay: 340,
      action: () => {
        scene.clouds = true;
        setConsole("nubes flotando sobre el cielo");
      },
    },
    {
      html: `${fn("drawHills")}(pal.${pr("hills")});`,
      delay: 380,
      action: () => {
        scene.hills = true;
        setConsole("colinas al fondo -> OK");
      },
    },
    {
      html: `${fn("drawMeadow")}(pal.${pr("meadow")});`,
      delay: 400,
      action: () => {
        scene.meadow = true;
        setConsole("prado verde natural -> OK");
      },
    },
    { html: "", delay: 100, skipHighlight: true },
    {
      html: cmt("// 2. Lago azul y hierba"),
      delay: 200,
    },
    {
      html: `${fn("drawLake")}({ ${pr("x")}: ${num(72)}, ${pr("y")}: ${num(68)} });`,
      delay: 460,
      action: () => {
        scene.lake = true;
        setConsole("lago azul en calma -> OK");
      },
    },
    {
      html: `${fn("addWaterShimmer")}({ ${pr("calm")}: ${kw("true")} });`,
      delay: 380,
      action: () => {
        scene.shimmer = true;
        setConsole("destellos y ondas suaves activos");
      },
    },
    {
      html: `${fn("plantGrass")}({ ${pr("tufts")}: ${num(44)} });`,
      delay: 380,
      action: () => {
        scene.grass = true;
        setConsole("hierba y juncos en la orilla -> OK");
      },
    },
    { html: "", delay: 100, skipHighlight: true },
    {
      html: cmt("// 3. Árbol, columpio y clima"),
      delay: 200,
    },
    {
      html: `${kw("const")} tree = ${fn("drawTree")}(${num(30)}, ${num(102)});`,
      delay: 560,
      action: () => {
        scene.tree = true;
        setConsole("árbol del prado brotando...");
      },
    },
    {
      html: `${kw("const")} swing = ${fn("hangSwing")}(tree, ${num(34)});`,
      delay: 520,
      action: () => {
        scene.swing = true;
        swingBoost = 0.22;
        setConsole("columpio colgado de la rama -> OK");
      },
    },
    {
      html: `${fn("weatherCycle")}({ ${pr("sun")}: ${kw("true")}, ${pr("rain")}: ${str('"auto"')} });`,
      delay: 380,
      action: () => {
        scene.weatherReady = true;
        setConsole("clima dinámico: sol y lluvia aleatoria");
      },
    },
    { html: "", delay: 100, skipHighlight: true },
    {
      html: `${kw("while")} (prado.${pr("alive")}) {`,
      delay: 240,
      isLoopHeader: true,
      action: () => {
        scene.loopActive = true;
        setConsole("día soleado · pronto cambiará el clima");
      },
    },
    {
      html: `  ${fn("updateWeather")}(sky, rain, dt);`,
      delay: 180,
      isLoopBody: true,
    },
    {
      html: `  ${fn("swaySwing")}(swing, wind);`,
      delay: 180,
      isLoopBody: true,
    },
    {
      html: `  ${fn("rippleLake")}(lake, drops);`,
      delay: 180,
      isLoopBody: true,
    },
    {
      html: `  ctx.${fn("render")}();`,
      delay: 180,
      isLoopBody: true,
    },
    {
      html: `}`,
      delay: 100,
      isLoopFooter: true,
    },
  ];

  // Construir líneas de código en el DOM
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

  function setConsole(text) {
    consoleLineEl.textContent = text;
  }

  // ==========================================================================
  // Controlador de ejecución
  // ==========================================================================
  let currentLine = -1;
  let stepTimer = null;
  let loopTickLine = 0;

  function updateHighlights() {
    const totalExecutable = PROGRAM.findIndex((p) => p.isLoopHeader) + 1;
    const pct =
      currentLine < 0
        ? 0
        : Math.min(100, Math.round(((currentLine + 1) / totalExecutable) * 100));
    progressFillEl.style.width = `${pct}%`;

    lineElements.forEach((el, idx) => {
      el.classList.remove("is-active", "is-done", "is-loop-tick");
      if (scene.loopActive) {
        el.classList.add("is-done");
      } else if (idx < currentLine) {
        el.classList.add("is-done");
      } else if (idx === currentLine) {
        el.classList.add("is-active");
      }
    });

    runtimeStatusEl.textContent = scene.loopActive
      ? "LIVE"
      : `LÍNEA ${Math.max(1, currentLine + 1)}/${PROGRAM.length}`;

    if (currentLine >= 0 && lineElements[currentLine] && !scene.loopActive) {
      lineElements[currentLine].scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }

  function executeNextLine() {
    if (scene.loopActive) return;

    currentLine++;
    while (currentLine < PROGRAM.length && PROGRAM[currentLine].skipHighlight) {
      currentLine++;
    }

    if (currentLine >= PROGRAM.length) {
      scene.loopActive = true;
      updateHighlights();
      return;
    }

    const step = PROGRAM[currentLine];
    if (step.action) step.action();
    updateHighlights();

    if (!scene.loopActive) {
      stepTimer = setTimeout(executeNextLine, step.delay || 320);
    }
  }

  function startProgram() {
    clearTimeout(stepTimer);
    resetScene();
    currentLine = -1;
    updateHighlights();
    stepTimer = setTimeout(executeNextLine, 220);
  }

  function advanceLoopHighlight() {
    if (!scene.loopActive || loopBodyIndices.length === 0) return;
    loopBodyIndices.forEach((idx) => lineElements[idx].classList.remove("is-loop-tick"));
    const activeIdx = loopBodyIndices[loopTickLine % loopBodyIndices.length];
    lineElements[activeIdx].classList.add("is-loop-tick");
    loopTickLine++;
  }

  // ==========================================================================
  // Primitivas Crisp Pixel Art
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

  function drawPixelLine(x0, y0, x1, y1, color) {
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;

    while (true) {
      px(ix0, iy0, color);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        ix0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        iy0 += sy;
      }
    }
  }

  // ==========================================================================
  // Capas de dibujo: Cielo, Sol, Nubes, Colinas, Prado, Lago, Árbol, Columpio, Lluvia
  // ==========================================================================
  function drawSky() {
    const bands = PAL.sky;
    const bandCount = bands.length;
    for (let y = 0; y < 80; y++) {
      const t = (y / 79) * (bandCount - 1);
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

    // Sol limpio en días soleados (se oculta suavemente al llegar la lluvia)
    const sunVis = Math.max(0, 1 - weather.rainMix * 1.45);
    if (sunVis > 0.05) {
      const sx = 156;
      const sy = 20;
      const r = 7;
      const halo = 15;

      for (let dy = -halo; dy <= halo; dy++) {
        for (let dx = -halo; dx <= halo; dx++) {
          const d = Math.hypot(dx, dy);
          const x = sx + dx;
          const y = sy + dy;
          if (d <= r - 1.5) {
            if (sunVis > (BAYER_4[y & 3][x & 3] + 0.5) / 16) px(x, y, PAL.sunCore);
          } else if (d <= r) {
            if (sunVis > (BAYER_4[y & 3][x & 3] + 0.5) / 16) px(x, y, PAL.sunRing);
          } else if (d <= halo) {
            const strength = (1 - (d - r) / (halo - r)) * 0.45 * sunVis;
            if (strength > (BAYER_4[y & 3][x & 3] + 0.5) / 16) {
              px(x, y, PAL.sunHalo);
            }
          }
        }
      }
    }
  }

  function drawClouds() {
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      if (c.rainOnly && weather.rainMix < 0.25) continue;

      const x = Math.floor(c.x);
      const y = Math.floor(c.y);
      const w = Math.round(c.w + weather.rainMix * 6);

      rect(x + 5, y - 3, w - 10, 2, PAL.cloudTop);
      rect(x + 2, y - 1, w - 4, 3, PAL.cloudMid);
      rect(x, y + 2, w, 2, PAL.cloudMid);
      rect(x + 1, y + 4, w - 2, 1, PAL.cloudShade);
      rect(x + 6, y - 2, Math.floor(w * 0.42), 1, PAL.cloudTop);
    }
  }

  function drawHills() {
    for (let x = 0; x < W; x++) {
      const hy = getFarHillY(x);
      rect(x, hy, 1, H - hy, PAL.hillFar);
      px(x, hy, PAL.hillFarLit);
    }

    for (let x = 0; x < W; x++) {
      const hy = getMidHillY(x);
      rect(x, hy, 1, H - hy, PAL.hillMid);
      px(x, hy, PAL.hillMidLit);
    }
  }

  function drawMeadow() {
    const bands = [PAL.meadowLit, PAL.meadowMid, PAL.meadowBase, PAL.meadowShade];

    for (let x = 0; x < W; x++) {
      const topY = getMeadowTopY(x);
      for (let y = topY; y < H; y++) {
        const norm = (y - topY) / Math.max(1, H - topY);
        const t = norm * (bands.length - 1);
        const idx = Math.min(bands.length - 2, Math.floor(t));
        const frac = t - idx;
        const threshold = (BAYER_4[y & 3][x & 3] + 0.5) / 16;
        ctx.fillStyle = frac > threshold ? bands[idx + 1] : bands[idx];
        ctx.fillRect(x, y, 1, 1);
      }

      px(x, topY, PAL.leafTop);
    }
  }

  function drawLake(now) {
    const maxW = Math.floor(72 + (W - 72) * scene.lakeProgress);

    for (let x = 72; x < maxW; x++) {
      const topY = getLakeTopY(x);
      const botY = getLakeBottomY(x);
      const span = Math.max(1, botY - topY);

      px(x, topY - 1, PAL.lakeBank);
      px(x, topY, PAL.lakeBankDark);

      for (let y = topY + 1; y < botY; y++) {
        const ny = (y - topY) / span;
        let col = PAL.lakeMid;

        if (ny < 0.25) {
          const frac = ny / 0.25;
          col = frac > (BAYER_4[y & 3][x & 3] + 0.5) / 16 ? PAL.lakeMid : PAL.lakeDeep;
        } else if (ny < 0.72) {
          const frac = Math.sin(((ny - 0.25) / 0.47) * Math.PI);
          col = frac * 0.75 > (BAYER_4[y & 3][x & 3] + 0.5) / 16 ? PAL.lakeLight : PAL.lakeMid;
        } else {
          const frac = (ny - 0.72) / 0.28;
          col = frac * 0.6 > (BAYER_4[y & 3][x & 3] + 0.5) / 16 ? PAL.lakeDeep : PAL.lakeMid;
        }

        px(x, y, col);
      }

      if (x > 76 && (x + Math.floor(now * 2)) % 5 !== 0) {
        px(x, topY + 1, PAL.lakeFoam);
      }
      px(x, botY, PAL.lakeBank);
      px(x, botY + 1, PAL.meadowLit);
    }

    if (!scene.shimmer || scene.lakeProgress < 0.5) return;

    const sunGlintVis = Math.max(0, 1 - weather.rainMix * 1.3);
    if (sunGlintVis > 0.1) {
      for (let y = 71; y <= 94; y += 2) {
        const wave = Math.sin(now * 2.1 + y * 0.55) * 2.5;
        const halfW = Math.max(
          1,
          Math.round((8 - Math.abs(y - 80) * 0.35 + Math.sin(now * 1.7 + y) * 1.4) * sunGlintVis)
        );
        const cx = Math.round(154 + wave);
        for (let dx = -halfW; dx <= halfW; dx++) {
          const rx = cx + dx;
          if (rx < maxW && isInsideLake(rx, y)) {
            px(rx, y, Math.abs(dx) <= 2 ? PAL.lakeGlint : PAL.lakeFoam);
          }
        }
      }
    }

    for (let i = 0; i < lakeRipples.length; i++) {
      const rp = lakeRipples[i];
      if (rp.x > maxW - 4) continue;
      const pulse = Math.sin(now * (1.5 + weather.rainMix) + rp.phase);
      const rw = Math.max(3, Math.round(rp.w * (0.65 + 0.35 * pulse)));
      const rx = Math.round(rp.x + Math.sin(now * 0.7 + rp.phase) * 2);
      for (let k = 0; k < rw; k++) {
        if (isInsideLake(rx + k, rp.y)) {
          px(rx + k, rp.y, k % 3 === 0 ? PAL.lakeGlint : PAL.lakeFoam);
        }
      }
    }

    for (let i = 0; i < userRipples.length; i++) {
      const ur = userRipples[i];
      const rx = Math.round(ur.r);
      const ry = Math.max(1, Math.round(ur.r * 0.38));
      const steps = Math.max(12, rx * 4);
      for (let s = 0; s < steps; s++) {
        const a = (Math.PI * 2 * s) / steps;
        const pxX = Math.round(ur.x + Math.cos(a) * rx);
        const pxY = Math.round(ur.y + Math.sin(a) * ry);
        if (isInsideLake(pxX, pxY)) {
          px(pxX, pxY, ur.life > 0.45 ? PAL.lakeGlint : PAL.lakeFoam);
        }
      }
    }
  }

  function drawGrassAndReeds(now) {
    const windForce = 1 + weather.rainMix * 1.1;

    for (let i = 0; i < grassTufts.length; i++) {
      const g = grassTufts[i];
      const sway = Math.round(Math.sin(now * (1.8 + weather.rainMix * 1.1) + g.phase) * 0.85 * windForce);
      for (let step = 0; step < g.h; step++) {
        const ratio = step / g.h;
        const gx = g.x + Math.round((g.lean * 0.7 + sway) * ratio);
        const gy = g.y - step;
        const col =
          step === g.h - 1
            ? PAL.leafTop
            : step >= g.h - 2
            ? PAL.meadowLit
            : PAL.meadowDeep;
        px(gx, gy, col);
      }
      px(g.x + 2, g.y, PAL.meadowShade);
      px(g.x + 2 + sway, g.y - 1, PAL.meadowLit);
    }

    for (let i = 0; i < reeds.length; i++) {
      const r = reeds[i];
      const sway = Math.sin(now * (1.6 + weather.rainMix * 1.3) + r.phase) * 1.2 * windForce;
      for (let s = 0; s < r.h; s++) {
        const t = s / r.h;
        const rx = Math.round(r.x + sway * t * t);
        const ry = r.y - s;
        px(rx, ry, s < 2 ? PAL.reedDark : s < r.h - 1 ? PAL.reedMid : PAL.reedLit);
      }
    }
  }

  function drawCanopyPuff(cx, cy, rx, ry, now, phase) {
    const shift = Math.round(Math.sin(now * (1.2 + weather.rainMix) + phase) * (0.4 + weather.rainMix * 0.35));
    const px0 = Math.round(cx + shift);
    const py0 = Math.round(cy);

    for (let dy = -ry; dy <= ry; dy++) {
      for (let dx = -rx; dx <= rx; dx++) {
        const nd = (dx * dx) / ((rx + 0.3) * (rx + 0.3)) + (dy * dy) / ((ry + 0.3) * (ry + 0.3));
        if (nd <= 1.0) {
          if (nd > 0.84 && ((px0 + dx + py0 + dy) & 1) === 1) continue;

          let col = PAL.leafMid;
          if (dy > ry * 0.38) col = PAL.leafDeep;
          else if (dy > ry * 0.08 || dx < -rx * 0.45) col = PAL.leafDark;
          else if (dy < -ry * 0.45 && dx > -rx * 0.2) col = PAL.leafTop;
          else if (dy < -ry * 0.12 || dx > rx * 0.25) col = PAL.leafLit;

          px(px0 + dx, py0 + dy, col);
        }
      }
    }
  }

  function drawTreeAndSwing(now) {
    if (!scene.tree) return;

    const p = scene.treeProgress;
    const baseX = 30;
    const baseY = 102;
    const topY = 46;
    const curTopY = Math.round(baseY - (baseY - topY) * Math.min(1, p * 1.35));

    // Sombra suave bajo el árbol
    for (let dx = -16; dx <= 18; dx++) {
      for (let dy = -2; dy <= 3; dy++) {
        const d = (dx * dx) / 290 + (dy * dy) / 9;
        if (d <= 1 && ((dx + dy) & 1) === 0) {
          px(baseX + dx + 2, baseY + dy + 1, PAL.shadow);
        }
      }
    }

    // Tronco de madera natural
    for (let y = baseY; y >= curTopY; y--) {
      const t = (baseY - y) / (baseY - topY);
      const curveX = Math.round(baseX + Math.sin(t * 2.2) * 2.2 + t * 2);
      const halfW = Math.max(2, Math.round(4.6 - t * 2.1 + (t < 0.15 ? (0.15 - t) * 14 : 0)));

      for (let dx = -halfW; dx <= halfW; dx++) {
        let col = PAL.barkMid;
        if (dx <= -halfW + 1) col = PAL.barkDark;
        else if (dx >= halfW - 1) col = PAL.barkLit;
        else if ((y + dx) % 5 === 0) col = PAL.barkDark;
        px(curveX + dx, y, col);
      }
    }

    if (p > 0.25) {
      px(baseX - 6, baseY + 1, PAL.barkDark);
      px(baseX - 5, baseY, PAL.barkMid);
      px(baseX + 7, baseY + 1, PAL.barkLit);
      px(baseX + 6, baseY, PAL.barkMid);
      px(baseX - 2, baseY + 1, PAL.meadowLit);
      px(baseX - 2, baseY, PAL.leafTop);
      px(baseX + 3, baseY + 2, PAL.meadowMid);
      px(baseX + 3, baseY + 1, PAL.leafTop);
    }

    if (p > 0.45) {
      const branchT = Math.min(1, (p - 0.45) / 0.35);
      const lEnd = Math.round(14 * branchT);
      for (let i = 0; i <= lEnd; i++) {
        const bx = 30 - i;
        const by = 52 - Math.round(i * 0.65);
        px(bx, by, PAL.barkLit);
        px(bx, by + 1, PAL.barkMid);
        px(bx, by + 2, PAL.barkDark);
      }

      const maxBranchLen = 50;
      const curLen = Math.round(maxBranchLen * branchT);
      for (let i = 0; i <= curLen; i++) {
        const bt = i / maxBranchLen;
        const bx = 33 + i;
        const by = getBranchY(bx);
        const thick = bt < 0.35 ? 4 : bt < 0.75 ? 3 : 2;

        for (let ty = 0; ty < thick; ty++) {
          const col = ty === 0 ? PAL.barkLit : ty === thick - 1 ? PAL.barkDark : PAL.barkMid;
          px(bx, by + ty, col);
        }
      }
    }

    if (scene.swing) {
      drawSwing(now);
    }

    if (p > 0.58) {
      const canopyScale = Math.min(1, (p - 0.58) / 0.42);
      const puffs = [
        [14, 34, 13, 10, 0.2],
        [30, 32, 16, 12, 0.9],
        [50, 33, 15, 10, 1.5],
        [68, 35, 13, 8, 2.1],
        [81, 38, 9, 6, 2.8],
        [20, 23, 14, 10, 0.5],
        [38, 21, 16, 11, 1.2],
        [56, 24, 14, 9, 1.9],
        [72, 29, 11, 7, 2.5],
        [29, 16, 13, 8, 0.8],
        [46, 17, 13, 8, 1.6],
      ];

      for (let i = 0; i < puffs.length; i++) {
        const [cx, cy, rx, ry, ph] = puffs[i];
        drawCanopyPuff(
          cx,
          cy,
          Math.max(2, Math.round(rx * canopyScale)),
          Math.max(2, Math.round(ry * canopyScale)),
          now,
          ph
        );
      }
    }
  }

  function drawSwing(now) {
    const leftAnchorX = 53;
    const rightAnchorX = 67;
    const leftAnchorY = getBranchY(leftAnchorX) + 2;
    const rightAnchorY = getBranchY(rightAnchorX) + 2;
    const ropeLen = 34 * scene.swingProgress;

    const breezeAmp = 0.14 + weather.rainMix * 0.08;
    const breezeAngle = Math.sin(now * (1.45 + weather.rainMix * 0.35)) * breezeAmp;
    const angle = breezeAngle + swingBoost;

    const dx = Math.sin(angle) * ropeLen;
    const dy = Math.cos(angle) * ropeLen;

    const lx = leftAnchorX + dx;
    const ly = leftAnchorY + dy;
    const rx = rightAnchorX + dx;
    const ry = rightAnchorY + dy;
    const seatY = Math.round((ly + ry) * 0.5);

    if (scene.swingProgress > 0.35) {
      const shadowCx = Math.round(60 + dx * 0.92);
      const shadowCy = 95;
      const shadowRx = Math.round(8 - Math.abs(angle) * 2.5);
      for (let sx = -shadowRx; sx <= shadowRx; sx++) {
        for (let sy = -1; sy <= 1; sy++) {
          const nd = (sx * sx) / (shadowRx * shadowRx + 1) + (sy * sy) / 2.2;
          if (nd <= 1 && ((sx + sy) & 1) === 0 && !isInsideLake(shadowCx + sx, shadowCy + sy)) {
            px(shadowCx + sx, shadowCy + sy, PAL.shadow);
          }
        }
      }
    }

    drawPixelLine(leftAnchorX, leftAnchorY, lx, seatY, PAL.ropeDark);
    drawPixelLine(rightAnchorX, rightAnchorY, rx, seatY, PAL.ropeDark);

    px(leftAnchorX, leftAnchorY - 2, PAL.ropeLit);
    px(leftAnchorX, leftAnchorY - 1, PAL.ropeDark);
    px(leftAnchorX, leftAnchorY, PAL.ropeDark);
    px(rightAnchorX, rightAnchorY - 2, PAL.ropeLit);
    px(rightAnchorX, rightAnchorY - 1, PAL.ropeDark);
    px(rightAnchorX, rightAnchorY, PAL.ropeDark);

    if (scene.swingProgress > 0.18) {
      const sx0 = Math.round(lx) - 2;
      const sy0 = seatY;
      const seatW = Math.round(rx - lx) + 5;

      rect(sx0, sy0, seatW, 1, PAL.seatLit);
      rect(sx0, sy0 + 1, seatW, 1, PAL.seatMid);
      rect(sx0 + 1, sy0 + 2, seatW - 2, 1, PAL.seatDark);

      px(Math.round(lx), sy0, PAL.ropeDark);
      px(Math.round(rx), sy0, PAL.ropeDark);
      px(Math.round(lx), sy0 - 1, PAL.ropeLit);
      px(Math.round(rx), sy0 - 1, PAL.ropeLit);
    }
  }

  function drawRain() {
    if (weather.rainMix < 0.08) return;
    const activeDrops = Math.floor(raindrops.length * weather.rainMix);

    for (let i = 0; i < activeDrops; i++) {
      const d = raindrops[i];
      const x0 = Math.round(d.x);
      const y0 = Math.round(d.y);
      const col = d.front ? "#b5dcff" : "#7ca8cf";

      for (let k = 0; k < d.len; k++) {
        px(x0 - Math.floor(k * 0.4), y0 + k, k === d.len - 1 && d.front ? "#e8f5ff" : col);
      }
    }

    for (let i = 0; i < rainSplashes.length; i++) {
      const sp = rainSplashes[i];
      const sx = Math.round(sp.x);
      const sy = Math.round(sp.y);
      if (sp.onLake) {
        if (sp.life > 0.5) {
          px(sx, sy - 1, "#dcf2ff");
          px(sx - 1, sy, "#96c8ed");
          px(sx + 1, sy, "#96c8ed");
        } else {
          px(sx - 2, sy, "#7fb4db");
          px(sx + 2, sy, "#7fb4db");
        }
      } else {
        px(sx - 1, sy - 1, "#9cc9e8");
        px(sx + 1, sy - 1, "#9cc9e8");
      }
    }
  }

  function drawMotes(now) {
    if (!scene.loopActive || weather.rainMix > 0.5) return;
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      const glow = Math.sin(now * 2.4 + m.phase);
      if (glow < -0.15) continue;
      px(m.x, m.y + Math.sin(now * 1.6 + m.phase) * 1.5, PAL.mote);
    }
  }

  // ==========================================================================
  // Bucle principal de animación, clima y render
  // ==========================================================================
  let lastFrame = performance.now();
  let loopHighlightTimer = 0;

  function updateWeather(dt) {
    if (!scene.loopActive) {
      updatePalette(0, 0);
      return;
    }

    weather.nextSwitchIn -= dt;
    if (weather.nextSwitchIn <= 0) {
      weather.mode = weather.mode === "sun" ? "rain" : "sun";
      weather.nextSwitchIn =
        weather.mode === "rain"
          ? 10 + Math.random() * 6
          : 11 + Math.random() * 7;

      setWeatherUI(weather.mode);
      if (weather.mode === "rain") {
        swingBoostVel += 0.42;
        setConsole("clima -> se nubla y empieza a llover...");
      } else {
        setConsole("clima -> escampa y vuelve el día soleado");
      }
    }

    const targetRain = weather.mode === "rain" ? 1 : 0;
    const rate = targetRain > weather.rainMix ? 0.42 : 0.36;
    if (weather.rainMix < targetRain) {
      weather.rainMix = Math.min(targetRain, weather.rainMix + dt * rate);
    } else if (weather.rainMix > targetRain) {
      weather.rainMix = Math.max(targetRain, weather.rainMix - dt * rate);
    }

    if (weather.rainMix > 0.85) {
      weather.nextFlashIn -= dt;
      if (weather.nextFlashIn <= 0) {
        weather.flash = 0.75;
        weather.nextFlashIn = 6 + Math.random() * 6;
      }
    }
    if (weather.flash > 0) {
      weather.flash = Math.max(0, weather.flash - dt * 4.5);
    }

    updatePalette(weather.rainMix, weather.flash);

    if (weather.rainMix > 0.08) {
      const activeDrops = Math.floor(raindrops.length * weather.rainMix);
      for (let i = 0; i < activeDrops; i++) {
        const d = raindrops[i];
        d.x -= d.speed * 0.24 * dt;
        d.y += d.speed * dt;
        if (d.y > H - 2 || d.x < -8) {
          const sx = Math.max(4, Math.min(W - 4, d.x));
          const sy = 74 + Math.random() * 48;
          if (rainSplashes.length < 16 && Math.random() < 0.42) {
            rainSplashes.push({
              x: sx,
              y: sy,
              onLake: isInsideLake(Math.floor(sx), Math.floor(sy)),
              life: 1,
            });
          }
          d.x = Math.random() * (W + 34);
          d.y = -4 - Math.random() * 24;
        }
      }
    }

    for (let i = rainSplashes.length - 1; i >= 0; i--) {
      rainSplashes[i].life -= dt * 3.6;
      if (rainSplashes[i].life <= 0) rainSplashes.splice(i, 1);
    }
  }

  function tick(nowMs) {
    requestAnimationFrame(tick);

    const dt = Math.min(0.05, (nowMs - lastFrame) / 1000);
    lastFrame = nowMs;
    const now = nowMs * 0.001;

    updateWeather(dt);

    if (scene.lake && scene.lakeProgress < 1) {
      scene.lakeProgress = Math.min(1, scene.lakeProgress + dt * 2.1);
    }
    if (scene.tree && scene.treeProgress < 1) {
      scene.treeProgress = Math.min(1, scene.treeProgress + dt * 1.55);
    }
    if (scene.swing && scene.swingProgress < 1) {
      scene.swingProgress = Math.min(1, scene.swingProgress + dt * 2.2);
    }

    if (scene.clouds) {
      const cloudMult = 1 + weather.rainMix * 1.35;
      for (let i = 0; i < clouds.length; i++) {
        clouds[i].x += clouds[i].speed * cloudMult * dt;
        if (clouds[i].x > W + 8) clouds[i].x = -clouds[i].w - 10;
      }
    }

    const stiffness = 6.2;
    const damping = 1.15;
    const acc = -stiffness * swingBoost - damping * swingBoostVel;
    swingBoostVel += acc * dt;
    swingBoost += swingBoostVel * dt;

    for (let i = userRipples.length - 1; i >= 0; i--) {
      const ur = userRipples[i];
      ur.r += 11 * dt;
      ur.life -= dt * 0.85;
      if (ur.life <= 0) userRipples.splice(i, 1);
    }

    if (scene.loopActive) {
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.x > W + 2) {
          m.x = -2;
          m.y = 26 + Math.random() * 88;
        }
        if (m.y < 14) m.y = 114;
      }

      loopHighlightTimer += dt;
      if (loopHighlightTimer >= 0.46) {
        loopHighlightTimer = 0;
        advanceLoopHighlight();
      }
    }

    rect(0, 0, W, H, PAL.sky ? PAL.sky[0] : "#2c72c4");
    if (scene.sky) drawSky();
    if (scene.clouds) drawClouds();
    if (scene.hills) drawHills();
    if (scene.meadow) drawMeadow();
    if (scene.lake) drawLake(now);
    if (scene.grass) drawGrassAndReeds(now);
    drawTreeAndSwing(now);
    drawMotes(now);
    drawRain();
  }

  // ==========================================================================
  // Interacción sencilla
  // ==========================================================================
  btnReplay.addEventListener("click", startProgram);

  canvas.addEventListener("pointerdown", (e) => {
    const bounds = canvas.getBoundingClientRect();
    const x = Math.floor(((e.clientX - bounds.left) / bounds.width) * W);
    const y = Math.floor(((e.clientY - bounds.top) / bounds.height) * H);

    if (scene.lake && isInsideLake(x, y)) {
      userRipples.push({ x, y, r: 2, life: 1 });
      setConsole(`onda en el lago (${x}, ${y})`);
    } else if (scene.swing) {
      const dir = x < 60 ? 1 : -1;
      swingBoostVel += dir * 1.15;
      setConsole("brisa extra en el columpio");
    }
  });

  // Inicio automático
  resetScene();
  startProgram();
  requestAnimationFrame(tick);
})();
