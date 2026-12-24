(() => {
  "use strict";

  /* ========================================================================
     Anita Otoo — Cinematic Birthday Experience
     First Build: Fibre-Dome Firework + Greeting Reveal + Satin Balloon Wave
     Prepared Scene Architecture: opening -> gallery -> gift -> letter
     Strictly vanilla HTML5 / CSS3 / Canvas 2D / requestAnimationFrame.
     ======================================================================== */

  const SCENES = ["opening", "gallery", "about", "gift", "letter"];

  const DOM = {
    stage: document.getElementById("stage"),
    fibreCanvas: document.getElementById("fibre-canvas"),
    balloonCanvas: document.getElementById("balloon-canvas"),
    aboutBgCanvas: document.getElementById("about-bg-canvas"),
    giftBurstCanvas: document.getElementById("gift-burst-canvas"),
    letterCanvas: document.getElementById("letter-canvas"),
    grainLayer: document.querySelector(".grain-layer"),
    copyEl: document.getElementById("opening-copy"),
    eyebrowEl: document.getElementById("opening-eyebrow"),
    nameEl: document.getElementById("opening-name"),
    hintEl: document.getElementById("interaction-hint"),
    galleryTrack: document.getElementById("gallery-track"),
    aboutCards: Array.from(document.querySelectorAll(".about-card")),
    giftItems: Array.from(document.querySelectorAll(".gift-item")),
    giftOverlay: document.getElementById("gift-message-overlay"),
    giftMsgTitle: document.getElementById("gift-message-title"),
    giftMsgText: document.getElementById("gift-message-text"),
    giftMsgHint: document.getElementById("gift-message-hint"),
    akokoReveal: document.getElementById("akoko-reveal"),
    letterScroll: document.getElementById("letter-scroll"),
    replayBtn: document.getElementById("replay-btn"),
    bgMusic: document.getElementById("bg-music"),
    soundToggle: document.getElementById("sound-toggle"),
    scenes: {
      opening: document.getElementById("scene-opening"),
      gallery: document.getElementById("scene-gallery"),
      about: document.getElementById("scene-about"),
      gift: document.getElementById("scene-gift"),
      letter: document.getElementById("scene-letter"),
    },
  };

  const aCtx = DOM.aboutBgCanvas ? DOM.aboutBgCanvas.getContext("2d") : null;
  const gCtx = DOM.giftBurstCanvas ? DOM.giftBurstCanvas.getContext("2d") : null;
  const lCtx = DOM.letterCanvas ? DOM.letterCanvas.getContext("2d") : null;

  /* ------------------------------------------------------------------------
     Gift Messages (verbatim copy, hidden behind Present 1 / 2 / 3 until opened)
     ------------------------------------------------------------------------ */
  const GIFT_MESSAGES = [
    {
      mysteryLabel: "Present 1",
      title: "Blessings",
      message:
        "May this new year of your life bring you peace, good health, favour and joy in the little things as well as the big ones.",
      palette: ["whiteLavender", "lavender", "roseViolet"],
    },
    {
      mysteryLabel: "Present 2",
      title: "Answered prayers",
      message:
        "May God hear the prayers you have spoken and the ones you carry quietly. May He open the right doors for you in His time.",
      palette: ["roseViolet", "whiteLavender", "lavender"],
    },
    {
      mysteryLabel: "Present 3",
      title: "Hope",
      message:
        "May you always have something beautiful to look forward to. May your dreams grow, and may you have the courage to follow them.",
      palette: ["lavender", "whiteLavender", "violet"],
    },
  ];

  /* ------------------------------------------------------------------------
     Personal Photo Configuration (easily adjust path, focalPoint, or order)
     - focalPoint keeps Anita's face centered when cropped edge-to-edge on mobile
     - Wide desktop screens automatically show a softly blurred, darkened
       version of the same photo behind it so her face is never cut off.
     - transition: "slide" (layered depth shift) | "soft-reveal" (blur + scale)
     ------------------------------------------------------------------------ */
  const GALLERY_PHOTOS = [
    {
      src: "assets/images/pic1.JPG",
      alt: "Anita outdoors in a blue patterned dress",
      focalPoint: "41% 49%",
      drift: "normal",
      transition: "slide",
    },
    {
      src: "assets/images/IMG_8520.jpg",
      alt: "Anita smiling outdoors under a bright blue sky",
      focalPoint: "44% 48%",
      drift: "reverse",
      transition: "slide",
    },
    {
      src: "assets/images/1fbb809d-4d8c-4dfa-8ba8-59a496146913.JPG",
      alt: "Anita wearing a soft pink top and headscarf",
      focalPoint: "59% 57%",
      drift: "normal",
      transition: "soft-reveal",
    },
    {
      src: "assets/images/pic2.JPG",
      alt: "Close-up portrait of Anita in yellow",
      focalPoint: "44% 47%",
      drift: "reverse",
      transition: "slide",
    },
  ];

  // Automatic slideshow timing (smooth 5–7s cadence across every scene except Presents)
  const MAX_PORTRAIT_COVER_RATIO = 1.85;
  const MAX_LANDSCAPE_COVER_RATIO = 1.55;
  const GALLERY_AUTO_ADVANCE_MS = 5800; // Photos 1 -> 2 -> 3 -> 4 -> Heart
  const ABOUT_AUTO_ADVANCE_MS = 6400; // Heart -> Courage -> Wisdom -> Presents
  const GALLERY_RESUME_AFTER_INTERACTION_MS = 5800;
  const PHOTO_TRANSITION_MS = 1050;

  const fCtx = DOM.fibreCanvas.getContext("2d", { alpha: false });
  const bCtx = DOM.balloonCanvas.getContext("2d");

  // Always run the full cinematic animations regardless of OS reduced-motion setting
  const prefersReducedMotion = false;

  /* ------------------------------------------------------------------------
     Choreography Timeline (seconds)
     ------------------------------------------------------------------------ */
  const TIMELINE = {
    burstStart: 0.25, // Pure darkness before the first fibres awaken
    burstEmitEnd: 2.2, // Gradual build-up through peak emission
    peakAt: 2.4, // Dramatic full-dome luminous crest
    eyebrowReveal: 1.45, // "Happy Birthday" begins emerging from glow
    nameReveal: 1.95, // "Anita" emerges bold and luminous as visual focus
    balloonsStart: 2.85, // Abundant balloons pop up from below while text is displayed
    veilTextAt: 6.45, // Greeting gently softens as balloon curtain peaks
    galleryRevealUnderBalloons: 6.85, // Photo 1 quietly sits behind cresting balloons
    balloonsMaxClearAt: 12.6, // Safety fallback after actual off-screen clearance check
    sequenceReadyAt: 1.8, // Allow smooth early tap-to-advance if visitor doesn't wait
  };

  /* ------------------------------------------------------------------------
     Balloon Palette — Hot Pink/Magenta, Blush/Soft Pink, Warm White/Bronze, Dark Mulberry/Fuchsia
     ------------------------------------------------------------------------ */
  const BALLOON_PALETTES = [
    {
      name: "magenta-hot-pink",
      highlight: "#fff4f8",
      mid: "#ff4fa3",
      shade: "#c91c74",
      deep: "#4a0728",
      rim: "#ffc2df",
      sub: "#ff7abf",
      string: "rgba(247, 197, 216, 0.42)",
    },
    {
      name: "blush-soft-pink",
      highlight: "#fff8f3",
      mid: "#f3a9c8",
      shade: "#b85c84",
      deep: "#4d1530",
      rim: "#ffe2ee",
      sub: "#f7c5d8",
      string: "rgba(250, 243, 240, 0.4)",
    },
    {
      name: "warm-white-bronze",
      highlight: "#fff8f3",
      mid: "#e6cbbd",
      shade: "#a66c49",
      deep: "#381812",
      rim: "#faf3f0",
      sub: "#d69972",
      string: "rgba(232, 196, 174, 0.42)",
    },
    {
      name: "mulberry-fuchsia",
      highlight: "#ffd6ea",
      mid: "#c4247e",
      shade: "#6b0e42",
      deep: "#220515",
      rim: "#f294c8",
      sub: "#e6399b",
      string: "rgba(243, 169, 200, 0.36)",
    },
  ];

  /* ------------------------------------------------------------------------
     State
     ------------------------------------------------------------------------ */
  let currentScene = "opening";
  let elapsed = 0;
  let lastTimestamp = 0;
  let rafId = 0;
  let hasInteracted = false;

  let eyebrowShown = false;
  let nameShown = false;
  let textVeiled = false;
  let galleryRevealStarted = false;
  let openingHandedOff = false;
  let hintShown = false;
  let hintAutoDismissed = false;

  // Gallery state
  let photoSlides = [];
  let photoRatios = [];
  let activePhotoIndex = 0;
  let isPhotoTransitioning = false;
  let photoTransitionTimer = 0;
  let autoAdvanceTimer = 0;
  let resumeAutoTimer = 0;
  let giftTransitionTimer = 0;
  let isExitingToGift = false;

  // About cards (Heart, Courage, Wisdom) state
  let activeAboutIndex = 0;
  let aboutTransitionTimer = 0;
  let aboutAutoTimer = 0;
  let isAboutTransitioning = false;

  // Gifts & Akoko reveal state
  const openedGifts = new Set();
  let isGiftAnimating = false;
  let isGiftMessageOpen = false;
  let giftHintUsedOnce = false;
  let isAkokoPlaying = false;
  let giftTimers = [];

  // Gift burst & converging light Canvas state
  let burstParticles = [];
  let convergeStreams = [];
  let giftBurstRafId = 0;
  let giftBurstLastTs = 0;
  let convergeActive = false;
  let convergeStartTs = 0;
  let convergeBurstFired = false;

  // About ambient drifting particles
  let aboutMotes = [];
  let aboutRafId = 0;
  let aboutLastTs = 0;
  let aboutElapsed = 0;

  // Gift ambient drifting particles
  let giftMotes = [];
  let giftElapsed = 0;

  // Letter ambient drifting particles
  let letterMotes = [];
  let letterRafId = 0;
  let letterLastTs = 0;
  let letterElapsed = 0;

  // Audio playback & scene-synced volume controller
  const SCENE_VOLUMES = {
    openingStart: 0.52, // soft entry during light-fibre dome
    openingPeak: 0.68, // warm lift as "Happy Birthday / Anita" & balloons swell
    gallery: 0.74, // lush presence across the personal photographs
    about: 0.62, // reflective intimacy for Heart, Courage, Wisdom
    gift: 0.56, // calm anticipation on the 3 boxes
    giftBurst: 0.8, // radiant swell as a box bursts open
    akoko: 0.84, // joyful peak as lights converge into "Akoko"
    letter: 0.52, // peaceful, warm level for reading the letter
  };

  let isMusicPlaying = false;
  let userMutedMusic = false;
  let musicUnlockBound = false;
  let volumeFadeRafId = 0;
  let volumeStart = 0;
  let volumeTarget = 0;
  let volumeFadeStartTs = 0;
  let volumeFadeDuration = 600;
  let openingPeakVolumeApplied = false;
  let musicAvailable = Boolean(DOM.bgMusic);

  let viewW = 0;
  let viewH = 0;
  let dpr = 1;
  let minDim = 0;
  let originX = 0;
  let originY = 0;

  // Fibre-dome engine state
  let fibres = [];
  let domeWaves = [];
  let secondarySparks = [];
  let ambientMotes = [];
  let fibreEmitAccum = 0;
  let fibresEmitted = 0;
  let maxFibres = 380;

  // Balloon engine state
  let balloons = [];
  let balloonsSpawned = false;

  // Pre-baked additive radial glow sprites (warm white, blush, hot pink, fuchsia, bronze)
  const glowSprites = {
    whiteLavender: createGlowSprite(64, [255, 248, 243], [247, 197, 216], [230, 57, 155]),
    lavender: createGlowSprite(64, [255, 218, 234], [255, 79, 163], [176, 24, 106]),
    violet: createGlowSprite(64, [252, 230, 212], [201, 136, 86], [138, 46, 34]),
    roseViolet: createGlowSprite(64, [250, 216, 230], [230, 57, 155], [92, 14, 58]),
  };

  /* ------------------------------------------------------------------------
     Math Utilities
     ------------------------------------------------------------------------ */
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function easeOutCubic(t) {
    const u = clamp(t, 0, 1);
    return 1 - Math.pow(1 - u, 3);
  }

  function easeOutQuart(t) {
    const u = clamp(t, 0, 1);
    return 1 - Math.pow(1 - u, 4);
  }

  /* ------------------------------------------------------------------------
     Procedural Assets
     ------------------------------------------------------------------------ */
  function createGlowSprite(size, innerRgb, midRgb, outerRgb) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const gCtx = c.getContext("2d");
    const half = size / 2;
    const grad = gCtx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, `rgba(${innerRgb[0]}, ${innerRgb[1]}, ${innerRgb[2]}, 1)`);
    grad.addColorStop(0.24, `rgba(${midRgb[0]}, ${midRgb[1]}, ${midRgb[2]}, 0.62)`);
    grad.addColorStop(0.58, `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, 0.16)`);
    grad.addColorStop(1, `rgba(${outerRgb[0]}, ${outerRgb[1]}, ${outerRgb[2]}, 0)`);
    gCtx.fillStyle = grad;
    gCtx.fillRect(0, 0, size, size);
    return c;
  }

  function applyProceduralGrain() {
    if (!DOM.grainLayer) return;
    const size = 160;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const gCtx = c.getContext("2d");
    const img = gCtx.createImageData(size, size);
    const data = img.data;
    for (let i = 0; i < data.length; i += 4) {
      const n = (Math.random() * 255) | 0;
      data[i] = n;
      data[i + 1] = Math.min(255, n + 4);
      data[i + 2] = Math.min(255, n + 14);
      data[i + 3] = 255;
    }
    gCtx.putImageData(img, 0, 0);
    DOM.grainLayer.style.backgroundImage = `url(${c.toDataURL("image/png")})`;
  }

  /* ------------------------------------------------------------------------
     Viewport Sizing
     ------------------------------------------------------------------------ */
  function resize() {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    minDim = Math.min(viewW, viewH);

    for (const c of [
      DOM.fibreCanvas,
      DOM.balloonCanvas,
      DOM.aboutBgCanvas,
      DOM.giftBurstCanvas,
      DOM.letterCanvas,
    ]) {
      if (!c) continue;
      c.width = Math.round(viewW * dpr);
      c.height = Math.round(viewH * dpr);
      c.style.width = `${viewW}px`;
      c.style.height = `${viewH}px`;
    }

    fCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (aCtx) aCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (gCtx) gCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (lCtx) lCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    originX = viewW * 0.5;
    originY = viewH * 0.99;

    maxFibres = viewW < 520 ? 310 : 420;

    if (ambientMotes.length === 0) {
      seedAmbientMotes();
    }

    updatePhotoFitModes();

    if (prefersReducedMotion) {
      renderReducedMotionFrame();
    }
  }

  /* ------------------------------------------------------------------------
     Part 1: Radiating Purple Light-Fibre Engine + Expanding Dome Arc Wave
     ------------------------------------------------------------------------ */
  function seedAmbientMotes() {
    const count = viewW < 520 ? 38 : 56;
    ambientMotes = [];
    for (let i = 0; i < count; i++) {
      const isBokeh = i % 5 === 0;
      ambientMotes.push({
        x: Math.random(),
        y: rand(0.04, 0.94),
        r: isBokeh ? rand(4.5, 9.5) : rand(0.9, 2.4),
        vy: isBokeh ? -rand(0.005, 0.011) : -rand(0.006, 0.016),
        phase: rand(0, Math.PI * 2),
        swayFreq: rand(0.25, 0.65),
        swayAmp: rand(0.006, 0.022),
        alpha: isBokeh ? rand(0.08, 0.16) : rand(0.2, 0.44),
        sprite:
          i % 3 === 0
            ? glowSprites.whiteLavender
            : Math.random() > 0.35
            ? glowSprites.lavender
            : glowSprites.roseViolet,
      });
    }
  }

  function resetFibreSystem() {
    fibres = [];
    secondarySparks = [];
    fibreEmitAccum = 0;
    fibresEmitted = 0;

    // 3 concentric expanding fan-dome waves of delicate bright lavender points
    const isPortrait = viewH > viewW;
    const basePts = viewW < 520 ? 118 : 168;
    domeWaves = [
      {
        startTime: 0.72,
        duration: 3.15,
        fadeEnd: 5.55,
        rxMax: viewW * (isPortrait ? 0.64 : 0.54),
        ryMax: viewH * (isPortrait ? 0.66 : 0.74),
        pointCount: basePts,
        pointSize: isPortrait ? 2.1 : 2.35,
        intensity: 1.0,
        trailFactor: 1.0,
        sprite: glowSprites.whiteLavender,
        points: generateDomePoints(basePts, 0.018),
      },
      {
        startTime: 1.18,
        duration: 3.2,
        fadeEnd: 5.85,
        rxMax: viewW * (isPortrait ? 0.55 : 0.46),
        ryMax: viewH * (isPortrait ? 0.54 : 0.61),
        pointCount: Math.round(basePts * 0.82),
        pointSize: isPortrait ? 1.65 : 1.85,
        intensity: 0.76,
        trailFactor: 0.78,
        sprite: glowSprites.lavender,
        points: generateDomePoints(Math.round(basePts * 0.82), 0.025),
      },
      {
        startTime: 1.68,
        duration: 3.05,
        fadeEnd: 6.1,
        rxMax: viewW * (isPortrait ? 0.44 : 0.37),
        ryMax: viewH * (isPortrait ? 0.41 : 0.46),
        pointCount: Math.round(basePts * 0.64),
        pointSize: isPortrait ? 1.35 : 1.55,
        intensity: 0.56,
        trailFactor: 0.55,
        sprite: glowSprites.roseViolet,
        points: generateDomePoints(Math.round(basePts * 0.64), 0.03),
      },
    ];
  }

  function generateDomePoints(count, jitter) {
    const pts = [];
    for (let i = 0; i < count; i++) {
      // Spread across an elegant fan dome from -81deg to +81deg around straight up
      const frac = i / Math.max(1, count - 1);
      const u = frac * 2 - 1; // -1 .. 1
      const angle = u * 1.42 + rand(-0.012, 0.012);
      // Center of the dome arc shines brightest, edges taper gracefully
      const archWeight = Math.pow(Math.max(0, 1 - Math.abs(u) * 0.92), 0.72);
      pts.push({
        angle,
        radiusJitter: 1 + rand(-jitter, jitter),
        sizeScale: rand(0.65, 1.38) * (0.72 + 0.36 * archWeight),
        brightness: rand(0.55, 1.0) * (0.42 + 0.68 * archWeight),
        twinklePhase: rand(0, Math.PI * 2),
        twinkleSpeed: rand(2.2, 5.1),
      });
    }
    return pts;
  }

  function spawnFibre(t) {
    // Progressive build-up: first fibres rise steeply, then sweep wider outward
    const emitPhase = clamp(
      (t - TIMELINE.burstStart) / (TIMELINE.burstEmitEnd - TIMELINE.burstStart),
      0,
      1
    );

    const depth = Math.pow(Math.random(), 0.72); // 0.08..1 (slightly more mid/hero)
    const isHero = depth > 0.78 && Math.random() > 0.32;

    // Fan distribution: mix of near-vertical core fibres and graceful wide wings
    const maxSpreadAngle = lerp(0.52, 1.34, Math.pow(emitPhase, 0.65));
    const rawU = (Math.random() * 2 - 1);
    const shapedU =
      Math.sign(rawU) * Math.pow(Math.abs(rawU), lerp(1.55, 0.88, emitPhase));
    const angle = -Math.PI * 0.5 + shapedU * maxSpreadAngle;

    // Scale launch speed dynamically from true exponential drag integral
    // d_max = v0 / k, so fibres reliably sweep across the full viewport on both mobile & desktop
    const drag = rand(0.974, 0.986);
    const k = -60 * Math.log(drag);
    const targetX = viewW * rand(0.46, 0.64);
    const targetY = viewH * rand(0.76, 1.04);
    const targetDist = Math.hypot(
      Math.cos(angle) * targetX,
      Math.sin(angle) * targetY
    );
    const baseSpeed = targetDist * k * lerp(0.68, 1.18, depth) * rand(0.88, 1.14);
    const life = rand(2.35, 3.85) * lerp(0.86, 1.18, depth);

    const spawnX = originX + rand(-minDim * 0.024, minDim * 0.024);
    const spawnY = originY + rand(-5, 8);

    // Choose luminous palette tint: warm white, blush, hot pink, fuchsia, bronze/auburn
    let tailRgb;
    let tipRgb;
    let sprite;
    const tone = Math.random();
    if (isHero || tone > 0.72) {
      tailRgb = [230, 57, 155];
      tipRgb = [255, 248, 243];
      sprite = glowSprites.whiteLavender;
    } else if (tone > 0.36) {
      tailRgb = [214, 40, 136];
      tipRgb = [247, 197, 216];
      sprite = glowSprites.lavender;
    } else if (tone > 0.16) {
      tailRgb = [138, 46, 34];
      tipRgb = [232, 176, 132];
      sprite = glowSprites.violet;
    } else {
      tailRgb = [184, 34, 114];
      tipRgb = [255, 190, 218];
      sprite = glowSprites.roseViolet;
    }

    fibres.push({
      x: spawnX,
      y: spawnY,
      vx: Math.cos(angle) * baseSpeed,
      vy: Math.sin(angle) * baseSpeed,
      drag,
      gravity: rand(34, 86) * (0.62 + 0.52 * Math.abs(Math.cos(angle))),
      curl: shapedU * rand(5, 22), // subtle organic outward flare
      depth,
      isHero,
      width: isHero ? rand(1.15, 1.65) : lerp(0.45, 1.05, depth),
      maxTrail: isHero
        ? Math.round(rand(22, 32))
        : Math.round(lerp(10, 24, depth)),
      trail: [{ x: spawnX, y: spawnY }],
      age: 0,
      life,
      brightness: isHero ? rand(0.82, 1.0) : lerp(0.32, 0.85, depth),
      tailRgb,
      tipRgb,
      sprite,
      sparked: false,
    });
  }

  function spawnSecondarySparks(x, y, vx, vy, count) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2);
      const s = rand(14, 52);
      secondarySparks.push({
        x,
        y,
        vx: vx * 0.22 + Math.cos(a) * s,
        vy: vy * 0.22 + Math.sin(a) * s - rand(4, 18),
        age: 0,
        life: rand(0.85, 1.9),
        size: rand(0.9, 2.2),
        sprite: Math.random() > 0.35 ? glowSprites.lavender : glowSprites.roseViolet,
        alpha: rand(0.38, 0.82),
      });
    }
  }

  function updateAndDrawFibres(t, dt) {
    // Pitch-black background with a delicate mulberry/auburn/magenta atmospheric pulse
    fCtx.globalCompositeOperation = "source-over";
    fCtx.fillStyle = "#040103";
    fCtx.fillRect(0, 0, viewW, viewH);

    // Subtle rising mulberry & hot-pink glow behind the dome and greeting
    const riseProgress = smoothstep(TIMELINE.burstStart, TIMELINE.peakAt, t);
    const settleFactor = lerp(
      1,
      0.56,
      smoothstep(TIMELINE.peakAt + 0.6, TIMELINE.balloonsStart, t)
    );
    const postVeilCalm = lerp(
      1,
      0.72,
      smoothstep(TIMELINE.veilTextAt - 0.8, TIMELINE.sequenceReadyAt, t)
    );

    if (riseProgress > 0.005) {
      // Bottom-center origin luminous core
      const coreAlpha =
        riseProgress *
        (1 - smoothstep(TIMELINE.burstEmitEnd + 0.2, TIMELINE.eyebrowReveal + 1.2, t) * 0.72);
      const origR = minDim * lerp(0.18, 0.62, riseProgress);
      const origGrad = fCtx.createRadialGradient(
        originX,
        originY,
        0,
        originX,
        originY,
        origR
      );
      origGrad.addColorStop(0, `rgba(247, 197, 216, ${0.28 * coreAlpha})`);
      origGrad.addColorStop(0.28, `rgba(214, 40, 136, ${0.16 * coreAlpha})`);
      origGrad.addColorStop(0.62, `rgba(138, 46, 34, ${0.08 * coreAlpha})`);
      origGrad.addColorStop(1, "rgba(22, 9, 11, 0)");
      fCtx.fillStyle = origGrad;
      fCtx.fillRect(0, 0, viewW, viewH);

      // Soft central luminous atmosphere cradling "Happy Birthday / Anita"
      const auraStrength = riseProgress * settleFactor * postVeilCalm;
      const auraGrad = fCtx.createRadialGradient(
        viewW * 0.5,
        viewH * 0.48,
        0,
        viewW * 0.5,
        viewH * 0.5,
        Math.max(viewW, viewH) * 0.56
      );
      auraGrad.addColorStop(0, `rgba(196, 48, 128, ${0.2 * auraStrength})`);
      auraGrad.addColorStop(0.42, `rgba(96, 20, 56, ${0.14 * auraStrength})`);
      auraGrad.addColorStop(0.78, `rgba(34, 10, 14, ${0.06 * auraStrength})`);
      auraGrad.addColorStop(1, "rgba(4, 1, 3, 0)");
      fCtx.fillStyle = auraGrad;
      fCtx.fillRect(0, 0, viewW, viewH);
    }

    // Gradual particle emission curving smoothly to a peak
    if (t >= TIMELINE.burstStart && t <= TIMELINE.burstEmitEnd && fibresEmitted < maxFibres) {
      const u = (t - TIMELINE.burstStart) / (TIMELINE.burstEmitEnd - TIMELINE.burstStart);
      // Graceful wave envelope: gentle start, lush crescendo, soft tail
      const envelope = Math.sin(u * Math.PI);
      const emitRate = maxFibres * (0.24 + 0.72 * envelope);
      fibreEmitAccum += emitRate * dt;
      while (fibreEmitAccum >= 1 && fibresEmitted < maxFibres) {
        spawnFibre(t);
        fibresEmitted++;
        fibreEmitAccum -= 1;
      }
    }

    fCtx.save();
    fCtx.globalCompositeOperation = "lighter";

    // 1. Expanding curved dome / fan-shaped wave arcs
    for (let w = 0; w < domeWaves.length; w++) {
      const wave = domeWaves[w];
      if (t < wave.startTime || t > wave.fadeEnd) continue;

      const u = clamp((t - wave.startTime) / wave.duration, 0, 1);
      const eased = easeOutQuart(u);
      const fadeIn = smoothstep(0, 0.14, u);
      const fadeOut = 1 - smoothstep(wave.startTime + wave.duration * 0.68, wave.fadeEnd, t);
      const alphaEnv = fadeIn * fadeOut * wave.intensity;
      if (alphaEnv <= 0.008) continue;

      const rx = wave.rxMax * eased;
      const ry = wave.ryMax * eased;

      // Subtle translucent dome ribbon glow & delicate hairline thread connecting the wave
      if (w === 0 && alphaEnv > 0.05) {
        fCtx.save();
        fCtx.translate(originX, originY + 8);
        fCtx.scale(rx / Math.max(1, ry), 1);
        const arcGrad = fCtx.createRadialGradient(
          0,
          0,
          Math.max(1, ry * 0.84),
          0,
          0,
          Math.max(2, ry * 1.07)
        );
        arcGrad.addColorStop(0, "rgba(214, 40, 136, 0)");
        arcGrad.addColorStop(0.55, `rgba(255, 79, 163, ${0.11 * alphaEnv})`);
        arcGrad.addColorStop(0.8, `rgba(247, 197, 216, ${0.07 * alphaEnv})`);
        arcGrad.addColorStop(1, "rgba(138, 46, 34, 0)");
        fCtx.fillStyle = arcGrad;
        fCtx.beginPath();
        fCtx.arc(0, 0, ry * 1.07, Math.PI, Math.PI * 2);
        fCtx.fill();

        fCtx.strokeStyle = `rgba(247, 197, 216, ${0.12 * alphaEnv})`;
        fCtx.lineWidth = Math.max(0.6, ry / Math.max(1, rx) * 0.85);
        fCtx.beginPath();
        fCtx.arc(0, 0, ry, Math.PI * 1.05, Math.PI * 1.95);
        fCtx.stroke();
        fCtx.restore();
      }

      // Crisp shimmering bright points + tiny radial micro-trails along the dome curve
      const tailLen = lerp(18, 5, u) * wave.trailFactor;
      fCtx.lineCap = "round";

      for (let i = 0; i < wave.points.length; i++) {
        const pt = wave.points[i];
        const prx = rx * pt.radiusJitter;
        const pry = ry * pt.radiusJitter;
        const sinA = Math.sin(pt.angle);
        const cosA = Math.cos(pt.angle);
        const px = originX + sinA * prx;
        const py = originY + 6 - cosA * pry;

        if (px < -12 || px > viewW + 12 || py < -12 || py > viewH + 12) continue;

        const twinkle =
          0.74 + 0.26 * Math.sin(t * pt.twinkleSpeed + pt.twinklePhase);
        const a = alphaEnv * pt.brightness * twinkle;
        if (a < 0.025) continue;

        // Delicate radial micro-trail pointing back toward the origin
        if (tailLen > 1.5) {
          const tx = px - sinA * tailLen * pt.sizeScale;
          const ty = py + cosA * tailLen * pt.sizeScale;
          fCtx.strokeStyle = `rgba(247, 197, 216, ${a * 0.42})`;
          fCtx.lineWidth = Math.max(0.55, pt.sizeScale * 0.65);
          fCtx.beginPath();
          fCtx.moveTo(tx, ty);
          fCtx.lineTo(px, py);
          fCtx.stroke();
        }

        // Luminous point head
        const sprSize = wave.pointSize * pt.sizeScale * 5.2;
        fCtx.globalAlpha = clamp(a * 0.95, 0, 1);
        fCtx.drawImage(
          wave.sprite,
          px - sprSize * 0.5,
          py - sprSize * 0.5,
          sprSize,
          sprSize
        );
      }
      fCtx.globalAlpha = 1;
    }

    // 2. Radiating light-fibre streamers with multi-segment tapered trails
    const frameDragScale = dt * 60;
    fCtx.lineCap = "round";
    fCtx.lineJoin = "round";

    for (let i = fibres.length - 1; i >= 0; i--) {
      const f = fibres[i];
      f.age += dt;
      if (f.age >= f.life) {
        fibres.splice(i, 1);
        continue;
      }

      const lifeU = f.age / f.life;
      const damp = Math.pow(f.drag, frameDragScale);
      f.vx = f.vx * damp + f.curl * dt;
      f.vy = f.vy * damp + f.gravity * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;

      f.trail.push({ x: f.x, y: f.y });
      if (f.trail.length > f.maxTrail) {
        f.trail.shift();
      }

      // Delicate secondary micro-sparks near the apex of hero fibres
      if (f.isHero && !f.sparked && lifeU > 0.46 && lifeU < 0.72) {
        f.sparked = true;
        spawnSecondarySparks(f.x, f.y, f.vx, f.vy, 2);
      }

      const fadeIn = smoothstep(0, 0.08, lifeU);
      const fadeOut = 1 - smoothstep(0.45, 1.0, lifeU);
      const alpha = fadeIn * fadeOut * f.brightness;
      if (alpha < 0.015 || f.trail.length < 2) continue;

      const len = f.trail.length;
      const bands = f.isHero ? 5 : 4;
      const [tr, tg, tb] = f.tailRgb;
      const [hr, hg, hb] = f.tipRgb;

      // Render smooth tapered luminous tail in progressive alpha/width bands
      for (let b = 0; b < bands; b++) {
        const s0 = Math.floor((b / bands) * (len - 1));
        const s1 = Math.floor(((b + 1) / bands) * (len - 1));
        if (s1 <= s0) continue;

        const progress = (b + 0.5) / bands; // 0 tail -> 1 head
        const segAlpha = alpha * Math.pow(progress, 1.85) * (f.isHero ? 0.92 : 0.78);
        const r = Math.round(lerp(tr, hr, progress * progress));
        const g = Math.round(lerp(tg, hg, progress * progress));
        const bl = Math.round(lerp(tb, hb, progress * progress));

        fCtx.strokeStyle = `rgba(${r}, ${g}, ${bl}, ${clamp(segAlpha, 0, 1)})`;
        fCtx.lineWidth = f.width * lerp(0.28, 1.15, progress);

        fCtx.beginPath();
        fCtx.moveTo(f.trail[s0].x, f.trail[s0].y);
        for (let k = s0 + 1; k <= s1; k++) {
          fCtx.lineTo(f.trail[k].x, f.trail[k].y);
        }
        fCtx.stroke();
      }

      // Soft bright point at the tip of the fibre
      const headSize = (f.isHero ? 10.5 : lerp(4.2, 8.0, f.depth)) * lerp(1.0, 0.55, lifeU);
      fCtx.globalAlpha = clamp(alpha * (f.isHero ? 0.95 : 0.72), 0, 1);
      fCtx.drawImage(
        f.sprite,
        f.x - headSize * 0.5,
        f.y - headSize * 0.5,
        headSize,
        headSize
      );
    }

    // 3. Delicate secondary sparks near fibre apex
    for (let i = secondarySparks.length - 1; i >= 0; i--) {
      const s = secondarySparks[i];
      s.age += dt;
      if (s.age >= s.life) {
        secondarySparks.splice(i, 1);
        continue;
      }
      const u = s.age / s.life;
      s.vx *= Math.pow(0.96, frameDragScale);
      s.vy = s.vy * Math.pow(0.96, frameDragScale) + 12 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;

      const a = smoothstep(0, 0.12, u) * (1 - easeOutCubic(u)) * s.alpha;
      const sz = s.size * 4.5 * (1 - u * 0.35);
      fCtx.globalAlpha = a;
      fCtx.drawImage(s.sprite, s.x - sz * 0.5, s.y - sz * 0.5, sz, sz);
    }

    // 4. Soft lingering ambient dust motes & bokeh glowing in the background
    const moteEnv =
      smoothstep(TIMELINE.burstStart + 0.3, TIMELINE.eyebrowReveal + 0.5, t) *
      lerp(1, 0.72, smoothstep(TIMELINE.veilTextAt, TIMELINE.balloonsMaxClearAt, t));
    if (moteEnv > 0.01) {
      for (let i = 0; i < ambientMotes.length; i++) {
        const m = ambientMotes[i];
        m.y += m.vy * dt;
        if (m.y < -0.05) m.y = 1.05;
        const px =
          (m.x + Math.sin(t * m.swayFreq + m.phase) * m.swayAmp) * viewW;
        const py = m.y * viewH;
        const twinkle = 0.68 + 0.32 * Math.sin(t * 1.15 + m.phase * 2.1);
        const sz = m.r * 5.6;
        fCtx.globalAlpha = m.alpha * moteEnv * twinkle;
        fCtx.drawImage(m.sprite, px - sz * 0.5, py - sz * 0.5, sz, sz);
      }
    }

    fCtx.globalAlpha = 1;
    fCtx.restore();
  }

  /* ------------------------------------------------------------------------
     Part 2: Realistic Satin / Pearlescent Balloon Wave (#balloon-canvas)
     ------------------------------------------------------------------------ */
  function createBalloonWave() {
    balloons = [];
    const isNarrow = viewW < 520;
    const total = isNarrow ? 68 : 104;
    const waveStart = TIMELINE.balloonsStart;

    for (let i = 0; i < total; i++) {
      // Abundant staggered waves popping up from below to cover the entire screen
      // while "Happy Birthday / Anita" is displayed, then clearing upward for Photo 1
      let delay;
      let depth;
      let xNorm;

      const frac = i / total;
      if (frac < 0.16) {
        // Early framing burst popping up across left, center-low, and right
        delay = rand(0, 0.55);
        depth = rand(0.22, 0.72);
        const slot = (i % 8) / 7;
        xNorm = clamp(lerp(0.04, 0.96, slot) + rand(-0.06, 0.06), -0.04, 1.04);
      } else if (frac < 0.72) {
        // Dense screen-covering curtain surging across the whole viewport
        delay = rand(0.35, 1.95);
        depth = rand(0.14, 1.0);
        const slot = ((i - Math.floor(total * 0.16)) % 12) / 11;
        xNorm = clamp(lerp(-0.04, 1.04, slot) + rand(-0.07, 0.07), -0.06, 1.06);
      } else {
        // Final lush wave gliding upward off the top to uncover Photo 1 cleanly
        delay = rand(1.45, 2.55);
        depth = rand(0.24, 0.96);
        const slot = (i % 10) / 9;
        xNorm = clamp(lerp(0.02, 0.98, slot) + rand(-0.08, 0.08), -0.03, 1.03);
      }

      const isLingering = false; // Depart smoothly upward so Photo 1 emerges naturally behind them
      const baseRadius = isNarrow
        ? lerp(28, 86, Math.pow(depth, 0.86))
        : lerp(38, 122, Math.pow(depth, 0.86));
      const r = baseRadius * rand(0.84, 1.16);

      const palette = BALLOON_PALETTES[i % BALLOON_PALETTES.length];
      // Lively buoyant rise so all waves sweep cleanly off the top
      const speed = lerp(220, 385, depth) * rand(0.92, 1.16);

      balloons.push({
        startAt: waveStart + delay,
        xBase: xNorm * viewW,
        x: xNorm * viewW,
        y: viewH + r * rand(1.2, 1.85),
        r,
        depth,
        palette,
        speed,
        swayAmp: rand(12, 34) * lerp(0.65, 1.25, depth),
        swayFreq: rand(0.45, 0.95),
        phase: rand(0, Math.PI * 2),
        stringLen: r * rand(1.7, 2.45),
        isLingering,
        hoverY: viewH * rand(0.1, 0.78),
        hoverBobAmp: rand(8, 18),
        prevX: xNorm * viewW,
        tilt: 0,
        swayLag: 0,
      });
    }

    // Painter's algorithm: far balloons drawn first, crisp hero balloons pass in front
    balloons.sort((a, b) => a.depth - b.depth);
    balloonsSpawned = true;
  }

  function traceBalloonTeardrop(ctx, r) {
    const w = r * 0.94;
    const hTop = r * 1.06;
    const hBot = r * 1.22;

    ctx.beginPath();
    ctx.moveTo(0, -hTop);
    // Right rounded dome -> graceful taper to base neck
    ctx.bezierCurveTo(
      w * 0.72, -hTop,
      w * 1.08, -hTop * 0.24,
      w * 0.92, hBot * 0.26
    );
    ctx.bezierCurveTo(
      w * 0.78, hBot * 0.7,
      w * 0.24, hBot * 0.93,
      w * 0.08, hBot
    );
    // Subtle neck bottom width
    ctx.lineTo(-w * 0.08, hBot);
    // Left taper -> rounded dome
    ctx.bezierCurveTo(
      -w * 0.24, hBot * 0.93,
      -w * 0.78, hBot * 0.7,
      -w * 0.92, hBot * 0.26
    );
    ctx.bezierCurveTo(
      -w * 1.08, -hTop * 0.24,
      -w * 0.72, -hTop,
      0, -hTop
    );
    ctx.closePath();
  }

  function drawRealisticBalloon(ctx, b, t, popScale = 1) {
    const { r, palette, depth } = b;
    const hBot = r * 1.22;

    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.tilt);
    if (popScale !== 1) {
      ctx.scale(popScale, popScale);
    }

    // 1. Delicate curved string with dynamic sway lag (drawn behind knot)
    ctx.save();
    const sLen = b.stringLen;
    const lag = b.swayLag;
    const sWave = Math.sin(t * 1.35 + b.phase) * r * 0.14;
    ctx.beginPath();
    ctx.moveTo(0, hBot + r * 0.06);
    ctx.bezierCurveTo(
      lag * 0.35 + sWave * 0.4, hBot + sLen * 0.36,
      lag * 0.85 - sWave * 0.65, hBot + sLen * 0.72,
      lag * 1.15 + sWave * 0.85, hBot + sLen
    );
    const strGrad = ctx.createLinearGradient(0, hBot, 0, hBot + sLen);
    strGrad.addColorStop(0, palette.string);
    strGrad.addColorStop(0.65, palette.string.replace(/[\d.]+\)$/, "0.18)"));
    strGrad.addColorStop(1, "rgba(220, 200, 245, 0)");
    ctx.strokeStyle = strGrad;
    ctx.lineWidth = lerp(0.65, 1.25, depth);
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();

    // 2. Knotted latex neck
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-r * 0.075, hBot - r * 0.02);
    ctx.lineTo(r * 0.075, hBot - r * 0.02);
    ctx.lineTo(r * 0.11, hBot + r * 0.085);
    ctx.quadraticCurveTo(0, hBot + r * 0.115, -r * 0.11, hBot + r * 0.085);
    ctx.closePath();
    ctx.fillStyle = palette.shade;
    ctx.fill();
    ctx.restore();

    // 3. Soft subtle depth opacity for very far background balloons
    ctx.globalAlpha = lerp(0.76, 0.96, depth);

    // 4. Main teardrop volume shading (studio key light from upper-left)
    traceBalloonTeardrop(ctx, r);
    const bodyGrad = ctx.createRadialGradient(
      -r * 0.32, -r * 0.42, r * 0.06,
      r * 0.08, r * 0.06, r * 1.48
    );
    bodyGrad.addColorStop(0, palette.highlight);
    bodyGrad.addColorStop(0.24, palette.mid);
    bodyGrad.addColorStop(0.66, palette.shade);
    bodyGrad.addColorStop(1, palette.deep);
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Clip all interior light layers strictly inside the balloon silhouette
    ctx.save();
    traceBalloonTeardrop(ctx, r);
    ctx.clip();

    // 5. Subsurface translucent glow near lower-center latex
    const subGrad = ctx.createRadialGradient(
      -r * 0.08, r * 0.62, r * 0.04,
      -r * 0.04, r * 0.48, r * 0.88
    );
    subGrad.addColorStop(0, hexToRgba(palette.sub, 0.38));
    subGrad.addColorStop(0.55, hexToRgba(palette.sub, 0.12));
    subGrad.addColorStop(1, hexToRgba(palette.sub, 0));
    ctx.fillStyle = subGrad;
    ctx.fillRect(-r * 1.2, -r * 1.3, r * 2.4, r * 2.7);

    // 6. Soft Fresnel bounce rim along right/bottom edge for rich 3D separation
    const rimGrad = ctx.createRadialGradient(
      r * 0.12, -r * 0.04, r * 0.56,
      r * 0.28, r * 0.1, r * 1.12
    );
    rimGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
    rimGrad.addColorStop(0.76, hexToRgba(palette.rim, 0.04));
    rimGrad.addColorStop(0.95, hexToRgba(palette.rim, 0.34));
    rimGrad.addColorStop(1, hexToRgba(palette.rim, 0.06));
    ctx.fillStyle = rimGrad;
    ctx.fillRect(-r * 1.2, -r * 1.3, r * 2.4, r * 2.7);

    // 7. Curved satin specular highlight (upper-left window sheen)
    ctx.save();
    ctx.translate(-r * 0.35, -r * 0.4);
    ctx.rotate(-0.62);
    ctx.scale(0.56, 1.0);
    const specGrad = ctx.createRadialGradient(0, 0, r * 0.04, 0, 0, r * 0.48);
    specGrad.addColorStop(0, "rgba(255, 255, 255, 0.62)");
    specGrad.addColorStop(0.45, "rgba(255, 250, 255, 0.24)");
    specGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = specGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 8. Secondary crisp delicate specular glint
    ctx.save();
    ctx.translate(-r * 0.52, -r * 0.08);
    ctx.rotate(-0.28);
    ctx.scale(0.55, 1.15);
    const glintGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.12);
    glintGrad.addColorStop(0, "rgba(255, 255, 255, 0.55)");
    glintGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = glintGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 9. Very subtle dark espresso/mulberry vignette for far-depth balloons
    if (depth < 0.55) {
      const dimAlpha = lerp(0.28, 0, depth / 0.55);
      ctx.fillStyle = `rgba(22, 6, 14, ${dimAlpha})`;
      ctx.fillRect(-r * 1.2, -r * 1.3, r * 2.4, r * 2.7);
    }

    ctx.restore(); // end clip
    ctx.restore();
  }

  function hexToRgba(hex, alpha) {
    const clean = hex.replace("#", "");
    const n = parseInt(clean, 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function updateAndDrawBalloons(t, dt) {
    bCtx.clearRect(0, 0, viewW, viewH);
    if (!balloonsSpawned && t >= TIMELINE.balloonsStart - 0.1) {
      createBalloonWave();
    }
    if (!balloonsSpawned) return;

    for (let i = 0; i < balloons.length; i++) {
      const b = balloons[i];
      if (t < b.startAt) continue;

      const localT = t - b.startAt;
      b.prevX = b.x;

      if (b.isLingering) {
        // Rise gracefully into position and smoothly blend into gentle hovering (no snap)
        const bobTarget = b.hoverY + Math.sin(t * 0.68 + b.phase) * b.hoverBobAmp;
        if (!b.settled) {
          const distToRest = b.y - b.hoverY;
          const approach = clamp(distToRest / (viewH * 0.34), 0.14, 1);
          b.y -= b.speed * approach * dt;
          if (b.y <= b.hoverY) {
            b.settled = true;
            b.hoverOffset = b.y - bobTarget;
          }
        } else {
          b.hoverOffset = lerp(b.hoverOffset || 0, 0, Math.min(1, dt * 1.8));
          b.y = bobTarget + b.hoverOffset;
        }
      } else {
        // Energetic pop-from-bottom launch easing into buoyant upward rise
        const popU = clamp(localT / 0.48, 0, 1);
        const launchBoost = lerp(1.62, 1.0, easeOutCubic(popU));
        const surge = 0.85 + 0.22 * smoothstep(0, 1.2, localT);
        b.y -= b.speed * launchBoost * surge * dt;
      }

      const swayOffset =
        Math.sin(t * b.swayFreq + b.phase) * b.swayAmp +
        Math.cos(t * b.swayFreq * 0.55 + b.phase * 1.4) * (b.swayAmp * 0.32);
      b.x = b.xBase + swayOffset;

      const vx = dt > 0.0001 ? (b.x - b.prevX) / dt : 0;
      const targetTilt = clamp(vx / 340, -0.14, 0.14);
      b.tilt = lerp(b.tilt, targetTilt, Math.min(1, dt * 4.5));
      b.swayLag = lerp(b.swayLag, -vx * 0.16, Math.min(1, dt * 3.8));

      // Skip offscreen balloons
      if (b.y + b.r * 1.4 + b.stringLen < -20 || b.y - b.r * 1.3 > viewH + 40) {
        continue;
      }

      const popScale = b.isLingering
        ? 1
        : lerp(0.62, 1.0, easeOutCubic(clamp(localT / 0.42, 0, 1)));
      drawRealisticBalloon(bCtx, b, t, popScale);
    }
  }

  /* ------------------------------------------------------------------------
     Page 2: Full-Screen Personal Photo Experience
     ------------------------------------------------------------------------ */
  function buildGallery() {
    if (!DOM.galleryTrack) return;
    DOM.galleryTrack.innerHTML = "";
    photoSlides = [];
    photoRatios = new Array(GALLERY_PHOTOS.length).fill(0.75);

    GALLERY_PHOTOS.forEach((photo, idx) => {
      const slide = document.createElement("div");
      slide.className = "photo-slide";
      slide.dataset.index = String(idx);
      slide.dataset.drift = photo.drift || "normal";
      slide.style.setProperty("--focal-point", photo.focalPoint || "50% 50%");

      // Softly blurred, darkened copy of the same image for wide-screen framing
      const backdrop = document.createElement("img");
      backdrop.className = "photo-backdrop";
      backdrop.src = photo.src;
      backdrop.alt = "";
      backdrop.setAttribute("aria-hidden", "true");
      backdrop.decoding = "async";

      const frame = document.createElement("div");
      frame.className = "photo-frame";

      const img = document.createElement("img");
      img.className = "photo-img";
      img.src = photo.src;
      img.alt = photo.alt || "";
      img.decoding = idx === 0 ? "sync" : "async";
      if (idx === 0) {
        img.fetchPriority = "high";
      }

      img.addEventListener("load", () => {
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
          photoRatios[idx] = img.naturalWidth / img.naturalHeight;
          applySlideFitMode(slide, photoRatios[idx]);
        }
      });

      const vignette = document.createElement("div");
      vignette.className = "photo-vignette";
      vignette.setAttribute("aria-hidden", "true");

      frame.appendChild(img);
      slide.appendChild(backdrop);
      slide.appendChild(frame);
      slide.appendChild(vignette);
      DOM.galleryTrack.appendChild(slide);
      photoSlides.push(slide);
    });

    updatePhotoFitModes();
  }

  function applySlideFitMode(slide, imgRatio) {
    if (!slide || !viewW || !viewH || !imgRatio) return;
    const vpRatio = viewW / viewH;
    const mismatch = Math.max(vpRatio / imgRatio, imgRatio / vpRatio);
    const limit =
      vpRatio <= 1.05 ? MAX_PORTRAIT_COVER_RATIO : MAX_LANDSCAPE_COVER_RATIO;
    slide.classList.toggle("is-ambient", mismatch > limit);
  }

  function updatePhotoFitModes() {
    photoSlides.forEach((slide, idx) => {
      applySlideFitMode(slide, photoRatios[idx] || 0.75);
    });
  }

  function clearSlideInlineStyles(slide) {
    if (!slide) return;
    slide.style.transition = "";
    slide.style.transform = "";
    slide.style.opacity = "";
    slide.style.filter = "";
  }

  function resetGalleryToPhoto(index, { balloonReveal = false } = {}) {
    clearGalleryTimers();
    isPhotoTransitioning = false;
    isExitingToGift = false;
    DOM.scenes.gallery.classList.remove("is-exiting-to-gift", "is-dragging");

    activePhotoIndex = clamp(index, 0, photoSlides.length - 1);

    photoSlides.forEach((slide, i) => {
      clearSlideInlineStyles(slide);
      slide.classList.remove(
        "is-current",
        "is-entering",
        "is-leaving",
        "is-visible",
        "is-balloon-reveal"
      );
      if (i === activePhotoIndex) {
        slide.classList.add("is-current");
        if (balloonReveal && !prefersReducedMotion) {
          // Force reflow so emerging animation runs cleanly
          void slide.offsetWidth;
          slide.classList.add("is-balloon-reveal");
        }
      }
    });
  }

  function clearGalleryTimers() {
    window.clearTimeout(autoAdvanceTimer);
    window.clearTimeout(resumeAutoTimer);
    window.clearTimeout(photoTransitionTimer);
    window.clearTimeout(giftTransitionTimer);
    autoAdvanceTimer = 0;
    resumeAutoTimer = 0;
    photoTransitionTimer = 0;
    giftTransitionTimer = 0;
  }

  function pauseAutoAdvance({ scheduleResume = true } = {}) {
    window.clearTimeout(autoAdvanceTimer);
    window.clearTimeout(resumeAutoTimer);
    autoAdvanceTimer = 0;
    resumeAutoTimer = 0;

    if (
      scheduleResume &&
      !prefersReducedMotion &&
      currentScene === "gallery" &&
      !isExitingToGift &&
      activePhotoIndex < photoSlides.length - 1
    ) {
      resumeAutoTimer = window.setTimeout(() => {
        scheduleAutoAdvance();
      }, GALLERY_RESUME_AFTER_INTERACTION_MS);
    }
  }

  function scheduleAutoAdvance() {
    window.clearTimeout(autoAdvanceTimer);
    autoAdvanceTimer = 0;
    if (prefersReducedMotion || currentScene !== "gallery" || isExitingToGift) {
      return;
    }

    autoAdvanceTimer = window.setTimeout(() => {
      if (
        currentScene === "gallery" &&
        !isExitingToGift &&
        !isPhotoTransitioning
      ) {
        if (activePhotoIndex < photoSlides.length - 1) {
          transitionToPhoto(activePhotoIndex + 1, { direction: 1, fromAuto: true });
        } else {
          // Automatically transition smoothly from the final photo into Heart
          transitionGalleryToGift();
        }
      }
    }, GALLERY_AUTO_ADVANCE_MS);
  }

  function transitionToPhoto(nextIndex, { direction = 1, fromAuto = false } = {}) {
    if (
      isPhotoTransitioning ||
      isExitingToGift ||
      nextIndex < 0 ||
      nextIndex >= photoSlides.length ||
      nextIndex === activePhotoIndex
    ) {
      return;
    }

    window.clearTimeout(autoAdvanceTimer);
    window.clearTimeout(resumeAutoTimer);
    autoAdvanceTimer = 0;
    resumeAutoTimer = 0;

    const currentSlide = photoSlides[activePhotoIndex];
    const nextSlide = photoSlides[nextIndex];
    const transitionType =
      GALLERY_PHOTOS[nextIndex].transition === "soft-reveal" && direction > 0
        ? "soft-reveal"
        : GALLERY_PHOTOS[activePhotoIndex].transition === "soft-reveal" && direction < 0
        ? "soft-reveal"
        : "slide";

    isPhotoTransitioning = true;

    photoSlides.forEach((s) => {
      if (s !== currentSlide && s !== nextSlide) {
        clearSlideInlineStyles(s);
        s.classList.remove("is-current", "is-entering", "is-leaving", "is-visible", "is-balloon-reveal");
      }
    });

    currentSlide.classList.remove("is-current", "is-balloon-reveal");
    currentSlide.classList.add("is-leaving");
    nextSlide.classList.remove("is-leaving", "is-balloon-reveal");
    nextSlide.classList.add("is-entering");

    if (prefersReducedMotion) {
      nextSlide.style.transition = "opacity 0.55s ease";
      currentSlide.style.transition = "opacity 0.55s ease";
      nextSlide.style.opacity = "0";
      void nextSlide.offsetWidth;
      nextSlide.style.opacity = "1";
      currentSlide.style.opacity = "0";
    } else if (transitionType === "soft-reveal") {
      // Third photograph: soft atmospheric blur-and-scale reveal
      nextSlide.style.transition = "none";
      nextSlide.style.opacity = "0";
      nextSlide.style.transform = "scale(1.075)";
      nextSlide.style.filter = "blur(14px) brightness(1.04)";

      currentSlide.style.transition = "none";
      currentSlide.style.opacity = "1";
      currentSlide.style.transform = "scale(1)";
      currentSlide.style.filter = "brightness(1) blur(0px)";

      void nextSlide.offsetWidth;

      const easeOut = "cubic-bezier(0.22, 1, 0.36, 1)";
      nextSlide.style.transition = `opacity 1.1s ${easeOut}, transform 1.25s ${easeOut}, filter 1.15s ${easeOut}`;
      nextSlide.style.opacity = "1";
      nextSlide.style.transform = "scale(1)";
      nextSlide.style.filter = "blur(0px) brightness(1)";

      currentSlide.style.transition = `opacity 1.05s ${easeOut}, transform 1.2s ${easeOut}, filter 1.05s ${easeOut}`;
      currentSlide.style.opacity = "0";
      currentSlide.style.transform = "scale(0.955)";
      currentSlide.style.filter = "brightness(0.58) blur(6px)";
    } else {
      // Layered depth slide: incoming glides smoothly over receding outgoing photo
      const startX = direction > 0 ? "100%" : "-100%";
      const outX = direction > 0 ? "-24%" : "24%";

      nextSlide.style.transition = "none";
      nextSlide.style.opacity = "1";
      nextSlide.style.transform = `translate3d(${startX}, 0, 0) scale(1.02)`;
      nextSlide.style.filter = "brightness(1) blur(0px)";

      // Preserve any inline drag offset if already moved slightly
      const existingTransform = currentSlide.style.transform || "translate3d(0, 0, 0) scale(1)";
      currentSlide.style.transform = existingTransform;
      currentSlide.style.transition = "none";

      void nextSlide.offsetWidth;

      const depthEase = "cubic-bezier(0.24, 0.92, 0.3, 1)";
      nextSlide.style.transition = `transform 1.02s ${depthEase}, opacity 0.95s ${depthEase}`;
      nextSlide.style.transform = "translate3d(0, 0, 0) scale(1)";

      currentSlide.style.transition = `transform 1.05s ${depthEase}, filter 0.95s ${depthEase}, opacity 0.95s ${depthEase}`;
      currentSlide.style.transform = `translate3d(${outX}, 0, 0) scale(0.945)`;
      currentSlide.style.filter = "brightness(0.55) blur(1.5px)";
      currentSlide.style.opacity = "0.25";
    }

    activePhotoIndex = nextIndex;

    photoTransitionTimer = window.setTimeout(() => {
      clearSlideInlineStyles(currentSlide);
      clearSlideInlineStyles(nextSlide);
      currentSlide.classList.remove("is-leaving", "is-visible");
      nextSlide.classList.remove("is-entering");
      nextSlide.classList.add("is-current");
      isPhotoTransitioning = false;

      // Always keep the smooth 5.8s cadence after either auto or tapped transition
      scheduleAutoAdvance();
    }, prefersReducedMotion ? 580 : PHOTO_TRANSITION_MS);
  }

  function transitionGalleryToGift() {
    if (isExitingToGift || currentScene !== "gallery") return;
    isExitingToGift = true;
    clearGalleryTimers();

    // Slowly darken final photograph, fade edges to deep purple, emerge into Heart
    DOM.scenes.gallery.classList.add("is-exiting-to-gift");
    syncMusicToScene(SCENE_VOLUMES.about, 1800);

    giftTransitionTimer = window.setTimeout(() => {
      DOM.scenes.gallery.classList.remove("is-active");
      DOM.scenes.gallery.setAttribute("aria-hidden", "true");
      currentScene = "about";
      DOM.scenes.about.classList.add("is-active");
      DOM.scenes.about.setAttribute("aria-hidden", "false");
      showAboutCard(0, { direction: 1, initial: true });
      startAboutParticles();
    }, prefersReducedMotion ? 320 : 1250);
  }

  /* ------------------------------------------------------------------------
     Background Music Controller (synced smoothly across all scenes)
     ------------------------------------------------------------------------ */
  function updateSoundToggleUI() {
    if (!DOM.soundToggle) return;
    DOM.soundToggle.classList.toggle("is-playing", isMusicPlaying);
    DOM.soundToggle.setAttribute("aria-pressed", String(isMusicPlaying));
    DOM.soundToggle.setAttribute(
      "aria-label",
      isMusicPlaying ? "Mute music" : "Play music"
    );
  }

  function getTargetVolumeForCurrentState() {
    if (currentScene === "opening") {
      return openingPeakVolumeApplied
        ? SCENE_VOLUMES.openingPeak
        : SCENE_VOLUMES.openingStart;
    }
    if (currentScene === "gallery") return SCENE_VOLUMES.gallery;
    if (currentScene === "about") return SCENE_VOLUMES.about;
    if (currentScene === "gift") {
      if (isAkokoPlaying) return SCENE_VOLUMES.akoko;
      if (isGiftMessageOpen || isGiftAnimating) return SCENE_VOLUMES.giftBurst;
      return SCENE_VOLUMES.gift;
    }
    if (currentScene === "letter") return SCENE_VOLUMES.letter;
    return SCENE_VOLUMES.gallery;
  }

  function rampMusicVolume(target, durationMs = 1100, onComplete = null) {
    if (!DOM.bgMusic || !musicAvailable) {
      if (onComplete) onComplete();
      return;
    }
    if (volumeFadeRafId) {
      window.cancelAnimationFrame(volumeFadeRafId);
      volumeFadeRafId = 0;
    }
    volumeStart = clamp(DOM.bgMusic.volume, 0, 1);
    volumeTarget = clamp(target, 0, 1);
    volumeFadeStartTs = performance.now();
    volumeFadeDuration = Math.max(80, durationMs);

    const step = (now) => {
      const u = clamp((now - volumeFadeStartTs) / volumeFadeDuration, 0, 1);
      // Smooth sine ease-in-out
      const e = 0.5 - 0.5 * Math.cos(u * Math.PI);
      try {
        DOM.bgMusic.volume = clamp(lerp(volumeStart, volumeTarget, e), 0, 1);
      } catch (_err) {
        // Ignore read-only volume environments (e.g. iOS Safari hardware volume lock)
      }
      if (u < 1) {
        volumeFadeRafId = window.requestAnimationFrame(step);
      } else {
        volumeFadeRafId = 0;
        if (onComplete) onComplete();
      }
    };
    volumeFadeRafId = window.requestAnimationFrame(step);
  }

  function syncMusicToScene(overrideVolume = null, durationMs = 1200) {
    if (!DOM.bgMusic || !musicAvailable || !isMusicPlaying || userMutedMusic) {
      return;
    }
    const target =
      overrideVolume !== null ? overrideVolume : getTargetVolumeForCurrentState();
    rampMusicVolume(target, durationMs);
  }

  function startMusic({ fromUserGesture = false, fadeMs = 1600 } = {}) {
    if (!DOM.bgMusic || !musicAvailable) return;
    if (userMutedMusic && !fromUserGesture) return;

    if (fromUserGesture) {
      userMutedMusic = false;
    }

    const desiredVol = getTargetVolumeForCurrentState();
    if (!isMusicPlaying) {
      try {
        DOM.bgMusic.volume = 0;
      } catch (_err) {
        // iOS Safari ignores programmatic volume changes
      }
    }

    const playPromise = DOM.bgMusic.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .then(() => {
          isMusicPlaying = true;
          updateSoundToggleUI();
          rampMusicVolume(desiredVol, fadeMs);
          unbindMusicUnlock();
        })
        .catch(() => {
          // Autoplay blocked until next user interaction — stay silent & ready
          isMusicPlaying = false;
          updateSoundToggleUI();
        });
    } else {
      isMusicPlaying = true;
      updateSoundToggleUI();
      rampMusicVolume(desiredVol, fadeMs);
      unbindMusicUnlock();
    }
  }

  function pauseMusic({ byUser = false, fadeMs = 450 } = {}) {
    if (!DOM.bgMusic) return;
    if (byUser) userMutedMusic = true;
    isMusicPlaying = false;
    updateSoundToggleUI();
    rampMusicVolume(0, fadeMs, () => {
      if (!isMusicPlaying && DOM.bgMusic) {
        DOM.bgMusic.pause();
      }
    });
  }

  function restartMusicSynced() {
    if (!DOM.bgMusic || !musicAvailable || userMutedMusic) return;
    openingPeakVolumeApplied = false;
    try {
      DOM.bgMusic.currentTime = 0;
    } catch (_err) {
      // Ignore seek before metadata ready
    }
    if (!isMusicPlaying) {
      startMusic({ fadeMs: 550 });
      return;
    }
    rampMusicVolume(SCENE_VOLUMES.openingStart, 450);
  }

  function onFirstInteractionUnlock(e) {
    // Do not auto-start if the user's first tap was specifically the sound toggle
    if (DOM.soundToggle && e.target && DOM.soundToggle.contains(e.target)) {
      return;
    }
    if (!isMusicPlaying && !userMutedMusic && musicAvailable) {
      try {
        DOM.bgMusic.currentTime = 0;
      } catch (_err) {
        // Ignore seek before metadata ready
      }
      startMusic({ fromUserGesture: true, fadeMs: 650 });
    }
  }

  function unbindMusicUnlock() {
    if (!musicUnlockBound) return;
    musicUnlockBound = false;
    window.removeEventListener("pointerdown", onFirstInteractionUnlock, true);
    window.removeEventListener("touchstart", onFirstInteractionUnlock, true);
    window.removeEventListener("keydown", onFirstInteractionUnlock, true);
  }

  function initMusic() {
    if (!DOM.bgMusic) {
      if (DOM.soundToggle) DOM.soundToggle.classList.add("is-unavailable");
      return;
    }

    DOM.bgMusic.addEventListener("error", () => {
      musicAvailable = false;
      isMusicPlaying = false;
      if (DOM.soundToggle) DOM.soundToggle.classList.add("is-unavailable");
      unbindMusicUnlock();
    });

    if (DOM.soundToggle) {
      DOM.soundToggle.addEventListener("click", (e) => {
        e.stopPropagation();
        if (!musicAvailable) return;
        if (isMusicPlaying) {
          pauseMusic({ byUser: true, fadeMs: 420 });
        } else {
          startMusic({ fromUserGesture: true, fadeMs: 900 });
        }
      });
      // Prevent stage pointerdown/swipe from advancing when tapping toggle
      DOM.soundToggle.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
      });
      DOM.soundToggle.addEventListener("pointerup", (e) => {
        e.stopPropagation();
      });
    }

    // Bind one-shot unlock on first user interaction (mobile/desktop autoplay policy)
    musicUnlockBound = true;
    window.addEventListener("pointerdown", onFirstInteractionUnlock, {
      capture: true,
      passive: true,
    });
    window.addEventListener("touchstart", onFirstInteractionUnlock, {
      capture: true,
      passive: true,
    });
    window.addEventListener("keydown", onFirstInteractionUnlock, {
      capture: true,
      passive: true,
    });

    // Try gentle autoplay immediately (succeeds when browser permits)
    updateSoundToggleUI();
    startMusic({ fromUserGesture: false, fadeMs: 650 });
  }

  /* ------------------------------------------------------------------------
     Scene 3: A Little About You — Heart, Courage, Wisdom
     ------------------------------------------------------------------------ */
  function clearAboutAutoTimer() {
    window.clearTimeout(aboutAutoTimer);
    aboutAutoTimer = 0;
  }

  function scheduleAboutAutoAdvance() {
    clearAboutAutoTimer();
    if (prefersReducedMotion || currentScene !== "about") return;
    aboutAutoTimer = window.setTimeout(() => {
      if (currentScene === "about" && !isAboutTransitioning) {
        advanceFromAbout();
      }
    }, ABOUT_AUTO_ADVANCE_MS);
  }

  function showAboutCard(index, { direction = 1, initial = false } = {}) {
    const nextIdx = clamp(index, 0, DOM.aboutCards.length - 1);
    window.clearTimeout(aboutTransitionTimer);
    clearAboutAutoTimer();

    DOM.aboutCards.forEach((card, i) => {
      card.classList.remove("is-leaving-prev", "is-leaving-next");
      if (i === nextIdx) {
        if (initial) {
          card.classList.remove("is-current");
          void card.offsetWidth;
        }
        card.classList.add("is-current");
      } else if (i === activeAboutIndex && !initial) {
        card.classList.remove("is-current");
        card.classList.add(direction >= 0 ? "is-leaving-prev" : "is-leaving-next");
      } else {
        card.classList.remove("is-current");
      }
    });

    activeAboutIndex = nextIdx;
    if (!initial) {
      isAboutTransitioning = true;
      aboutTransitionTimer = window.setTimeout(() => {
        DOM.aboutCards.forEach((c) =>
          c.classList.remove("is-leaving-prev", "is-leaving-next")
        );
        isAboutTransitioning = false;
        scheduleAboutAutoAdvance();
      }, prefersReducedMotion ? 480 : 980);
    } else {
      isAboutTransitioning = false;
      scheduleAboutAutoAdvance();
    }
  }

  function advanceFromAbout() {
    if (isAboutTransitioning) return;
    clearAboutAutoTimer();
    if (activeAboutIndex < DOM.aboutCards.length - 1) {
      showAboutCard(activeAboutIndex + 1, { direction: 1 });
    } else {
      // Smoothly move into The Gifts — and STOP here waiting for Anita to tap each present
      goToScene("gift");
    }
  }

  function backFromAbout() {
    if (isAboutTransitioning) return;
    clearAboutAutoTimer();
    if (activeAboutIndex > 0) {
      showAboutCard(activeAboutIndex - 1, { direction: -1 });
    } else {
      goToScene("gallery", { photoIndex: photoSlides.length - 1 });
    }
  }

  /* ------------------------------------------------------------------------
     Scene 4: The Gifts — Shake, Seam Light, Lid Lift, Particle Burst & Akoko
     ------------------------------------------------------------------------ */
  function queueGiftTimer(fn, delay) {
    const id = window.setTimeout(fn, delay);
    giftTimers.push(id);
    return id;
  }

  function clearGiftTimers() {
    giftTimers.forEach((id) => window.clearTimeout(id));
    giftTimers = [];
  }

  function stopGiftBurstLoop() {
    if (giftBurstRafId) {
      window.cancelAnimationFrame(giftBurstRafId);
      giftBurstRafId = 0;
    }
    if (gCtx) {
      gCtx.clearRect(0, 0, viewW, viewH);
    }
    burstParticles = [];
    convergeStreams = [];
    convergeActive = false;
    convergeBurstFired = false;
  }

  /* ------------------------------------------------------------------------
     Shared Ambient Background Particles (About, Gift, Letter)
     ------------------------------------------------------------------------ */
  function createAmbientParticleList(moteCount, bokehCount) {
    const list = [];
    for (let i = 0; i < moteCount; i++) {
      list.push({
        x: Math.random(),
        y: Math.random(),
        r: rand(1.1, 2.7),
        vy: -rand(0.005, 0.014),
        vx: rand(-0.002, 0.002),
        swayAmp: rand(0.006, 0.02),
        swayFreq: rand(0.22, 0.48),
        phase: rand(0, Math.PI * 2),
        twinkleSpeed: rand(0.8, 1.6),
        alpha: rand(0.18, 0.42),
        sprite:
          i % 3 === 0
            ? glowSprites.roseViolet
            : i % 2 === 0
            ? glowSprites.whiteLavender
            : glowSprites.lavender,
      });
    }
    for (let i = 0; i < bokehCount; i++) {
      list.push({
        x: Math.random(),
        y: Math.random(),
        r: rand(6.0, 13.0),
        vy: -rand(0.003, 0.008),
        vx: rand(-0.0015, 0.0015),
        swayAmp: rand(0.01, 0.028),
        swayFreq: rand(0.12, 0.28),
        phase: rand(0, Math.PI * 2),
        twinkleSpeed: rand(0.45, 0.9),
        alpha: rand(0.06, 0.14),
        sprite:
          i % 2 === 0 ? glowSprites.lavender : glowSprites.roseViolet,
      });
    }
    return list;
  }

  function drawAmbientParticleList(ctx, list, elapsedSec, dt, { clear = true } = {}) {
    if (!ctx || !list.length) return;
    if (clear) ctx.clearRect(0, 0, viewW, viewH);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      if (dt > 0) {
        m.y += m.vy * dt;
        m.x += m.vx * dt;
        if (m.y < -0.06) m.y = 1.06;
        if (m.x < -0.05) m.x = 1.05;
        if (m.x > 1.05) m.x = -0.05;
      }
      const px =
        (m.x + Math.sin(elapsedSec * m.swayFreq + m.phase) * m.swayAmp) * viewW;
      const py = m.y * viewH;
      const twinkle =
        0.68 + 0.32 * Math.sin(elapsedSec * m.twinkleSpeed + m.phase * 1.7);
      const sz = m.r * 5.4;
      ctx.globalAlpha = m.alpha * twinkle;
      ctx.drawImage(m.sprite, px - sz * 0.5, py - sz * 0.5, sz, sz);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function tickAboutParticles(timestamp) {
    if (!aCtx || currentScene !== "about") {
      aboutRafId = 0;
      return;
    }
    if (!aboutLastTs) aboutLastTs = timestamp;
    const dt = Math.min((timestamp - aboutLastTs) / 1000, 0.05);
    aboutLastTs = timestamp;
    aboutElapsed += dt;

    drawAmbientParticleList(aCtx, aboutMotes, aboutElapsed, dt, { clear: true });
    aboutRafId = window.requestAnimationFrame(tickAboutParticles);
  }

  function startAboutParticles() {
    if (!aCtx) return;
    if (aboutMotes.length === 0) {
      aboutMotes = createAmbientParticleList(
        viewW < 520 ? 26 : 38,
        viewW < 520 ? 8 : 12
      );
    }
    if (prefersReducedMotion) {
      drawAmbientParticleList(aCtx, aboutMotes, 0, 0, { clear: true });
      return;
    }
    if (aboutRafId) return;
    aboutLastTs = 0;
    aboutRafId = window.requestAnimationFrame(tickAboutParticles);
  }

  function stopAboutParticles() {
    if (aboutRafId) {
      window.cancelAnimationFrame(aboutRafId);
      aboutRafId = 0;
    }
  }

  function startGiftBurstLoop() {
    if (giftBurstRafId || !gCtx) return;
    giftBurstLastTs = 0;
    giftBurstRafId = window.requestAnimationFrame(tickGiftBurst);
  }

  function spawnBoxBurst(cx, cy, paletteKeys, count = 78) {
    if (!gCtx || prefersReducedMotion) return;
    for (let i = 0; i < count; i++) {
      const angle = rand(0, Math.PI * 2);
      // Bias slightly upward so particles float joyfully out of the box
      const speed = rand(65, 290);
      const vx = Math.cos(angle) * speed * rand(0.75, 1.08);
      const vy = Math.sin(angle) * speed - rand(55, 155);
      const key = paletteKeys[i % paletteKeys.length];
      burstParticles.push({
        x: cx + rand(-18, 18),
        y: cy + rand(-12, 12),
        vx,
        vy,
        gravity: rand(42, 120),
        drag: rand(0.955, 0.98),
        size: rand(1.8, 5.4),
        age: 0,
        life: rand(0.95, 2.05),
        alpha: rand(0.62, 1.0),
        sprite: glowSprites[key] || glowSprites.whiteLavender,
      });
    }
    startGiftBurstLoop();
  }

  function startConvergingAkokoSequence() {
    if (isAkokoPlaying) return;
    isAkokoPlaying = true;
    DOM.scenes.gift.classList.add("is-converging");

    const cx = viewW * 0.5;
    const cy = viewH * 0.5;

    if (!prefersReducedMotion && gCtx) {
      // Collect actual centers of all 3 gift boxes
      const origins = DOM.giftItems.map((el) => {
        const rect = el.querySelector(".gift-box").getBoundingClientRect();
        return {
          x: rect.left + rect.width * 0.5,
          y: rect.top + rect.height * 0.5,
        };
      });

      convergeStreams = [];
      origins.forEach((o, idx) => {
        const spriteKey = ["whiteLavender", "roseViolet", "lavender"][idx % 3];
        for (let i = 0; i < 24; i++) {
          convergeStreams.push({
            sx: o.x + rand(-16, 16),
            sy: o.y + rand(-14, 14),
            cpx: lerp(o.x, cx, 0.45) + rand(-48, 48),
            cpy: lerp(o.y, cy, 0.45) + rand(-70, 36),
            tx: cx,
            ty: cy,
            delay: rand(0, 0.34),
            dur: rand(0.95, 1.38),
            size: rand(3.5, 8.5),
            sprite: glowSprites[spriteKey],
          });
        }
      });

      convergeActive = true;
      convergeBurstFired = false;
      convergeStartTs = performance.now();
      startGiftBurstLoop();
    }

    // Reveal playful affectionate "Akoko" right as the light meets in the center
    syncMusicToScene(SCENE_VOLUMES.akoko, 950);
    queueGiftTimer(() => {
      DOM.akokoReveal.classList.add("is-visible");
      DOM.akokoReveal.setAttribute("aria-hidden", "false");
    }, prefersReducedMotion ? 220 : 1220);

    // Pause briefly to smile at "Akoko", then dissolve directly into the final letter
    queueGiftTimer(() => {
      goToScene("letter");
    }, prefersReducedMotion ? 2200 : 4150);
  }

  function tickGiftBurst(timestamp) {
    if (!gCtx || currentScene !== "gift") {
      giftBurstRafId = 0;
      return;
    }
    if (!giftBurstLastTs) giftBurstLastTs = timestamp;
    const dt = Math.min((timestamp - giftBurstLastTs) / 1000, 0.05);
    giftBurstLastTs = timestamp;
    giftElapsed += dt;

    gCtx.clearRect(0, 0, viewW, viewH);

    // Continuous gentle glowing particles drifting in the background of Scene 4
    if (giftMotes.length === 0) {
      giftMotes = createAmbientParticleList(
        viewW < 520 ? 22 : 34,
        viewW < 520 ? 7 : 11
      );
    }
    drawAmbientParticleList(gCtx, giftMotes, giftElapsed, dt, { clear: false });

    gCtx.save();
    gCtx.globalCompositeOperation = "lighter";

    const dragScale = dt * 60;
    for (let i = burstParticles.length - 1; i >= 0; i--) {
      const p = burstParticles[i];
      p.age += dt;
      if (p.age >= p.life) {
        burstParticles.splice(i, 1);
        continue;
      }
      const u = p.age / p.life;
      p.vx *= Math.pow(p.drag, dragScale);
      p.vy = p.vy * Math.pow(p.drag, dragScale) + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      const a = smoothstep(0, 0.08, u) * (1 - easeOutCubic(u)) * p.alpha;
      const sz = p.size * 5.2 * lerp(1.05, 0.38, u);
      gCtx.globalAlpha = a;
      gCtx.drawImage(p.sprite, p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
    }

    if (convergeActive) {
      const tSec = (timestamp - convergeStartTs) / 1000;
      let anyRunning = false;
      for (let i = 0; i < convergeStreams.length; i++) {
        const s = convergeStreams[i];
        const localT = tSec - s.delay;
        if (localT < 0) {
          anyRunning = true;
          continue;
        }
        const u = clamp(localT / s.dur, 0, 1);
        if (u < 1) anyRunning = true;
        const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        const inv = 1 - e;
        const px = inv * inv * s.sx + 2 * inv * e * s.cpx + e * e * s.tx;
        const py = inv * inv * s.sy + 2 * inv * e * s.cpy + e * e * s.ty;
        const a = smoothstep(0, 0.14, u) * (1 - smoothstep(0.88, 1, u)) * 0.92;
        const sz = s.size * 4.6 * lerp(0.85, 1.35, e);
        gCtx.globalAlpha = a;
        gCtx.drawImage(s.sprite, px - sz * 0.5, py - sz * 0.5, sz, sz);
      }

      if (!convergeBurstFired && tSec >= 1.18) {
        convergeBurstFired = true;
        spawnBoxBurst(viewW * 0.5, viewH * 0.5, ["whiteLavender", "roseViolet", "lavender"], 96);
      }

      if (!anyRunning && tSec > 1.7) {
        convergeActive = false;
      }
    }

    gCtx.globalAlpha = 1;
    gCtx.restore();

    if (currentScene === "gift") {
      giftBurstRafId = window.requestAnimationFrame(tickGiftBurst);
    } else {
      giftBurstRafId = 0;
    }
  }

  function openGift(index) {
    if (isGiftAnimating || isGiftMessageOpen || isAkokoPlaying) return;
    const item = DOM.giftItems[index];
    const data = GIFT_MESSAGES[index];
    if (!item || !data) return;

    const alreadyOpened = openedGifts.has(index);

    // If re-opening a previously opened box, reveal its message right away
    if (alreadyOpened) {
      showGiftMessage(data);
      return;
    }

    isGiftAnimating = true;
    const boxRect = item.querySelector(".gift-box").getBoundingClientRect();
    const bx = boxRect.left + boxRect.width * 0.5;
    const by = boxRect.top + boxRect.height * 0.42;

    if (prefersReducedMotion) {
      openedGifts.add(index);
      item.classList.add("is-opened");
      revealGiftLabel(item, data);
      isGiftAnimating = false;
      showGiftMessage(data);
      return;
    }

    // 1. Gentle shake
    item.classList.add("is-shaking");

    // 2. Light leaks brightly from the seams
    queueGiftTimer(() => {
      item.classList.add("is-leaking");
    }, 260);

    // 3. Bow & lid lift + soft particle burst
    queueGiftTimer(() => {
      item.classList.remove("is-shaking");
      item.classList.add("is-opening");
      spawnBoxBurst(bx, by, data.palette, 84);
      syncMusicToScene(SCENE_VOLUMES.giftBurst, 650);
    }, 680);

    // 4. Reveal full-screen message & mark box persistently opened (reveal its true name)
    queueGiftTimer(() => {
      openedGifts.add(index);
      item.classList.remove("is-opening", "is-leaking");
      item.classList.add("is-opened");
      revealGiftLabel(item, data);
      isGiftAnimating = false;
      showGiftMessage(data);
    }, 1180);
  }

  function revealGiftLabel(item, data) {
    const label = item.querySelector(".gift-label");
    if (label) label.textContent = data.title;
    item.setAttribute("aria-label", `Read ${data.title} again`);
  }

  function showGiftMessage(data) {
    isGiftMessageOpen = true;
    DOM.giftMsgTitle.textContent = data.title;
    DOM.giftMsgText.textContent = data.message;

    if (!giftHintUsedOnce && openedGifts.size < GIFT_MESSAGES.length) {
      DOM.giftMsgHint.classList.add("is-shown");
    } else {
      DOM.giftMsgHint.classList.remove("is-shown");
    }

    DOM.giftOverlay.classList.add("is-visible");
    DOM.giftOverlay.setAttribute("aria-hidden", "false");
  }

  function closeGiftMessage() {
    if (!isGiftMessageOpen) return;
    isGiftMessageOpen = false;
    giftHintUsedOnce = true;
    DOM.giftMsgHint.classList.remove("is-shown");
    DOM.giftOverlay.classList.remove("is-visible");
    DOM.giftOverlay.setAttribute("aria-hidden", "true");

    // Once all three are opened & read, converge their light to reveal "Akoko"
    if (openedGifts.size >= GIFT_MESSAGES.length && !isAkokoPlaying) {
      queueGiftTimer(() => {
        startConvergingAkokoSequence();
      }, 420);
    } else {
      syncMusicToScene(SCENE_VOLUMES.gift, 900);
    }
  }

  function resetGiftsState() {
    clearGiftTimers();
    stopGiftBurstLoop();
    openedGifts.clear();
    isGiftAnimating = false;
    isGiftMessageOpen = false;
    isAkokoPlaying = false;
    DOM.scenes.gift.classList.remove("is-converging");
    DOM.giftOverlay.classList.remove("is-visible");
    DOM.giftOverlay.setAttribute("aria-hidden", "true");
    DOM.akokoReveal.classList.remove("is-visible");
    DOM.akokoReveal.setAttribute("aria-hidden", "true");
    DOM.giftItems.forEach((item, idx) => {
      item.classList.remove("is-shaking", "is-leaking", "is-opening", "is-opened");
      const data = GIFT_MESSAGES[idx];
      const label = item.querySelector(".gift-label");
      if (label && data) label.textContent = data.mysteryLabel;
      if (data) item.setAttribute("aria-label", `Open ${data.mysteryLabel}`);
    });
  }

  // Bind subtle replay button under the final letter
  if (DOM.replayBtn) {
    DOM.replayBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      goToScene("opening", { replayOpening: true });
    });
  }

  // Bind direct gift taps & message dismissal
  DOM.giftItems.forEach((btn, idx) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (currentScene !== "gift") return;
      openGift(idx);
    });
  });

  if (DOM.giftOverlay) {
    DOM.giftOverlay.addEventListener("click", (e) => {
      e.stopPropagation();
      if (currentScene !== "gift") return;
      closeGiftMessage();
    });
  }

  /* ------------------------------------------------------------------------
     Scene 5: Calm Letter Ambient Drifting Particles
     ------------------------------------------------------------------------ */
  function seedLetterMotes() {
    letterMotes = createAmbientParticleList(
      viewW < 520 ? 24 : 36,
      viewW < 520 ? 7 : 11
    );
  }

  function renderLetterStatic() {
    if (!lCtx) return;
    if (letterMotes.length === 0) seedLetterMotes();
    drawAmbientParticleList(lCtx, letterMotes, 0, 0, { clear: true });
  }

  function tickLetter(timestamp) {
    if (!lCtx || currentScene !== "letter") {
      letterRafId = 0;
      return;
    }
    if (!letterLastTs) letterLastTs = timestamp;
    const dt = Math.min((timestamp - letterLastTs) / 1000, 0.05);
    letterLastTs = timestamp;
    letterElapsed += dt;

    drawAmbientParticleList(lCtx, letterMotes, letterElapsed, dt, { clear: true });

    letterRafId = window.requestAnimationFrame(tickLetter);
  }

  function startLetterParticles() {
    if (!lCtx) return;
    if (letterMotes.length === 0) seedLetterMotes();
    if (prefersReducedMotion) {
      renderLetterStatic();
      return;
    }
    if (letterRafId) return;
    letterLastTs = 0;
    letterRafId = window.requestAnimationFrame(tickLetter);
  }

  function stopLetterParticles() {
    if (letterRafId) {
      window.cancelAnimationFrame(letterRafId);
      letterRafId = 0;
    }
  }

  /* ------------------------------------------------------------------------
     Beats & Reduced Motion
     ------------------------------------------------------------------------ */
  function allBalloonsCleared(t) {
    if (!balloonsSpawned || t < TIMELINE.galleryRevealUnderBalloons + 0.8) {
      return false;
    }
    for (let i = 0; i < balloons.length; i++) {
      const b = balloons[i];
      if (t < b.startAt) return false;
      if (b.y + b.r * 1.45 + b.stringLen > -16) {
        return false;
      }
    }
    return true;
  }

  function updateBeats(t) {
    if (!eyebrowShown && t >= TIMELINE.eyebrowReveal) {
      eyebrowShown = true;
      DOM.eyebrowEl.classList.add("is-revealed");
    }
    if (!nameShown && t >= TIMELINE.nameReveal) {
      nameShown = true;
      DOM.nameEl.classList.add("is-revealed");
      openingPeakVolumeApplied = true;
      syncMusicToScene(SCENE_VOLUMES.openingPeak, 1800);
    }
    if (!textVeiled && t >= TIMELINE.veilTextAt) {
      textVeiled = true;
      DOM.copyEl.classList.add("is-veiled");
    }
    // Reveal Photo 1 seamlessly behind the rising balloon curtain
    if (!galleryRevealStarted && t >= TIMELINE.galleryRevealUnderBalloons) {
      galleryRevealStarted = true;
      DOM.scenes.opening.classList.add("is-revealing-gallery");
      resetGalleryToPhoto(0, { balloonReveal: true });
      DOM.scenes.gallery.classList.add("is-active");
      DOM.scenes.gallery.setAttribute("aria-hidden", "false");
    }
    // Once all departing balloons clear off the top, hand full control to Page 2
    if (
      !openingHandedOff &&
      (allBalloonsCleared(t) || t >= TIMELINE.balloonsMaxClearAt)
    ) {
      openingHandedOff = true;
      currentScene = "gallery";
      DOM.scenes.opening.classList.remove("is-active", "is-revealing-gallery");
      DOM.scenes.opening.setAttribute("aria-hidden", "true");
      stopLoop();
      syncMusicToScene(SCENE_VOLUMES.gallery, 1400);
      scheduleAutoAdvance();
    }
  }

  function renderReducedMotionFrame() {
    fCtx.globalCompositeOperation = "source-over";
    fCtx.fillStyle = "#030107";
    fCtx.fillRect(0, 0, viewW, viewH);

    // Serene static lavender aura + delicate dome arc of points
    const aura = fCtx.createRadialGradient(
      viewW * 0.5, viewH * 0.48, 0,
      viewW * 0.5, viewH * 0.5, Math.max(viewW, viewH) * 0.55
    );
    aura.addColorStop(0, "rgba(148, 92, 224, 0.24)");
    aura.addColorStop(0.5, "rgba(74, 30, 134, 0.11)");
    aura.addColorStop(1, "rgba(3, 1, 7, 0)");
    fCtx.fillStyle = aura;
    fCtx.fillRect(0, 0, viewW, viewH);

    fCtx.save();
    fCtx.globalCompositeOperation = "lighter";
    const isPortrait = viewH > viewW;
    const rx = viewW * (isPortrait ? 0.56 : 0.46);
    const ry = viewH * (isPortrait ? 0.58 : 0.68);
    const count = 90;
    for (let i = 0; i < count; i++) {
      const u = (i / (count - 1)) * 2 - 1;
      const a = u * 1.4;
      const px = originX + Math.sin(a) * rx;
      const py = originY - Math.cos(a) * ry;
      const sz = 9;
      fCtx.globalAlpha = 0.45 * (1 - Math.abs(u) * 0.5);
      fCtx.drawImage(glowSprites.lavender, px - sz / 2, py - sz / 2, sz, sz);
    }
    fCtx.restore();

    // Gentle framing pair of poised balloons
    bCtx.clearRect(0, 0, viewW, viewH);
    const r = Math.min(viewW, viewH) * 0.11;
    drawRealisticBalloon(
      bCtx,
      { x: viewW * 0.16, y: viewH * 0.72, r, depth: 0.7, palette: BALLOON_PALETTES[0], stringLen: r * 2, tilt: 0.04, swayLag: 4, phase: 0.2 },
      0
    );
    drawRealisticBalloon(
      bCtx,
      { x: viewW * 0.85, y: viewH * 0.66, r: r * 0.88, depth: 0.65, palette: BALLOON_PALETTES[1], stringLen: r * 1.9, tilt: -0.04, swayLag: -4, phase: 1.1 },
      0
    );
  }

  function applyReducedMotionReveal() {
    stopLoop();
    renderReducedMotionFrame();
    window.setTimeout(() => {
      if (currentScene !== "opening") return;
      DOM.eyebrowEl.classList.add("is-revealed");
      eyebrowShown = true;
    }, 220);
    window.setTimeout(() => {
      if (currentScene !== "opening") return;
      DOM.nameEl.classList.add("is-revealed");
      nameShown = true;
    }, 620);
    window.setTimeout(() => {
      if (currentScene !== "opening" || hasInteracted) return;
      DOM.hintEl.classList.add("is-visible");
      hintShown = true;
    }, 1500);
  }

  /* ------------------------------------------------------------------------
     Loop & Reset
     ------------------------------------------------------------------------ */
  function tick(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
    lastTimestamp = timestamp;
    elapsed += dt;

    if (currentScene === "opening") {
      updateAndDrawFibres(elapsed, dt);
      updateAndDrawBalloons(elapsed, dt);
      updateBeats(elapsed);
    }

    rafId = window.requestAnimationFrame(tick);
  }

  function startLoop() {
    if (rafId) return;
    lastTimestamp = 0;
    rafId = window.requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (!rafId) return;
    window.cancelAnimationFrame(rafId);
    rafId = 0;
  }

  function resetOpening() {
    clearGalleryTimers();
    clearAboutAutoTimer();
    stopAboutParticles();
    resetGiftsState();
    stopLetterParticles();
    elapsed = 0;
    lastTimestamp = 0;
    hasInteracted = false;
    eyebrowShown = false;
    nameShown = false;
    textVeiled = false;
    galleryRevealStarted = false;
    openingHandedOff = false;
    hintShown = false;
    hintAutoDismissed = false;
    balloonsSpawned = false;
    balloons = [];
    openingPeakVolumeApplied = false;
    restartMusicSynced();

    DOM.eyebrowEl.classList.remove("is-revealed");
    DOM.nameEl.classList.remove("is-revealed");
    DOM.copyEl.classList.remove("is-veiled");
    DOM.hintEl.classList.remove("is-visible", "is-dismissed");
    DOM.scenes.opening.classList.remove("is-leaving", "is-revealing-gallery");
    DOM.scenes.gallery.classList.remove("is-active", "is-exiting-to-gift", "is-dragging");
    DOM.scenes.gallery.setAttribute("aria-hidden", "true");
    DOM.scenes.about.classList.remove("is-active");
    DOM.scenes.about.setAttribute("aria-hidden", "true");
    DOM.scenes.gift.classList.remove("is-active");
    DOM.scenes.gift.setAttribute("aria-hidden", "true");
    DOM.scenes.letter.classList.remove("is-active");
    DOM.scenes.letter.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-letter-active");

    bCtx.clearRect(0, 0, viewW, viewH);
    resetFibreSystem();

    if (prefersReducedMotion) {
      applyReducedMotionReveal();
    } else {
      fCtx.fillStyle = "#040103";
      fCtx.fillRect(0, 0, viewW, viewH);
      startLoop();
    }
  }

  /* ------------------------------------------------------------------------
     Scene Controller (opening -> gallery -> about -> gift -> letter)
     ------------------------------------------------------------------------ */
  function dismissHint() {
    hasInteracted = true;
    DOM.hintEl.classList.remove("is-visible");
    DOM.hintEl.classList.add("is-dismissed");
  }

  function goToScene(name, { replayOpening = false, photoIndex = 0, aboutIndex = 0 } = {}) {
    if (!SCENES.includes(name) || !DOM.scenes[name]) return;
    if (name === currentScene) {
      if (name === "opening" && replayOpening) resetOpening();
      return;
    }

    dismissHint();
    clearGalleryTimers();
    if (name !== "about") {
      clearAboutAutoTimer();
      stopAboutParticles();
    }
    if (name !== "letter") stopLetterParticles();
    if (name !== "gift") {
      clearGiftTimers();
      stopGiftBurstLoop();
    }

    Object.values(DOM.scenes).forEach((el) => {
      if (el) {
        el.classList.remove("is-active", "is-leaving", "is-revealing-gallery", "is-exiting-to-gift");
        el.setAttribute("aria-hidden", "true");
      }
    });

    currentScene = name;
    const next = DOM.scenes[name];
    next.classList.add("is-active");
    next.setAttribute("aria-hidden", "false");

    if (name === "opening") {
      document.body.classList.remove("is-letter-active");
      if (replayOpening) resetOpening();
      else if (!prefersReducedMotion) startLoop();
    } else {
      stopLoop();
      if (name === "gallery") {
        resetGalleryToPhoto(photoIndex, { balloonReveal: false });
        syncMusicToScene(SCENE_VOLUMES.gallery, 1300);
        scheduleAutoAdvance();
      } else if (name === "about") {
        showAboutCard(aboutIndex, { direction: 1, initial: true });
        syncMusicToScene(SCENE_VOLUMES.about, 1300);
        startAboutParticles();
      } else if (name === "gift") {
        DOM.scenes.gift.classList.remove("is-converging");
        DOM.akokoReveal.classList.remove("is-visible");
        DOM.akokoReveal.setAttribute("aria-hidden", "true");
        isAkokoPlaying = false;
        syncMusicToScene(SCENE_VOLUMES.gift, 1200);
        if (!prefersReducedMotion) {
          startGiftBurstLoop();
        } else if (gCtx) {
          if (giftMotes.length === 0) {
            giftMotes = createAmbientParticleList(22, 7);
          }
          drawAmbientParticleList(gCtx, giftMotes, 0, 0, { clear: true });
        }
      } else if (name === "letter") {
        document.body.classList.add("is-letter-active");
        if (DOM.letterScroll) DOM.letterScroll.scrollTop = 0;
        syncMusicToScene(SCENE_VOLUMES.letter, 2100);
        startLetterParticles();
      }
      if (name !== "letter") {
        document.body.classList.remove("is-letter-active");
      }
    }
  }

  function canAdvanceFromOpening() {
    return prefersReducedMotion || elapsed >= TIMELINE.sequenceReadyAt;
  }

  /* ------------------------------------------------------------------------
     Touch Swipe, Mouse Drag & Keyboard Navigation (zero visible arrows)
     ------------------------------------------------------------------------ */
  let pointerDown = false;
  let startX = 0;
  let startY = 0;
  let startTime = 0;
  let isDraggingGallery = false;

  const SWIPE_THRESHOLD = 46;
  const TAP_MOVE_LIMIT = 14;
  const TAP_TIME_LIMIT = 450;

  DOM.stage.addEventListener(
    "pointerdown",
    (e) => {
      // Allow native vertical scrolling & text selection inside the final letter
      if (currentScene === "letter") return;
      if (e.button !== undefined && e.button !== 0) return;
      pointerDown = true;
      startX = e.clientX;
      startY = e.clientY;
      startTime = performance.now();
      isDraggingGallery = false;

      if (currentScene === "gallery" && !isExitingToGift && !isPhotoTransitioning) {
        pauseAutoAdvance({ scheduleResume: false });
      }
    },
    { passive: true }
  );

  DOM.stage.addEventListener(
    "pointermove",
    (e) => {
      if (!pointerDown || currentScene !== "gallery" || isExitingToGift || isPhotoTransitioning) {
        return;
      }

      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.1) {
        isDraggingGallery = true;
        DOM.scenes.gallery.classList.add("is-dragging");
        const activeSlide = photoSlides[activePhotoIndex];
        if (activeSlide && !prefersReducedMotion) {
          // Subtle tactile drag resistance on current photographic plate
          const resisted = clamp(dx * 0.28, -96, 96);
          activeSlide.style.transition = "none";
          activeSlide.style.transform = `translate3d(${resisted}px, 0, 0) scale(${1 - Math.abs(resisted) / 1400})`;
        }
      }
    },
    { passive: true }
  );

  DOM.stage.addEventListener(
    "pointerup",
    (e) => {
      if (!pointerDown) return;
      pointerDown = false;

      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);
      const dur = performance.now() - startTime;

      const isTap =
        absX <= TAP_MOVE_LIMIT && absY <= TAP_MOVE_LIMIT && dur <= TAP_TIME_LIMIT;
      const isForwardSwipe =
        (absX >= SWIPE_THRESHOLD && dx < 0 && absX > absY * 0.85) ||
        (absY >= SWIPE_THRESHOLD && dy < 0 && absY > absX * 0.9);
      const isBackSwipe =
        (absX >= SWIPE_THRESHOLD && dx > 0 && absX > absY * 0.85) ||
        (absY >= SWIPE_THRESHOLD && dy > 0 && absY > absX * 0.9);

      if (isDraggingGallery) {
        DOM.scenes.gallery.classList.remove("is-dragging");
        isDraggingGallery = false;
      }

      if (currentScene === "opening") {
        if ((isTap || isForwardSwipe) && canAdvanceFromOpening()) {
          goToScene("gallery", { photoIndex: 0 });
        }
        return;
      }

      if (currentScene === "gallery" && !isExitingToGift) {
        if (isPhotoTransitioning) return;
        const activeSlide = photoSlides[activePhotoIndex];

        if (isForwardSwipe || isTap) {
          if (activePhotoIndex < photoSlides.length - 1) {
            transitionToPhoto(activePhotoIndex + 1, { direction: 1 });
          } else {
            // Final photo -> cinematic fade into deep purple & gift placeholder
            if (activeSlide) clearSlideInlineStyles(activeSlide);
            transitionGalleryToGift();
          }
        } else if (isBackSwipe) {
          if (activePhotoIndex > 0) {
            transitionToPhoto(activePhotoIndex - 1, { direction: -1 });
          } else {
            if (activeSlide) clearSlideInlineStyles(activeSlide);
            goToScene("opening", { replayOpening: true });
          }
        } else {
          // Released short of threshold: softly spring back & resume auto-advance later
          if (activeSlide && !prefersReducedMotion) {
            activeSlide.style.transition = "transform 0.48s cubic-bezier(0.22, 1, 0.36, 1)";
            activeSlide.style.transform = "translate3d(0, 0, 0) scale(1)";
          }
          pauseAutoAdvance({ scheduleResume: true });
        }
        return;
      }

      if (currentScene === "about") {
        if (isForwardSwipe || isTap) {
          advanceFromAbout();
        } else if (isBackSwipe) {
          backFromAbout();
        }
        return;
      }

      if (currentScene === "gift") {
        if (isGiftMessageOpen) {
          if (isBackSwipe) closeGiftMessage();
        } else if (isBackSwipe && !isGiftAnimating && !isAkokoPlaying && openedGifts.size === 0) {
          goToScene("about", { aboutIndex: DOM.aboutCards.length - 1 });
        }
      }
    },
    { passive: true }
  );

  DOM.stage.addEventListener(
    "pointercancel",
    () => {
      pointerDown = false;
      if (isDraggingGallery) {
        DOM.scenes.gallery.classList.remove("is-dragging");
        isDraggingGallery = false;
        const activeSlide = photoSlides[activePhotoIndex];
        if (activeSlide) {
          activeSlide.style.transition = "transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)";
          activeSlide.style.transform = "translate3d(0, 0, 0) scale(1)";
        }
      }
      if (currentScene === "gallery" && !isExitingToGift) {
        pauseAutoAdvance({ scheduleResume: true });
      }
    },
    { passive: true }
  );

  window.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    switch (e.key) {
      case "ArrowRight":
      case "ArrowDown":
      case "Enter":
      case " ":
        if (currentScene === "letter") return; // keep peaceful natural scroll
        e.preventDefault();
        if (currentScene === "opening" && canAdvanceFromOpening()) {
          goToScene("gallery", { photoIndex: 0 });
        } else if (currentScene === "gallery" && !isExitingToGift && !isPhotoTransitioning) {
          if (activePhotoIndex < photoSlides.length - 1) {
            transitionToPhoto(activePhotoIndex + 1, { direction: 1 });
          } else {
            transitionGalleryToGift();
          }
        } else if (currentScene === "about") {
          advanceFromAbout();
        } else if (currentScene === "gift") {
          if (isGiftMessageOpen) {
            closeGiftMessage();
          }
        }
        break;
      case "ArrowLeft":
      case "ArrowUp":
      case "Escape":
      case "Backspace":
        if (currentScene === "letter") return; // peaceful ending
        e.preventDefault();
        if (currentScene === "gallery" && !isExitingToGift && !isPhotoTransitioning) {
          if (activePhotoIndex > 0) {
            transitionToPhoto(activePhotoIndex - 1, { direction: -1 });
          } else {
            goToScene("opening", { replayOpening: true });
          }
        } else if (currentScene === "about") {
          backFromAbout();
        } else if (currentScene === "gift") {
          if (isGiftMessageOpen) {
            closeGiftMessage();
          } else if (!isGiftAnimating && !isAkokoPlaying) {
            goToScene("about", { aboutIndex: DOM.aboutCards.length - 1 });
          }
        }
        break;
      case "r":
      case "R":
        if (currentScene === "letter") return; // no restart UI/shortcut on final peaceful ending
        e.preventDefault();
        goToScene("opening", { replayOpening: true });
        break;
      default:
        break;
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopLoop();
      pauseAutoAdvance({ scheduleResume: false });
      clearAboutAutoTimer();
      stopAboutParticles();
      stopLetterParticles();
      if (giftBurstRafId) {
        window.cancelAnimationFrame(giftBurstRafId);
        giftBurstRafId = 0;
      }
      if (isMusicPlaying && DOM.bgMusic) {
        DOM.bgMusic.pause();
      }
    } else {
      if (isMusicPlaying && !userMutedMusic && DOM.bgMusic && musicAvailable) {
        DOM.bgMusic.play().catch(() => {});
      }
      if (currentScene === "opening" && !prefersReducedMotion) {
        startLoop();
      } else if (currentScene === "gallery" && !isExitingToGift) {
        scheduleAutoAdvance();
      } else if (currentScene === "about") {
        scheduleAboutAutoAdvance();
        startAboutParticles();
      } else if (currentScene === "gift" && !prefersReducedMotion) {
        startGiftBurstLoop();
      } else if (currentScene === "letter") {
        startLetterParticles();
      }
    }
  });

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  let resizeTimer = 0;
  window.addEventListener(
    "resize",
    () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 100);
    },
    { passive: true }
  );

  applyProceduralGrain();
  buildGallery();
  resize();
  resetFibreSystem();
  initMusic();

  if (prefersReducedMotion) {
    applyReducedMotionReveal();
  } else {
    fCtx.fillStyle = "#040103";
    fCtx.fillRect(0, 0, viewW, viewH);
    startLoop();
  }
})();
