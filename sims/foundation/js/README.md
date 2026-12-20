# KL-UNL Pipeline Foundations

## Foundation Files
Foundation files are designed to be referenced by an HTML file within the
workspace for a simulation. They provide a uniform masthead, style, and set of
common functions, and set up MathJax for displayed equations.
    * Masthead:                         kl-unl-masthead.js
    * Masthead:                         kl-unl-masthead.json
    * Equations:                        kl-unl-mathjax.js
    * Utilities:                        kl-unl-utils.js
      (screen reader timing: SR_FLUSH_MS, SR_SETTLE_MS, announceLive,
       announceSettled; flash safety: createFlashLimiter;
       URL saving: descMoreKeys, hideMoreKeys, buildURL)
                                        kl-unl-dual-control.js
    * Celestial Sphere:                 kl-unl-celestial-sphere.js
      (includes drawCircleArcBack, projectPointScreen / isScreenFront,
       drawSphereRim, drawStarSprite, drawCircleHatch for optional plane hatching;
       ShadedBand: declination / altitude band from "11 CS Shaded Bands.as",
       buildPaths() gives front / back fill masks and border paths, sim fills;
       drawCardinals: N/E/S/W inlaid on the horizon plane, 'back' / 'front'
       around the observer figure;
       drawObserver: standing figure image at the center, facing south;
       FOX_ART: size and anchor for ../images/fox02.png)
    * Globe:                            kl-unl-globe.js
      (GlobeComponent and drawGlobeDisk for a small globe inside a sphere;
       drawShorePolygons strokes coastlines / rivers on a large globe drawn by
       its own sphere, with optional limit on the polygon count;
       fillShorePolygons re-exported from kl-unl-celestial-sphere.js)
    * Earth coastlines (coarse):        kl-unl-earth-shores.js     (EARTH_SHORES_LO, AS GlobeComponent)
    * Earth coastlines (high res):      kl-unl-earth-shores-hi.js  (EARTH_SHORES_HI, EARTH_INLAND_WATER)
    * International Date Line:          kl-unl-earth-idl.js        (IDL)
    * Constellations:                   kl-unl-zodiacal-constellations.js
                                        kl-unl-constellations.json
    * Shading:                          kl-unl-sphere-shading.js
    * Style (utilities):         ../css/kl-unl-utils.css
    * Style (cursors):           ../css/kl-unl-cursors.css
    * Style (DualControl class): ../css/kl-unl-dual-control.css
    * Icon:           ../images/klunl_favicon_32.png
    * Icon:           ../images/klunl_favicon_180.png
    * Icon:           ../images/klunl_ping.png
    * Observer:       ../images/stickfigure.png (15 x 35; drawObserver default)
    * Observer:       ../images/fox02.png       (69 x 100; with FOX_ART)
