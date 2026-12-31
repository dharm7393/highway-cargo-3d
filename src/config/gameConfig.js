// Single-source-of-truth config for Modes, Maps, Themes, 10 Levels, Truck Colors & Horns

export const MODES = [
  { id: 'race', name: 'Race', desc: 'Beat 5 rival trucks across 3 laps. Finish Top 3 with cargo intact.', laps: 3 },
  { id: 'time_trial', name: 'Time Trial', desc: 'Solo sprint against the clock. Finish 2 laps before time expires.', laps: 2, timeLimit: 110 },
  { id: 'safe_delivery', name: 'Safe Delivery', desc: 'Zero-damage run! Any collision or guardrail hit fails the mission.', laps: 2 },
  { id: 'endless', name: 'Endless', desc: 'Drive as far as possible without dropping cargo or flipping.', laps: 999 }
];

export const MAPS = [
  {
    id: 'mumbai_port',
    name: 'Mumbai Port',
    roadType: 'Flat Port Highway',
    difficulty: 'Easy',
    diffClass: 'easy',
    unlockAfterLevel: 0,
    unlockText: 'Open from start',
    roadWidth: 14.8,
    hillAmp: 2.0,
    curveAmp: 30,
    grip: 1.0,
    bumps: 0.0,
    groundColor: 0x3b4856,
    cliffColor: 0x475569,
    accent: 'port'
  },
  {
    id: 'village',
    name: 'Village',
    roadType: 'Potholes & Speed Breakers',
    difficulty: 'Easy-Med',
    diffClass: 'easy',
    unlockAfterLevel: 1,
    unlockText: 'Complete Level 1 to unlock',
    roadWidth: 13.4,
    hillAmp: 7.0,
    curveAmp: 55,
    grip: 0.94,
    bumps: 0.45,
    groundColor: 0x2f5a27,
    cliffColor: 0x6b5b45,
    accent: 'village'
  },
  {
    id: 'desert',
    name: 'Desert',
    roadType: 'Sand & Drift Curves',
    difficulty: 'Medium',
    diffClass: 'med',
    unlockAfterLevel: 3,
    unlockText: 'Complete Level 3 to unlock',
    roadWidth: 14.0,
    hillAmp: 9.0,
    curveAmp: 72,
    grip: 0.80,
    bumps: 0.15,
    groundColor: 0xc28a3d,
    cliffColor: 0xb4692c,
    accent: 'desert'
  },
  {
    id: 'ghat_road',
    name: 'Ghat Road',
    roadType: 'Steep Climbs & Hairpins',
    difficulty: 'Hard',
    diffClass: 'hard',
    unlockAfterLevel: 5,
    unlockText: 'Complete Level 5 to unlock',
    roadWidth: 12.8,
    hillAmp: 22.0,
    curveAmp: 86,
    grip: 0.92,
    bumps: 0.25,
    groundColor: 0x3e352b,
    cliffColor: 0x5d4838,
    accent: 'ghat'
  },
  {
    id: 'snow_pass',
    name: 'Snow Pass',
    roadType: 'Icy Narrow Cliff Pass',
    difficulty: 'Extreme',
    diffClass: 'hard',
    unlockAfterLevel: 7,
    unlockText: 'Complete Level 7 to unlock',
    roadWidth: 11.6,
    hillAmp: 24.0,
    curveAmp: 92,
    grip: 0.68,
    bumps: 0.30,
    groundColor: 0xdbeafe,
    cliffColor: 0x64748b,
    accent: 'snow'
  }
];

export const THEMES = [
  {
    id: 'day',
    name: 'Day',
    desc: 'Crisp blue skies and bright mountain sunlight',
    skyTop: [0.18, 0.48, 0.88],
    skyMid: [0.68, 0.86, 0.98],
    fogHex: 0x9ecae8,
    fogDensity: 0.0010,
    sunHex: 0xfff4d6,
    sunIntensity: 2.3,
    hemiSky: 0xbadfff,
    hemiGround: 0x3a3228,
    hemiIntensity: 0.72,
    exposure: 0.95,
    rain: false,
    headlights: false
  },
  {
    id: 'sunset',
    name: 'Sunset',
    desc: 'Warm golden Himalayan sunset glow',
    skyTop: [0.32, 0.45, 0.66],
    skyMid: [0.95, 0.56, 0.30],
    fogHex: 0xd4844a,
    fogDensity: 0.00145,
    sunHex: 0xffa952,
    sunIntensity: 2.35,
    hemiSky: 0xffc994,
    hemiGround: 0x261a14,
    hemiIntensity: 0.52,
    exposure: 0.90,
    rain: false,
    headlights: false
  },
  {
    id: 'night',
    name: 'Night',
    desc: 'Dark highway with live truck headlights & low visibility',
    skyTop: [0.03, 0.05, 0.14],
    skyMid: [0.08, 0.11, 0.22],
    fogHex: 0x0b1020,
    fogDensity: 0.0028,
    sunHex: 0x6b8cff,
    sunIntensity: 0.48,
    hemiSky: 0x223355,
    hemiGround: 0x0a0a0e,
    hemiIntensity: 0.30,
    exposure: 0.82,
    rain: false,
    headlights: true
  },
  {
    id: 'monsoon',
    name: 'Monsoon',
    desc: 'Heavy rainfall, misty road & slippery asphalt',
    skyTop: [0.16, 0.22, 0.30],
    skyMid: [0.36, 0.44, 0.52],
    fogHex: 0x526474,
    fogDensity: 0.0024,
    sunHex: 0xcbd5e1,
    sunIntensity: 1.15,
    hemiSky: 0x94a3b8,
    hemiGround: 0x1e293b,
    hemiIntensity: 0.58,
    exposure: 0.86,
    rain: true,
    headlights: true
  }
];

export const LEVELS = [
  { id: 1,  name: 'Mumbai Port',      mapId: 'mumbai_port', themeId: 'day',     desc: 'Flat port highway — learn manual controls & Nitro' },
  { id: 2,  name: 'Village Road',     mapId: 'village',     themeId: 'day',     desc: 'Speed breakers and rural bumps' },
  { id: 3,  name: 'Highway Rush',     mapId: 'mumbai_port', themeId: 'sunset',  desc: 'Faster rivals on busy sunset lanes' },
  { id: 4,  name: 'Rajasthan Desert', mapId: 'desert',      themeId: 'sunset',  desc: 'Loose sand and wide drift curves' },
  { id: 5,  name: 'Kerala Monsoon',   mapId: 'village',     themeId: 'monsoon', desc: 'Driving rain and slippery wet road' },
  { id: 6,  name: 'Forest Night',     mapId: 'ghat_road',   themeId: 'night',   desc: 'Headlights on, low night visibility' },
  { id: 7,  name: 'Ghat Road',        mapId: 'ghat_road',   themeId: 'sunset',  desc: 'Steep climbs and sharp mountain hairpins' },
  { id: 8,  name: 'Broken Bridge',    mapId: 'desert',      themeId: 'day',     desc: 'High-speed bumps and aggressive rivals' },
  { id: 9,  name: 'Snow Pass',        mapId: 'snow_pass',   themeId: 'day',     desc: 'Icy narrow cliff highway' },
  { id: 10, name: 'Himalayan Final',  mapId: 'snow_pass',   themeId: 'monsoon', desc: 'All challenges combined — ultimate cargo test' }
];

export const TRUCK_COLORS = [
  { id: 'classic_blue', name: 'Himalayan Blue', cabinHex: 0x0b63b8, swatch: '#0b63b8' },
  { id: 'royal_red',    name: 'Jaipur Crimson', cabinHex: 0xb91c1c, swatch: '#b91c1c' },
  { id: 'emerald',      name: 'Kerala Emerald', cabinHex: 0x15803d, swatch: '#15803d' },
  { id: 'saffron',      name: 'Saffron Gold',   cabinHex: 0xd97706, swatch: '#d97706' },
  { id: 'midnight',     name: 'Midnight Violet',cabinHex: 0x6d28d9, swatch: '#6d28d9' }
];

export const HORN_PRESETS = [
  { id: 'desi_air',   name: 'Desi Air Horn',   freqs: [220, 277.2, 329.6], type: 'sawtooth' },
  { id: 'highway_lo', name: 'Heavy Bass Truck',freqs: [130.8, 164.8, 196], type: 'sawtooth' },
  { id: 'melody_hi',  name: 'Ghat Dual-Tone',  freqs: [349.2, 440, 523.2], type: 'triangle' }
];

export const STORAGE_KEYS = {
  PROGRESS: 'highway_cargo_progress_v2',
  SETTINGS: 'highway_cargo_settings_v2'
};

export const DEFAULT_SETTINGS = {
  sfxVolume: 0.8,
  musicVolume: 0.4,
  quality: 'high', // 'low' | 'medium' | 'high'
  hornId: 'desi_air',
  controls: 'buttons' // 'buttons' | 'keyboard'
};

export function loadProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.PROGRESS) || '{}');
    return {
      completedLevel: Number(raw.completedLevel || 0),
      stars: raw.stars || {},
      bestEndless: Number(raw.bestEndless || 0)
    };
  } catch {
    return { completedLevel: 0, stars: {}, bestEndless: 0 };
  }
}

export function saveProgress(prog) {
  try { localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(prog)); } catch {}
}

export function loadSettings() {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) || '{}') };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  try { localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings)); } catch {}
}
