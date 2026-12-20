/* ===========================================================================
   KL-UNL shared utilities
   =========================================================================== */

/* ===========================================================================
   Format functions
   =========================================================================== */

export function legToFixed(x, fractionDigits=0) {
  // Legacy version of modern toFixed (checks value, number of digits)
  const loLim =  0;
  const hiLim = 20;
  const f     = Math.trunc(fractionDigits);
  const nmb   = Number(x);
  
  if ( f < loLim || hiLim < f || !Number.isFinite(nmb) ) { return 'Input Error';  }
  else                                                   { return nmb.toFixed(f); }
};

export function stepToPrec( step )  {
  // Determine number of decimal values to display in number box for a given 
  // step size.
  // 
  // For example, 100 -> 0, 1 -> 0, 0.1 -> 1, 0.01 -> 2; 246 -> 0, 230 -> 0; 
  // 0.25 -> 2, 0.455 -> 3, 0.5 -> 1, 0.502 -> 3.

  let   prec;
  const nStep = Number(step) > 0 ? Number(step) : 1;

  if ( Math.log10(nStep) % 1 == 0 )  { prec = Math.max( -Math.log10( nStep ), 0);  } 
  else if       ( nStep  % 1 == 0 )  { prec = 0; }
  else                               { prec = step.length - step.indexOf('.') - 1; }

  return prec;
};

export function speak( value, prec=0, unit='' )  {
  // Create screen reader text for value and unit for variable, 
  // such as "7.0 mass units" or "1 meter" or "minus 4.56"

  // List here any plurals not of the form unit + 's'
  const IRREGULAR_PLURALS = {
    mass: 'masses',
  };

  let name = legToFixed(value, prec);
  // Force voice to say each digit after decimal point ("4" "5" rather than "45")
  // Turn 23.45 from twenty-three point forty-five into twenty-three point four five
  if ( name.includes(".") )  {
    let i = name.indexOf(".");
    for ( let j = name.length - 1; j >= i+1; j-- )  {
      name = name.substring(0, j) + ' ' + name.substring(j);
     }
    name = name.substring(0, i ) + ' point ' + name.substring(i+1).trimStart();
  }
  // Spell out "minus" for minus sign
  if ( value < 0 )  { name = 'minus ' + name.slice(1).trimStart(); }
  // Don't pluralize unit for integer values of unity
  if (unit != '')  {
    const r0    = Math.round( Math.abs( parseFloat(value ) ) );
    const uname = formatUnit(unit, r0, prec);
    /*
    const uname = ( (r0 == 1) && (prec == 0) )
          ? unit : ( ( unit != 'mass' ) ? unit + 's' : unit + 'es');
    */
    name += ' ' + uname;
  }
  return name;

  function formatUnit(unit, r0, prec) {
    const isSingular = r0 === 1 && prec === 0;
    if (isSingular) return unit;

    return IRREGULAR_PLURALS[unit] ?? `${unit}s`;
  };
};

export function speakDOY( nmb )  {
  // Create screen reader text for ordinal value from cardinal number (0-400)
  // to convey n-th day of year, such as 0th, 1st, 11th, 12th, 25th, 62nd,
  // 100th, 114th, 365th, and 400th.
  //
  // Could be arbitrarily extended to larger ranges if there is a need.

  if (!Number.isInteger(nmb) || nmb < 0 || nmb > 400) {
    throw new RangeError("Regrets, input must be an integer between 0 and 400.");
  }

  // Integers ending in 11, 12, or 13 always end in "th" (e.g., 111th, 312th)
  const last2D = nmb % 100;
  if (11 <= last2D && last2D <= 13) { return `${nmb}th`; }
  else  { 
    switch (nmb % 10) {
      case 1:  return `${nmb}st`;  // 1st, 101st, 121st, ...
      case 2:  return `${nmb}nd`;  // 2nd,  92nd, 352nd, ...
      case 3:  return `${nmb}rd`;  // 3rd,  23rd, 383rd, ...
      default: return `${nmb}th`;  // 0th,   4th, 257th, ...
    }
  }
};

/*
export function speakDOY( nmb )  {
  // Writing out numbers as words taxes Braille displays with limited width 
  // (20-40 chars), so we depreciate this in favor of brevity.
  // 
  // Create screen reader text for ordinal value from cardinal number (0-400)
  // to convey n-th day of year, such as zeroth, first, eleventh, twelfth,
  // twenty-fifth, sixty-second, one hundredth, one hundred and fourteenth,
  // three hundred and sixty-fifth, and four hundredth.
  //
  // Could be arbitrarily extended to larger ranges if there is a need.

  if (!Number.isInteger(nmb) || nmb < 0 || nmb > 400) {
    throw new RangeError("Input must be an integer between 0 and 400.");
  }

  // Define spoken forms for cardinal and ordinal values

  // Cardinal values for 0 - 19 by ones
  const cardinals = [
    "zero", "one", "two", "three", "four", "five", "six", "seven", "eight",
    "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen",
    "sixteen", "seventeen", "eighteen", "nineteen"
  ];

  // Cardinal values for 20 - 90 by tens
  const tensCardinals = [
    "", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty",
    "ninety"
  ];

  // Ordinal values for 0 - 19 by ones
  const ordinals = [
    "zeroth", "first", "second", "third", "fourth", "fifth", "sixth",
    "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth", "thirteenth",
    "fourteenth", "fifteenth", "sixteenth", "seventeenth", "eighteenth",
    "nineteenth"
  ];

  // Ordinal values for 20 - 90 by tens
  const tensOrdinals = [
    "", "", "twentieth", "thirtieth", "fortieth", "fiftieth", "sixtieth",
    "seventieth", "eightieth", "ninetieth"
  ];

  let rem;
  
  function convertUnder100(n) {
    if (n < 20)  { return ordinals[n]; }
    else  { 
      const ten = Math.floor(n / 10);
            rem = n % 10;
      if ( rem === 0 )  { return    tensOrdinals[ten]; }
      else              { return `${tensCardinals[ten]}-${ordinals[rem]}`; }
    }
  }

  if (nmb < 100)   { return convertUnder100(nmb); }
  else  { 
    const hnd = Math.floor(nmb / 100);
          rem = nmb % 100;
    if (rem === 0) { return `${cardinals[hnd]} hundredth`; }
    else           { return `${cardinals[hnd]} hundred and ${convertUnder100(rem)}`; }
  }
  
};
*/


/* ===========================================================================
   Math functions
   =========================================================================== */

export function pMod(n, m) {
  // Positive modulo
  return ((n % m) + m) % m;
};

export function clamp(x, xmin, xmax) {
  // Apply limits to value
  return Math.min(Math.max(x, xmin), xmax);
};

export function snapFixed(x, digits, xmin=0, xmax=0) {
  // Quantize values with step size via precision
  if ( xmin != xmax )  { x = clamp(x, xmin, xmax); }
  const step = Math.pow(10, -digits);
  return step * Math.round(x / step);
};

export function findMinMaxMid( vals, valLimit )  {
  // Find minimum and maximum values of an array, where optional valLimit is 
  // the maximum possible value and values can wrap (such as angles between 0 
  // and 360 degrees, or times between 0 and 24 hours). Return the average of
  // the minimum and maximum values and their difference as well.
  const n  = vals.length;
  const v1 = [...vals];
  const v2 = [];
  let valMin, valMax, valAvg, valWid, mode;
  
  let i, j, del = -1e9;

  if ( n === 0 )  { return [ 0, 0, 0, 0, 0 ]; }

  v1.sort( (a,b) => a - b );
  if ( arguments.length == 1 )  {

    valMin = v1[0];
    valMax = v1[n-1];
    valAvg = ( valMin + valMax ) / 2;
    valWid =   valMax - valMin;
    mode   = 1;
    
  } else  {
    
    for (i = 0; i < n-1; i++ )  { 
      v2.push( v1[i+1] - v1[i] );
    }
    v2.push( v1[0] + valLimit - v1[n-1] );

    for (i = 0; i < n; i++ )  {
      if ( del < v2[i] )  {
        del = v2[i];
        j   = i;
      }
    }
    
    if ( j == n-1 )  {
      
      valMin = v1[0];
      valMax = v1[j];
      valAvg = ( valMin + valMax ) / 2;
      valWid =   valMax - valMin;
      mode   = 1;  // no wrap
      
    } else  {
      
      valMin = v1[j+1];
      valMax = v1[j];
      valAvg = pMod( ( valMin + valLimit + valMax ) / 2, valLimit );
      valWid =         valMax + valLimit - valMin;
      mode   = 2;  //    wrap
      
    }

    
  }

  return [ valMin, valMax, valAvg, valWid, mode ];
  
}


/* ===========================================================================
   Keyboard functions
   =========================================================================== */

export const noEinNumber = (event) => {
  // Prevent e or E being entered into number boxes
  if (event.key === 'e' || event.key === 'E') { event.preventDefault() };
};

export function keyAccel(ev, base) {
  // Multiply effect of arrow (or other) key by a factor of ten
  // if shift key or caps lock are depressed
  return (ev.shiftKey || ev.getModifierState("CapsLock")) ? base * 10 : base;
}

export function amplifyArrowKey(event, element, fctr)  {
  // Amplify slider (or similar) arrow-key steps by fctr when Shift is held.
  // Caps Lock also amplifies for users who leave it on while arrowing.
  if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) { return; }
  if ( (event.shiftKey) || (event.getModifierState('CapsLock')) )  {
    const step = parseFloat(element.step) || 0.1;
    const min  = parseFloat(element.min);
    const max  = parseFloat(element.max);
    const delt = fctr * step;
    let   val  = parseFloat(element.value);

    if      ( (event.key === 'ArrowUp'  ) || (event.key === 'ArrowRight') )  { val += delt; }
    else if ( (event.key === 'ArrowDown') || (event.key === 'ArrowLeft' ) )  { val -= delt; }

    element.value = Math.min( Math.max( val, min + step ), max - step );
  }
};


/* ===========================================================================
   Style functions
   =========================================================================== */

export function updateSliderProgress(slider) {
  // Fill in slider bar to left of thumb
  const min  = Number(slider.min)   ||   0;
  const max  = Number(slider.max)   || 100;
  const val  = Number(slider.value) ||   0;
  const span = max - min;
  const pct  = span === 0 ? 0 : ((val - min) / span) * 100;
  slider.style.setProperty('--slider-progress', `${pct}%`);
};

/** Enable/disable show-all and hide-all label buttons from checkbox state. */
export function updateShowHideLabelButtons(showBtn, hideBtn, checkboxes) {
  const on = checkboxes.filter(c => c.checked).length;
  if (showBtn) showBtn.disabled = on === checkboxes.length;
  if (hideBtn) hideBtn.disabled = on === 0;
}

export function decToHex(n) {
  // Convert decimal color to hex ( 10893123 --> #a63743 )
  return '#' + ('000000' + (n >>> 0).toString(16)).slice(-6);
};

export function hexToRGBA(hexVal='#ffffff', alpha=1.0)  {
  // Convert hex color and optional transparency value to RGBA format
  // ( #a1b3fe --> rgba(161, 179, 254, 1) )
  // 
  // Defaults to white and full transparency if neither hex nor dec
  let clr, nmb;

  // Examine hex color
  clr = hexVal.toString().replace( '#', '' );
  if ( clr.length === 3 )  clr = clr.split('').map(char => char + char).join('');  // abd --> aabbdd

  // Examine transparency
  if ( !Number.isFinite( alpha ) )  { alpha  =   1; }
  if ( 1 < alpha && alpha <= 100 )  { alpha /= 100; }
  alpha = Math.min( Math.max( alpha, 0 ), 1 );
  
  // Treat 6-char values as hex
  if ( clr.length === 6 )  {
    nmb = parseInt( clr, 16 );
  // Otherwise attempt to treat as decimal value
  } else if ( ( Number.isFinite( parseInt(clr) ) ) &&
              ( 0 <= parseInt(clr) ) && ( parseInt(clr) <= 16777215 ) )  {
    nmb = parseInt( clr );
  // Otherwise treat as white
  } else  {
    nmb = 'ffffff';
  }
  
  return `rgba(${nmb >> 16}, ${(nmb >> 8) & 255}, ${nmb & 255}, ${alpha})`;
};


/* ===========================================================================
   Scheduling and live regions
   =========================================================================== */

export function soon(callback, timeoutMs=60) {
  // Run once on the sooner of the next animation frame or a short timer.
  // requestAnimationFrame alone may never fire in a background / uncomposited tab.
  let done = false;
  const run = function () {
    if (done) { return; }
    done = true;
    callback();
  };
  window.requestAnimationFrame(run);
  window.setTimeout(run, timeoutMs);
};

// Screen reader timing: gap between emptying and refilling a live region, and
// quiet period after the last continuous input (held key, rapid taps).
export const SR_FLUSH_MS  = 100;
export const SR_SETTLE_MS = 600;

export function announceLive(liveEl, message, delayMs=SR_FLUSH_MS) {
  // Flush a polite live region so identical consecutive strings still announce.
  if (!liveEl) { return; }
  liveEl.textContent = '';
  window.setTimeout(function () {
    liveEl.textContent = message;
  }, delayMs);
};

const settleTimers = new WeakMap();

export function announceSettled(liveEl, message, settleMs=SR_SETTLE_MS) {
  // Announce once continuous input stops: each call restarts this live
  // region's timer, so a held key or rapid taps produce one announcement.
  if (!liveEl) { return; }
  window.clearTimeout(settleTimers.get(liveEl));
  settleTimers.set(liveEl, window.setTimeout(function () {
    settleTimers.delete(liveEl);
    announceLive(liveEl, message);
  }, settleMs));
};

export function createFlashLimiter({ maxPerSecond=3, intermediate='twilight' } = {}) {
  // Keep large-area luminance toggles (e.g. day/night sky) at or below
  // maxPerSecond (WCAG 2.3.1), regardless of prefers-reduced-motion.
  // States are compared with ===, so use primitives such as 'day' / 'night'.
  // request(state) returns the state to draw; once the limit is reached it
  // returns the intermediate state until settle() is called at the end of
  // the input (pointerup, keyup, pause), which returns the true state.
  const windowMs = 1000;
  const changes  = [];
  let shown      = undefined;
  let pending    = undefined;
  let held       = false;
  let lastCall   = 0;

  function prune(now) {
    while (changes.length && now - changes[0] > windowMs) { changes.shift(); }
  }

  function release(now) {
    held  = false;
    if (pending !== shown) { changes.push(now); }
    shown = pending;
    return shown;
  }

  return {
    request(state) {
      const now = performance.now();
      prune(now);
      // Input idle for a full window counts as settled
      if (held && now - lastCall > windowMs)      { pending = state; lastCall = now; return release(now); }
      lastCall = now;
      if (held)                                   { pending = state; return intermediate; }
      if (shown === undefined || state === shown) { shown   = state; return state; }
      if (changes.length < maxPerSecond)          { changes.push(now); shown = state; return state; }
      held    = true;
      pending = state;
      return intermediate;
    },
    settle() {
      return held ? release(performance.now()) : shown;
    },
    isHeld() { return held; }
  };
};

export function listLabels( onLabels='', head='Visible labels: ', tail='. ' )  {
  // List state of labels
  // For 1:  x
  // For 2:  x and y
  // For 2+: x, y, and z

  // Parse list of labels
  let labelText = onLabels.length ? onLabels.join('XXX ') : 'none';

  // Single element list is fine as-is
  const i = labelText.lastIndexOf('XXX ');
  if ( onLabels.length > 1 )  {
    // Three or more element list takes Oxford comma and conjunction
    if ( onLabels.length > 2 )  { 
      labelText = labelText.substring( 0, i + 4 ) + 'and ' +
        labelText.substring( i + 4 );
    // Two element list takes conjunction
    } else  {
      labelText = labelText.substring( 0, i ) + ' and ' +
        labelText.substring( i + 4 );
    }
    labelText = labelText.replaceAll( 'XXX', ',' );
  }
  if ( ( onLabels.length === 1 ) && ( head === 'Visible labels: ' ) )  head = 'Visible label: ';
  
  return head + labelText + tail;
}

/** Accessibility adaptation for MacOS + Voiceover users keyboard control */
/**
export const VO_FIX_LGND =
  'MacOS Voiceover users wishing to use arrow keys must first type '                   + 
  'control + option + space to transfer DOM focus to the canvas element, then '        + 
  'press the left and right arrow keys together to toggle single-key navigation off, ' + 
  'and then type control + option + shift + tab to set a pass-through lock. '          + 
  'Alternatively, they may use the A and D keys to rotate the view left and right, '   + 
  'and the W and S keys to rotate the viewing angle up and down.';
*/
export const VO_FIX_LGND =
  'Users may also use the A and D keys for left and right, and the W and S keys for up and down.';


/* ===========================================================================
   Drawing functions
   =========================================================================== */

export function drawArrowhead(ctx, tip, delta, fcolor='', scolor='')  {
  // Draw horizontal arrowhead as filled triangle between tip(x1,y1), 
  // tip + delta(x2,y2), and tip + delta(x2,-y2). Default to current color.
  if (fcolor != '')  { ctx.fillStyle   = fcolor; }
  if (scolor != '')  { ctx.strokeStyle = scolor; }
  ctx.beginPath();
  ctx.moveTo(tip[0],tip[1]);
  ctx.lineTo(tip[0] + delta[0], tip[1] + delta[1]);
  ctx.lineTo(tip[0] + delta[0], tip[1] - delta[1]);
  ctx.lineTo(tip[0],tip[1]);
  ctx.fill();
  ctx.stroke();
};


/* ===========================================================================
   URL saving functions
   =========================================================================== */

export function descMoreKeys( urlClean )  {
    // When control panels are hidden, remind user of additional keyboard
    // navigation options

    if (urlClean)  {
      if (document.getElementById('url-clean-panel').style.display == 'none' )  { 
        document.getElementById('url-clean-panel').style.display   = 'block';
        document.getElementById('url-clean-panel').focus();
      } else  {
        document.getElementById('url-clean-panel').style.display   = 'none';
        document.getElementById('canvas-more-keys').focus();
      }
    }
  }

export function hideMoreKeys()  {
    // Hide reminder about additional keyboard navigation
    
    document.getElementById('url-clean-panel').style.display = 'none';
    document.getElementById('canvas-more-keys').focus();
}

export function buildURL( flag )  {
  // Construct URL for user to use in future, to initialize simulation in
  // current state. 

  // Note that function cannot run asynchronously or build URL using hidden
  // elements due to security concerns, and under MacOS+Safari temporary
  // textArea must be readonly (to prevent a mobile keyboard pop-up).

  // For example, 
  // http://astronomy.nmsu.edu/geas/klunl/sims/Azimuth-Altitude-Demonstrator/index.html?
  // theta=190&phi=28&azi=140&alt=45&labels=[0,0,0,0]&clean=1

  let i;
  let s0;

  i = (window.location.href).indexOf('/sims/');
  if ( i > -1 )  { s0 = (window.location.href).substring( 0, i+6 );   }
  else           { s0 = 'http://astronomy.nmsu.edu/geas/klunl/sims/'; }

  if (window.stateURL !== undefined)  { s0 += window.stateURL;      }
  else                                { s0  = window.location.href; }
  
  // User may show compete simulation, or only figure
  if ( flag === 1 )  { s0 += '&clean=1'; }

  // Create a temporary off-screen textarea for reliable selection of text
  const tempInput          = document.createElement('textarea');
  tempInput.value          = s0;
  tempInput.setAttribute('aria-hidden', 'true');
  tempInput.setAttribute('readonly', '');
  tempInput.style.position = 'fixed';
  tempInput.style.left     = '-9999px';
  tempInput.style.top      = '0';

  // Append textarea to modal dialog if it is open, otherwise fallback to body
  let container  = document.body;
  const masthead = document.querySelector('kl-unl-masthead');
  
  if (masthead && masthead.shadowRoot) {
    const dialog = masthead.shadowRoot.getElementById('settingsDialog-mh');
    if (dialog && dialog.hasAttribute('open')) {
      container = dialog;
    }
  }
  container.appendChild(tempInput);

  // Explicit focus is required by MacOS+Safari before select()
  tempInput.focus();
  tempInput.select();
  tempInput.setSelectionRange(0, 99999);
  
  // Select and copy synchronously within the active user gesture
  i = document.execCommand('copy');

  // Indicate successful placement of link on clipboard by disabling button
  if ( i )  {
    if      ( flag === 2 )  {
      masthead.shadowRoot.getElementById('urlConfirmAll').disabled = true;
      masthead.shadowRoot.getElementById('urlConfirmFig').disabled = false;
      masthead.shadowRoot.getElementById('dialogBody3-mh').style.display = 'block';
      masthead.shadowRoot.getElementById('dialogBody4-mh').style.display = 'none';
      masthead.shadowRoot.getElementById('dialogBody3-mh').ariaHidden    = 'false';
      masthead.shadowRoot.getElementById('dialogBody4-mh').ariaHidden    = 'true';
    } else if ( flag === 1 )  {
      masthead.shadowRoot.getElementById('urlConfirmAll').disabled = false;
      masthead.shadowRoot.getElementById('urlConfirmFig').disabled = true;
      masthead.shadowRoot.getElementById('dialogBody3-mh').style.display = 'none';
      masthead.shadowRoot.getElementById('dialogBody4-mh').style.display = 'block';
      masthead.shadowRoot.getElementById('dialogBody3-mh').ariaHidden    = 'true';
      masthead.shadowRoot.getElementById('dialogBody4-mh').ariaHidden    = 'false';
    }
  } else  {
      masthead.shadowRoot.getElementById('urlConfirmAll').disabled = false;
      masthead.shadowRoot.getElementById('urlConfirmFig').disabled = false;
      masthead.shadowRoot.getElementById('dialogBody3-mh').style.display = 'none';
      masthead.shadowRoot.getElementById('dialogBody4-mh').style.display = 'none';
      masthead.shadowRoot.getElementById('dialogBody3-mh').ariaHidden    = 'true';
      masthead.shadowRoot.getElementById('dialogBody4-mh').ariaHidden    = 'true';
  }

  // Clean up DOM
  container.removeChild(tempInput);

  // Place focus on close button
  masthead.shadowRoot.getElementById('closeSettingsBtn-mh').focus();

}


/* ===========================================================================
   GEAS logging function
   =========================================================================== */

export function logAct( s0 )  {

  // Load tiny (4KB) image to create entry in server access log
  const tstamp = Math.round( 0.001 * Date.now() );
  let s1       = "../foundation/images/klunl_ping.png" + "?" + s0 + "_" + tstamp;
  let image    = new Image();
  image.src    = s1;

  // Insert log entry into server access logs as tiny image request once per session 
  //  - Identify web browser
  //  - Identify platform
  //  - Check for mobile device
  //  - Log os+browser and window and screen size information

  let navAgent = 'Safari', windowsBox = false, mobile = false;

  let i;
  let s2, s3, s4, s5;

  // Identify web browser (relevant when saving data file on local disk)
  s0       = navigator.userAgent;
  if      (s0.indexOf('Opera'  ) != -1)  {navAgent = 'Opera'  }
  else if (s0.indexOf('OPR'    ) != -1)  {navAgent = 'Opera'  }
  else if (s0.indexOf('Firefox') != -1)  {navAgent = 'Firefox'}
  else if (s0.indexOf('Chrome' ) != -1)  {navAgent = 'Chrome' } // note Chrome broadcasts Safari as well
  else if (s0.indexOf('MSIE'   ) != -1)  {navAgent = 'IE'     }
  else if (s0.indexOf('NET'    ) != -1)  {navAgent = 'IE'     }
       if (s0.indexOf('Android') != -1)  {navAgent = 'Android'} // Android tablet records as Chrome otherwise

  // Identify platform (relevant when saving data file on local disk)
  if (s0.match(/Windows/i))  { windowsBox = true; }

  // Check for mobile device (added entries for tablets)
  (function(a){if(/(android|bb\d+|meego).+mobile|android|ipad|playbook|silk|avantgo|bada\/|blackberry|blazer|compal|elaine|fennec|hiptop|iemobile|ip(hone|od)|iris|kindle|lge |maemo|midp|mmp|mobile.+firefox|netfront|opera m(ob|in)i|palm( os)?|phone|p(ixi|re)\/|plucker|pocket|psp|series(4|6)0|symbian|treo|up\.(browser|link)|vodafone|wap|windows ce|xda|xiino/i.test(a)||/1207|6310|6590|3gso|4thp|50[1-6]i|770s|802s|a wa|abac|ac(er|oo|s\-)|ai(ko|rn)|al(av|ca|co)|amoi|an(ex|ny|yw)|aptu|ar(ch|go)|as(te|us)|attw|au(di|\-m|r |s )|avan|be(ck|ll|nq)|bi(lb|rd)|bl(ac|az)|br(e|v)w|bumb|bw\-(n|u)|c55\/|capi|ccwa|cdm\-|cell|chtm|cldc|cmd\-|co(mp|nd)|craw|da(it|ll|ng)|dbte|dc\-s|devi|dica|dmob|do(c|p)o|ds(12|\-d)|el(49|ai)|em(l2|ul)|er(ic|k0)|esl8|ez([4-7]0|os|wa|ze)|fetc|fly(\-|_)|g1 u|g560|gene|gf\-5|g\-mo|go(\.w|od)|gr(ad|un)|haie|hcit|hd\-(m|p|t)|hei\-|hi(pt|ta)|hp( i|ip)|hs\-c|ht(c(\-| |_|a|g|p|s|t)|tp)|hu(aw|tc)|i\-(20|go|ma)|i230|iac( |\-|\/)|ibro|idea|ig01|ikom|im1k|inno|ipaq|iris|ja(t|v)a|jbro|jemu|jigs|kddi|keji|kgt( |\/)|klon|kpt |kwc\-|kyo(c|k)|le(no|xi)|lg( g|\/(k|l|u)|50|54|\-[a-w])|libw|lynx|m1\-w|m3ga|m50\/|ma(te|ui|xo)|mc(01|21|ca)|m\-cr|me(rc|ri)|mi(o8|oa|ts)|mmef|mo(01|02|bi|de|do|t(\-| |o|v)|zz)|mt(50|p1|v )|mwbp|mywa|n10[0-2]|n20[2-3]|n30(0|2)|n50(0|2|5)|n7(0(0|1)|10)|ne((c|m)\-|on|tf|wf|wg|wt)|nok(6|i)|nzph|o2im|op(ti|wv)|oran|owg1|p800|pan(a|d|t)|pdxg|pg(13|\-([1-8]|c))|phil|pire|pl(ay|uc)|pn\-2|po(ck|rt|se)|prox|psio|pt\-g|qa\-a|qc(07|12|21|32|60|\-[2-7]|i\-)|qtek|r380|r600|raks|rim9|ro(ve|zo)|s55\/|sa(ge|ma|mm|ms|ny|va)|sc(01|h\-|oo|p\-)|sdk\/|se(c(\-|0|1)|47|mc|nd|ri)|sgh\-|shar|sie(\-|m)|sk\-0|sl(45|id)|sm(al|ar|b3|it|t5)|so(ft|ny)|sp(01|h\-|v\-|v )|sy(01|mb)|t2(18|50)|t6(00|10|18)|ta(gt|lk)|tcl\-|tdg\-|tel(i|m)|tim\-|t\-mo|to(pl|sh)|ts(70|m\-|m3|m5)|tx\-9|up(\.b|g1|si)|utst|v400|v750|veri|vi(rg|te)|vk(40|5[0-3]|\-v)|vm40|voda|vulc|vx(52|53|60|61|70|80|81|83|85|98)|w3c(\-| )|webc|whit|wi(g |nc|nw)|wmlb|wonu|x700|yas\-|your|zeto|zte\-/i.test(a.substr(0,4))) mobile = true;})(navigator.userAgent||navigator.vendor||window.opera);
  
  // Insert log entry into server logs as tiny image request once per session 
  // with os+browser and window and screen size information to help better match available display resources
  if ( mobile )  { i = 1; } else  { i = 0; }
  s0 = navigator.platform || "unk";
  s1 = navigator.appName  || "unk";
  s2 = window.innerWidth  || document.documentElement.clientWidth  || document.body.clientWidth  || "unk";
  s3 = window.screen.availWidth  || "unk";
  s4 = window.innerHeight || document.documentElement.clientHeight || document.body.clientHeight || "unk";
  s5 = window.screen.availHeight || "unk";
  s0 = "INIT_PL" + s0 + "_MB" + i + "_AP" + s1 + "_WDU" + s2 + "_WDA" + s3 + "_HTU" + s4 + "_HTA" + s5 + "_NV" + navAgent;

  s1        = "../foundation/images/klunl_ping.png" + "?" + s0 + "_" + tstamp;
  image     = new Image();
  image.src = s1;

};
