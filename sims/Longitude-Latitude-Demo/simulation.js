/* =============================================================================
 * Longitude/Latitude Demonstrator — accessible HTML5 port
 *
 * Projection math: kl-unl-celestial-sphere.js (horizon system, opaque globe).
 * Coastlines: kl-unl-earth-shores.js. DualControl for latitude / longitude.
 * ===========================================================================*/

import {
  CelestialSphere, Circle, CELESTIAL_SPHERE_COLORS,
  R2D, TWO_PI, D2R, drawOrientedLabel, drawStarSprite
} from '../foundation/js/kl-unl-celestial-sphere.js';

import {
  pMod, clamp, speak, legToFixed, keyAccel, logAct, hexToRGBA,
  announceLive, announceSettled, VO_FIX_LGND,
  descMoreKeys, hideMoreKeys
} from '../foundation/js/kl-unl-utils.js';

//import { EARTH_SHORES } from '../foundation/js/kl-unl-earth-shores.js';
//import { EARTH_SHORES } from './images/shore-data_02.js';
//import { EARTH_SHORES } from './images/kl-unl-earth-shores.js';
import { EARTH_SHORES }       from './images/kl-unl-earth-shores.js';  // XXX shift to foundation and adjust 2 Cel and Ecl-Zod sims
import { EARTH_INLAND_WATER } from './images/kl-unl-earth-shores.js';
import { IDL }                from '../foundation/js/kl-unl-earth-idl.js';
import { DualControl  }       from '../foundation/js/kl-unl-dual-control.js';

logAct('INIT_LongLat');

// Assume vanilla URL (masthead and control panels shown)
let urlClean = false;

// When hovering over city, if clicking adjust position to exact location
let   focusTimer;
const syncToCity   =  true;
let   onCity       =    -1;
let   cityBulletin = '';

const pntDown              = {};
const MOUSE_CITY_RADIUS_PX =  6;  // mouse positioning to activate city name display
const TOUCH_CITY_RADIUS_PX = 22;  // is widened for touch, as fingers are big

// ---- stage / canvas geometry --------------------------------------------
const R  = 150;        // sphere radius in stage px (sphere.size = 300 -> r = 150)
const CW = 440;        // canvas internal width
const CH = 400;        // canvas internal height
const CX = 220;        // globe center x
const CY = 200;        // globe center y

const INIT_THETA = 290;
const INIT_PHI   =  25;
const INIT_LAT   =  40.822647;  // cursor latitude  (signed, North+)
const INIT_LON   = -96.698409;  // cursor longitude (signed, East+)
const LAT_PREC   =   1;
const LON_PREC   =   1;
const VIEW_STEP  =   1;
//const POLY_LIMIT =  25;    // shoreDemo.polyLimit
const POLY_LIMIT = 200;    // shoreDemo.polyLimit

const S = new CelestialSphere(150);
S.CSC = CELESTIAL_SPHERE_COLORS;
S.setLatitude(41);
S.setSiderealTime(0);

const COL = {
  shore:         '#555555',
  water:         '#90d5ff',
  equator:       'rgba(71,137,48,0.7)',
  primeMeridian: 'rgba(255,131,57,0.7)',
  idl:           'rgba(255,131,57,0.7)',
  meridian:      'rgba(80,80,80,0.1)',
  grayEquator:   'rgba(80,80,80,0.1)',
  smallCircle:   'rgba(144,144,144,0.5)',
  latArc:        'rgba(75,75,254,1)',
  longArc:       'rgba(254,75,75,1)',
  latLabel:      '#4b4bfe',
  longLabel:     '#fe4b4b',
  equatorLabel:  '#478930',
  featureLabel:  '#ff8339',
  cityDot:       '#666666',
  cityDotHi:     '#666666',
  cursorDot:     '#000000'
};

const CITY_LIST = [
  {name:"Buenos Aires, Argentina", lat:{deg:34,min:34.18333,dir:"S"},lon:{deg: 58,min:24.7,    dir:"W"}},
  {name:"Lima, Peru",              lat:{deg:12,min: 3.24852,dir:"S"},lon:{deg: 76,min:56.6739, dir:"W"}},
  {name:"Casablanca, Morocco",     lat:{deg:33,min:36.44556,dir:"N"},lon:{deg:  7,min:37.09968,dir:"W"}},
  {name:"Monrovia, Liberia",       lat:{deg: 6,min:21.7958, dir:"N"},lon:{deg: 10,min:42.14916,dir:"W"}},
  {name:"São Paulo, Brazil",       lat:{deg:23,min:33.54552,dir:"S"},lon:{deg: 46,min:43.95792,dir:"W"}},
  {name:"Lincoln, Nebraska",       lat:{deg:40,min:49.35882,dir:"N"},lon:{deg: 96,min:41.90454,dir:"W"}},
  {name:"Baghdad, Iraq",           lat:{deg:33,min:19.2096, dir:"N"},lon:{deg: 44,min:22.74522,dir:"E"}},
  {name:"Greenwich, England",      lat:{deg:51,min:28.6404, dir:"N"},lon:{deg:  0,min: 0.02058,dir:"W"}},
  {name:"Singapore",               lat:{deg: 1,min:20.052,  dir:"N"},lon:{deg:103,min:44.142,  dir:"E"}},
  {name:"Havana, Cuba",            lat:{deg:23,min: 8.16444,dir:"N"},lon:{deg: 82,min:20.9529, dir:"W"}},
  {name:"Canberra, Australia",     lat:{deg:35,min:19.08066,dir:"S"},lon:{deg:149,min: 0.55476,dir:"E"}},
  {name:"Kolkata, India",          lat:{deg:22,min:32.75898,dir:"N"},lon:{deg: 88,min:20.87622,dir:"E"}},
  {name:"Beijing, China",          lat:{deg:39,min:54.47112,dir:"N"},lon:{deg:116,min:26.10966,dir:"E"}},
  {name:"Reykjavik, Iceland",      lat:{deg:64,min: 9.92232,dir:"N"},lon:{deg: 22,min: 1.22826,dir:"W"}},
  {name:"Murmansk, Russia",        lat:{deg:68,min:59.66424,dir:"N"},lon:{deg: 33,min: 5.4384, dir:"E"}},
  {name:"Washington DC",           lat:{deg:38,min:53.33442,dir:"N"},lon:{deg: 77,min: 1.08084,dir:"W"}},
  {name:"Utqiaġvik, Alaska",       lat:{deg:71,min:19.38798,dir:"N"},lon:{deg:156,min:36.77976,dir:"W"}},
  {name:"Moscow, Russia",          lat:{deg:55,min:42.10686,dir:"N"},lon:{deg: 37,min:32.69868,dir:"E"}},
  {name:"Cape Town, South Africa", lat:{deg:33,min:56.0748, dir:"S"},lon:{deg: 18,min:28.73574,dir:"E"}},
  {name:"McMurdo Station",         lat:{deg:77,min:50.77272,dir:"S"},lon:{deg:166,min:40.24464,dir:"E"}},
  //
  {name:"Mauna Kea, Hawai\u02BBi", lat:{deg:19,min:49.59156,dir:"N"},lon:{deg:155,min:28.45572,dir:"W"}},
  {name:"Very Large Array",        lat:{deg:34,min: 4.39854,dir:"N"},lon:{deg:107,min:37.31028,dir:"W"}},
  {name:"Antananarivo, Madagascar",lat:{deg:18,min:55.1016, dir:"S"},lon:{deg: 47,min:33.12954,dir:"E"}},
  {name:"Quito, Ecuador",          lat:{deg: 0,min:12.87378,dir:"S"},lon:{deg: 78,min:30.1269, dir:"W"}}
];

const MAX_CUSTOM_CITIES = 10;
const MAX_NAME_LEN      = 40;
const customCities      = [];

const DIR_WORD = { N: 'North', S: 'South', E: 'East', W: 'West' };

const HELP_NORMAL =
  'Drag or use the arrow keys to rotate the globe or move the location marker. ' +
  'Press Enter to swap between the two. ' + VO_FIX_LGND;
const HELP_CLEAN =
  'Drag or use the arrow keys to rotate the globe or move the location marker. ' +
  'Press Enter to swap between the two. ' + VO_FIX_LGND  +
  'Change marker latitude with minus and plus as well. ' + 
  'Show or hide cities with 1 and features with 2. '     +
  'Reset the simulation with R. ';

// ---- state --------------------------------------------------------------
const state = {
  thetaDeg:     INIT_THETA,
  phiDeg:       INIT_PHI,
  cursorAz:     lonToAz(INIT_LON),
  cursorAlt:    INIT_LAT,
  format:       'd',
  showCities:   false,
  showFeatures: false
};

let keyTarget = 'cursor';   // 'cursor' | 'view' — Enter cycles
let hoverCity = null;
let dragMode  = null;       // 'cursor' | 'view' | null
let dragStart = null;

// ---- DOM ----------------------------------------------------------------
const canvas         = document.getElementById('globe-canvas');
const modeToggleBtn  = document.getElementById('mode-toggle-btn');
const ctx            = canvas.getContext('2d');
const fmtDecimal     = document.getElementById('fmt-decimal');
const fmtSex         = document.getElementById('fmt-sexagesimal');
const showCities     = document.getElementById('show-cities');
const addCity        = document.getElementById('add-city');
const showFeats      = document.getElementById('show-features');
const googleBtn      = document.getElementById('google-btn');
const cityCallout    = document.getElementById('city-callout');
const srStatus       = document.getElementById('sr-status');
const globeHelp      = document.getElementById('globe-canvas-help');
const dot            = document.getElementById('dot');

const placeNameField = document.getElementById('def-city');
const placeNameInput = document.getElementById('place-name-input');
const placeLatInput  = document.getElementById('place-lat-input');
const placeLonInput  = document.getElementById('place-lon-input');
const placePreview   = document.getElementById('place-preview');
const addPlaceBtn    = document.getElementById('add-place-btn');

const DPR            = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
canvas.width         = CW * DPR;
canvas.height        = CH * DPR;
ctx.scale(DPR, DPR);

// Set up loading of image assets
const dotImg        = new Image();
const citImg        = new Image();
const citHImg       = new Image();
const globeImg      = new Image();
let   dotReady      = false;
let   citReady      = false;
let   citHReady     = false;
let   globeImgReady = false;

function loadAssets() {
  let pending = 4;
  const done = () => { if (--pending === 0) render(); };
  dotImg.onload       = done; dotReady      = true; dotImg.onerror   = done;
  citImg.onload       = done; citReady      = true; citImg.onerror   = done;
  citHImg.onload      = done; citHReady     = true; citHImg.onerror  = done;
  globeImg.onload     = done; globeImgReady = true; globeImg.onerror = done;
  dotImg.src          = 'images/blackDot.svg';
  citImg.src          = 'images/grayDot.svg';
  citHImg.src         = 'images/redDot.svg';
  globeImg.src        = 'images/globe-background.svg';
}

// =========================================================================
//  Longitude <-> azimuth (AS convention)
// =========================================================================
function lonToAz(G)  { return pMod(-G, 360); }
function azToLon(az) { return (az <= 180) ? -az : (360 - az); }

// =========================================================================
//  Coordinate string formatting (AS moveCursor / updateStrings)
// =========================================================================
function cursorStrings(azDeg, altDeg, p=1) {
  const cp = {};
  if      (azDeg >= 180) { cp.lonValStr = legToFixed(360 -    azDeg,   p); cp.lonDirStr = 'E'; }
  else if (azDeg ==   0) { cp.lonValStr = legToFixed(         azDeg,   p); cp.lonDirStr = 'E'; }
  else                   { cp.lonValStr = legToFixed(         azDeg,   p); cp.lonDirStr = 'W'; }
  if (altDeg >= 0)       { cp.latValStr = legToFixed(         altDeg,  p); cp.latDirStr = 'N'; }
  else                   { cp.latValStr = legToFixed(Math.abs(altDeg), p); cp.latDirStr = 'S'; }

  let fdeg = Math.abs(altDeg)
  let ideg = Math.floor(fdeg);
  let imin = Math.round(60 * (fdeg - ideg));
  let str  = ideg + '° ' + (imin < 10 ? '0' + imin + "' " : imin + "' ");
  cp.latitudeDMSString = str + cp.latDirStr;

  fdeg = (azDeg > 180) ? (360 - azDeg) : azDeg;
  ideg = Math.floor(fdeg);
  imin = Math.round(60 * (fdeg - ideg));
  str  = ideg + '° ' + (imin < 10 ? '0' + imin + "' " : imin + "' ");
  cp.longitudeDMSString = str + cp.lonDirStr;

  return cp;
}

function displayStrings(cp) {
  if (state.format === 'd') {
    return {
      lat: cp.latValStr + '° ' + cp.latDirStr,
      lon: cp.lonValStr + '° ' + cp.lonDirStr
    };
  }
  return { lat: cp.latitudeDMSString, lon: cp.longitudeDMSString };
}

function latMeaning(lat) {
  const a = Math.abs(lat);
  if (a < 10) {
    return 'On the equator, where day and night are of equal length year-round.';
  }
  if (a >= 66.5) {
    return lat >= 0
      ? 'Within the Arctic Circle, where the Sun can stay above or below the horizon for more than a day.'
      : 'Within the Antarctic Circle, where the Sun can stay above or below the horizon for more than a day.';
  }
  if (a >= 23.5) {
    return lat >= 0
      ? 'In the north temperate zone between the Tropic of Cancer and the Arctic Circle.'
      : 'In the south temperate zone between the Tropic of Capricorn and the Antarctic Circle.';
  }
  return lat >= 0
    ? 'In the tropics north of the equator, below the Tropic of Cancer.'
    : 'In the tropics south of the equator, above the Tropic of Capricorn.';
}

function lonMeaning(lon) {
  const a = Math.abs(lon);
  if (a < 10 || a > 170) {
    return a < 10
      ? 'Near the prime meridian (Greenwich).'
      : 'Near the international date line.';
  }
  return lon >= 0
    ? 'East of Greenwich, toward Asia and the Pacific.'
    : 'West of Greenwich, toward the Atlantic and the Americas.';
}

function cursorInterp() {
  return latMeaning(state.cursorAlt) + ' ' + lonMeaning(azToLon(state.cursorAz));
}

function cursorSpoken() {
  let s0 = 'location marker at latitude ' +
    speakCoord(state.cursorAlt,           LAT_PREC, 'north', 'south') +
    ', longitude ' +
      speakCoord(azToLon(state.cursorAz),   LON_PREC, 'east',  'west' )  + '.';
  /*
  if (cityCallout.style.display !== 'none') s0 +=
    ' Highlighting ' + cityCallout.textContent + ' on globe.';
  */
  return s0;
}

function viewSpoken() {
  return 'Globe rotated by ' + speak(pMod(state.thetaDeg, 360), 0, 'degree') +
                       ' and tilted by ' +  speak(state.phiDeg, 0, 'degree') + '.';
}

function globeAriaLabel() {
  let s = 'Earth globe with ' + cursorSpoken() + ' ';
  s    += cursorInterp() + ' ';
  s    += state.showFeatures
    ? 'Equator, prime meridian, and international date line shown. '
    : 'Reference features hidden. ';
  s += state.showCities ? 'City markers shown. ' : 'City markers hidden. ';
  /*
  s += 'Arrow keys ' +
    (keyTarget === 'cursor' ? 'shift the location marker' : 'rotate the globe') + '.';
  */
  
  return s;
}
function refreshCanvasName() {
  if (document.activeElement !== canvas) {
    canvas.setAttribute('aria-label', globeAriaLabel());
  }
}

canvas.addEventListener('blur', () => {
  canvas.setAttribute('aria-label', globeAriaLabel());
});

// =========================================================================
//  DualControl format helpers
// =========================================================================
function fmtLatValue(v) {
  // Decimal: signed degrees (parseFloat-safe for DualControl commit).
  // Sexagesimal: Flash-style DMS with N/S; boxes are readOnly in that mode.
  if (state.format === 's') {
    return displayStrings(cursorStrings(state.cursorAz, v)).lat;
  }
  return legToFixed(v, LAT_PREC) + '°';
}
function fmtLonValue(v) {
  if (state.format === 's') {
    return displayStrings(cursorStrings(lonToAz(v), state.cursorAlt)).lon;
  }
  return legToFixed(v, LON_PREC) + '°';
}
function speakCoord(valDeg, prec, posWord, negWord) {
  const hemi = valDeg < 0 ? negWord : posWord;
  if (state.format === 's') {
    const totalMin = Math.round(Math.abs(valDeg) * 60);
    const deg      = Math.floor(totalMin / 60);
    const min      = totalMin % 60;
    if ( min != 0 )  { 
      return speak(deg, 0, 'degree')    + ' ' +
             speak(min, 0, 'arcminute') + ' ' + hemi;
    } else  {
      return speak(deg, 0, 'degree')    + ' ' + hemi;
    }
  }
  return speak(Math.abs(valDeg), prec, 'degree') + ' ' + hemi;
}
function latAnnounce(v) {
  return 'Latitude '  + speakCoord(v, LAT_PREC, 'north', 'south');
}
function lonAnnounce(v) {
  return 'Longitude ' + speakCoord(v, LON_PREC, 'east',  'west');
}

function setFormatReadOnly(sexagesimal) {
  latDual.readOnly = sexagesimal;
  lonDual.readOnly = sexagesimal;
  if (latDual.numberInput) {
    latDual.numberInput.readOnly = sexagesimal;
    latDual.root.classList.toggle('kl-dual--readonly', sexagesimal);
  }
  if (lonDual.numberInput) {
    lonDual.numberInput.readOnly = sexagesimal;
    lonDual.root.classList.toggle('kl-dual--readonly', sexagesimal);
  }
}

function syncDualFromState() {
  latDual.setValue(state.cursorAlt);
  lonDual.setValue(azToLon(state.cursorAz));
}

const latDual = new DualControl({
  mount:          '#lat-dual-mount',
  id:             'lat',
  label:          'latitude:',
  min:            -90,
  max:             90,
  step:            0.1,
  pageStep:        5,
  value:           INIT_LAT,
//unit:            '°',
  minLabel:        '90&deg;&nbsp;S',
  maxLabel:        '90&deg;&nbsp;N',
  liveRegion:      document.getElementById('lat-dual-live'),
  numberRowClass:  'control-row sim-dual-number kl-dual__number-row',
  sliderRowClass:  'control-row sim-dual-slider kl-dual__slider-row',
  numberClass:     'control-row__input  sim-dual-num   kl-dual__number',
  sliderClass:     'control-row__slider sim-dual-range kl-dual__slider',
  formatValue:     (v) => fmtLatValue(v),
  formatAnnounce:  (v) => latAnnounce(v),
  announceMoving:  true,
  onInput: (v) => {
    state.cursorAlt = clamp(v, -90, 90);
    render();
  },
  onChange: (v) => {
    state.cursorAlt = clamp(v, -90, 90);
    render();
    refreshCanvasName();
    return latAnnounce(v) + '. ';
  //return latAnnounce(v) + '. ' + latMeaning(v);
  },
  parseValue: (raw) => parseCoord(raw, 'lat')
});

const lonDual = new DualControl({
  mount:          '#lon-dual-mount',
  id:             'lon',
  label:          'longitude:',
  min:            -180,
  max:             180,
  step:            0.1,
  pageStep:        10,
  value:           INIT_LON,
//unit:            '°',
  minLabel:        '180&deg;&nbsp;W',
  maxLabel:        '180&deg;&nbsp;E',
  wrap:            true,
  liveRegion:      document.getElementById('lon-dual-live'),
  numberRowClass:  'control-row sim-dual-number kl-dual__number-row',
  sliderRowClass:  'control-row sim-dual-slider kl-dual__slider-row',
  numberClass:     'control-row__input  sim-dual-num   kl-dual__number',
  sliderClass:     'control-row__slider sim-dual-range kl-dual__slider',
  formatValue:     (v) => fmtLonValue(v),
  formatAnnounce:  (v) => lonAnnounce(v),
  announceMoving:  true,
  onInput: (v) => {
    state.cursorAz = lonToAz(v);
    render();
  },
  onChange: (v) => {
    state.cursorAz = lonToAz(v);
    render();
    refreshCanvasName();
    return lonAnnounce(v) + '. ';
  //return lonAnnounce(v) + '. ' + lonMeaning(v);
  },
  parseValue: (raw) => parseCoord(raw, 'lon')
});


/**
 * Parse a latitude or longitude string in decimal or sexagesimal (DMS) form.
 * Defaults to positive (N/E); accepts leading '-' or S/W for negative.
 *
 * @param  {string}        raw   User-entered text.
 * @param  {'lat'|'lon'}   axis  Coordinate axis.
 * @return {number}              Signed decimal degrees, or NaN if invalid.
 */
export function parseCoord(raw, axis) {
  if (typeof raw !== 'string') return NaN;

  // Normalize Unicode minus signs and prime/quote characters
  let s = raw.trim()
    .replace(/[\u2212\u2013\u2014]/g, '-')
    .replace(/[\u2032\u2018\u2019]/g, "'")
    .replace(/[\u2033\u201C\u201D]/g, '"');

  if (!s) return NaN;

  const isLat  = (axis === 'lat');
  const hemiRe = isLat ? /^[ns]$/i : /^[ew]$/i;
  const badRe  = isLat ? /[ew]/i   : /[ns]/i;

  // If d/m unit letters are used, strip 'd', 'm', and digit-attached 's'
  // before looking for a hemisphere letter (resolves "11s" vs "S").
  const hasDM = /\d\s*[dm](?=[\s\d'"]|$)/i.test(s);
  if (hasDM) {
    s = s.replace(/(\d(?:\.\d+)?)[sS](?=\s|$)/g, '$1 ');
    s = s.replace(/(\d(?:\.\d+)?)\s*[dDmM](?=[\s\d'"]|$)/g, '$1 ');
  } else if (!isLat) {
    // On longitude, d/m/s are never hemispheres
    s = s.replace(/(\d(?:\.\d+)?)\s*[dDmMsS](?=[\s\d'"]|$)/g, '$1 ');
  }

  // Extract optional leading or trailing hemisphere letter
  let hemi = null;
  const leadHemi = s.match(/^([nsew])\s*/i);
  if (leadHemi && hemiRe.test(leadHemi[1])) {
    hemi = leadHemi[1].toUpperCase();
    s    = s.slice(leadHemi[0].length);
  } else {
    const trailHemi = s.match(/\s*([nsew])$/i);
    if (trailHemi && hemiRe.test(trailHemi[1])) {
      hemi = trailHemi[1].toUpperCase();
      s    = s.slice(0, -trailHemi[0].length);
    }
  }

  // Reject wrong-axis hemisphere letters (e.g., 'W' in latitude)
  if (badRe.test(s)) return NaN;

  // Extract optional leading sign
  let neg = false;
  if (s.startsWith('-'))      { neg = true; s = s.slice(1).trim(); }
  else if (s.startsWith('+')) {             s = s.slice(1).trim(); }

  // Replace remaining DMS punctuation (°, ', ", :) with spaces and split
  s = s.replace(/[°'":]+/g, ' ').trim();
  if (!s) return NaN;

  const parts = s.split(/\s+/);
  if (parts.length > 3) return NaN;

  // Every token must be a plain non-negative number
  const nums = [];
  for (let i = 0; i < parts.length; i++) {
    if (!/^\d+(?:\.\d+)?$|^\.\d+$/.test(parts[i])) return NaN;
    nums.push(Number(parts[i]));
  }

  const deg = nums[0];
  const min = nums.length > 1 ? nums[1] : 0;
  const sec = nums.length > 2 ? nums[2] : 0;

  // Reject out-of-range minutes or seconds (e.g., 40 75)
  if (min >= 60 || sec >= 60) return NaN;

  let val = deg + min / 60 + sec / 3600;
  if (neg || hemi === 'S' || hemi === 'W') {
    val = -val;
  }
  return val;
}

// =========================================================================
//  Projection helpers
// =========================================================================
function project(azDeg, altDeg, r) {
  const out = {}, sp = {};
  S.parsePointInput({ az: azDeg, alt: altDeg, r: r }, out);
  S.WtoSz(out, sp);
  return { x: CX + sp.x, y: CY + sp.y, depth: sp.z };
}

function getMouseAltAz(spx, spy) {
  if (Math.sqrt(spx * spx + spy * spy) > R) return null;
  const hp = {};
  S.StoMH({ x: spx, y: spy }, hp);
  return { alt: hp.alt * R2D, az: pMod(360 - hp.az * R2D, 360) };
}

function getCityXY(spx, spy) {
  if (Math.sqrt(spx * spx + spy * spy) > R) return null;
  if (!syncToCity || hoverCity === null) return { x: spx, y: spy };
  const sp = {};
  S.MHtoS({ alt:  cityAzAlt( CITY_LIST[hoverCity] ).alt * D2R,
            az:  -cityAzAlt( CITY_LIST[hoverCity] ).az  * D2R }, sp);
  return { x: sp.x, y: sp.y };
}

function strokeCircleFront(circ, color, thick) {
  circ.update();
  ctx.strokeStyle = color;
  ctx.lineWidth = thick;
  for (let i = 0; i < circ.front.length; i++) {
    const p = circ.front[i];
    ctx.beginPath();
    ctx.moveTo(CX + p.move[0], CY + p.move[1]);
    for (let j = 0; j < p.curves.length; j++) {
      const q = p.curves[j];
      ctx.quadraticCurveTo(CX + q[0], CY + q[1], CX + q[2], CY + q[3]);
    }
    ctx.stroke();
  }
}

function drawParams(params, color, thick) {
  const circ = new Circle(S);
  circ.setParameters(params);
  strokeCircleFront(circ, color, thick);
}

function drawArcPoints(p1, p2, color, thick) {
  const circ = new Circle(S);
  if (!circ.setArcPoints(p1, p2)) return;
  strokeCircleFront(circ, color, thick);
}

// =========================================================================
//  RENDER
// =========================================================================
function render() {
  S.setThetaAndPhi(state.thetaDeg, state.phiDeg);

  const az  = state.cursorAz;
  const alt = state.cursorAlt;
  const cp  = cursorStrings(az, alt);
  const ds  = displayStrings(cp);

  ctx.clearRect(0, 0, CW, CH);

  // 1. globe background disc
  if (globeImgReady) {
    ctx.drawImage(globeImg, CX - R, CY - R, 2 * R, 2 * R);
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(CX, CY, R, 0, TWO_PI); ctx.fill();
  }

  // 2. shading vignette
  const grad = ctx.createRadialGradient(CX, CY, 0, CX, CY, R);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.2)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(CX, CY, R, 0, TWO_PI); ctx.fill();

  ctx.save();
  ctx.beginPath(); ctx.arc(CX, CY, R, 0, TWO_PI); ctx.clip();

  // 3. coastlines, rivers, and lakes
  drawShorePolygons();
  drawRiverPolygons();

  // 4. faint reference meridians + gray equator
  drawParams({alt:0, az:0,  tilt:90}, COL.meridian, 1);
  drawParams({alt:0, az:90, tilt:90}, COL.meridian, 1);
  if (!state.showFeatures) {
    drawParams({alt:0, az:0, tilt:0}, COL.grayEquator, 1);
  }

  // 5. features
  if (state.showFeatures) {
    drawParams({alt:0, az:0, tilt:0}, COL.equator, 2);
    drawParams({alt:0, az:0, tilt:90, gammaStart:-90, gammaEnd:90}, COL.primeMeridian, 2);
    for (let i = 1; i < IDL.length; i++) {
      const lp = IDL[i - 1], np = IDL[i];
      drawArcPoints({az: -lp.lon, alt: lp.lat}, {az: -np.lon, alt: np.lat}, COL.idl, 2);
    }
  }

  // 6. location marker lat/lon reference circles
  drawParams({alt:alt, az:0, tilt:0}, COL.smallCircle, 1);
  drawParams({alt:0, az:az, tilt:90, gammaStart:-90, gammaEnd:90}, COL.smallCircle, 1);

  // 7. latitude / longitude arcs
  if (alt > 0) {
    drawParams({alt:0, az:az, tilt:90, gammaStart:0, gammaEnd:alt}, COL.latArc, 3);
  } else {
    drawParams({alt:0, az:az, tilt:90, gammaStart:alt, gammaEnd:0}, COL.latArc, 3);
  }
  if (az > 180) {
    drawParams({alt:0, az:0, tilt:0, gammaStart:0, gammaEnd:-az}, COL.longArc, 3);
  } else {
    drawParams({alt:0, az:0, tilt:180, gammaStart:0, gammaEnd:az}, COL.longArc, 3);
  }

  // 8. cities
  if (state.showCities) { drawCities(); }

  // 9. location marker dot
  drawCursorDot(az, alt);

  ctx.restore();

  // 10. labels outside clip (feature leaders; surface-oriented lat/lon readouts)
  if (state.showFeatures) {
    drawFeatureNamedLabel(
      'Equator', pMod(360 - state.thetaDeg + 55, 360), 0,
      FEATURE_OFFSET.equator, COL.equatorLabel
    );
    drawFeatureNamedLabel(
      'Prime Meridian', 0, 45,
      FEATURE_OFFSET.meridian, COL.featureLabel
    );
    drawFeatureNamedLabel(
      'International\nDate Line', 180, 30,
      FEATURE_OFFSET.meridian, COL.featureLabel
    );
  }
  drawLonValueLabel(ds.lon, az, alt);
  drawLatValueLabel(ds.lat, az, alt);

  fmtDecimal.checked = (state.format === 'd');
  fmtSex.checked     = (state.format === 's');
  showCities.checked = state.showCities;
  showFeats.checked  = state.showFeatures;

  updateCityCallout();
  refreshCanvasName();
  updateURL();
}

function drawShorePolygons() {
  // This function should be integrated into kl-unl-celestial-sphere.js or
  // kl-unl-globe.js, near to existing fillShorePolygons function.
  const s = EARTH_SHORES;
  const a = S.c;
  ctx.strokeStyle = COL.shore;
  ctx.lineWidth   = 1;
  ctx.beginPath();
  const back = function (pt) { return      pt.x * a.a6 + pt.y * a.a7 + pt.z * a.a8 < 0; };
  const sx   = function (pt) { return CX + pt.x * a.a0 + pt.y * a.a1; };
  const sy   = function (pt) { return CY + pt.x * a.a3 + pt.y * a.a4 + pt.z * a.a5; };
  for (let i = 0; i < s.length && i <= POLY_LIMIT; i++) {
    const p  = s[i];
    const pl = p.length;
    let   pt = p[pl - 1];
    let   ib = back(pt);
    if (!ib) { ctx.moveTo(sx(pt), sy(pt)); }
    for (let k = 0; k < pl; k++) {
      pt = p[k];
      if (back(pt)) { ib = true; }
      else {
        if (ib) { ctx.moveTo(sx(pt), sy(pt)); }
        else    { ctx.lineTo(sx(pt), sy(pt)); }
        ib = false;
      }
    }
  }
  ctx.stroke();
}

function drawRiverPolygons() {
  // This function should be integrated into kl-unl-celestial-sphere.js or
  // kl-unl-globe.js, near to existing fillShorePolygons function.
  // Great Lakes and Amazon River, and a few more friends
  const s = EARTH_INLAND_WATER;
  const a = S.c;
  ctx.strokeStyle = COL.water;
  ctx.lineWidth   = 0.75;
  ctx.beginPath();
  const back = function (pt) { return      pt.x * a.a6 + pt.y * a.a7 + pt.z * a.a8 < 0; };
  const sx   = function (pt) { return CX + pt.x * a.a0 + pt.y * a.a1; };
  const sy   = function (pt) { return CY + pt.x * a.a3 + pt.y * a.a4 + pt.z * a.a5; };
  for (let i = 0; i < s.length && i <= POLY_LIMIT; i++) {
    const p  = s[i];
    const pl = p.length;
    let   pt = p[0];
    let   ib = back(pt);
    if (!ib) { ctx.moveTo(sx(pt), sy(pt)); }
    for (let k = 0; k < pl; k++) {
      pt = p[k];
      if (back(pt)) { ib = true; }
      else {
        if (ib) { ctx.moveTo(sx(pt), sy(pt)); }
        else    { ctx.lineTo(sx(pt), sy(pt)); }
        ib = false;
      }
    }
  }
  ctx.stroke();
}

function cityAzAlt(city) {
  let lat = city.lat.deg + city.lat.min / 60;
  if (city.lat.dir === 'S') { lat *= -1; }
  let lon = city.lon.deg + city.lon.min / 60;
  if (city.lon.dir === 'W') { lon *= -1; }
  return { az: -lon, alt: lat };
}

function cityScreen(city) {
  const aa = cityAzAlt(city);
  return project(aa.az, aa.alt, 0.99);
}

function drawCities() {
  for (let i = 0; i < CITY_LIST.length; i++) {
    const sp = cityScreen(CITY_LIST[i]);
    if (sp.depth < 0) { continue; }
    const hi = (i === hoverCity);
    /*
    ctx.fillStyle = hi ? COL.cityDotHi : COL.cityDot;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, hi ? 4.5 : 3.5, 0, TWO_PI);
    ctx.fill();
    */

    const r           = 8;
    const worldPt     = { az:  cityAzAlt( CITY_LIST[i] ).az,
                          alt: cityAzAlt( CITY_LIST[i] ).alt, r: 1 };
    const isHovered   = (i === hoverCity);
    let spriteScale = citImg.naturalWidth  ? (2 * r) / citImg.naturalWidth  : 1;
    if (isHovered)  { 
      spriteScale   = citHImg.naturalWidth ? (2 * r) / citHImg.naturalWidth : 1;
    }
    ctx.save(); ctx.translate(CX, CY);
    drawStarSprite(ctx, S, worldPt, citImg, citHImg, isHovered, {
      sp:    { x: sp.x - CX, y: sp.y - CY, z: sp.depth },
      scale: spriteScale
    });
    ctx.restore();

    // Keyboard handle tracks city screen position
    const cRect    = canvas.getBoundingClientRect();
    const parent   = dot.offsetParent || canvas.parentElement;
    const pRect    = parent.getBoundingClientRect();
    dot.style.left = (cRect.left - pRect.left) + sp.x * (cRect.width  / CW) + 'px';
    dot.style.top  = (cRect.top  - pRect.top)  + sp.y * (cRect.height / CH) + 'px';

  }
}

function dehoverCity() {
  if ( hoverCity === null ) return;
  let i     = hoverCity;
  hoverCity = null;
  onCity    =   -1;
  const sp = cityScreen(CITY_LIST[i]);
  if (sp.depth < 0) { return; }
  const hi = (i === hoverCity);
  /*
  ctx.fillStyle = hi ? COL.cityDotHi : COL.cityDot;
  ctx.beginPath();
  ctx.arc(sp.x, sp.y, hi ? 4.5 : 3.5, 0, TWO_PI);
  ctx.fill();
  */

  const r           = 8;
  const worldPt     = { az:  cityAzAlt( CITY_LIST[i] ).az,
                        alt: cityAzAlt( CITY_LIST[i] ).alt, r: 1 };
  const isHovered   = (i === hoverCity);
  let spriteScale = citImg.naturalWidth  ? (2 * r) / citImg.naturalWidth  : 1;
  if (isHovered)  { 
    spriteScale   = citHImg.naturalWidth ? (2 * r) / citHImg.naturalWidth : 1;
  }
  ctx.save(); ctx.translate(CX, CY);
  drawStarSprite(ctx, S, worldPt, citImg, citHImg, isHovered, {
    sp:    { x: sp.x - CX, y: sp.y - CY, z: sp.depth },
    scale: spriteScale
  });
  ctx.restore();

  // Keyboard handle tracks city screen position
  const cRect    = canvas.getBoundingClientRect();
  const parent   = dot.offsetParent || canvas.parentElement;
  const pRect    = parent.getBoundingClientRect();
  dot.style.left = (cRect.left - pRect.left) + sp.x * (cRect.width  / CW) + 'px';
  dot.style.top  = (cRect.top  - pRect.top)  + sp.y * (cRect.height / CH) + 'px';
}

function drawCursorDot(azDeg, altDeg) {
  const sp = project(azDeg, altDeg, 1);
  if (sp.depth < 0) { return; }
  /*
  ctx.beginPath(); ctx.arc(sp.x+10, sp.y, 5, 0, TWO_PI);
  ctx.fillStyle = COL.cursorDot; ctx.fill();
  */

  const r           = 8;
  const worldPt     = { az: azDeg, alt: altDeg, r: 1 };
  const isHovered   = (onCity !== -1);
  const spriteScale = dotImg.naturalWidth ? (2 * r) / dotImg.naturalWidth : 1;

  ctx.save(); ctx.translate(CX, CY);
  drawStarSprite(ctx, S, worldPt, dotImg, dotImg, isHovered, {
    sp:    { x: sp.x - CX, y: sp.y - CY, z: sp.depth },
    scale: spriteScale
  });
  ctx.restore();
  
  // Keyboard handle tracks location marker screen position and current coordinates
  const cRect    = canvas.getBoundingClientRect();
  const parent   = dot.offsetParent || canvas.parentElement;
  const pRect    = parent.getBoundingClientRect();
  dot.style.left = (cRect.left - pRect.left) + sp.x * (cRect.width  / CW) + 'px';
  dot.style.top  = (cRect.top  - pRect.top)  + sp.y * (cRect.height / CH) + 'px';
}

/* ---- Feature labels (AltAz Meridian / Horizon Plane style) --------------- */
const FEATURE_FONT = '600 15px system-ui, -apple-system, Segoe UI, sans-serif';
const VALUE_FONT   = '700 16px system-ui, -apple-system, Segoe UI, sans-serif';
// Offsets [dx, dy, attachSide] in stage px; attach 0=top 1=right 2=bottom 3=left.
const FEATURE_OFFSET = {
  equator:  [-46, 26, 0],   // Horizon Plane-like: left and a bit down
  meridian: [-74, -4, 1]    // Meridian-like: left and a tiny bit up
};

function featureLabelMetrics(text) {
  const lines = String(text).split('\n');
  ctx.save();
  ctx.font = FEATURE_FONT;
  let maxW = 0;
  for (let i = 0; i < lines.length; i++) {
    maxW = Math.max(maxW, ctx.measureText(lines[i]).width);
  }
  ctx.restore();
  const match = FEATURE_FONT.match(/(\d+)px/);
  const lineH = match ? parseInt(match[1], 10) + 1 : 16;
  const halfW = maxW / 2;
  const halfH = (lines.length * lineH) / 2;
  return { lines, halfW, halfH, lineH };
}

function featureLabelPos(anchor, text, offset) {
  const [dx0, dy0, os] = offset;
  const { lines, halfW, halfH, lineH } = featureLabelMetrics(text);
  const pad = 8;
  let x = anchor.x + dx0;
  let y = anchor.y + dy0;
  x = Math.min(CW - pad - halfW, Math.max(pad + halfW, x));
  y = Math.min(CH - pad - halfH, Math.max(pad + halfH, y));
  let xll, yll;
  if      (os === 0) { xll = x - anchor.x;               yll = y - anchor.y - halfH; }
  else if (os === 1) { xll = x - anchor.x + 1.15 * halfW; yll = y - anchor.y; }
  else if (os === 2) { xll = x - anchor.x;               yll = y - anchor.y + halfH * 1.3; }
  else               { xll = x - anchor.x - 1.15 * halfW; yll = y - anchor.y; }
  return { x, y, xll, yll, lines, halfH, lineH };
}

function drawFeatureLeader(anchor, pos) {
  const gap = 8;
  const ang = -Math.atan2(-pos.yll, -pos.xll);
  const x0  = anchor.x + pos.xll;
  const y0  = anchor.y + pos.yll;
  const x1  = anchor.x - gap * Math.cos(ang);
  const y1  = anchor.y + gap * Math.sin(ang);
  ctx.save();
  ctx.lineCap     = 'round';
  ctx.lineJoin    = 'round';
  ctx.miterLimit  = 2;
  ctx.strokeStyle = hexToRGBA(S.CSC.LABEL_HALO, 0.85);
  ctx.lineWidth   = 2.6;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.strokeStyle = S.CSC.LABEL_LNSG;
  ctx.lineWidth   = 1.3;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.restore();
}

function drawFeatureNamedLabel(text, azDeg, altDeg, offset, fillColor) {
  const sp = project(azDeg, altDeg, 1);
  if (sp.depth < 0) return;
  const anchor = { x: sp.x, y: sp.y };
  const pos    = featureLabelPos(anchor, text, offset);
  drawFeatureLeader(anchor, pos);
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.lineJoin     = 'round';
  ctx.miterLimit   = 2;
  ctx.font         = FEATURE_FONT;
  ctx.textAlign    = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth    = 3;
  ctx.strokeStyle  = S.CSC.LABEL_HALO;
  ctx.fillStyle    = fillColor;
  const y0 = -((pos.lines.length - 1) * pos.lineH) / 2;
  for (let i = 0; i < pos.lines.length; i++) {
    const ty = y0 + i * pos.lineH;
    ctx.strokeText(pos.lines[i], 0, ty);
    ctx.fillText(  pos.lines[i], 0, ty);
  }
  ctx.restore();
  drawFeatureLeader(anchor, pos);
}

/* ---- Lat / lon value labels (surface-oriented, AltAz-style) -------------- */
function drawLatValueLabel(text, azDeg, altDeg) {
  // Beside the meridian arc at mid-arc height.
  // drawOrientedLabel expects origin at globe center (AltAz translates once).
  const sgn = azDeg < 180 ? 1 : -1;
  const pt  = { az: azDeg + sgn*17, alt: altDeg / 2, r: 1.001 };
  const sp  = project(pt.az, pt.alt, pt.r);
  if (sp.depth < 0) return;
  ctx.save();
  ctx.translate(CX, CY);
  drawOrientedLabel(ctx, S, pt, text, COL.latLabel, {
    font: VALUE_FONT,
    halo: S.CSC.LABEL_HALO
  });
  ctx.restore();
}

function drawLonValueLabel(text, azDeg, altDeg) {
  // Offset from location marker meridian; west north of equator, east south.
//const altOff = azToLon(azDeg) < 0 ? 5 : -5;
  const sgn    = azDeg  < 180 ? 1 : -1;
  const altOff = altDeg <   0 ? 5 : -5;
  const pt     = { az: azDeg - sgn*17, alt: altOff, r: 1.001 };
  const sp     = project(pt.az, pt.alt, pt.r);
  if (sp.depth < 0) return;
  ctx.save();
  ctx.translate(CX, CY);
  drawOrientedLabel(ctx, S, pt, text, COL.longLabel, {
    font: VALUE_FONT,
    halo: S.CSC.LABEL_HALO
  });
  ctx.restore();
}

function updateCityCallout() {
  if (hoverCity === null || !state.showCities) {
    cityCallout.style.display = 'none';
    cityCallout.setAttribute('aria-hidden', 'true');
    return;
  }
  const city = CITY_LIST[hoverCity];
  const sp   = cityScreen(city);
  if (sp.depth < 0) {
    cityCallout.style.display = 'none';
    cityCallout.setAttribute('aria-hidden', 'true');
    return;
  }
  const cRect   = canvas.getBoundingClientRect();
  const parent  = cityCallout.offsetParent || canvas.parentElement;
  const pRect   = parent.getBoundingClientRect();
  const scaleX  = cRect.width  / CW;
  const scaleY  = cRect.height / CH;

  const clientX = cRect.left + sp.x * scaleX;
  const clientY = cRect.top  + sp.y * scaleY;

  cityCallout.textContent   = city.name;
  cityCallout.style.display = 'block';
  cityCallout.style.left    = (clientX - pRect.left) + 'px';
  cityCallout.style.top     = (clientY - pRect.top)  + 'px';
  cityCallout.setAttribute('aria-hidden', 'false');
  cityBulletin = ' Highlighting ' + cityCallout.textContent + ' on globe.';
}

// Functions to support user-addition of new cities
function sanitizePlaceName(raw) {
  const cleaned = String(raw || '')
    .replace(/[^\p{L}\p{N}\s.,'’ʻ-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_NAME_LEN);
  return cleaned;
}

function formatSignedCoord(val, posHemi, negHemi) {
  const hemi   = val < 0 ? negHemi : posHemi;
  const abs    = Math.abs(val);
  const deg    = Math.floor(abs);
  const min    = ((abs - deg) * 60);
  const minStr = min < 10 ? '0' + min.toFixed(2) : min.toFixed(2);
  return `${abs.toFixed(5)}° ${hemi} (${deg}° ${minStr}' ${hemi})`;
}

function updatePlacePreview() {
  const lat   = parseCoord(placeLatInput.value, 'lat');
  const lon   = parseCoord(placeLonInput.value, 'lon');
  const latOk = Number.isFinite(lat) && lat >=  -90 && lat <=  90;
  const lonOk = Number.isFinite(lon) && lon >= -180 && lon <= 180;

  if (!placeLatInput.value.trim() && !placeLonInput.value.trim()) {
    placePreview.textContent = '';
    return;
  }
  if (!latOk || !lonOk) {
    addPlaceBtn.disabled = true;
    placePreview.textContent = 'Enter valid latitude (-90° to 90°) and longitude (-180° to 180°).';
    return;
  }
  let i, dupName = '.';
  if ( placeNameInput.value != '' )  { 
    for (i = 0; i < customCities.length; i++)  {
      if ( placeNameInput.value == customCities[i].name )  {
        dupName = '; note location name already in use.';
        i = customCities.length;
      }
    }
  }
  addPlaceBtn.disabled     = false;
  addPlaceBtn.focus();
  placePreview.textContent =
    'Interpreted as: ' +
    formatSignedCoord(lat, 'N', 'S') + ', ' +
    formatSignedCoord(lon, 'E', 'W') + dupName;
}

// Smart pair-paste on latitude box: split comma or N/S + E/W pairs
placeLatInput.addEventListener('paste', (ev) => {
  const clip = (ev.clipboardData || window.clipboardData)?.getData('text') || '';
  const text = clip.replace('(', '').replace(')', '');
  // Match either "lat, lon" or "... [NS] ... [EW] ..."
  let parts = null;
  const hemiSplit = text.match(/^(.*?[NnSs])\s+([EeWw].*|.*?\d\s*[EeWw])$/);
  if (hemiSplit) {
    parts = [hemiSplit[1], hemiSplit[2]];
  } else if (text.includes(',')) {
    const idx = text.indexOf(',');
    parts     = [text.slice(0, idx), text.slice(idx + 1)];
  }
  if (parts && parts[0].trim() && parts[1].trim()) {
    ev.preventDefault();
    placeLatInput.value = parts[0].trim();
    placeLonInput.value = parts[1].trim();
    updatePlacePreview();
  }
});

[placeLatInput, placeLonInput].forEach((el) => {
  el.addEventListener('change', updatePlacePreview);
  el.addEventListener('blur',   updatePlacePreview);
});

function decToDmsObj(val, posHemi, negHemi) {
  const dir = val < 0 ? negHemi : posHemi;
  const abs = Math.abs(val);
  const deg = Math.floor(abs);
  const min = (abs - deg) * 60;
  return { deg, min, dir };
}

function addCustomCityToList(name, latDeg, lonDeg) {
  const entry = {
    name,
    lat: decToDmsObj(latDeg, 'N', 'S'),
    lon: decToDmsObj(lonDeg, 'E', 'W'),
    _custom: true
  };
  customCities.push({ name, lat: Number(latDeg.toFixed(5)), lon: Number(lonDeg.toFixed(5)) });
  CITY_LIST.push(entry);
  return entry;
}

function syncAddPlaceCap() {
  const full = customCities.length >= MAX_CUSTOM_CITIES;
  addPlaceBtn.disabled = full;
  if (full && !placePreview.textContent) {
    placePreview.textContent = `Maximum of ${MAX_CUSTOM_CITIES} added locations reached.`;
  }
}

addPlaceBtn.addEventListener('click', () => {
  if (customCities.length >= MAX_CUSTOM_CITIES) return;
  const lat = parseCoord(placeLatInput.value, 'lat');
  const lon = parseCoord(placeLonInput.value, 'lon');
  if (!Number.isFinite(lat) || lat <  -90 || lat >  90 ||
      !Number.isFinite(lon) || lon < -180 || lon > 180) {
    updatePlacePreview();
    announceLive(srStatus, 'Please enter valid latitude and longitude values before adding.');
    return;
  }

  const name = sanitizePlaceName(placeNameInput.value) ||
    `${Number(lat.toFixed(5))}, ${Number(lon.toFixed(5))}`;

  addCustomCityToList(name, lat, lon);
  hoverCity        = CITY_LIST.length -1
  onCity           = CITY_LIST.length -1
  updateCityCallout();
  state.showCities = true;
  state.cursorAlt  = clamp(lat, -90, 90);
  state.cursorAz   = lonToAz(lon);
  syncDualFromState();
  syncAddPlaceCap();
  render();

  placeNameField.hidden = true;
  const msg = `Added ${name}. ${cursorSpoken()} ${cursorInterp()}`;
  announceLive(srStatus, msg);
});

// =========================================================================
//  Pointer
// =========================================================================
function pointerToSphere(ev) {
  const rect = canvas.getBoundingClientRect();
  const ix   = (ev.clientX - rect.left) * (CW / rect.width);
  const iy   = (ev.clientY - rect.top)  * (CH / rect.height);
  return { x: ix - CX, y: iy - CY };
}

function touchRadiusInCanvasPx() {
  const rect   = canvas.getBoundingClientRect();
  const scaleX = rect.width > 0 ? (CW / rect.width) : 1;
  return TOUCH_CITY_RADIUS_PX * scaleX;
}

function findCityUnder(spx, spy, radiusPx = MOUSE_CITY_RADIUS_PX) {
  if (!state.showCities) { return null; }

  const maxDistSq = radiusPx * radiusPx;
  let bestIdx     = null;
  let bestDistSq  = maxDistSq;

  for (let i = 0; i < CITY_LIST.length; i++) {
    const sp = cityScreen(CITY_LIST[i]);
    if (sp.depth < 0) { continue; }
    const dx = (CX + spx) - sp.x;
    const dy = (CY + spy) - sp.y;
    const d2 = dx * dx + dy * dy;
    if (d2 <= bestDistSq) {
      bestDistSq = d2;
      bestIdx    = i;
    }
  }
  return bestIdx;
}

function doMoveCursor(spx, spy) {
  S.setThetaAndPhi(state.thetaDeg, state.phiDeg);
  const pt = getMouseAltAz(spx, spy);
  if (pt && pt.alt != null) {
    state.cursorAz  = pt.az;
    state.cursorAlt = pt.alt;
    syncDualFromState();
    render();
  }
}

function doRotate(spx, spy) {
  let newTheta = R2D * (dragStart.theta - (spx - dragStart.x) / R);
  let newPhi   = R2D * (dragStart.phi   + (spy - dragStart.y) / R);
  newTheta     = pMod(newTheta, 360);
  newPhi       = pMod(newPhi + 180, 360) - 180;
  if      (newPhi >  90) { newPhi =  90; }
  else if (newPhi < -90) { newPhi = -90; }
  state.thetaDeg = newTheta;
  state.phiDeg   = newPhi;
  render();
}

canvas.addEventListener('pointerdown', function (ev) {
  const sp = pointerToSphere(ev);
  if (Math.sqrt(sp.x * sp.x + sp.y * sp.y) > R) { return; }
  pntDown.x = sp.x;
  pntDown.y = sp.y;

  // Check whether cursor is near to lat-long marker
  const sp2 = {};
  S.MHtoS({ alt:  state.cursorAlt * D2R,
            az:  -state.cursorAz  * D2R }, sp2);
  if ( (sp.x-sp2.x) * (sp.x-sp2.x) +
       (sp.y-sp2.y) * (sp.y-sp2.y) >=
       TOUCH_CITY_RADIUS_PX*TOUCH_CITY_RADIUS_PX )  {
    keyTarget = 'view';
    canvas.focus();
    hoverCity = null;
    onCity    =   -1;
  } else  {
    keyTarget = 'cursor';
    dot.focus();
  }

  // On touch screen, show city name if within large radius
  if (ev.pointerType === 'touch' && state.showCities) {
    const touchedCity = findCityUnder(sp.x, sp.y, touchRadiusInCanvasPx());
    if (touchedCity !== null) {
      hoverCity = touchedCity;
      onCity    = touchedCity;
    } else {
      hoverCity = null;
      onCity    = -1;
    }
    updateCityCallout();
  }

  // With mouse, show city name if within small radius
  if (syncToCity && hoverCity !== null)  {
    const pt = getCityXY( sp.x, sp.y );
    if ( pt && pt.x != null && pt.y != null )  {
      onCity    = hoverCity;
      doMoveCursor(pt.x, pt.y);
    } else  {
      hoverCity = null;
      onCity    = -1;
    }
  } else  {
    onCity      = -1;
  }

  try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* non-fatal */ }
  //canvas.focus();
  ev.preventDefault();
  if (keyTarget === 'view') {
    dragMode = 'view';
    dragStart = {
      x: sp.x, y: sp.y,
      theta: state.thetaDeg * D2R, phi: state.phiDeg * D2R
    };
  } else {
    dragMode = 'cursor';
    doMoveCursor(sp.x, sp.y);
  }

});

canvas.addEventListener('pointermove', function (ev) {
  const sp = pointerToSphere(ev);
  if      (dragMode === 'cursor') {
    if (hoverCity !== null) dehoverCity();
    doMoveCursor(sp.x, sp.y);
  }
  else if (dragMode === 'view')   { doRotate(sp.x, sp.y); }
  else {
    const c = findCityUnder(sp.x, sp.y);
    if (c !== hoverCity) { hoverCity = c; updateCityCallout(); }
  }
});

function endDrag() {
  if (!dragMode) return;
  const was = dragMode;
  dragMode  = null;
  dragStart = null;
  if (was === 'cursor') {
    announceLive(srStatus, cursorSpoken() + ' ' + cursorInterp());
  } else {
    announceLive(srStatus, viewSpoken() + ' Looking at a different face of Earth.');
  }
  refreshCanvasName();
}

canvas.addEventListener('pointerup', function (ev) {
  const sp = pointerToSphere(ev);
  
  // If no actual drag occurred, shift location marker to pointer position
  if ( (sp.x === pntDown.x) && (sp.y === pntDown.y) )  {
    hoverCity = findCityUnder(sp.x, sp.y, touchRadiusInCanvasPx());
    if (hoverCity !== null) {
      onCity   = hoverCity;
      const pt = getCityXY( sp.x, sp.y );
      if ( pt && pt.x != null && pt.y != null )  {
        doMoveCursor(pt.x, pt.y);
      }
    } else {
      onCity = -1;
      doMoveCursor(sp.x, sp.y);
    }
    clearTimeout(focusTimer);
    focusTimer = setTimeout(() => { dot.focus(); }, 75);
  }
  endDrag();
});

canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('pointerleave', function () {
  if (!dragMode && hoverCity !== null) { hoverCity = null; updateCityCallout(); }
});

// =========================================================================
//  Keyboard
// =========================================================================
function cycleKeyTargetX() {
  keyTarget = (keyTarget === 'cursor') ? 'view' : 'cursor';
  const msg =  keyTarget === 'cursor'
    ? 'Arrow keys now move the location marker.'
    : 'Arrow keys now rotate the globe.';
  announceLive(srStatus, msg);
  refreshCanvasName();
}

function syncModeButton() {
  if (!modeToggleBtn) return;
  const isView = (keyTarget === 'view');

  modeToggleBtn.textContent = isView ? 'CS' : 'PL';
  modeToggleBtn.classList.toggle('canvas-mode-btn--cs',  isView);
  modeToggleBtn.classList.toggle('canvas-mode-btn--pl', !isView);

  modeToggleBtn.setAttribute(
    'aria-label',
    isView
      ? 'Drag and arrow-key mode: Celestial sphere (rotate globe). Click to switch to Point location.'
      : 'Drag and arrow-key mode: Point location (move point location). Click to switch to Celestial sphere.'
  );
}

function setKeyTarget(nextTarget) {
  keyTarget = (nextTarget === 'view') ? 'view' : 'cursor';
  syncModeButton();
  const msg = (keyTarget === 'view')
    ? 'Arrow keys and drag now rotate the globe (Celestial sphere mode).'
    : 'Arrow keys and drag now move the cursor (Point location mode).';
  announceLive(srStatus, msg);
  refreshCanvasName();
}

function cycleKeyTarget() {
  setKeyTarget(keyTarget === 'cursor' ? 'view' : 'cursor');
}

function stepCursor(dLat, dLon, settled) {

  // If on a city, increase step size (if necessary) far enough to leave
  let alt, lon;
  if ( hoverCity !== null )  {

    // Step away from city until beyond city limits
    // (and once more for good luck)
    let i    = 0;
    let j    = 0;
    let c2   = hoverCity;
    const sp = {};
    S.setThetaAndPhi(state.thetaDeg, state.phiDeg);
    while ( ( c2 === hoverCity && i < 100 ) || ( j < 2 ) )  { 
      alt = clamp(  state.cursorAlt + dLat, -90, 90);
      lon = azToLon(state.cursorAz) + dLon;
      lon = ((lon + 180) % 360 + 360) % 360 - 180;
      state.cursorAlt = alt;
      state.cursorAz  = lonToAz(lon);
      S.MHtoS({ alt:  state.cursorAlt * D2R,
                az:  -state.cursorAz  * D2R }, sp);
      c2 = findCityUnder(sp.x, sp.y);
      i++;
      if ( c2 !== hoverCity )  j++;
    }
    hoverCity = null;
    onCity    =   -1;
    syncDualFromState();

  // If not starting on a city, either enter a city or just keep stepping
  } else  {

    let c    = null;
    const sp = {};
    S.MHtoS({ alt:  state.cursorAlt * D2R,
              az:  -state.cursorAz  * D2R }, sp);
    c = findCityUnder(sp.x, sp.y);
    // Enter city
    if (c !== null) {
      hoverCity = c;
      onCity    = hoverCity;
      updateCityCallout();
      const pt  = getCityXY( sp.x, sp.y );
      if ( pt && pt.x != null && pt.y != null )  {
        doMoveCursor(pt.x, pt.y);
      }
    // Step along your way
    } else  {
      alt = clamp(  state.cursorAlt + dLat, -90, 90);
      lon = azToLon(state.cursorAz) + dLon;
      lon = ((lon + 180) % 360 + 360) % 360 - 180;
      state.cursorAlt = alt;
      state.cursorAz  = lonToAz(lon);
      syncDualFromState();
    }
  }
  render();
  //const msg = cursorSpoken() + ' ' + cursorInterp();
  if ( cityBulletin != '' )  {
    const msg = cursorSpoken() + cityBulletin + ' ' + cursorInterp();
    cityBulletin = '';
    canvas.focus();
    if (settled) announceSettled(srStatus, msg);
    else         announceLive   (srStatus, msg);
  }
}

function stepView(dTheta, dPhi, settled) {
  state.thetaDeg = pMod(state.thetaDeg + dTheta, 360);
  state.phiDeg   = clamp(state.phiDeg + dPhi, -90, 90);
  render();
  const msg = viewSpoken() + ' Looking at a different face of Earth.';
  if (settled) announceSettled(srStatus, msg);
  else announceLive(srStatus, msg);
}

function handleCleanKeys(ev) {
  if (!urlClean) return false;
  switch (ev.key) {
    case 'r': case 'R':
      ev.preventDefault();
      reset();
      return true;
    case '1': case '!':
      ev.preventDefault();
      state.showCities = !state.showCities;
      if (!state.showCities) hoverCity = null;
      render();
      announceLive(srStatus,
        state.showCities ? 'Cities shown.' : 'Cities hidden.');
      return true;
    case '2': case '@':
      ev.preventDefault();
      state.showFeatures = !state.showFeatures;
      render();
      announceLive(srStatus,
        state.showFeatures ? 'Features shown.' : 'Features hidden.');
      return true;
    case '-': case '_':
      ev.preventDefault();
      stepCursor(-keyAccel(ev, 1), 0, false);
      return true;
    case '+': case '=':
      ev.preventDefault();
      stepCursor(keyAccel(ev, 1), 0, false);
      return true;
    default:
      return false;
  }
}

dot.addEventListener('keydown', function (ev) {
  if (handleCleanKeys(ev)) return;

  if (ev.key === 'Enter') {
    ev.preventDefault();
    cycleKeyTarget();
    return;
  }

  const step = keyAccel(ev, VIEW_STEP);
  const held = ev.repeat;
  let   used = true;

  switch (ev.key) {
    case 'ArrowUp':    case 'w': case 'W': stepCursor( step,     0, held); break;
    case 'ArrowDown':  case 's': case 'S': stepCursor(-step,     0, held); break;
    case 'ArrowRight': case 'd': case 'D': stepCursor(    0,  step, held); break;
    case 'ArrowLeft':  case 'a': case 'A': stepCursor(    0, -step, held); break;
    case 'PageUp':                         stepCursor(   10,     0, held); break;
    case 'PageDown':                       stepCursor(  -10,     0, held); break;
    default: used = false;
  }
  if (used) ev.preventDefault();
});

canvas.addEventListener('keydown', function (ev) {
  if (handleCleanKeys(ev)) return;

  if (ev.key === 'Enter') {
    ev.preventDefault();
    cycleKeyTarget();
    return;
  }

  const step = keyAccel(ev, VIEW_STEP);
  const held = ev.repeat;
  let   used = true;

  if (keyTarget === 'view') {
    switch (ev.key) {
      case 'ArrowLeft':  case 'a': case 'A': stepView( step, 0, held); break;
      case 'ArrowRight': case 'd': case 'D': stepView(-step, 0, held); break;
      case 'ArrowUp':    case 'w': case 'W': stepView(0, -step, held); break;
      case 'ArrowDown':  case 's': case 'S': stepView(0,  step, held); break;
      default: used = false;
    }
  } else {
    switch (ev.key) {
      case 'ArrowUp':    case 'w': case 'W': stepCursor( step,     0, held); break;
      case 'ArrowDown':  case 's': case 'S': stepCursor(-step,     0, held); break;
      case 'ArrowRight': case 'd': case 'D': stepCursor(    0,  step, held); break;
      case 'ArrowLeft':  case 'a': case 'A': stepCursor(    0, -step, held); break;
      case 'PageUp':                         stepCursor(   10,     0, held); break;
      case 'PageDown':                       stepCursor(  -10,     0, held); break;
      default: used = false;
    }
  }
  if (used) ev.preventDefault();
});

if (modeToggleBtn) {
  modeToggleBtn.addEventListener('click', function () {
    cycleKeyTarget();
  });
}

// =========================================================================
//  Format radios / checkboxes / Google Maps
// =========================================================================
function applyFormat(fmt) {
  state.format = fmt;
  syncCoordInputMode();
//setFormatReadOnly(fmt === 's');
  syncDualFromState();
  render();
  announceLive(srStatus,
    (fmt === 'd' ? 'Decimal degrees. ' : 'Sexagesimal degrees and arcminutes. ') +
    cursorSpoken());}

function syncCoordInputMode() {
  const mode = (state.format === 's') ? 'text' : 'decimal';
  if (latDual && latDual.numberInput) {
    latDual.numberInput.setAttribute('inputmode', mode);
  }
  if (lonDual && lonDual.numberInput) {
    lonDual.numberInput.setAttribute('inputmode', mode);
  }
}

fmtDecimal.addEventListener('change', function () {
  if (fmtDecimal.checked) applyFormat('d');
});
fmtSex.addEventListener('change', function () {
  if (fmtSex.checked) applyFormat('s');
});

[fmtDecimal, fmtSex].forEach(function (r) {
  r.tabIndex = 0;
  r.addEventListener('keydown', function (ev) {
    if (ev.key === 'ArrowUp'   || ev.key === 'ArrowDown' ||
        ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
      ev.preventDefault();
      return;
    }
    if (ev.key === ' ' || ev.key === 'Spacebar' || ev.code === 'Space') {
      ev.preventDefault();
      if (!r.checked) {
        r.checked = true;
        r.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
  });
});

showCities.addEventListener('change', function () {
  state.showCities = showCities.checked;
  if (!state.showCities) { hoverCity = null; }
  render();
  if (!urlClean) refreshCanvasName();
});
addCity.addEventListener('click', function () {
  if ( placeNameField.hidden === true )  { 
    placeNameField.hidden = false;
    placeNameInput.value  = '';
    placeLatInput.value   = '';
    placeLonInput.value   = '';
    addPlaceBtn.disabled  = true;
    placeNameInput.focus();
  } else  {
    placeNameField.hidden = true;
  }
});
showFeats.addEventListener('change', function () {
  state.showFeatures = showFeats.checked;
  render();
  if (!urlClean) refreshCanvasName();
});

googleBtn.addEventListener('click', function () {
  // Show region under location marker or selected city
  let latDeg, lonDeg, url=`https://www.google.com/maps/search/?api=1&query=`;

  if (onCity !== -1 && CITY_LIST[onCity]) {
    const city = CITY_LIST[onCity];
    latDeg = city.lat.deg + city.lat.min / 60;
    lonDeg = city.lon.deg + city.lon.min / 60;
    if (city.lat.dir === 'S') latDeg = -latDeg;
    if (city.lon.dir === 'W') lonDeg = -lonDeg;
  } else {
    latDeg = state.cursorAlt;
    lonDeg = azToLon(state.cursorAz);
  }

  const coordQuery = encodeURIComponent(`${latDeg.toFixed(5)},${lonDeg.toFixed(5)}`);
  url += `${coordQuery}`;
  
  /* This map call version collapsed the map side panel initially for desktops, but 
     this was an unofficial fix (using embed), and on phones it made an interactive 
     menu interrupt the process before the image appeared asking the user where they 
     were trying to go and offering lots of "helpful" travel information.            */
  /*
  let cp, city, lat, lon, url='https://maps.google.com/maps?t=k&output=embed&q=loc:';
  if (onCity === -1)  {
    cp   = cursorStrings(state.cursorAz, state.cursorAlt, 5);
    lon  = cp.lonValStr + cp.lonDirStr;
    lat  = cp.latValStr + cp.latDirStr;
    url  = 'https://maps.google.com/maps?t=k&q=loc:';  // output=embed fails if no image
    url += lon + '+' + lat;
  } else  {
    city = CITY_LIST[onCity];
    lon  = ( city.lon.dir === 'E' ? '' : '-' ) + ( city.lon.deg + city.lon.min / 60 );
    lat  = ( city.lat.dir === 'N' ? '' : '-' ) + ( city.lat.deg + city.lat.min / 60 );
    url += lat + '+' + lon;
  }
  */
  window.open(url, 'Map');
  
});

// =========================================================================
//  URL state
// =========================================================================
function updateURL() {
  const theta = Math.round(pMod(state.thetaDeg, 360));
  const phi   = Math.round(     state.phiDeg);
  const lat   = Number(legToFixed(        state.cursorAlt, 1));
  const lon   = Number(legToFixed(azToLon(state.cursorAz), 1));
  const fmt   =  state.format;
  const lb1   = +state.showCities;
  const lb2   = +state.showFeatures;

  let s0 = 'Longitude-Latitude-Demo/index.html';
  s0    += '?theta=' + theta + '&phi=' + phi;
  s0    += '&lat=' + lat + '&lon=' + lon;
  s0    += '&fmt=' + fmt;
  s0    += '&labels=\[' + lb1 + ',' + lb2 + '\]';

  if ( customCities.length > 0 )  {
    let i;
    s0  += '&places=[' ;
    for (i = 0; i < customCities.length; i++)  {
      if (i != 0 )  { s0 += ','; }
      s0 += '[' + JSON.stringify(customCities[i].name) + ','
                + JSON.stringify(customCities[i].lat)  + ','
                + JSON.stringify(customCities[i].lon)  + ']'
    }
    s0 += ']';
  }

  window.stateURL = s0;
}

function applyURL() {
  document.getElementById('canvas-more-keys').style.display = 'none';

  const urlParams = Object.fromEntries(new URLSearchParams(window.location.search));
  if (Object.keys(urlParams).length === 0) return;

  if ((urlParams.theta !== undefined) && (!Number.isNaN(Number(urlParams.theta)))) {
    state.thetaDeg = Math.round(pMod(Number(urlParams.theta), 360));
  }
  if ((urlParams.phi !== undefined) && (!Number.isNaN(Number(urlParams.phi)))) {
    state.phiDeg = Math.round(clamp(Number(urlParams.phi), -90, 90));
  }
  if ((urlParams.lat !== undefined) && (!Number.isNaN(Number(urlParams.lat)))) {
    state.cursorAlt = clamp(Number(urlParams.lat), -90, 90);
  }
  if ((urlParams.lon !== undefined) && (!Number.isNaN(Number(urlParams.lon)))) {
    let g = Number(urlParams.lon);
    g = ((g + 180) % 360 + 360) % 360 - 180;
    state.cursorAz = lonToAz(g);
  }
  if (urlParams.fmt === 'd' || urlParams.fmt === 's') {
    state.format = urlParams.fmt;
  }
  if (urlParams.labels !== undefined) {
    try {
      const arr = JSON.parse(urlParams.labels);
      if (Array.isArray(arr) && arr.length === 2) {
        if (arr[0] === 0 || arr[0] === 1) state.showCities   = !!arr[0];
        if (arr[1] === 0 || arr[1] === 1) state.showFeatures = !!arr[1];
      }
    } catch (e) { /* ignore */ }
  }
  if (urlParams.places !== undefined) {
    try {
      let newPlace, i, j;
      const arr2 = JSON.parse(urlParams.places);
      if (Array.isArray(arr2)) {
        for (i = 0; i < MAX_CUSTOM_CITIES; i++)  {
          newPlace = true;
          if ( arr2[i].length == 3 )  {
            if ( customCities !== undefined )  { 
              for (j = 0; j < customCities.length; j++)  {
                if ( (arr2[i][0] == customCities[j].name) ||
                     (arr2[i][1] == customCities[j].lat)  ||
                     (arr2[i][2] == customCities[j].lon) )  {
                  newPlace = false;
                  j = customCities.length;
                }
              }
            }
            if (newPlace)  {
              addCustomCityToList( arr2[i][0], arr2[i][1], arr2[i][2] );
            }
          }  
        }  
      }
    } catch (e) { /* ignore */ }
  }

//setFormatReadOnly(state.format === 's');
  syncDualFromState();

  let clean = false;
  try {
    clean = (urlParams.clean !== undefined) && (JSON.parse(urlParams.clean) == true);
  } catch (e) { /* ignore */ }

  if (clean) {
    urlClean = true;
    document.getElementById('mode-toggle-btn').style.display  = 'none';
    document.getElementById('canvas-more-keys').style.display = 'block';
    document.getElementById('point-panel').style.display      = 'none';
    document.querySelectorAll('.app-layout').forEach((el) => {
      el.style.display        = 'flex';
      el.style.justifyContent = 'center';
    });
    globeHelp.textContent = HELP_CLEAN;

    const oldSkipLink = document.querySelector('.sr-only-focusable');
    if (oldSkipLink) {
      const newSkipLink       = oldSkipLink.cloneNode(true);
      newSkipLink.textContent = 'Skip to Keyboard Navigation';
      newSkipLink.setAttribute('href', '#canvas-more-keys');
      newSkipLink.addEventListener('click', (e) => {
        e.preventDefault();
        const gearBtn = document.getElementById('canvas-more-keys');
        if (gearBtn) gearBtn.focus();
      });
      oldSkipLink.parentNode.replaceChild(newSkipLink, oldSkipLink);
    }
  }
}

function reset() {
  state.thetaDeg     = INIT_THETA;
  state.phiDeg       = INIT_PHI;
  state.cursorAz     = lonToAz(INIT_LON);
  state.cursorAlt    = INIT_LAT;
  state.format       = 'd';
//syncCoordInputMode();
  state.showCities   = false;
  state.showFeatures = false;
  keyTarget          = 'cursor';
  syncModeButton();
  hoverCity          = null;
//setFormatReadOnly(false);
  syncDualFromState();
  applyURL();
  syncCoordInputMode();
  render();
  announceLive(srStatus,
    'View reset. ' + cursorSpoken() + ' ' + cursorInterp());
}

document.getElementById('canvas-more-keys').addEventListener('click',
  () => descMoreKeys(urlClean));
document.getElementById('closeKeyNavBtn').addEventListener('click',
  () => hideMoreKeys());

document.addEventListener('sim-reset', reset);

window.addEventListener('resize', updateCityCallout);

// =========================================================================
//  Start
// =========================================================================
loadAssets();
applyURL();
syncCoordInputMode();
syncDualFromState();
syncModeButton();
//setFormatReadOnly(state.format === 's');
render();
refreshCanvasName();
announceLive(srStatus, cursorSpoken() + ' ' + cursorInterp());
