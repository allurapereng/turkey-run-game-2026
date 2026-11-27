// Pardon Run — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.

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
  telegraphTime: 0.6,
  recoverTime: 0.7,
  /** How close the turkey must be (px) before the farmer starts chasing. */
  visionRange: 400,
  /** How close before the farmer telegraphs a lunge. */
  lungeRange: 175,
  /** Seconds hidden before the farmer gives up and goes back to patrol. */
  giveUpTime: 2.0,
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
};

export const CORN = {
  size: 26,
  points: 10,
  interval: 1.7,
};

export const OVEN = {
  width: 116,
  height: 96,
  /** Gap between ovens in the kitchen stage, in pixels of scroll. */
  gap: 620,
  flameHeight: 54,
};

export const HAY = {
  width: 92,
  height: 64,
  count: 3,
};

export const PALETTE = {
  skyTop: '#F2A541',
  skyBottom: '#E76F51',
  sun: '#FFE8A3',
  cloud: '#FFF3D6',
  barn: '#8A4B2D',
  barnRoof: '#6E3A22',
  fence: '#7A5A38',
  grass: '#7A9B3F',
  grassDark: '#5F7F31',
  dirt: '#C89B6A',
  dirtDark: '#A97B4F',
  hay: '#E9C46A',
  hayDark: '#C9A227',
  kitchenWall: '#E9C46A',
  kitchenTile: '#F4D58D',
  kitchenFloor: '#8A5A33',
  kitchenFloorDark: '#6E4526',
  table: '#5C3A21',
  turkey: '#8A5230',
  turkeyDark: '#6E3F22',
  tail: ['#A0522D', '#D2691E', '#E8A33C'],
  head: '#E8DCC8',
  beak: '#F2A541',
  wattle: '#E5534B',
  farmerShirt: '#F4F1DE',
  farmerDenim: '#3E5C76',
  farmerSkin: '#E8B88A',
  farmerHat: '#E9C46A',
  knife: '#D7DCE3',
  knifeEdge: '#F4F6F8',
  handle: '#7A4A26',
  corn: '#F2C94C',
  cornHusk: '#5F7F31',
  ovenBody: '#3A3F4A',
  ovenDoor: '#23262E',
  fire: ['#FF6B35', '#FFB703', '#FFE66D'],
  panel: '#252B38',
  panelSoft: 'rgba(37, 43, 56, 0.82)',
  text: '#EEF1F5',
  muted: '#C9CFD8',
  gold: '#F2C94C',
  danger: '#E5534B',
  good: '#7AC74F',
};

/** System font stack only: no font file is ever loaded, the game is offline. */
export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'pardon-run.best';
