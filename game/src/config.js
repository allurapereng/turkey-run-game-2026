// Pardon Run — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.
// v2: 16-bit palette — graded skies, shaded ground, layered sprite
// colours. Every colour is still drawn from code, nothing is loaded.

export const FIELD = { width: 1280, height: 720, groundY: 640 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** Distance (metres) at which the farmyard ends and the kitchen begins. */
export const STAGE_SPLIT_M = 400;
/** Distance (metres) at which the turkey escapes and the run ends. */
export const ESCAPE_M = 800;

export const PLAYER = {
  width: 62,
  height: 58,
  /** Pixels per second the turkey walks left/right on top of the scroll. */
  walkSpeed: 250,
  /** Pixels per second the world scrolls past (the turkey's run speed). */
  scrollSpeed: 265,
  scrollPerStage: 35,
  jumpVelocity: -660,
  gravity: 1850,
  dashSpeed: 620,
  dashTime: 0.32,
  dashCooldown: 1.1,
  invulnerable: 1.5,
};

export const LIVES = 3;

export const FARMER = {
  width: 66,
  height: 96,
  patrolSpeed: 90,
  chaseSpeed: 270,
  lungeSpeed: 560,
  lungeTime: 0.34,
  /** Wind-up before a lunge: long enough to read, short enough to fear. */
  telegraphTime: 0.8,
  recoverTime: 0.7,
  /** How close the turkey must be (px) before the farmer starts chasing. */
  visionRange: 400,
  /** How close before the farmer telegraphs a lunge. */
  lungeRange: 175,
  /** Seconds hidden before the farmer gives up and goes back to patrol. */
  giveUpTime: 2.0,
  /** Grace after every (re)start and after every catch: he naps. */
  gracePeriod: 3.5,
  /** "?" phase when he first spots the turkey: he walks over slowly. */
  suspiciousTime: 1.0,
  /** Opening ramp: the farmer is slower while the run is young. */
  openingSeconds: 5,
  openingSpeed: 0.65,
};

export const KNIFE = {
  width: 34,
  height: 52,
  fallSpeed: 330,
  fallPerLevel: 26,
  interval: 0.85,
  intervalScale: 0.92,
  minInterval: 0.3,
  dodgePoints: 1,
  /** No knife falls before this many seconds: the opening stays fair. */
  firstDelay: 2.5,
};

export const CORN = {
  size: 26,
  points: 10,
  interval: 1.7,
  /** Seconds between corn pickups before the combo chain breaks. */
  comboWindow: 2.5,
  /** Highest combo multiplier. */
  comboMax: 5,
};

export const OVEN = {
  width: 116,
  height: 96,
  /** Gap between ovens in the kitchen stage, in pixels of scroll. */
  gap: 620,
  flameHeight: 54,
};

/** The Pardon Bell: the signature finale at 800 m. The turkey reaches the
 * bell, the scroll stops, and the player holds SPACE (or B) for ringTime
 * seconds while the farmer walks in — the bell only pardons a turkey that
 * rings it. A hit resets the ring, never the run: the bell stays put. */
export const BELL = {
  /** Seconds the button must be held to ring the pardon. */
  ringTime: 3,
  /** How far behind the turkey the farmer starts the finale, in px. */
  farmerStartGap: 480,
  /** The farmer walks in, he does not sprint: chase speed multiplier. */
  farmerSpeedMul: 0.22,
  /** How close the turkey must stay to the bell for the ring to count. */
  zoneRadius: 150,
  /** The ring drains at half the fill rate when the button is released. */
  drainRate: 0.5,
};

export const HAY = {
  width: 92,
  height: 64,
  count: 3,
};

export const PALETTE = {
  // --- 64-bit sky: six-stop dusk, no banding ---
  skyTop: '#C85A3C',
  skyMid: '#E8734A',
  skyHorizon: '#F7CE68',
  skyBottom: '#FBE3A1',
  sun: '#FFF3C4',
  sunGlow: 'rgba(255, 232, 163, 0.4)',
  cloud: '#FFF3D6',
  cloudBright: '#FFFDF5',
  cloudShade: '#F2D3A0',
  hill: '#A9716B',
  hillDark: '#8A5A5E',
  bush: '#4E6B2A',
  bushLight: '#6B8A3A',
  flower: '#FF8FAB',
  // --- farmyard ground: shaded grass, dirt with speckles ---
  grass: '#7A9B3F',
  grassLight: '#93B84E',
  grassDark: '#5F7F31',
  grassTuft: '#A8C96A',
  dirt: '#C89B6A',
  dirtLight: '#D9AC77',
  dirtDark: '#A97B4F',
  dirtSpeck: '#8A6238',
  // --- barn & fence: plank lines, wood grain ---
  barn: '#8A4B2D',
  barnDark: '#6E3A22',
  barnPlank: '#A05A36',
  barnRoof: '#5C2E1B',
  barnDoor: '#3A2A1E',
  barnWindow: '#FFE8A3',
  fence: '#7A5A38',
  fenceLight: '#96703F',
  fenceDark: '#5C4026',
  // --- hay: layered gold with texture strokes ---
  hay: '#E9C46A',
  hayLight: '#F2D98C',
  hayDark: '#C9A227',
  hayStraw: '#B98A1F',
  // --- kitchen: warm wall with wainscot, shaded tiles ---
  kitchenWall: '#E3B45A',
  kitchenWallDark: '#C98F3D',
  kitchenTile: '#F4D58D',
  kitchenTileShade: '#E3C078',
  kitchenWainscot: '#7A4A26',
  kitchenFloor: '#8A5A33',
  kitchenFloorDark: '#6E4526',
  kitchenFloorLight: '#A9713F',
  table: '#5C3A21',
  tableLight: '#7A4E2C',
  shelf: '#5C3A21',
  jarGlass: '#BFE3D0',
  jarJam: '#B03A2E',
  panMetal: '#5C6B7A',
  panDark: '#3A3F4A',
  // --- turkey: layered browns, red comb, pale head ---
  turkey: '#8A5230',
  turkeyDark: '#6E3F22',
  turkeyFeather: '#A66A3F',
  turkeyHighlight: '#D9A066',
  turkeyBelly: '#C89B6A',
  tail: ['#A0522D', '#D2691E', '#E8A33C'],
  tailBand: '#5C2E1B',
  head: '#E8DCC8',
  beak: '#F2A541',
  beakDark: '#D98A1F',
  comb: '#D64545',
  wattle: '#E5534B',
  leg: '#E8A33C',
  // --- farmer: plaid shirt, denim overalls, boots, straw hat ---
  farmerShirt: '#F4F1DE',
  farmerPlaid: '#C0392B',
  farmerDenim: '#3E5C76',
  farmerDenimDark: '#2E455C',
  farmerSkin: '#E8B88A',
  farmerSkinShade: '#C98F5F',
  farmerHat: '#E9C46A',
  farmerHatBand: '#8A6D1F',
  farmerBoots: '#5C3A21',
  farmerBeard: '#E8E0D0',
  // --- hazards & pickups ---
  knife: '#D7DCE3',
  knifeEdge: '#F4F6F8',
  knifeShine: '#FFFFFF',
  handle: '#7A4A26',
  handleRivet: '#E8DCC8',
  corn: '#F2C94C',
  cornDark: '#D9A91F',
  cornHusk: '#5F7F31',
  cornHuskLight: '#7A9B3F',
  ovenBody: '#3A3F4A',
  ovenBodyLight: '#4A5160',
  ovenDoor: '#23262E',
  ovenKnob: '#C9CFD8',
  ovenHandle: '#8A8F9A',
  fire: ['#FF6B35', '#FFB703', '#FFE66D'],
  fireGlow: 'rgba(255, 107, 53, 0.16)',
  // --- the pardon bell & ceremony ---
  bellGold: '#F2C94C',
  bellDark: '#B8860B',
  bellRope: '#8A6D1F',
  bellWood: '#5C3A21',
  bellWoodLight: '#7A4E2C',
  confetti: ['#F2C94C', '#E5534B', '#7AC74F', '#5B8DEF', '#FF8FAB'],
  // --- UI ---
  panel: '#252B38',
  panelSoft: 'rgba(37, 43, 56, 0.9)',
  panelSolid: '#252B38',
  text: '#EEF1F5',
  textShadow: 'rgba(20, 16, 12, 0.85)',
  muted: '#C9CFD8',
  gold: '#F2C94C',
  danger: '#E5534B',
  dangerDark: '#B03A2E',
  good: '#7AC74F',
  combo: '#FFB703',
};

/** System font stack only: no font file is ever loaded, the game is offline. */
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'pardon-run.best';
