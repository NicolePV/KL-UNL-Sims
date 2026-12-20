/* ===========================================================================
   Sidereal Time and Hour Angle Demonstrator — accessible HTML5 port
   Ported from siderealTimeAndHourAngleDemo004 (Adobe Flash / AS1).

   Ground truth for behavior is the decompiled ActionScript ("Hour Angle Demo.as",
   "Draggable Star.as"). Projection: foundation/js/kl-unl-celestial-sphere.js.
   =========================================================================== */

import {
  CelestialSphere, Circle, Line,
  CELESTIAL_SPHERE_COLORS,
  R2D, TWO_PI, HALF_PI,
  drawCircleBucket, drawLineLayer, drawGlass,
  drawStarSprite, drawOrientedLabel, drawCardinals, drawObserver, FOX_ART, isScreenFront
} from '../foundation/js/kl-unl-celestial-sphere.js';

import {
  pMod, clamp, speak, legToFixed, keyAccel, logAct,
  announceLive, announceSettled, VO_FIX_LGND,
  descMoreKeys, hideMoreKeys
} from '../foundation/js/kl-unl-utils.js';

import { DualControl } from '../foundation/js/kl-unl-dual-control.js';

logAct('INIT_SiderealHA');

// Assume vanilla URL (masthead and control panels shown)
let urlClean = false;

// Flash colors from Hour Angle Demo.as (hex + alpha 0–1)
const RA_COLOR    = CELESTIAL_SPHERE_COLORS.RA_ARC;     // raColor
const DEC_COLOR   = '#ff4040';                          // decColor       (red)
const HA_COLOR    = '#ffcb65';                          // hourAngleColor (yellow)
//con ALT_COLOR   = CELESTIAL_SPHERE_COLORS.ALT_ARC;    // altitude arc   (brick red)
const ALT_COLOR   = '#800080';                          // altitude arc   (purple)
const AXIS_COLOR  = CELESTIAL_SPHERE_COLORS.POLE_MRK3;  // pole axes, observer meridian
const YELLOW      = CELESTIAL_SPHERE_COLORS.CEL_EQUTR2; // celestial equator, 0h circle
const WHITE       = CELESTIAL_SPHERE_COLORS.HOR_MRK;    // faint white guide circles
const HALO_COLOR1 = CELESTIAL_SPHERE_COLORS.HOR_MRK;
const HALO_COLOR2 = CELESTIAL_SPHERE_COLORS.SKY_2;

const ST_STEP    = 0.1;
const RA_STEP    = 0.1;
const LAT_STEP   = 1;
const DEC_STEP   = 1;
const ST_PREC    = 1;
const RA_PREC    = 1;
const LAT_PREC   = 0;
const DEC_PREC   = 0;
const HA_PREC    = 1;
const ALT_PREC   = 0;

const INIT_THETA = 200;   // setViewerAzimuth(160) → theta = 200
const INIT_PHI   =  35;
const INIT_LAT   =  41;
const INIT_ST    =   2;
const INIT_RA    =   4;
const INIT_DEC   =  30;

document.getElementById('sky-help').innerHTML =
  'Drag, or use the arrow keys, to rotate the view. ' + VO_FIX_LGND;
document.getElementById('starHandleHelp').innerHTML =
  'Drag, or use the arrow keys, to move the star in right ascension and declination. ' +
  VO_FIX_LGND;

/* =========================================================================
   App — controller, canvas renderer, UI wiring
   ========================================================================= */
class App {
  constructor() {
    this.S     = new CelestialSphere();
    this.S.CSC = CELESTIAL_SPHERE_COLORS;
    this.S.setSize(320);              // sphereMC.size = 320 → r = 160
    this.S.setMinPhi(7);              // minViewerAltitude = 7
    this.S.setMaxPhi(90);

    this.STAGE  = 440;
    this.CENTER = 220;
    this.dpr    = Math.max(1, Math.min(3, window.devicePixelRatio || 1));

    this.star = { ra: INIT_RA, dec: INIT_DEC, sp: { x: 0, y: 0, z: 0 }, p: null };
    this.siderealTime = INIT_ST;
    this.latitude     = INIT_LAT;
    this.showHaArc    = false;
    this.showAltArc   = false;
    this.hourAngle    = 0;
    this.altitude     = 0;
    this.azimuth      = 0;

    this.buildScene();
    this.cacheDom();
    this.buildDualControls();
    this.loadAssets();
    this.bindEvents();
    this.reset();
  }

  // --- Circles / lines (Hour Angle Demo.init); guide thickness 1 → 2 ------
  buildScene() {
    const S = this.S;

    this.ncpAxis = new Line(S, { thickness: 2, color: AXIS_COLOR, alpha: 1 },
      { ra: 0, dec:  90, r: 1 }, { ra: 0, dec:  90, r: 1.2 });
    this.scpAxis = new Line(S, { thickness: 2, color: AXIS_COLOR, alpha: 1 },
      { ra: 0, dec: -90, r: 1 }, { ra: 0, dec: -90, r: 1.2 });
    this.lines = [this.ncpAxis, this.scpAxis];

    this.observerMeridian = new Circle(S, { thickness: 2, color: AXIS_COLOR, alpha: 1 });
    this.observerMeridian.setParameters({ az: 0, alt: 0, tilt: 90, gammaStart: 0, gammaEnd: 180 });

    this.meridian1 = new Circle(S, { thickness: 2, color: WHITE, alpha: 0.10 });
    this.meridian1.setParameters({ ra: 0, dec: 0, tilt: 90 });
    this.meridian2 = new Circle(S, { thickness: 2, color: WHITE, alpha: 0.10 });
    this.meridian2.setParameters({ ra: 6, dec: 0, tilt: 90 });

    this.zeroHoursCircle = new Circle(S, { thickness: 2, color: YELLOW, alpha: 0.70 });
    this.zeroHoursCircle.setParameters({ ra: 0, dec: 0, tilt: 90, gammaStart: -90, gammaEnd: 90 });
    this.celestialEquator = new Circle(S, { thickness: 2, color: YELLOW, alpha: 0.70 });
    this.celestialEquator.setParameters({ ra: 0, dec: 0, tilt: 0 });

    this.raCircle  = new Circle(S, { thickness: 2, color: WHITE, alpha: 0.30 });
    this.raCircle.setParameters({ ra: 0, dec: 0, tilt: 90 });
    this.decCircle = new Circle(S, { thickness: 2, color: WHITE, alpha: 0.30 });
    this.decCircle.setParameters({ ra: 0, dec: 0, tilt: 90 });

    this.raArcH  = new Circle(S, { thickness: 5, color: HALO_COLOR1, alpha: 1 });
    this.decArcH = new Circle(S, { thickness: 5, color: HALO_COLOR1, alpha: 1 });
    this.haArcH  = new Circle(S, { thickness: 5, color: HALO_COLOR2, alpha: 1 });
    this.altArcH = new Circle(S, { thickness: 5, color: HALO_COLOR1, alpha: 1 });
    this.raArcH.setParameters({  ra: 0, dec: 0, tilt: 0  });
    this.decArcH.setParameters({ ra: 0, dec: 0, tilt: 90 });
    this.haArcH.setParameters({  ra: 0, dec: 0, tilt: 0  });
    this.altArcH.setParameters({ az: 0, alt: 0, tilt: 90 });

    this.raArc         = new Circle(S, { thickness: 3, color: RA_COLOR,  alpha: 1 });
    this.decArc        = new Circle(S, { thickness: 3, color: DEC_COLOR, alpha: 1 });
    this.hourAngleArc  = new Circle(S, { thickness: 3, color: HA_COLOR,  alpha: 1 });
    this.altitudeArc   = new Circle(S, { thickness: 2, color: ALT_COLOR, alpha: 1 });
    this.raArc.setParameters({        ra: 0, dec: 0, tilt: 0  });
    this.decArc.setParameters({       ra: 0, dec: 0, tilt: 90 });
    this.hourAngleArc.setParameters({ ra: 0, dec: 0, tilt: 0  });
    this.altitudeArc.setParameters({  az: 0, alt: 0, tilt: 90 });

    // Guides first, then halos + accent arcs (HA / altitude last)
    this.circles = [
      this.observerMeridian, this.meridian1, this.meridian2,
      this.zeroHoursCircle, this.celestialEquator,
      this.raCircle, this.decCircle,
      this.raArcH, this.raArc, this.decArcH, this.decArc,
      this.haArcH, this.hourAngleArc, this.altArcH, this.altitudeArc
    ];
  }

  cacheDom() {
    this.canvas        = document.getElementById('sky');
    this.ctx           = this.canvas.getContext('2d');
    this.canvas.width  = this.STAGE * this.dpr;
    this.canvas.height = this.STAGE * this.dpr;
    this.ctx.scale(this.dpr, this.dpr);

    this.srStatus   = document.getElementById('sr-status');
    this.starHandle = document.getElementById('starHandle');
    this.chkHaArc   = document.getElementById('chkHaArc');
    this.chkAltArc  = document.getElementById('chkAltArc');
  }

  buildDualControls() {
    const app = this;

    this.stDual = new DualControl({
      mount:          '#st-dual-mount',
      id:             'st',
      label:          'sidereal time:',
      min:            0,
      max:            24,
      step:           ST_STEP,
      pageStep:       1,
      value:          INIT_ST,
      unit:           'ʰ',
      minLabel:       '0ʰ',
      maxLabel:       '24ʰ',
      wrap:           true,
      liveRegion:     document.getElementById('st-dual-live'),
      numberRowClass: 'control-row sim-dual-number kl-dual__number-row',
      sliderRowClass: 'control-row sim-dual-slider kl-dual__slider-row',
      numberClass:    'control-row__input  sim-dual-num   kl-dual__number',
      sliderClass:    'control-row__slider sim-dual-range kl-dual__slider',
      formatValue:    (v) => legToFixed(v, ST_PREC),
      formatAnnounce: (v) => 'Sidereal time ' + speak(v, ST_PREC, 'hour'),
      onInput:        (v) => { app.onSiderealTimeChanged(v, true); app.render(); },
      onChange:       (v) => {
        app.onSiderealTimeChanged(v, true);
        app.render();
        return 'Sidereal time ' + speak(v, ST_PREC, 'hour') + '. ' +
               app.hourAngleInterp();
      }
    });

    this.latDual = new DualControl({
      mount:          '#lat-dual-mount',
      id:             'lat',
      label:          'latitude:',
      min:            -90,
      max:             90,
      step:           LAT_STEP,
      pageStep:       10,
      value:          INIT_LAT,
      unit:           '°',
      minLabel:       '90&deg;&nbsp;S',
      maxLabel:       '90&deg;&nbsp;N',
      liveRegion:     document.getElementById('lat-dual-live'),
      numberRowClass: 'control-row sim-dual-number kl-dual__number-row',
      sliderRowClass: 'control-row sim-dual-slider kl-dual__slider-row',
      numberClass:    'control-row__input  sim-dual-num kl-dual__number',
      sliderClass:    'control-row__slider sim-dual-range kl-dual__slider',
      formatValue:    (v) => legToFixed(v, LAT_PREC),
      formatAnnounce: (v) => 'Latitude ' + speak(v, LAT_PREC, 'degree'),
      onInput:        (v) => { app.onLatitudeChanged(v, true); app.render(); },
      onChange:       (v) => {
        app.onLatitudeChanged(v, true);
        app.render();
        return 'Latitude ' + speak(v, LAT_PREC, 'degree') + '. ' +
               app.altitudeInterp();
      }
    });

    this.raDual = new DualControl({
      mount:          '#ra-dual-mount',
      id:             'ra',
      label:          'right ascension:',
      min:            0,
      max:            24,
      step:           RA_STEP,
      pageStep:       1,
      value:          INIT_RA,
      unit:           'ʰ',
      minLabel:       '0ʰ',
      maxLabel:       '24ʰ',
      wrap:           true,
      liveRegion:     document.getElementById('ra-dual-live'),
      numberRowClass: 'control-row sim-dual-number kl-dual__number-row',
      sliderRowClass: 'control-row sim-dual-slider kl-dual__slider-row',
      numberClass:    'control-row__input  sim-dual-num kl-dual__number',
      sliderClass:    'control-row__slider sim-dual-range kl-dual__slider',
      formatValue:    (v) => legToFixed(v, RA_PREC),
      formatAnnounce: (v) => 'Right ascension ' + speak(v, RA_PREC, 'hour'),
      onInput:        (v) => {
        app.setStarLocation({ ra: v, dec: app.star.dec }, true);
        app.render();
      },
      onChange:       (v) => {
        app.setStarLocation({ ra: v, dec: app.star.dec }, true);
        app.render();
        return 'Right ascension ' + speak(v, RA_PREC, 'hour') + '. ' +
               app.hourAngleInterp();
      }
    });

    this.decDual = new DualControl({
      mount:          '#dec-dual-mount',
      id:             'dec',
      label:          'declination:',
      min:            -90,
      max:             90,
      step:           DEC_STEP,
      pageStep:       10,
      value:          INIT_DEC,
      unit:           '°',
      minLabel:       '-90&deg;',
      maxLabel:       '+90&deg;',
      liveRegion:     document.getElementById('dec-dual-live'),
      numberRowClass: 'control-row sim-dual-number kl-dual__number-row',
      sliderRowClass: 'control-row sim-dual-slider kl-dual__slider-row',
      numberClass:    'control-row__input  sim-dual-num kl-dual__number',
      sliderClass:    'control-row__slider sim-dual-range kl-dual__slider',
      formatValue:    (v) => legToFixed(v, DEC_PREC),
      formatAnnounce: (v) => 'Declination ' + speak(v, DEC_PREC, 'degree'),
      onInput:        (v) => {
        app.setStarLocation({ ra: app.star.ra, dec: v }, true);
        app.render();
      },
      onChange:       (v) => {
        app.setStarLocation({ ra: app.star.ra, dec: v }, true);
        app.render();
        return 'Declination ' + speak(v, DEC_PREC, 'degree') + '. ' +
               app.altitudeInterp();
      }
    });
  }

  loadAssets() {
    this.imgStar      = new Image();
    this.imgStarHover = new Image();
    this.imgFox       = new Image();
    let pending = 3;
    const done = () => { if (--pending === 0) this.render(); };
    this.imgStar.onload      = done; this.imgStar.onerror      = done;
    this.imgStarHover.onload = done; this.imgStarHover.onerror = done;
    this.imgFox.onload       = done; this.imgFox.onerror       = done;
    this.imgStar.src         = 'images/star.png';
    this.imgStarHover.src    = 'images/star-hover.png';
    this.imgFox.src          = '../foundation/images/fox02.png';
    this.starHovered = false;
  }

  // ----------------------------------------------------------------------
  // Controller (Hour Angle Demo.as)
  // ----------------------------------------------------------------------
  reset() {
    this.showHaArc         = false;
    this.showAltArc        = false;
    this.chkHaArc.checked  = false;
    this.chkAltArc.checked = false;
    this.S.setViewerAzimuth(160);
    this.S.setThetaAndPhi(this.S.getTheta(), INIT_PHI);
    this.latitude =            INIT_LAT;
    this.onLatitudeChanged(    INIT_LAT, true);
    this.latDual.setValue(     INIT_LAT);
    this.siderealTime =        INIT_ST;
    this.onSiderealTimeChanged(INIT_ST, true);
    this.stDual.setValue(      INIT_ST);
    this.setStarLocation({ ra: INIT_RA, dec: INIT_DEC }, false);
    this.raDual.setValue(      INIT_RA);
    this.decDual.setValue(     INIT_DEC);
    this.applyURL();
    this.render();
    announceLive(this.srStatus,
      'View reset. ' + this.starSpoken() + ' ' + this.hourAngleInterp() + ' ' +
      this.altitudeInterp());
  }

  onLatitudeChanged(lat, quiet) {
    this.latitude = lat;
    this.observerMeridian.setGamma(lat, lat + 180);
    this.S.setLatitude(lat);
    this.updateAltitude();
    if (!quiet) {
      this.render();
      announceLive(this.srStatus,
        'Latitude ' + speak(lat, LAT_PREC, 'degree') + '. ' + this.altitudeInterp());
    }
  }

  onSiderealTimeChanged(st, quiet) {
    this.siderealTime = st;
    this.S.setSiderealTime(st);
    this.updateHourAngle();
    this.updateAltitude();
    if (!quiet) {
      this.render();
      announceLive(this.srStatus,
        'Sidereal time ' + speak(st, ST_PREC, 'hour') + '. ' + this.hourAngleInterp());
    }
  }

  setStarLocation(pt, skipDualSync) {
    this.star.ra  = pt.ra;
    this.star.dec = pt.dec;

    if (pt.ra !== 0) {
      const gam = { ra: 0, dec: 0, tilt: 0, gammaStart: 0, gammaEnd: 15 * pt.ra };
      this.raArc.setParameters(gam);
      this.raArcH.setParameters(gam);
      this.raArc.visible  = true;
      this.raArcH.visible = true;
    } else {
      this.raArc.visible  = false;
      this.raArcH.visible = false;
    }
    this.raCircle.setParameters({ ra: pt.ra, dec: 0, tilt: 90, gammaStart: -90, gammaEnd: 90 });

    if (pt.dec < 0) {
      const gam = { ra: pt.ra, dec: 0, tilt: 90, gammaStart: pt.dec, gammaEnd: 0 };
      this.decArc.setParameters(gam);
      this.decArcH.setParameters(gam);
      this.decArc.visible  = true;
      this.decArcH.visible = true;
    } else if (pt.dec > 0) {
      const gam = { ra: pt.ra, dec: 0, tilt: 90, gammaStart: 0, gammaEnd: pt.dec };
      this.decArc.setParameters(gam);
      this.decArcH.setParameters(gam);
      this.decArc.visible  = true;
      this.decArcH.visible = true;
    } else {
      this.decArc.visible  = false;
      this.decArcH.visible = false;
    }
    this.decCircle.setParameters({ ra: 0, dec: pt.dec, tilt: 0 });

    if (!skipDualSync) {
      this.raDual.setValue(pt.ra);
      this.decDual.setValue(pt.dec);
    }

    this.updateHourAngle();
    this.updateAltitude();
  }

  updateHourAngle() {
    let ha = pMod(this.siderealTime - this.star.ra + 24, 24);
    if (ha > 12) ha -= 24;
    this.hourAngle = ha;

    if (this.showHaArc) {
      const stv = this.siderealTime;
      if (ha < 0) {
        const gam = { ra: stv, dec: this.star.dec, tilt: 0,
                      gammaStart: 0, gammaEnd: 360 - 15 * ha };
        this.hourAngleArc.setParameters(gam);
        this.haArcH.setParameters(gam);
        this.hourAngleArc.visible = true;
        this.haArcH.visible       = true;
      } else if (ha > 0) {
        const gam = { ra: stv, dec: this.star.dec, tilt: 0,
                      gammaStart: -15 * ha, gammaEnd: 0 };
        this.hourAngleArc.setParameters(gam);
        this.haArcH.setParameters(gam);
        this.hourAngleArc.visible = true;
        this.haArcH.visible       = true;
      } else {
        this.hourAngleArc.visible = false;
        this.haArcH.visible       = false;
      }
    } else {
      this.hourAngleArc.visible = false;
      this.haArcH.visible       = false;
    }
    this.syncHourAngleReadout();
  }

  updateAltitude() {
    const starP = {};
    this.S.parsePointInput({ ra: this.star.ra, dec: this.star.dec, r: 1 }, starP);
    const hp = this.S.pointToHorizon(starP, {});
    this.altitude = hp.alt;
    this.azimuth  = hp.az;

    if (this.showAltArc) {
      const az = this.azimuth;
      const a  = this.altitude;
      if (a < 0) {
        const gam = { az, alt: 0, tilt: 90, gammaStart: a, gammaEnd: 0 };
        this.altitudeArc.setParameters(gam);
        this.altArcH.setParameters(gam);
        this.altitudeArc.visible = true;
        this.altArcH.visible     = true;
      } else if (a > 0) {
        const gam = { az, alt: 0, tilt: 90, gammaStart: 0, gammaEnd: a };
        this.altitudeArc.setParameters(gam);
        this.altArcH.setParameters(gam);
        this.altitudeArc.visible = true;
        this.altArcH.visible     = true;
      } else {
        this.altitudeArc.visible = false;
        this.altArcH.visible     = false;
      }
    } else {
      this.altitudeArc.visible = false;
      this.altArcH.visible     = false;
    }
    this.syncAltitudeReadout();
  }

  // ----------------------------------------------------------------------
  // Rendering
  // ----------------------------------------------------------------------
  render() {
    const S = this.S, ctx = this.ctx;

    for (const c of this.circles) c.update();
    for (const l of this.lines)   l.update();

    const starP = {};
    S.parsePointInput({ ra: this.star.ra, dec: this.star.dec, r: 1 }, starP);
    this.star.p = starP;
    S.CtoSz(starP, this.star.sp);

    ctx.clearRect(0, 0, this.STAGE, this.STAGE);
    ctx.save();
    ctx.translate(this.CENTER, this.CENTER);

    // Screen depth only (AltAz): front stars always after front arcs, even when
    // below the horizon plane — otherwise dec/alt arcs paint over the star.
    const starFront = isScreenFront(this.star.sp);

    this.paintCircleBucket('back');
    this.paintLineLayer(   'bE');
    this.paintLineLayer(   'bI');
    this.drawValueLabels(  'back');
    if (!starFront) this.drawStar();

    drawGlass(this.ctx, this.S, this.S.CSC);
    this.drawHorizonPlane();

    drawCardinals(this.ctx, this.S, 'back' );
    drawObserver(this.ctx, this.S, this.imgFox, FOX_ART);
    drawCardinals(this.ctx, this.S, 'front');

    this.paintCircleBucket('front');
    this.paintLineLayer(   'aI');
    this.paintLineLayer(   'fE');
    if (starFront) this.drawStar();
    this.drawValueLabels(  'front');

    ctx.restore();

    this.positionStarHandle();
    this.updateCanvasDescription();
    this.updateURL();
  }

  paintCircleBucket(which) {
    drawCircleBucket(this.ctx, this.circles, which, { lineCap: 'round' });
  }

  paintLineLayer(which) {
    drawLineLayer(this.ctx, this.lines, which);
  }

  drawHorizonPlane() {
    const ctx = this.ctx, S = this.S, r = S.c.r;
    const yscale = Math.sin(S.phi);
    ctx.save();
    ctx.scale(1, yscale);
    const above = S.phi > 0;
    const g = ctx.createRadialGradient(0, 0, r * 0.05, 0, 0, r);
    if (above) {
      g.addColorStop(0,    this.S.CSC.HOR_ABV_1);
      g.addColorStop(0.75, this.S.CSC.HOR_ABV_2);
      g.addColorStop(1,    this.S.CSC.HOR_ABV_3);
    } else {
      g.addColorStop(0,    this.S.CSC.HOR_BLW_1);
      g.addColorStop(1,    this.S.CSC.HOR_BLW_2);
    }
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TWO_PI);
    ctx.fillStyle = g; ctx.fill();
    ctx.restore();
  }

  drawValueLabels(which) {
    const specs = [
      {
        pt:    { ra: this.star.ra - 0.9, dec: 5, r: 1.001 },
        text:  legToFixed(this.star.ra, RA_PREC) + 'h',
        color: RA_COLOR,
        sys:   1
      },
      {
        pt:    { ra: this.star.ra + 0.9, dec: this.star.dec / 2, r: 1.001 },
        text:  legToFixed(this.star.dec, DEC_PREC) + '°',
        color: DEC_COLOR,
        sys:   1
      }
    ];
    if (this.showHaArc) {
      specs.push({
        pt:    { ra: this.siderealTime - this.hourAngle / 2,
                 dec: this.star.dec + 5, r: 1 },
        text:  legToFixed(this.hourAngle, HA_PREC) + 'h',
        color: HA_COLOR,
        sys:   1
      });
    }
    if (this.showAltArc) {
      // East of meridian (HA < 0): label on east side of arc; west: west side.
      const altAzOff = (this.hourAngle < 0) ? -13 : 13;
      specs.push({
        pt:    { az: this.azimuth + altAzOff, alt: this.altitude / 2, r: 1.001 },
        text:  legToFixed(this.altitude, ALT_PREC) + '°',
        color: ALT_COLOR,
        sys:   0
      });
    }
    for (const s of specs) {
      const p = {}, sp = {};
      this.S.parsePointInput(s.pt, p);
      if (s.sys === 1) this.S.CtoSz(p, sp);
      else             this.S.WtoSz(p, sp);
      const behind = sp.z < 0;
      if ((which === 'back' && behind) || (which === 'front' && !behind)) {
        // Default label halo color is white by default
        if ( s.color !=  HA_COLOR)  {
          drawOrientedLabel(this.ctx, this.S, s.pt, s.text, s.color, {
            sys: s.sys, halo: this.S.CSC.LABEL_HALO, alpha: behind ? 0.5 : 1,
            upright: true
          });
        // Label halo color is black for yellow label
        } else  {
          drawOrientedLabel(this.ctx, this.S, s.pt, s.text, s.color, {
            sys: s.sys, halo: HALO_COLOR2,           alpha: behind ? 0.5 : 1,
            upright: true
          });
        }
      }
    }
  }

  drawStar() {
    drawStarSprite(this.ctx, this.S, this.star.p,
      this.imgStar, this.imgStarHover, this.starHovered, { sp: this.star.sp });
  }

  positionStarHandle() {
    this.starHandle.style.left =
      ((this.CENTER + this.star.sp.x) / this.STAGE * 100) + '%';
    this.starHandle.style.top =
      ((this.CENTER + this.star.sp.y) / this.STAGE * 100) + '%';
    if (document.activeElement !== this.starHandle) {
      this.starHandle.setAttribute('aria-label',
        'Star position. Right ascension ' + speak(this.star.ra, RA_PREC, 'hour') +
        ', declination ' + speak(this.star.dec, DEC_PREC, 'degree') + '.');
    }
  }

  updateCanvasDescription() {
    if (document.activeElement === this.canvas) return;
    this.canvas.setAttribute('aria-label',
      'Celestial sphere. ' +
      'Observer latitude '         + speak(this.latitude,     LAT_PREC, 'degree') +
      ', sidereal time '           + speak(this.siderealTime, ST_PREC,  'hour')   +
      '. Star at right ascension ' + speak(this.star.ra,      RA_PREC,  'hour')   +
      ', declination '             + speak(this.star.dec,     DEC_PREC, 'degree') +
      '. Hour angle '              + speak(this.hourAngle,    HA_PREC,  'hour')   + '. ' +
      this.hourAngleInterp() + ' ' + 
        'Altitude '                + speak(this.altitude,     ALT_PREC, 'degree') + '. ');
    //this.altitudeInterp());
  }

  // ----------------------------------------------------------------------
  // Spoken / interpretive helpers
  // ----------------------------------------------------------------------
  hourAngleInterp() {
  //if (!this.chkHaArc.checked) return;
    const ha = this.hourAngle;
    if (Math.abs(ha) < 1) {
      return 'The star is near to transiting the meridian.';
    }
    if (this.altitude < 0) {
      return 'The star is below the horizon.';
    }
    if (ha > 0) {
      return 'The star is west of the local meridian.';
      /*
      return 'The star is west of the meridian by ' +
             speak(ha, HA_PREC, 'hour') + ' of hour angle.';
      */
    }
    return 'The star is east of the local meridian.';
      /*
    return 'The star is east of the meridian by ' +
           speak(-ha, HA_PREC, 'hour') + ' of hour angle.';
      */
  }

  altitudeInterp() {
    if (!this.chkAltArc.checked) return '';
    const a = this.altitude;
    if (Math.abs(a) < 10) {
      return 'The star is near the horizon.';
    }
    if (a > 0) {
      return 'The star appears ' + speak(a, ALT_PREC, 'degree') +
             ' above the local horizon.';
    }
    return 'The star lies ' + speak(-a, ALT_PREC, 'degree') +
           ' below the local horizon.';
  }

  starSpoken() {
    return 'Star at right ascension ' + speak(this.star.ra,  RA_PREC,  'hour') +
                     ', declination ' + speak(this.star.dec, DEC_PREC, 'degree') + '.';
  }

  viewDescription() {
    return 'Celestial sphere rotated by ' +
      speak(this.S.getViewerAzimuth(), 0, 'degree' ) +
      ' and tilted by ' +
      speak(this.S.getPhi(),           0, 'degree' ) + '.';
    /*
    return 'View rotated. Viewing azimuth ' +
           speak(this.S.getViewerAzimuth(), 0, 'degree') +
           ', viewing altitude ' + speak(this.S.getPhi(), 0, 'degree') + '.';
    */
  }

  syncHourAngleReadout() {
    const r  = document.getElementById('haReadout');
    if (r)  r.textContent  = 'hour angle: ' + legToFixed(this.hourAngle, HA_PREC) + ' h';
    const sr = document.getElementById('haEqnSr');
    if (sr) sr.textContent = 'Hour angle '  + speak(this.hourAngle, HA_PREC, 'hour') + '.';
  }

  syncAltitudeReadout() {
    const r  = document.getElementById('altReadout');
    if (r)  r.textContent  = 'altitude: ' + legToFixed(this.altitude, ALT_PREC) + '°';
    const sr = document.getElementById('altEqnSr');
    if (sr) sr.textContent = 'Altitude '  + speak(this.altitude, ALT_PREC, 'degree') + '.';
  }

  // ----------------------------------------------------------------------
  // URL state
  // ----------------------------------------------------------------------
  applyURL() {
    document.getElementById('canvas-more-keys').style.display = 'none';

    const urlParams = Object.fromEntries(new URLSearchParams(window.location.search));
    if (Object.keys(urlParams).length === 0) return;

    let URL_THT, URL_PHI, URL_LAT, URL_ST, URL_RA, URL_DEC, URL_LBL;

    if ((urlParams.theta !== undefined) && (!Number.isNaN(Number(urlParams.theta)))) {
      URL_THT = Math.round(pMod(Number(urlParams.theta), 360));
    } else { URL_THT = INIT_THETA; }

    if ((urlParams.phi !== undefined) && (!Number.isNaN(Number(urlParams.phi)))) {
      URL_PHI = Math.round(clamp(Number(urlParams.phi), 7, 90));
    } else { URL_PHI = INIT_PHI; }

    if ((urlParams.lat !== undefined) && (!Number.isNaN(Number(urlParams.lat)))) {
      URL_LAT = Math.round(clamp(Number(urlParams.lat), -90, 90));
    } else { URL_LAT = INIT_LAT; }

    if ((urlParams.st !== undefined) && (!Number.isNaN(Number(urlParams.st)))) {
      URL_ST = Math.round(pMod(Number(urlParams.st), 24) * 10) / 10;
    } else { URL_ST = INIT_ST; }

    if ((urlParams.ra !== undefined) && (!Number.isNaN(Number(urlParams.ra)))) {
      URL_RA = Math.round(pMod(Number(urlParams.ra), 24) * 10) / 10;
    } else { URL_RA = INIT_RA; }

    if ((urlParams.dec !== undefined) && (!Number.isNaN(Number(urlParams.dec)))) {
      URL_DEC = Math.round(clamp(Number(urlParams.dec), -90, 90));
    } else { URL_DEC = INIT_DEC; }

    this.S.setThetaAndPhi( URL_THT, URL_PHI);
    this.onLatitudeChanged(URL_LAT, true);
    this.latDual.setValue( URL_LAT);
    this.onSiderealTimeChanged(URL_ST, true);
    this.stDual.setValue  (URL_ST);
    this.setStarLocation({ ra: URL_RA, dec: URL_DEC }, false);

    if (urlParams.labels !== undefined) {
      try { URL_LBL = JSON.parse(urlParams.labels); }
      catch (e) { URL_LBL = null; }
      if (Array.isArray(URL_LBL) && URL_LBL.length === 2) {
        if      (URL_LBL[0] == 1) { this.chkHaArc.checked  = true;  }
        else if (URL_LBL[0] == 0) { this.chkHaArc.checked  = false; }
        if      (URL_LBL[1] == 1) { this.chkAltArc.checked = true;  }
        else if (URL_LBL[1] == 0) { this.chkAltArc.checked = false; }
        this.showHaArc  = this.chkHaArc.checked;
        this.showAltArc = this.chkAltArc.checked;
        this.updateHourAngle();
        this.updateAltitude();
      }
    }

    let URL_CLN = false;
    if (urlParams.clean !== undefined) {
      try { URL_CLN = (JSON.parse(urlParams.clean) == true); }
      catch (e) { URL_CLN = false; }
    }
    if (URL_CLN) {
      urlClean = true;
      document.getElementById('canvas-more-keys').style.display = 'block';
      document.getElementById('observer-panel').style.display   = 'none';
      document.getElementById('star-panel').style.display       = 'none';
      document.querySelectorAll('.app-layout').forEach((el) => {
        el.style.display        = 'flex';
        el.style.justifyContent = 'center';
      });
      document.getElementById('sky-help').innerHTML =
        'Drag, or use the arrow keys, to rotate the view. ' +
        'Toggle the hour-angle and altitude arcs with 1 and 2, ' +
        'change latitude with minus and plus, and reset with R.';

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

  updateURL() {
    const theta = Math.round(R2D * this.S.theta);
    const phi   = Math.round(R2D * this.S.phi);
    const lat   = Math.round(this.latDual.getValue());
    const st    = Number(legToFixed(this.stDual.getValue(),  ST_PREC));
    const ra    = Number(legToFixed(this.raDual.getValue(),  RA_PREC));
    const dec   = Math.round(this.decDual.getValue());
    const lb1   = +this.chkHaArc.checked;
    const lb2   = +this.chkAltArc.checked;

    let s0 = 'Sidereal-Time-and-Hour-Angle-Demo/index.html';
    s0 += '?theta=' + theta + '&phi=' + phi;
    s0 += '&lat='   + lat;
    s0 += '&st='    + st;
    s0 += '&ra='    + ra;
    s0 += '&dec='   + dec;
    s0 += '&labels=\[' + lb1 + ',' + lb2 + '\]';

    window.stateURL = s0;
  }

  stepLatitude(delta) {
    const v = clamp(Math.round(this.latitude + delta), -90, 90);
    this.latDual.setValue(v);
    this.onLatitudeChanged(v, true);
    this.render();
    announceLive(this.srStatus,
      'Latitude ' + speak(v, LAT_PREC, 'degree') + '. ' + this.altitudeInterp());
  }

  toggleHaArc() {
    this.showHaArc = !this.showHaArc;
    this.chkHaArc.checked = this.showHaArc;
    this.updateHourAngle();
    this.render();
    announceLive(this.srStatus,
      this.showHaArc
        ? 'Hour angle arc shown. ' + this.hourAngleInterp()
        : 'Hour angle arc hidden.');
  }

  toggleAltArc() {
    this.showAltArc = !this.showAltArc;
    this.chkAltArc.checked = this.showAltArc;
    this.updateAltitude();
    this.render();
    announceLive(this.srStatus,
      this.showAltArc
        ? 'Altitude arc shown. ' + this.altitudeInterp()
        : 'Altitude arc hidden.');
  }

  // ----------------------------------------------------------------------
  // Pointer + keyboard
  // ----------------------------------------------------------------------
  pointerToStage(ev) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = (ev.clientX - rect.left) / rect.width  * this.STAGE - this.CENTER;
    const sy = (ev.clientY - rect.top)  / rect.height * this.STAGE - this.CENTER;
    return { x: sx, y: sy };
  }

  bindEvents() {
    document.addEventListener('sim-reset', () => this.reset());

    document.getElementById('canvas-more-keys').addEventListener('click',
      () => descMoreKeys(urlClean));
    document.getElementById('closeKeyNavBtn').addEventListener('click',
      () => hideMoreKeys());

    this.chkHaArc.addEventListener('change', () => {
      this.showHaArc = this.chkHaArc.checked;
      this.updateHourAngle();
      this.render();
      this.updateCanvasDescription();
    });
    this.chkAltArc.addEventListener('change', () => {
      this.showAltArc = this.chkAltArc.checked;
      this.updateAltitude();
      this.render();
      this.updateCanvasDescription();
    });

    this.dragMode = null;
    this.canvas.addEventListener('pointermove', (ev) => this.onPointerHover(ev));
    this.canvas.addEventListener('pointerdown', (ev) => this.onPointerDown(ev));
    window.addEventListener(     'pointermove', (ev) => this.onPointerDrag(ev));
    window.addEventListener(     'pointerup',   ()   => this.onPointerUp());

    this.canvas.addEventListener(    'keydown', (ev) => this.onCanvasKey(ev));
    this.starHandle.addEventListener('keydown', (ev) => this.onStarKey(ev));
    this.canvas.addEventListener(    'blur',    ()   => this.updateCanvasDescription());
    this.starHandle.addEventListener('blur',    ()   => this.positionStarHandle());

    window.addEventListener(         'resize',  ()   => this.render());
  }

  nearStar(stage) {
    const dx = stage.x - this.star.sp.x, dy = stage.y - this.star.sp.y;
    return (dx * dx + dy * dy) <= 14 * 14;
  }

  onPointerHover(ev) {
    if (this.dragMode) return;
    const stage = this.pointerToStage(ev);
    const over  = this.nearStar(stage) && this.star.sp.z > 0;
    if (over !== this.starHovered) { this.starHovered = over; this.render(); }
  }

  onPointerDown(ev) {
    const stage = this.pointerToStage(ev);
    if (this.canvas.setPointerCapture) this.canvas.setPointerCapture(ev.pointerId);
    if (this.nearStar(stage) && this.star.sp.z > 0) {
      this.dragMode = 'star';
      this.starHandle.focus();
    } else {
      this.dragMode   = 'sphere';
      this.dragXMouse = stage.x; this.dragYMouse = stage.y;
      this.dragTheta  = this.S.theta; this.dragPhi = this.S.phi;
      this.canvas.focus();
    }
    this.canvas.classList.add('dragging');
    ev.preventDefault();
  }

  onPointerDrag(ev) {
    if (!this.dragMode) return;
    const stage = this.pointerToStage(ev);
    if (this.dragMode === 'star') {
      const rd  = this.S.screenToRaDec(stage.x, stage.y);
      if (rd) {
        this.setStarLocation({ ra: rd.ra, dec: rd.dec }, false);
        this.render();
      }
    } else {
      const r = this.S.c.r;
      this.S.setThetaAndPhi(
        R2D * (this.dragTheta - (stage.x - this.dragXMouse) / r),
        R2D * (this.dragPhi   + (stage.y - this.dragYMouse) / r));
      this.render();
    }
  }

  onPointerUp() {
    if (!this.dragMode) return;
    const wasStar = this.dragMode === 'star';
    this.dragMode = null;
    this.canvas.classList.remove('dragging');
    if (wasStar) {
      announceLive(this.srStatus,
        this.starSpoken() + ' ' + this.hourAngleInterp() + ' ' + this.altitudeInterp());
    } else {
      announceLive(this.srStatus, this.viewDescription());
    }
  }

  handleCleanKeys(ev) {
    if (!urlClean) return false;
    console.log( "chk 1", ev.key );
    switch (ev.key) {
      case 'r': case 'R':
        ev.preventDefault(); this.reset(); return true;
      case '1': case '!':
        ev.preventDefault(); this.toggleHaArc(); return true;
      case '2': case '@':
        ev.preventDefault(); this.toggleAltArc(); return true;
      case '-': case '_':
        ev.preventDefault(); this.stepLatitude(-keyAccel(ev, 1)); return true;
      case '+': case '=':
        ev.preventDefault(); this.stepLatitude( keyAccel(ev, 1)); return true;
      case '<': case ',':
        ev.preventDefault();
        this.onSiderealTimeChanged(this.siderealTime - keyAccel(ev, 0.2), true);
        this.render(); return true;
      case '>': case '.':
        ev.preventDefault();
        this.onSiderealTimeChanged(this.siderealTime + keyAccel(ev, 0.2), true);
        this.render(); return true;
      default:
        return false;
    }
  }

  // Sphere: Left/A → theta+, Right/D → theta−, Up/W → phi−, Down/S → phi+
  onCanvasKey(ev) {
    if (this.handleCleanKeys(ev)) return;

    const step = keyAccel(ev, 5);
    let dTheta = 0, dPhi = 0;
    switch (ev.key) {
      case 'ArrowLeft':  case 'a': case 'A': dTheta =  step; break;
      case 'ArrowRight': case 'd': case 'D': dTheta = -step; break;
      case 'ArrowUp':    case 'w': case 'W': dPhi   = -step; break;
      case 'ArrowDown':  case 's': case 'S': dPhi   =  step; break;
      case 'PageUp':                         dPhi   =   -15; break;
      case 'PageDown':                       dPhi   =    15; break;
      default: return;
    }
    ev.preventDefault();
    this.S.setThetaAndPhi(this.S.getTheta() + dTheta, this.S.getPhi() + dPhi);
    this.render();
    announceSettled(this.srStatus, this.viewDescription());
  }

  onStarKey(ev) {
    if (this.handleCleanKeys(ev)) return;

    const raStep  = keyAccel(ev, RA_STEP);
    const decStep = keyAccel(ev, DEC_STEP);
    let dRa = 0, dDec = 0;
    switch (ev.key) {
      case 'ArrowLeft':  case 'a': case 'A': dRa  = -raStep;  break;
      case 'ArrowRight': case 'd': case 'D': dRa  =  raStep;  break;
      case 'ArrowUp':    case 'w': case 'W': dDec =  decStep; break;
      case 'ArrowDown':  case 's': case 'S': dDec = -decStep; break;
      case 'PageUp':                         dDec =       15; break;
      case 'PageDown':                       dDec =      -15; break;
      default: return;
    }
    ev.preventDefault();
    let ra  = pMod( this.star.ra  + dRa,   24);
    let dec = clamp(this.star.dec + dDec, -90, 90);
    this.setStarLocation({ ra, dec }, false);
    this.render();
    announceSettled(this.srStatus,
      this.starSpoken() + ' ' + this.hourAngleInterp() + ' ' + this.altitudeInterp());
  }
}

new App();
