// --- Particle Engine Code ---

// DOM Elements
const canvas = document.getElementById('particle-canvas');
const ctx = canvas.getContext('2d');
const statsPanel = document.getElementById('stats-panel');
const fpsVal = document.getElementById('fps-val');
const particlesVal = document.getElementById('particles-val');
const toggleHudBtn = document.getElementById('toggle-hud-btn');
const settingsCard = document.getElementById('settings-card');
const presetSelect = document.getElementById('preset-select');
const themeSelect = document.getElementById('theme-select');
const clearBtn = document.getElementById('clear-btn');
const demoBtn = document.getElementById('demo-btn');
const instructionToast = document.getElementById('instruction-toast');

// Sliders and Value Displays
const sliderCount = document.getElementById('slider-count');
const valCount = document.getElementById('val-count');
const sliderSpeed = document.getElementById('slider-speed');
const valSpeed = document.getElementById('val-speed');
const sliderSize = document.getElementById('slider-size');
const valSize = document.getElementById('val-size');
const sliderGravity = document.getElementById('slider-gravity');
const valGravity = document.getElementById('val-gravity');
const sliderFriction = document.getElementById('slider-friction');
const valFriction = document.getElementById('val-friction');
const sliderDecay = document.getElementById('slider-decay');
const valDecay = document.getElementById('val-decay');

// Toggles
const toggleGlow = document.getElementById('toggle-glow');
const toggleAudio = document.getElementById('toggle-audio');

// Audio Context (initialized lazily)
let audioCtx = null;

// Presets Definition
const presets = {
  'cosmic-nova': { count: 1500, speed: 12, size: 4, gravity: 0.15, friction: 0.96, decay: 0.015, glow: true, trail: 0.25 },
  'supernova': { count: 2500, speed: 5, size: 7, gravity: 0.02, friction: 0.98, decay: 0.008, glow: true, trail: 0.15 },
  'fireworks': { count: 1200, speed: 17, size: 3, gravity: 0.38, friction: 0.95, decay: 0.022, glow: true, trail: 0.32 },
  'nebula-dust': { count: 3000, speed: 3.5, size: 4.5, gravity: -0.04, friction: 0.965, decay: 0.009, glow: true, trail: 0.2 },
  'cyber-trail': { count: 1200, speed: 14, size: 2.2, gravity: 0.0, friction: 0.985, decay: 0.015, glow: true, trail: 0.06 },
  'gravity-well': { count: 1800, speed: 18, size: 3.5, gravity: 1.1, friction: 0.93, decay: 0.018, glow: true, trail: 0.28 }
};

// Current Physics Settings
let currentSettings = {
  count: 1500,
  speed: 12,
  size: 4,
  gravity: 0.15,
  friction: 0.96,
  decay: 0.015,
  glow: true,
  theme: 'neon-cyber',
  trail: 0.25
};

// Particle Pool Settings
const MAX_POOL_SIZE = 15000;
const particlePool = [];
let activeCount = 0;

// Particle Class definition for pre-allocated pool
class Particle {
  constructor() {
    this.active = false;
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.size = 0;
    this.h = 0;
    this.s = 0;
    this.l = 0;
    this.alpha = 1;
    this.decay = 0.015;
    this.friction = 0.96;
    this.gravity = 0.15;
    this.isHalo = false;
  }

  activate(x, y, vx, vy, size, h, s, l, decay, friction, gravity, isHalo) {
    this.active = true;
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.size = size;
    this.h = h;
    this.s = s;
    this.l = l;
    this.alpha = isHalo ? 0.35 : 1.0;
    this.decay = decay * (0.8 + Math.random() * 0.4); // slightly randomized decay per particle
    this.friction = friction;
    this.gravity = gravity;
    this.isHalo = isHalo;
  }

  update(dt) {
    if (!this.active) return;
    
    // Apply friction and gravity with delta time multiplier
    this.vx *= Math.pow(this.friction, dt);
    this.vy *= Math.pow(this.friction, dt);
    this.vy += this.gravity * dt;
    
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    
    // Decay alpha
    this.alpha -= this.decay * dt;
    if (this.alpha <= 0.01) {
      this.active = false;
      activeCount--;
    }
  }

  draw(ctxVal) {
    if (!this.active) return;
    
    ctxVal.beginPath();
    ctxVal.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    
    if (this.isHalo) {
      ctxVal.fillStyle = `hsla(${this.h}, ${this.s}%, ${this.l}%, ${this.alpha * 0.45})`;
    } else {
      ctxVal.fillStyle = `hsla(${this.h}, ${this.s}%, ${this.l}%, ${this.alpha})`;
    }
    
    ctxVal.fill();
  }
}

// Pre-populate Particle Pool
function initPool() {
  for (let i = 0; i < MAX_POOL_SIZE; i++) {
    particlePool.push(new Particle());
  }
}

// Audio System (Web Audio API Synth)
function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function playSynthesizedSound(speed, count) {
  if (!toggleAudio.checked) return;
  initAudio();
  if (!audioCtx) return;

  const now = audioCtx.currentTime;
  
  // 1. Primary Low Synth Explosion
  const osc = audioCtx.createOscillator();
  const filter = audioCtx.createBiquadFilter();
  const gain = audioCtx.createGain();

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);

  osc.type = Math.random() > 0.5 ? 'triangle' : 'sine';
  
  // High-to-low pitch sweep
  const startFreq = 220 + speed * 35 + Math.random() * 150;
  const endFreq = 45 + Math.random() * 20;
  const duration = 0.18 + (count / 4000) * 0.22; // Longer explosion for more particles

  osc.frequency.setValueAtTime(startFreq, now);
  osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

  // Warm filter sweep
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(startFreq * 1.3, now);
  filter.frequency.exponentialRampToValueAtTime(100, now + duration);

  const maxGain = 0.07 + (count / 4000) * 0.08;
  gain.gain.setValueAtTime(maxGain, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.start(now);
  osc.stop(now + duration);

  // 2. High Sparkle Crackle Nodes (Firework feel)
  const numSparks = 3 + Math.floor(Math.random() * 5);
  for (let i = 0; i < numSparks; i++) {
    const sparkOsc = audioCtx.createOscillator();
    const sparkGain = audioCtx.createGain();
    
    sparkOsc.connect(sparkGain);
    sparkGain.connect(audioCtx.destination);

    sparkOsc.type = 'sine';
    const delay = i * 0.035 + Math.random() * 0.02;
    const sparkTime = now + delay;
    const sparkFreq = 1400 + Math.random() * 1200;

    sparkOsc.frequency.setValueAtTime(sparkFreq, sparkTime);
    sparkGain.gain.setValueAtTime(0.015, sparkTime);
    sparkGain.gain.exponentialRampToValueAtTime(0.001, sparkTime + 0.04);

    sparkOsc.start(sparkTime);
    sparkOsc.stop(sparkTime + 0.05);
  }
}

// Color Generation based on theme
function getRandomColor(theme) {
  let h = 0, s = 100, l = 50;
  
  switch(theme) {
    case 'neon-cyber':
      // Cyan, Pink, Magenta, White
      const randCyber = Math.random();
      if (randCyber < 0.42) {
        h = 185; // Cyber Cyan
      } else if (randCyber < 0.84) {
        h = 328; // Cyber Pink
      } else if (randCyber < 0.94) {
        h = 285; // Purple/Magenta
      } else {
        h = 0; s = 0; l = 100; // Glowing White
      }
      break;
      
    case 'cosmic-fire':
      // Red, Orange, Yellow, Gold, Purple
      const randFire = Math.random();
      if (randFire < 0.5) {
        h = 12 + Math.random() * 25; // Orange/Red
      } else if (randFire < 0.8) {
        h = 45 + Math.random() * 15; // Yellow/Gold
      } else if (randFire < 0.95) {
        h = 275; s = 80; l = 40; // Violet smoke
      } else {
        h = 60; s = 100; l = 95; // Incandescent hot white
      }
      break;

    case 'frozen-aurora':
      // Teal, Emerald Green, Blue, Pale Indigo
      const randAurora = Math.random();
      if (randAurora < 0.45) {
        h = 135 + Math.random() * 30; // Aurora Green
      } else if (randAurora < 0.85) {
        h = 180 + Math.random() * 25; // Ice Cyan/Blue
      } else {
        h = 250; s = 85; l = 65; // Pale purple glow
      }
      break;

    case 'magic-forest':
      // Emerald, Lime, Mint, Amethyst
      const randForest = Math.random();
      if (randForest < 0.5) {
        h = 145; // Emerald
      } else if (randForest < 0.8) {
        h = 85 + Math.random() * 20; // Lime Green
      } else {
        h = 295; s = 90; l = 65; // Magic Amethyst
      }
      break;

    case 'gold-luxury':
      // Deep gold, Champange, Copper, White
      const randGold = Math.random();
      if (randGold < 0.7) {
        h = 38 + Math.random() * 10; // Gold
        s = 85;
        l = 45 + Math.random() * 20;
      } else if (randGold < 0.9) {
        h = 18; s = 80; l = 40; // Copper/Bronze
      } else {
        h = 45; s = 100; l = 92; // Champagne bright white
      }
      break;

    case 'random-rainbow':
    default:
      h = Math.floor(Math.random() * 360);
      s = 100;
      l = 55;
      break;
  }
  
  return { h, s, l };
}

// Trigger Explosion
function createExplosion(x, y, overrideCount = null) {
  const count = overrideCount !== null ? overrideCount : currentSettings.count;
  const speed = currentSettings.speed;
  const baseSize = currentSettings.size;
  const decay = currentSettings.decay;
  const friction = currentSettings.friction;
  const gravity = currentSettings.gravity;
  const theme = currentSettings.theme;

  let spawned = 0;
  
  // Find inactive particles in the pool
  for (let i = 0; i < MAX_POOL_SIZE; i++) {
    if (spawned >= count) break;
    
    const p = particlePool[i];
    if (!p.active) {
      // Physics calculations: velocity vectors pointing outward in a full circle
      const angle = Math.random() * Math.PI * 2;
      
      // Use exponential spread for speeds, so particles are grouped nicely
      const velocityPower = Math.pow(Math.random(), 1.5);
      const velocityMagnitude = velocityPower * speed;
      
      const vx = Math.cos(angle) * velocityMagnitude + (Math.random() - 0.5) * 1.5;
      const vy = Math.sin(angle) * velocityMagnitude + (Math.random() - 0.5) * 1.5;
      
      // Determine if particle is a "glow halo" (larger, lower alpha, slower decay)
      const isHalo = Math.random() < 0.25; // 25% of particles are glows
      const particleSize = isHalo 
        ? baseSize * (1.6 + Math.random() * 1.8) 
        : baseSize * (0.35 + Math.random() * 0.7);
        
      const color = getRandomColor(theme);
      
      // Halos decay slightly slower to stay as neon fog
      const particleDecay = isHalo ? decay * 0.75 : decay;

      p.activate(x, y, vx, vy, particleSize, color.h, color.s, color.l, particleDecay, friction, gravity, isHalo);
      
      activeCount++;
      spawned++;
    }
  }

  // Play synthesized audio
  playSynthesizedSound(speed, spawned);
}

// Drag Trail particle generator (smaller bursts)
function createTrail(x, y) {
  const theme = currentSettings.theme;
  const speed = currentSettings.speed * 0.4; // Slower during trail drag
  const baseSize = currentSettings.size * 0.8;
  const decay = currentSettings.decay * 1.5; // Fades much quicker
  const friction = currentSettings.friction;
  const gravity = currentSettings.gravity;
  
  let spawned = 0;
  const trailCount = 8; // Small number of particles per trail frame

  for (let i = 0; i < MAX_POOL_SIZE; i++) {
    if (spawned >= trailCount) break;
    
    const p = particlePool[i];
    if (!p.active) {
      const angle = Math.random() * Math.PI * 2;
      const velocityMagnitude = Math.random() * speed;
      const vx = Math.cos(angle) * velocityMagnitude;
      const vy = Math.sin(angle) * velocityMagnitude;
      
      const isHalo = Math.random() < 0.15;
      const particleSize = isHalo 
        ? baseSize * 1.8 
        : baseSize * (0.4 + Math.random() * 0.6);
        
      const color = getRandomColor(theme);

      p.activate(x, y, vx, vy, particleSize, color.h, color.s, color.l, decay, friction, gravity, isHalo);
      activeCount++;
      spawned++;
    }
  }
}

// Canvas Sizing
function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const width = window.innerWidth;
  const height = window.innerHeight;
  
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  canvas.style.width = width + 'px';
  canvas.style.height = height + 'px';
  
  ctx.scale(dpr, dpr);
}

// --- Main Engine Loop ---
let lastTime = performance.now();
let frameCount = 0;
let fpsTimer = 0;
const targetFPSInterval = 1000; // Update stats every second

function loop(timestamp) {
  // Delta time calculation for consistent physics speed across frame rates (60hz, 120hz, 144hz, etc.)
  let dt = (timestamp - lastTime) / 16.666; // Normalized around 60fps (16.67ms)
  lastTime = timestamp;
  
  // Cap delta time to prevent physics explosions when tab goes background
  if (dt > 4) dt = 4;

  // Frame counter for FPS display
  frameCount++;
  fpsTimer += timestamp - (timestamp - (dt * 16.666)); // Add actual elapsed time
  if (fpsTimer >= targetFPSInterval) {
    fpsVal.textContent = Math.round((frameCount * 1000) / fpsTimer);
    frameCount = 0;
    fpsTimer = 0;
  }
  
  particlesVal.textContent = activeCount.toLocaleString();

  // Clear Screen with trails: draw semi-transparent background rectangle
  ctx.fillStyle = `rgba(3, 3, 8, ${currentSettings.trail})`;
  
  // If glow is enabled, we use lighter composition, otherwise standard source-over
  if (toggleGlow.checked) {
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
    ctx.globalCompositeOperation = 'lighter';
  } else {
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
  }

  // Update and draw particles from pool
  for (let i = 0; i < MAX_POOL_SIZE; i++) {
    const p = particlePool[i];
    if (p.active) {
      p.update(dt);
      p.draw(ctx);
    }
  }

  requestAnimationFrame(loop);
}

// --- Preset Configuration Updater ---
function applyPreset(presetName) {
  const preset = presets[presetName];
  if (!preset) return;

  // Update DOM sliders
  sliderCount.value = preset.count;
  valCount.textContent = preset.count.toLocaleString();
  
  sliderSpeed.value = preset.speed;
  valSpeed.textContent = preset.speed;
  
  sliderSize.value = preset.size;
  valSize.textContent = preset.size + 'px';
  
  sliderGravity.value = preset.gravity;
  valGravity.textContent = preset.gravity;
  
  sliderFriction.value = preset.friction;
  valFriction.textContent = preset.friction;
  
  sliderDecay.value = preset.decay;
  valDecay.textContent = preset.decay;
  
  toggleGlow.checked = preset.glow;

  // Update settings state
  currentSettings.count = preset.count;
  currentSettings.speed = preset.speed;
  currentSettings.size = preset.size;
  currentSettings.gravity = preset.gravity;
  currentSettings.friction = preset.friction;
  currentSettings.decay = preset.decay;
  currentSettings.glow = preset.glow;
  currentSettings.trail = preset.trail;
}

// --- Interaction / Event Listeners ---

let isDrawing = false;

// Setup interactions
function setupEvents() {
  // Window Resizing
  window.addEventListener('resize', resizeCanvas);
  
  // Screen click triggers explosion
  window.addEventListener('mousedown', (e) => {
    // Ignore clicks on HUD control cards or toggle buttons
    if (e.target.closest('#settings-card, #toggle-hud-btn, #stats-panel, #instruction-toast')) return;
    
    isDrawing = true;
    createExplosion(e.clientX, e.clientY);
    
    // Hide toast instructions on click
    if (instructionToast.style.opacity !== '0') {
      instructionToast.style.opacity = '0';
      instructionToast.style.pointerEvents = 'none';
    }
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDrawing) return;
    if (e.target.closest('#settings-card, #toggle-hud-btn, #stats-panel, #instruction-toast')) return;
    
    createTrail(e.clientX, e.clientY);
  });

  window.addEventListener('mouseup', () => {
    isDrawing = false;
  });

  // Touch support for mobiles/tablets
  window.addEventListener('touchstart', (e) => {
    if (e.target.closest('#settings-card, #toggle-hud-btn, #stats-panel, #instruction-toast')) return;
    isDrawing = true;
    
    const touch = e.touches[0];
    createExplosion(touch.clientX, touch.clientY);
    
    // Hide toast instructions on touch
    if (instructionToast.style.opacity !== '0') {
      instructionToast.style.opacity = '0';
      instructionToast.style.pointerEvents = 'none';
    }
  });

  window.addEventListener('touchmove', (e) => {
    if (!isDrawing) return;
    if (e.target.closest('#settings-card, #toggle-hud-btn, #stats-panel, #instruction-toast')) return;
    
    const touch = e.touches[0];
    createTrail(touch.clientX, touch.clientY);
  });

  window.addEventListener('touchend', () => {
    isDrawing = false;
  });

  // Toggle HUD Panel
  function toggleHUD() {
    toggleHudBtn.classList.toggle('active');
    settingsCard.classList.toggle('collapsed');
  }

  toggleHudBtn.addEventListener('click', toggleHUD);

  // Keyboard shortcut (H)
  window.addEventListener('keydown', (e) => {
    if (e.key === 'h' || e.key === 'H') {
      toggleHUD();
    }
  });

  // Presets and Themes dropdown change
  presetSelect.addEventListener('change', (e) => {
    applyPreset(e.target.value);
    // Center point preview burst
    createExplosion(window.innerWidth / 2, window.innerHeight / 2);
  });

  themeSelect.addEventListener('change', (e) => {
    currentSettings.theme = e.target.value;
    // Burst preview in new theme
    createExplosion(window.innerWidth / 2, window.innerHeight / 2);
  });

  // Sliders Change Events
  sliderCount.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    currentSettings.count = val;
    valCount.textContent = val.toLocaleString();
  });

  sliderSpeed.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    currentSettings.speed = val;
    valSpeed.textContent = val;
  });

  sliderSize.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    currentSettings.size = val;
    valSize.textContent = val.toFixed(1) + 'px';
  });

  sliderGravity.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    currentSettings.gravity = val;
    valGravity.textContent = val.toFixed(2);
  });

  sliderFriction.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    currentSettings.friction = val;
    valFriction.textContent = val.toFixed(2);
  });

  sliderDecay.addEventListener('input', (e) => {
    const val = Number(e.target.value);
    currentSettings.decay = val;
    valDecay.textContent = val.toFixed(3);
  });

  // Clear Screen
  clearBtn.addEventListener('click', () => {
    // Deactivate all particles
    for (let i = 0; i < MAX_POOL_SIZE; i++) {
      particlePool[i].active = false;
    }
    activeCount = 0;
  });

  // Auto Demo Loop
  let demoInterval = null;
  demoBtn.addEventListener('click', () => {
    if (demoInterval) {
      // Stop Demo
      clearInterval(demoInterval);
      demoInterval = null;
      demoBtn.textContent = 'Auto Demo';
      demoBtn.classList.remove('active-demo');
      demoBtn.style.background = '';
      demoBtn.style.color = '';
    } else {
      // Start Demo
      demoBtn.textContent = 'Stop Demo';
      demoBtn.classList.add('active-demo');
      demoBtn.style.background = 'linear-gradient(135deg, #ff007f 0%, #ff5252 100%)';
      demoBtn.style.color = '#fff';
      
      // Immediate explosion in center
      createExplosion(window.innerWidth / 2, window.innerHeight / 2);
      
      demoInterval = setInterval(() => {
        const x = 0.15 * window.innerWidth + Math.random() * 0.7 * window.innerWidth;
        const y = 0.15 * window.innerHeight + Math.random() * 0.6 * window.innerHeight;
        
        // Randomly pick a preset to make demo varied
        const presetKeys = Object.keys(presets);
        const randomPreset = presetKeys[Math.floor(Math.random() * presetKeys.length)];
        presetSelect.value = randomPreset;
        applyPreset(randomPreset);
        
        // Randomize theme occasionally
        if (Math.random() < 0.3) {
          const themes = ['neon-cyber', 'cosmic-fire', 'frozen-aurora', 'magic-forest', 'gold-luxury', 'random-rainbow'];
          const randomTheme = themes[Math.floor(Math.random() * themes.length)];
          themeSelect.value = randomTheme;
          currentSettings.theme = randomTheme;
        }

        createExplosion(x, y);
      }, 1000);
    }
  });
}

// --- Initialization ---
function init() {
  resizeCanvas();
  initPool();
  setupEvents();
  
  // Set default preset slider values on load
  applyPreset('cosmic-nova');
  
  // Run first canvas loop frame
  requestAnimationFrame(loop);
  
  // Trigger initial welcome explosion in the center after a tiny delay
  setTimeout(() => {
    createExplosion(window.innerWidth / 2, window.innerHeight / 2, 800);
  }, 400);
}

// Start Simulator
window.addEventListener('load', init);
