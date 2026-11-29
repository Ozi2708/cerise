/* @ds-bundle: {"format":4,"namespace":"Cerise","components":[{"name":"CupDial"},{"name":"Cup"},{"name":"Knob"},{"name":"HoldButton"},{"name":"Button"},{"name":"Segmented"},{"name":"AromaFleck"},{"name":"PersonDot"},{"name":"DuoCups"},{"name":"CoffeeTile"}]} */
(function () {
  // React is read at render time, so the bundle can load before or after React 18.
  function h() { return window.React.createElement.apply(null, arguments); }
  function useState(v) { return window.React.useState(v); }
  function useRef(v) { return window.React.useRef(v); }
  function useEffect(f, d) { return window.React.useEffect(f, d); }
  function cx() { return Array.prototype.filter.call(arguments, Boolean).join(' '); }
  function omit(obj, keys) { var o = {}; for (var k in obj) { if (keys.indexOf(k) < 0) o[k] = obj[k]; } return o; }
  function tok(name) { return 'var(--' + name + ')'; }
  function buzz(pattern) { try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) { /* ignore */ } }
  function f2(n) { return Math.round(n * 100) / 100; }

  var uidCount = 0;
  function useUid(prefix) {
    var r = useRef(null);
    if (r.current === null) { uidCount += 1; r.current = prefix + uidCount; }
    return r.current;
  }

  var FAMILIES = { floral: 'Floral', fruity: 'Fruité', sour: 'Acidulé', green: 'Végétal', roasted: 'Torréfié', spices: 'Épicé', nutty: 'Noisette, cacao', sweet: 'Sucré', other: 'Autre' };
  var PEOPLE = { valentin: 'Valentin', manon: 'Manon' };
  // The verdict has five levels. They sit on the 1–9 scale the taste model reads (7 and up = liked);
  // a verdict saved between two levels shows at the nearest one.
  var LEVELS = [
    { value: 2, word: 'Pas pour moi', look: 'low' },
    { value: 4, word: 'Bof', look: 'meh' },
    { value: 5, word: 'Correct', look: 'mid' },
    { value: 7, word: 'Bon', look: 'good' },
    { value: 9, word: 'J’adore', look: 'high' }
  ];
  var LEVEL_OF = [0, 0, 1, 1, 2, 3, 3, 3, 4];
  function levelOf(v) { return LEVEL_OF[Math.min(9, Math.max(1, Math.round(v))) - 1]; }
  var VERDICTS = LEVEL_OF.map(function (l) { return LEVELS[l].word; });
  var LOOK_LEVEL = { low: 0, meh: 1, mid: 2, good: 3, high: 4 };

  // The glass's look follows the verdict, one step per level: the coffee level, the crema's thickness and colour,
  // the halo and the steam all rise together. Thin, pale, broken crema in a near-empty glass when disliked;
  // a full glass, thick golden crema, warm halo and steam when loved.
  var LOOKS = {
    low:       { c1: 'crema-pale-1', c2: 'crema-pale-2', liquid: 'crema-pale-3', glow: 'chill', glowOp: 0.7, crema: 0.2, tiger: 0.05, holes: 1, bub: 0.2, steam: 0 },
    meh:       { c1: 'crema-mid-2', c2: 'crema-pale-2', liquid: 'coffee', glow: 'chill', glowOp: 0.25, crema: 0.35, tiger: 0.15, holes: 0.55, bub: 0.4, steam: 0 },
    mid:       { c1: 'crema-mid-1', c2: 'crema-mid-2', liquid: 'coffee', glow: 'crema', glowOp: 0.3, crema: 0.5, tiger: 0.3, holes: 0.15, bub: 0.6, steam: 0.25 },
    good:      { c1: 'crema-1', c2: 'crema-2', liquid: 'coffee', glow: 'crema', glowOp: 0.65, crema: 0.75, tiger: 0.45, holes: 0, bub: 0.85, steam: 0.55 },
    high:      { c1: 'crema-1', c2: 'crema-2', liquid: 'coffee', glow: 'crema', glowOp: 1, crema: 1, tiger: 0.6, holes: 0, bub: 1, steam: 1 },
    ristretto: { c1: 'crema-1', c2: 'crema-3', liquid: 'coffee-deep', glow: 'crema', glowOp: 0, crema: 0.45, tiger: 0.5, holes: 0, bub: 0.6, steam: 0 },
    latte:     { c1: 'latte-1', c2: 'latte-1', liquid: 'latte-2', glow: 'crema', glowOp: 0, crema: 1, tiger: 0, holes: 0, bub: 0.6, steam: 0 }
  };
  function bandOf(v) { return LEVELS[levelOf(v)].look; }
  // Coffee surface for each level, in the glass's 300 × 360 space: a thin layer at 272, brimming at 112.
  var SURFACE = [272, 232, 192, 152, 112];
  function gradY(v) { return SURFACE[levelOf(v)]; }

  var HEART = 'M150 58 C137 49 131 41 136 34 C141 28 148 30 150 35 C152 30 159 28 164 34 C169 41 163 49 150 58 Z';
  var GLASS_OUT = 'M70 70 L76 280 Q80 322 120 324 L180 324 Q220 322 224 280 L230 70';
  var GLASS_IN = 'M82 76 L87 276 Q90 312 122 314 L178 314 Q210 312 213 276 L218 76 Z';
  var FLECK_X = [100, 196, 128, 170, 112, 186];
  var BUBBLES = [[96, 118, 1.6], [118, 121, 1.2], [142, 117, 1.5], [168, 122, 1.3], [190, 118, 1.7], [204, 124, 1.2]];

  function cupDefs(id, look) {
    var L = LOOKS[look];
    return h('defs', { key: 'defs-' + id },
      h('linearGradient', { id: id + '-crema', x1: 0, y1: 0, x2: 0, y2: 1 },
        h('stop', { offset: '0%', className: 'cr-stop', style: { stopColor: tok(L.c1) } }),
        h('stop', { offset: '100%', className: 'cr-stop', style: { stopColor: tok(L.c2) } })),
      h('linearGradient', { id: id + '-coffee', x1: 0, y1: 0, x2: 1, y2: 0 },
        h('stop', { offset: '0%', style: { stopColor: tok('coffee-deep') } }),
        h('stop', { offset: '45%', className: 'cr-stop', style: { stopColor: tok(L.liquid) } }),
        h('stop', { offset: '100%', style: { stopColor: tok('coffee-deep') } })),
      h('radialGradient', { id: id + '-glow', cx: '50%', cy: '55%', r: '50%' },
        h('stop', { offset: '0%', className: 'cr-stop', style: { stopColor: tok(L.glow), stopOpacity: 0.35 } }),
        h('stop', { offset: '100%', className: 'cr-stop', style: { stopColor: tok(L.glow), stopOpacity: 0 } })),
      h('clipPath', { id: id + '-in' }, h('path', { d: GLASS_IN })),
      h('filter', { id: id + '-mot', x: '0%', y: '0%', width: '100%', height: '100%' },
        h('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.09 0.35', numOctaves: 2, seed: 5, result: 'n' }),
        h('feColorMatrix', { in: 'n', type: 'matrix', values: '0 0 0 0 0.42  0 0 0 0 0.23  0 0 0 0 0.1  0 0 0 1.6 -0.62', result: 's' }),
        h('feComposite', { in: 's', in2: 'SourceGraphic', operator: 'in' })),
      h('filter', { id: id + '-blur', x: '-50%', y: '-50%', width: '200%', height: '200%' }, h('feGaussianBlur', { stdDeviation: 5 })));
  }

  // The glass seen from the side, drawn in a 300 × 360 space: rim at y 70, liquid surface at y 112, saucer at y 330.
  function cupBody(id, o) {
    var L = LOOKS[o.look];
    var P = o.pour ? 'cr-p ' : (o.fill ? 'cr-f ' : '');
    var url = function (s) { return 'url(#' + id + '-' + s + ')'; };
    var crema = typeof o.cremaScale === 'number' ? o.cremaScale : L.crema;
    var level = typeof o.level === 'number' ? o.level : (LOOK_LEVEL[o.look] !== undefined ? LOOK_LEVEL[o.look] : 4);
    var drop = SURFACE[level] - SURFACE[4];
    var steam = typeof o.steam === 'number' ? o.steam : 0;
    var parts = [];
    if (o.glow) parts.push(h('ellipse', { key: 'glow', cx: 150, cy: 200, rx: 150, ry: 170, fill: url('glow'), className: 'cr-tr', style: { opacity: L.glowOp } }));
    if (o.pour) {
      parts.push(h('g', { key: 'spout' },
        h('rect', { x: 124, y: -10, width: 52, height: 24, rx: 8, style: { fill: tok('espresso-high') } }),
        h('rect', { x: 138, y: 10, width: 8, height: 10, rx: 2, style: { fill: tok('line') } }),
        h('rect', { x: 154, y: 10, width: 8, height: 10, rx: 2, style: { fill: tok('line') } })));
      parts.push(h('g', { key: 'streams', className: 'cr-streams', style: { fill: tok('coffee-deep') } },
        h('rect', { x: 140.5, y: 20, width: 3, height: 290, rx: 1.5 }),
        h('rect', { x: 156.5, y: 20, width: 3, height: 290, rx: 1.5 }),
        h('circle', { className: 'cr-drip', cx: 142, cy: 60, r: 2.5 }),
        h('circle', { className: 'cr-drip', cx: 158, cy: 80, r: 2.5, style: { animationDelay: '300ms' } })));
    }
    parts.push(h('ellipse', { key: 'sau1', cx: 150, cy: 330, rx: 128, ry: 16, style: { fill: tok('espresso-high') } }));
    parts.push(h('ellipse', { key: 'sau2', cx: 150, cy: 326, rx: 104, ry: 10, style: { fill: tok('line') } }));
    if (!o.empty) {
      var flecks = (o.flecks || []).slice(0, FLECK_X.length);
      parts.push(h('g', { key: 'in', clipPath: url('in') },
        h('g', { className: P + 'cr-col' }, h('g', { className: 'cr-lvl', style: { transform: 'translateY(' + drop + 'px)' } },
          h('rect', { x: 70, y: 112, width: 160, height: 230, fill: url('coffee') }),
          h('g', { className: cx('cr-crm', o.pour && 'cr-crm-in') },
            h('g', { className: 'cr-crm cr-tr', style: { transform: 'scaleY(' + crema + ')' } },
              h('rect', { x: 70, y: 112, width: 160, height: 34, fill: url('crema') }),
              h('rect', { x: 70, y: 112, width: 160, height: 34, fill: '#ffffff', filter: url('mot'), className: 'cr-tr', style: { opacity: L.tiger } }))),
          h('g', { className: 'cr-tr', style: { opacity: L.holes, fill: tok('coffee-deep') } },
            h('ellipse', { cx: 104, cy: 114, rx: 12, ry: 3 }), h('ellipse', { cx: 176, cy: 115, rx: 16, ry: 3 })),
          h('g', { className: P + 'cr-bub' },
            h('g', { className: 'cr-tr', style: { opacity: L.bub, fill: tok('latte-1') } },
              BUBBLES.map(function (b, i) { return h('circle', { key: i, cx: b[0], cy: b[1], r: b[2] }); })),
            flecks.map(function (f, i) { return h('ellipse', { key: 'f' + i, cx: FLECK_X[i], cy: 116 + (i % 2) * 4, rx: 4, ry: 2.2, style: { fill: tok('fleck-' + f) } }); })),
          o.celebrate !== undefined ? h('rect', { x: 80, y: 104, width: 140, height: 10, className: cx('cr-wave', o.celebrate && 'is-on'), style: { fill: tok('latte-1') } }) : null))));
    } else {
      parts.push(h('line', { key: 'ghost', x1: 92, y1: 112, x2: 208, y2: 112, strokeWidth: 2, strokeDasharray: '6 8', style: { stroke: tok('porcelain-shade') } }));
    }
    parts.push(h('path', { key: 'go', d: GLASS_OUT, strokeWidth: 2, style: { fill: tok('milk'), fillOpacity: 0.04, stroke: tok('milk'), strokeOpacity: 0.45 } }));
    parts.push(h('path', { key: 'gi', d: GLASS_IN, fill: 'none', strokeWidth: 1.5, style: { stroke: tok('milk'), strokeOpacity: 0.18 } }));
    parts.push(h('ellipse', { key: 'rim', cx: 150, cy: 73, rx: 80, ry: 6, fill: 'none', strokeWidth: 2, style: { stroke: tok('milk'), strokeOpacity: 0.45 } }));
    parts.push(h('rect', { key: 'refl', x: 92, y: 90, width: 7, height: 200, rx: 3.5, style: { fill: tok('milk'), opacity: 0.12 } }));
    parts.push(h('g', { key: 'stm', className: P + 'cr-stm' },
      h('g', { className: 'cr-tr', fillOpacity: 0.3, filter: url('blur'), style: { opacity: steam, fill: tok('milk') } },
        h('ellipse', { className: 'cr-w1', cx: 126, cy: 48, rx: 14, ry: 20, style: { '--dx': '-8px' } }),
        h('ellipse', { className: 'cr-w2', cx: 166, cy: 40, rx: 12, ry: 22, style: { '--dx': '10px' } }),
        h('ellipse', { className: 'cr-w3', cx: 190, cy: 52, rx: 10, ry: 16, style: { '--dx': '6px' } }))));
    return parts;
  }

  // Five marks, one per level, level with the coffee surface they stand for.
  function graduation(v, key) {
    var on = v ? levelOf(v) : -1;
    return SURFACE.map(function (y, i) {
      return h('line', { key: key + i, className: 'cr-tick', x1: 234, y1: y, x2: 244, y2: y, strokeWidth: 2.5, strokeLinecap: 'round', style: { stroke: i <= on ? tok('crema') : tok('line-strong') } });
    });
  }

  /* ---------- CupDial ---------- */
  function CupDial(p) {
    var id = useUid('crd');
    var st = useState(typeof p.defaultValue === 'number' ? p.defaultValue : 5);
    var controlled = typeof p.value === 'number';
    var val = controlled ? p.value : st[0];
    var drag = useRef(false);
    var width = p.size || 358;
    var pour = p.pour !== false;
    var level = levelOf(val);
    var look = LEVELS[level].look;
    var pourKey = p.pourKey || 0;
    // Which way the verdict last moved. Worked out during render, so the slower, springier timing
    // (.is-up / .is-down) applies to the very change that triggered it.
    var moved = useRef({ level: level, from: level, dir: '', n: 0 });
    if (moved.current.level !== level) {
      moved.current = { level: level, from: moved.current.level, dir: level > moved.current.level ? 'up' : 'down', n: moved.current.n + 1 };
    }
    var mv = moved.current;
    var fxBack = null, fxFront = null;
    if (mv.dir === 'up') {
      // Up: the machine pours again. The streams reach the old surface and the coffee rises over them.
      var reach = SURFACE[mv.from] + 8;
      fxBack = h('g', { key: 'repour-' + mv.n, className: 'cr-repour', 'aria-hidden': true },
        h('g', { className: 'cr-repour-spout' },
          h('rect', { x: 124, y: -10, width: 52, height: 24, rx: 8, style: { fill: tok('espresso-high') } }),
          h('rect', { x: 138, y: 10, width: 8, height: 10, rx: 2, style: { fill: tok('line') } }),
          h('rect', { x: 154, y: 10, width: 8, height: 10, rx: 2, style: { fill: tok('line') } })),
        h('g', { className: 'cr-repour-streams', style: { fill: tok('crema-3') } },
          h('rect', { x: 140, y: 20, width: 4, height: reach - 20, rx: 2 }),
          h('rect', { x: 156, y: 20, width: 4, height: reach - 20, rx: 2 })));
      // J'adore: a heart forms in the steam.
      if (mv.level === 4) fxFront = h('path', { key: 'heart-' + mv.n, className: 'cr-heart', d: HEART, 'aria-hidden': true, style: { fill: tok('milk') } });
    } else if (mv.dir === 'down') {
      // Down: the coffee drops with a small slosh. Down to Bof or below, a sugar cube goes in to save it.
      var surf = SURFACE[mv.level];
      var sugar = mv.level <= 1;
      fxFront = h('g', { key: 'drop-' + mv.n, className: cx('cr-drop', sugar && 'is-sugar'), 'aria-hidden': true },
        sugar ? h('rect', { className: 'cr-sugar', x: 142, y: 4, width: 16, height: 14, rx: 3, strokeWidth: 1, style: { fill: tok('porcelain'), stroke: tok('porcelain-shade'), '--fall': (surf - 16) + 'px' } }) : null,
        h('ellipse', { className: 'cr-ripple', cx: 150, cy: surf, rx: 14, ry: 2.5, strokeWidth: 1.5, style: { fill: 'none', stroke: tok('latte-1') } }),
        sugar ? [-1, 0, 1].map(function (k) {
          return h('circle', { key: k, className: 'cr-splash', cx: 150 + k * 6, cy: surf - 2, r: 2.4, style: { fill: tok('crema-2'), '--sx': (k * 12) + 'px' } });
        }) : null);
    }
    function setLevel(l) {
      var n = LEVELS[Math.min(4, Math.max(0, l))].value;
      if (n === val) return;
      if (!controlled) st[1](n);
      if (p.onChange) p.onChange(n);
      buzz(8);
    }
    function fromEvent(e) {
      var r = e.currentTarget.getBoundingClientRect();
      var y = (e.clientY - r.top) * 380 / r.height;
      setLevel(Math.round((SURFACE[0] - y) / (SURFACE[0] - SURFACE[1])));
    }
    var word = (p.words && p.words[val - 1]) || VERDICTS[val - 1];
    // A long word goes on two lines beside the mark.
    var cut = word.length > 9 ? word.lastIndexOf(' ') : -1;
    var lines = cut > 0 ? [word.slice(0, cut), word.slice(cut + 1)] : [word];
    var ro = !!p.readOnly;
    // Lecture seule : le verre montre la note réglée ailleurs, et la page défile par-dessus.
    var attrs = ro ? {
      role: 'img', 'aria-readonly': 'true', 'aria-label': (p.label || 'Verdict') + ' : ' + word
    } : {
      role: 'slider', tabIndex: 0,
      'aria-label': p.label || 'Verdict', 'aria-valuemin': 1, 'aria-valuemax': 5, 'aria-valuenow': level + 1, 'aria-valuetext': word,
      onPointerDown: function (e) { drag.current = true; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } fromEvent(e); },
      onPointerMove: function (e) { if (drag.current) fromEvent(e); },
      onPointerUp: function () { drag.current = false; },
      onPointerCancel: function () { drag.current = false; },
      onKeyDown: function (e) {
        if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); setLevel(level + 1); }
        if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); setLevel(level - 1); }
      }
    };
    return h('svg', Object.assign({
      viewBox: '0 0 358 380', width: width, height: Math.round(width * 380 / 358), className: cx('cr-dial', mv.dir && 'is-' + mv.dir, p.className)
    }, attrs),
      cupDefs(id, look),
      h('rect', { key: 'foc', x: 8, y: 8, width: 342, height: 364, rx: 28, className: 'cr-focus' }),
      fxBack,
      h('g', { key: 'cup-' + pourKey }, cupBody(id, { look: look, level: level, pour: pour, flecks: p.flecks, steam: LOOKS[look].steam, glow: true, celebrate: !!p.celebrate })),
      h('g', { key: 'grad' }, graduation(val, 'g')),
      // The mark and the word ride up and down with the coffee surface.
      h('g', { key: 'mk', className: 'cr-lvl', style: { transform: 'translateY(' + SURFACE[level] + 'px)' } },
        h('circle', { cx: 244, cy: 0, r: 9, strokeWidth: 3, style: { fill: tok('crema'), stroke: tok('espresso') } }),
        h('g', { key: 'word-' + pourKey, className: pour ? 'cr-p cr-num-in' : '' },
          h('g', { className: cx('cr-num', p.celebrate && 'is-on') },
            h('text', { x: 262, y: lines.length > 1 ? -3 : 6, fontSize: 17, fontWeight: 700, style: { fill: tok('milk'), fontFamily: tok('font-display') } },
              lines.map(function (t, i) { return h('tspan', { key: i, x: 262, dy: i ? 20 : 0 }, t); }))))),
      fxFront);
  }

  /* ---------- Cup (static) ---------- */
  function Cup(p) {
    var id = useUid('crc');
    var look = p.look || (typeof p.verdict === 'number' ? bandOf(p.verdict) : 'high');
    var size = p.size || 120;
    var hasRing = typeof p.ring === 'number';
    var marks = p.marks || [];
    var side = hasRing || marks.length;
    var vb = side ? [40, 6, 236, 348] : [52, 6, 196, 348];
    var level = typeof p.verdict === 'number' ? levelOf(p.verdict) : LOOK_LEVEL[look];
    var children = [cupDefs(id, look)].concat(cupBody(id, { look: look, level: level, pour: !!p.pour, fill: !!p.fill, flecks: p.flecks, empty: !!p.empty, steam: p.steam ? Math.max(0.5, LOOKS[look].steam) : 0, glow: !!p.glow }));
    if (marks.length) {
      children.push(h('g', { key: 'grad' }, graduation(0, 'g')));
      marks.forEach(function (m, i) {
        children.push(h('circle', { key: 'm' + i, cx: 244, cy: gradY(m.value), r: 9, strokeWidth: 3, style: { fill: tok(m.person), stroke: tok('espresso') } }));
      });
    }
    if (hasRing) {
      var frac = Math.max(0, Math.min(100, p.ring)) / 100;
      var gx = marks.length ? 258 : 238;
      children.push(h('rect', { key: 'rt', x: gx, y: 92, width: 8, height: 208, rx: 4, style: { fill: tok('line') } }));
      if (frac > 0) children.push(h('rect', { key: 'ra', x: gx, y: 300 - 208 * frac, width: 8, height: 208 * frac, rx: 4, className: p.pour === false ? '' : 'cr-gauge', style: { fill: tok('crema') } }));
    }
    var label = p.label || (p.empty ? 'Tasse à goûter' : 'Tasse');
    return h('svg', { viewBox: vb.join(' '), width: Math.round(size * vb[2] / vb[3]), height: size, role: 'img', 'aria-label': label, className: cx('cr-cup', p.className), style: { '--d': (p.delay || 0) + 'ms' } }, children);
  }

  /* ---------- Knob ---------- */
  function Knob(p) {
    var min = typeof p.min === 'number' ? p.min : 1;
    var max = typeof p.max === 'number' ? p.max : 5;
    var step = p.step || 1;
    var st = useState(typeof p.defaultValue === 'number' ? p.defaultValue : min);
    var controlled = typeof p.value === 'number';
    var val = controlled ? p.value : st[0];
    var drag = useRef(null);
    var size = p.size || 72;
    var ro = !!p.readOnly;
    function pt(r, deg) { var a = deg * Math.PI / 180; return [36 + r * Math.cos(a), 36 + r * Math.sin(a)]; }
    function set(n) {
      n = Math.min(max, Math.max(min, Math.round(n / step) * step));
      if (n === val) return;
      if (!controlled) st[1](n);
      if (p.onChange) p.onChange(n);
      buzz(6);
    }
    var t = (val - min) / ((max - min) || 1);
    var rot = t * 270;
    function k(r, deg) { var q = pt(r, deg); return f2(q[0]) + ' ' + f2(q[1]); }
    var track = 'M' + k(33, 135) + ' A33 33 0 1 1 ' + k(33, 405);
    var act = rot > 0.5 ? 'M' + k(33, 135) + ' A33 33 0 ' + (rot > 180 ? 1 : 0) + ' 1 ' + k(33, 135 + rot) : null;
    var ind = pt(18, 135);
    var display;
    if (typeof p.format === 'function') display = p.format(val);
    else if (p.words) display = p.words[Math.min(p.words.length - 1, Math.max(0, Math.round((val - min) / step)))];
    else display = String(val) + (p.unit ? ' ' + p.unit : '') + (p.showMax ? ' / ' + max : '');
    var intro = p.intro !== false;
    var handlers = ro ? {} : {
      onPointerDown: function (e) { drag.current = { y: e.clientY, v: val }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } },
      onPointerMove: function (e) { if (drag.current) set(drag.current.v + Math.round((drag.current.y - e.clientY) / 12) * step); },
      onPointerUp: function () { drag.current = null; },
      onPointerCancel: function () { drag.current = null; },
      onKeyDown: function (e) {
        if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); set(val + step); }
        if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); set(val - step); }
      }
    };
    return h('div', { className: cx('cr-knob', p.className) },
      h('svg', Object.assign({ width: size, height: size, viewBox: '0 0 72 72', role: 'slider', tabIndex: ro ? -1 : 0, 'aria-label': p.label, 'aria-valuemin': min, 'aria-valuemax': max, 'aria-valuenow': val, 'aria-valuetext': display, 'aria-readonly': ro ? 'true' : undefined }, handlers),
        h('path', { d: track, fill: 'none', strokeWidth: 3, strokeLinecap: 'round', style: { stroke: tok('line') } }),
        act ? h('path', { d: act, pathLength: 1, className: intro ? 'cr-arc-draw' : '', fill: 'none', strokeWidth: 3, strokeLinecap: 'round', style: { stroke: tok('crema') } }) : null,
        h('circle', { className: 'cr-knob-body', cx: 36, cy: 36, r: 25, style: { fill: tok('espresso-high'), stroke: tok('line') } }),
        h('g', { className: cx('cr-knob-ind', intro && 'is-intro'), style: { transform: 'rotate(' + f2(rot) + 'deg)', transformOrigin: '36px 36px', transformBox: 'view-box', '--from': '0deg' } },
          h('line', { x1: 36, y1: 36, x2: f2(ind[0]), y2: f2(ind[1]), strokeWidth: 3, strokeLinecap: 'round', style: { stroke: tok('crema') } })),
        h('circle', { cx: 36, cy: 36, r: 3, style: { fill: tok('crema') } })),
      p.label ? h('span', { className: 'cr-label', style: { letterSpacing: '0.1em' } }, p.label) : null,
      h('span', { className: 'cr-knob-value' }, display));
  }

  /* ---------- HoldButton ---------- */
  function HoldButton(p) {
    var st = useState('idle');
    var timer = useRef(null), reset = useRef(null);
    var dur = p.duration || 1200;
    useEffect(function () { return function () { clearTimeout(timer.current); clearTimeout(reset.current); }; }, []);
    function start() {
      if (st[0] !== 'idle') return;
      st[1]('holding');
      clearTimeout(timer.current);
      timer.current = setTimeout(function () {
        st[1]('done');
        buzz([12, 40, 12]);
        if (p.onComplete) p.onComplete();
        clearTimeout(reset.current);
        reset.current = setTimeout(function () { st[1]('idle'); }, p.resetAfter || 3500);
      }, dur);
    }
    function end() { if (st[0] === 'holding') { clearTimeout(timer.current); st[1]('idle'); } }
    if (st[0] === 'done') {
      return h('div', { className: 'cr-hold-done', role: 'status' },
        h('svg', { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', strokeWidth: 2.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, style: { stroke: tok('crema') } }, h('path', { d: 'M20 6 9 17l-5-5' })),
        p.doneLabel || 'Enregistré');
    }
    var holding = st[0] === 'holding';
    return h('button', {
      type: 'button', className: cx('cr-hold', p.className),
      onPointerDown: start, onPointerUp: end, onPointerLeave: end, onPointerCancel: end,
      onKeyDown: function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(); } },
      onKeyUp: end,
      onContextMenu: function (e) { e.preventDefault(); }
    },
      h('svg', { width: 22, height: 22, viewBox: '0 0 22 22', 'aria-hidden': true },
        h('circle', { cx: 11, cy: 11, r: 8.5, fill: 'none', strokeWidth: 2.5, strokeOpacity: 0.25, style: { stroke: tok('on-crema') } }),
        h('circle', { cx: 11, cy: 11, r: 8.5, pathLength: 1, transform: 'rotate(-90 11 11)', className: cx('cr-hold-ring', holding && 'is-holding'), style: { animationDuration: dur + 'ms' } })),
      h('span', null, holding ? (p.holdingLabel || 'Continue d’appuyer…') : (p.children || 'Maintenir pour enregistrer')));
  }

  /* ---------- Button ---------- */
  function Button(p) {
    var cls = cx('cr-btn', 'cr-btn-' + (p.variant || 'primary'), p.size === 'lg' && 'cr-btn-lg', p.block && 'cr-btn-block', p.className);
    var rest = omit(p, ['variant', 'size', 'block', 'icon', 'className', 'children', 'href']);
    if (p.href) return h('a', Object.assign({}, rest, { href: p.href, className: cls }), p.icon || null, p.children);
    return h('button', Object.assign({ type: 'button' }, rest, { className: cls }), p.icon || null, p.children);
  }

  /* ---------- Segmented ---------- */
  function Segmented(p) {
    var opts = (p.options || []).map(function (o) { return typeof o === 'string' ? { label: o, value: o } : o; });
    var st = useState(p.defaultValue !== undefined ? p.defaultValue : (opts[0] && opts[0].value));
    var controlled = p.value !== undefined;
    var val = controlled ? p.value : st[0];
    return h('div', { className: cx('cr-seg', p.className), role: 'group', 'aria-label': p.label },
      opts.map(function (o) {
        return h('button', { key: String(o.value), type: 'button', className: 'cr-seg-opt', 'aria-pressed': o.value === val,
          onClick: function () { if (!controlled) st[1](o.value); if (p.onChange) p.onChange(o.value); } }, o.label);
      }));
  }

  /* ---------- AromaFleck ---------- */
  function AromaFleck(p) {
    var fam = FAMILIES[p.family] ? p.family : 'other';
    var color = tok('fleck-' + fam);
    var label = p.children || FAMILIES[fam];
    var st = useState(!!p.defaultSelected);
    var controlled = typeof p.selected === 'boolean';
    var on = controlled ? p.selected : st[0];
    var blob = h('svg', { width: 14, height: 14, viewBox: '0 0 14 14', 'aria-hidden': true }, h('ellipse', { cx: 7, cy: 7, rx: 6, ry: 4.5, transform: 'rotate(-24 7 7)', style: { fill: color } }));
    if (p.static) return h('span', { className: 'cr-fleck cr-fleck-static', style: { '--c': color } }, blob, label);
    return h('button', { type: 'button', className: 'cr-fleck', 'aria-pressed': on, style: { '--c': color },
      onClick: function () { if (!controlled) st[1](!on); if (p.onChange) p.onChange(!on); } }, blob, label);
  }

  /* ---------- PersonDot ---------- */
  function PersonDot(p) {
    var who = PEOPLE[p.person] ? p.person : 'valentin';
    var name = PEOPLE[who];
    var hasScore = p.score !== undefined && p.score !== null;
    return h('span', { className: cx('cr-person', p.compact && 'cr-person-compact'), style: { '--c': tok(who) } },
      h('span', { className: 'cr-person-dot', 'aria-hidden': true }, name.charAt(0)),
      p.compact ? h('span', { className: 'cr-sr' }, name) : h('span', null, name),
      hasScore ? h('span', { className: 'cr-person-score' }, typeof p.score === 'number' ? VERDICTS[Math.min(9, Math.max(1, Math.round(p.score))) - 1] : p.score) : null);
  }

  /* ---------- DuoCups ---------- */
  function DuoCups(p) {
    var id = useUid('crv');
    var left = p.left || { person: 'valentin', items: [] };
    var right = p.right || { person: 'manon', items: [] };
    var shared = p.shared || [];
    function list(items, x, color, delay) {
      return h('g', { className: 'cr-duo-txt', style: { animationDelay: delay + 'ms', fill: tok(color), fontFamily: tok('font-sans') }, fontSize: 13, fontWeight: 600, textAnchor: 'middle' },
        items.slice(0, 3).map(function (t, i) { return h('text', { key: i, x: x, y: 214 + i * 19 }, t); }));
    }
    var desc = PEOPLE[left.person] + ' aime : ' + left.items.join(', ') + '. ' + PEOPLE[right.person] + ' aime : ' + right.items.join(', ') + '. Ensemble : ' + shared.join(', ') + '.';
    return h('svg', { viewBox: '0 0 358 280', width: p.width || 358, className: 'cr-duo', role: 'img', 'aria-label': desc },
      cupDefs(id + 'l', 'ristretto'), cupDefs(id + 'r', 'latte'),
      h('text', { x: 74, y: 16, fontSize: 13, fontWeight: 700, textAnchor: 'middle', style: { fill: tok(left.person), fontFamily: tok('font-sans') } }, PEOPLE[left.person]),
      h('text', { x: 284, y: 16, fontSize: 13, fontWeight: 700, textAnchor: 'middle', style: { fill: tok(right.person), fontFamily: tok('font-sans') } }, PEOPLE[right.person]),
      h('g', { className: 'cr-duo-l' }, h('g', { transform: 'translate(-1 18) scale(0.5)' }, cupBody(id + 'l', { look: 'ristretto' }))),
      h('g', { className: 'cr-duo-r' }, h('g', { transform: 'translate(209 18) scale(0.5)' }, cupBody(id + 'r', { look: 'latte' }))),
      h('path', { className: 'cr-duo-meet', d: 'M120 70 Q179 30 238 70', fill: 'none', strokeWidth: 2, strokeDasharray: '4 6', style: { stroke: tok('crema') } }),
      h('g', { className: 'cr-duo-txt', style: { animationDelay: '1100ms' }, textAnchor: 'middle' },
        h('text', { x: 179, y: 26, fontSize: 11, fontWeight: 600, letterSpacing: '0.14em', style: { fill: tok('milk-muted'), fontFamily: tok('font-sans') } }, 'À DEUX'),
        shared.slice(0, 3).map(function (t, i) {
          return h('text', { key: i, x: 179, y: 104 + i * 22, fontSize: i === 0 ? 15 : 13, fontWeight: 700, style: { fill: i === 0 ? tok('crema') : tok('milk'), fontFamily: i === 0 ? tok('font-display') : tok('font-sans') } }, t);
        })),
      list(left.items, 74, 'milk', 900),
      list(right.items, 284, 'milk', 1000));
  }

  /* ---------- CoffeeTile ---------- */
  function CoffeeTile(p) {
    var c = p.coffee || {};
    var row = p.variant === 'row';
    var verdicts = c.verdicts || {};
    var look = c.look || (typeof c.verdict === 'number' ? bandOf(c.verdict) : 'high');
    var delay = p.delay || 0;
    var cup = h(Cup, { size: row ? 52 : 120, look: look, flecks: c.flecks, empty: !!c.toTaste, ring: row || c.match === undefined ? undefined : c.match, label: c.name, fill: p.animate !== false, delay: delay + 150 });
    var scores = [];
    if (verdicts.valentin != null) scores.push(h(PersonDot, { key: 'v', person: 'valentin', compact: true, score: verdicts.valentin }));
    if (verdicts.manon != null) scores.push(h(PersonDot, { key: 'm', person: 'manon', compact: true, score: verdicts.manon }));
    var sub = [c.origin, c.process].filter(Boolean).join(' · ');
    // With onClick and no href the tile is a real button, so it can be reached and pressed from the keyboard.
    var Tag = p.href ? 'a' : (p.onClick ? 'button' : 'article');
    var base = p.href ? { href: p.href } : (p.onClick ? { type: 'button' } : {});
    if (p.onClick) base.onClick = p.onClick;
    base.style = { '--d': delay + 'ms' };
    if (p.animate !== false) base['data-in'] = 'true';
    if (row) {
      return h(Tag, Object.assign(base, { className: 'cr-tile-row' }),
        cup,
        h('span', { style: { display: 'flex', flexDirection: 'column', minWidth: 0 } },
          h('span', { className: 'cr-tile-name' }, c.name),
          h('span', { className: 'cr-tile-sub' }, p.note || (c.toTaste ? 'À goûter ensemble' : sub))),
        c.match !== undefined ? h('span', { className: 'cr-tile-pct', 'aria-label': 'Match duo ' + c.match + ' %' }, c.match + ' %') : null);
    }
    return h(Tag, Object.assign(base, { className: 'cr-tile' }),
      cup,
      h('span', { className: 'cr-label', style: { textAlign: 'center' } }, c.roaster),
      h(Tag === 'button' ? 'span' : 'h3', { className: 'cr-tile-name' }, c.name),
      h('span', { className: 'cr-tile-sub' }, sub),
      h('span', { className: 'cr-tile-foot' },
        scores.length ? h('span', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px 10px', minWidth: 0 } }, scores) : h('span', { className: 'cr-tile-sub' }, 'À goûter'),
        c.match !== undefined ? h('span', { className: 'cr-tile-pct', 'aria-label': 'Match duo ' + c.match + ' %' }, c.match + ' %') : null));
  }

  var api = { CupDial: CupDial, Cup: Cup, Knob: Knob, HoldButton: HoldButton, Button: Button, Segmented: Segmented, AromaFleck: AromaFleck, PersonDot: PersonDot, DuoCups: DuoCups, CoffeeTile: CoffeeTile, VERDICTS: VERDICTS, LEVELS: LEVELS, FAMILIES: FAMILIES };
  window.Cerise = Object.assign(window.Cerise || {}, api);
})();
