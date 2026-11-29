// The castle on every map level, for tools/world-maps.cjs.
// One footprint (PLAN) drives everything: the small castle on levels 1-3, the castle and grounds on level 4,
// and the four floor plans on level 5. The castle is a main hall along the north side and two wings to the
// south around an open courtyard. Each part has a corridor down the middle with rooms on both sides.
module.exports = function castleLevels(K) {
  const { C, W, nm, esc, f1, rng, smooth, inPoly, P, circ, rect, ol, spruce, roundTree, house, boat, waves, label, edgeArrow, compass, drawPlaces, frame, snowflake } = K;

  // ---- the footprint, in floor-plan coordinates (1000x700) ----
  //   main hall: north rooms 160-260, corridor 260-300 (x 120-880)
  //   middle block (south of the corridor, between the wings): 360-640 x 300-400
  //   west wing: outer rooms 120-220 | corridor 220-260 | inner rooms 260-360, y 300-660
  //   east wing: inner rooms 640-740 | corridor 740-780 | outer rooms 780-880, y 300-660
  const PLAN = {
    main: [120, 160, 760, 140], middle: [360, 300, 280, 100], west: [120, 300, 240, 360], east: [640, 300, 240, 360],
    yard: [360, 400, 280, 260], corridors: [[120, 260, 760, 40], [220, 300, 40, 360], [740, 300, 40, 360]],
    ice: [120, 160, 58], star: [880, 160, 50], well: [500, 530],
  };
  // On the ground floor the two wings are Stora salen and Tronsalen, so only the main corridor runs there.
  const corridorsOn = (fid) => (fid === 'botten' ? PLAN.corridors.slice(0, 1) : PLAN.corridors);
  const OUTLINE = 'M120 160 L880 160 L880 660 L640 660 L640 400 L360 400 L360 660 L120 660 Z';
  const CENTER = [500, 410];

  // ---- the castle seen from the south at an angle, at any size ----
  // S = map pixels per plan unit; (X, Y) = where the plan's top-left corner (120, 160) lands.
  function castleView(S, X, Y, opts = {}) {
    const k = S / 0.6; // 1 at the size of level 4
    const sw = Math.max(0.9, Math.min(2.2, 2.2 * k));
    const to = (x, y) => [X + (x - 120) * S, Y + (y - 160) * S];
    const H = 34 * k;
    const line = (w) => `stroke="${C.navy}" stroke-width="${f1(w)}" stroke-linejoin="round" stroke-linecap="round"`;
    const R = (x, y, w, h, fill, extra = '') => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${fill}" ${line(sw)} ${extra}/>`;
    let o = '';
    // courtyard and well
    const [qx0, qy0] = to(PLAN.yard[0], PLAN.yard[1]), [qx1, qy1] = to(PLAN.yard[0] + PLAN.yard[2], PLAN.yard[1] + PLAN.yard[3]);
    o += R(qx0, qy0, qx1 - qx0, qy1 - qy0, C.stone);
    if (k > 0.3) {
      const [wx, wy] = to(...PLAN.well);
      o += `<circle cx="${f1(wx)}" cy="${f1(wy)}" r="${f1(12 * k)}" fill="${C.stoneShade}" ${line(sw)}/><circle cx="${f1(wx)}" cy="${f1(wy)}" r="${f1(6 * k)}" fill="#4A4F8C" ${line(sw * 0.7)}/>`;
    }
    const block = ([x, y, w, h], door) => {
      const [x0, y0] = to(x, y), [x1, y1] = to(x + w, y + h);
      let b = R(x0, y1 - H, x1 - x0, H, C.stone) + `<rect x="${f1(x0 + (x1 - x0) * 0.55)}" y="${f1(y1 - H)}" width="${f1((x1 - x0) * 0.45)}" height="${f1(H)}" fill="${C.stoneShade}"/>` + R(x0, y1 - H, x1 - x0, H, 'none');
      if (k > 0.25) {
        b += `<path d="M${f1(x0)} ${f1(y1 - H + 5 * k)} L${f1(x1)} ${f1(y1 - H + 5 * k)}" stroke="${C.woodDark}" stroke-width="${f1(3 * k)}"/>`;
        const n = Math.max(1, Math.round((x1 - x0) / (30 * k)));
        for (let i = 0; i < n; i++) {
          const cx = x0 + ((i + 0.5) * (x1 - x0)) / n;
          if (door && i === Math.floor(n / 2)) b += `<path d="M${f1(cx - 9 * k)} ${f1(y1)} L${f1(cx - 9 * k)} ${f1(y1 - 16 * k)} Q${f1(cx)} ${f1(y1 - 26 * k)} ${f1(cx + 9 * k)} ${f1(y1 - 16 * k)} L${f1(cx + 9 * k)} ${f1(y1)} Z" fill="${C.woodDark}" ${line(sw * 0.8)}/>`;
          else b += `<rect x="${f1(cx - 4.5 * k)}" y="${f1(y1 - H + 11 * k)}" width="${f1(9 * k)}" height="${f1(14 * k)}" rx="${f1(4 * k)}" fill="${C.yellow}" ${line(sw * 0.6)}/>`;
        }
      }
      // roof seen from above: two slopes either side of the ridge, which runs along the corridor below it
      const ridgeAlongX = w > h;
      b += R(x0, y0 - H, x1 - x0, y1 - y0, '#7183AA');
      b += ridgeAlongX
        ? `<rect x="${f1(x0)}" y="${f1((y0 + y1) / 2 - H)}" width="${f1(x1 - x0)}" height="${f1((y1 - y0) / 2)}" fill="#4C5C7A" opacity="0.45"/><path d="M${f1(x0)} ${f1((y0 + y1) / 2 - H)} L${f1(x1)} ${f1((y0 + y1) / 2 - H)}" ${line(sw)}/>`
        : `<rect x="${f1((x0 + x1) / 2)}" y="${f1(y0 - H)}" width="${f1((x1 - x0) / 2)}" height="${f1(y1 - y0)}" fill="#4C5C7A" opacity="0.45"/><path d="M${f1((x0 + x1) / 2)} ${f1(y0 - H)} L${f1((x0 + x1) / 2)} ${f1(y1 - H)}" ${line(sw)}/>`;
      return b + R(x0, y0 - H, x1 - x0, y1 - y0, 'none');
    };
    o += block(PLAN.main) + block(PLAN.middle, true) + block(PLAN.west) + block(PLAN.east);
    // low courtyard wall with the gatehouse
    o += `<path d="M${f1(qx0)} ${f1(qy1)} L${f1(qx1)} ${f1(qy1)}" ${line(sw * 3)}/><path d="M${f1(qx0)} ${f1(qy1)} L${f1(qx1)} ${f1(qy1)}" stroke="${C.stone}" stroke-width="${f1(sw * 1.8)}"/>`;
    if (opts.gate !== false) {
      const [gx, gy] = to(580, 660);
      o += R(gx - 20 * k, gy - 30 * k, 40 * k, 34 * k, C.stone) + `<path d="M${f1(gx - 24 * k)} ${f1(gy - 30 * k)} L${f1(gx)} ${f1(gy - 50 * k)} L${f1(gx + 24 * k)} ${f1(gy - 30 * k)} Z" fill="${C.roof}" ${line(sw)}/>`;
      if (k > 0.3) o += `<path d="M${f1(gx - 8 * k)} ${f1(gy + 4 * k)} L${f1(gx - 8 * k)} ${f1(gy - 10 * k)} Q${f1(gx)} ${f1(gy - 19 * k)} ${f1(gx + 8 * k)} ${f1(gy - 10 * k)} L${f1(gx + 8 * k)} ${f1(gy + 4 * k)} Z" fill="${C.woodDark}" ${line(sw * 0.8)}/>`;
    }
    // centre tower on the main hall, with the flag
    const [mx, my] = to(500, 160);
    o += R(mx - 12 * k, my - 46 * k, 24 * k, 40 * k, C.stone) + `<path d="M${f1(mx - 16 * k)} ${f1(my - 46 * k)} L${f1(mx)} ${f1(my - 82 * k)} L${f1(mx + 16 * k)} ${f1(my - 46 * k)} Z" fill="${C.roof}" ${line(sw)}/>` +
      `<path d="M${f1(mx)} ${f1(my - 82 * k)} l0 ${f1(-12 * k)}" ${line(sw * 0.8)}/><path d="M${f1(mx)} ${f1(my - 94 * k)} l${f1(13 * k)} ${f1(5 * k)} l${f1(-13 * k)} ${f1(5 * k)} Z" fill="${C.rasp}" ${line(sw * 0.6)}/>`;
    // the two round towers at the north corners: Stjärntornet (slate) and Istornet (ice)
    const tower = ([px, py, pr], ice) => {
      const [cx, cy] = to(px, py), rr = pr * S, Ht = 90 * k, cone = 58 * k;
      let t = '';
      if (ice) t += `<ellipse cx="${f1(cx)}" cy="${f1(cy - Ht * 0.6)}" rx="${f1(rr * 2)}" ry="${f1(Ht)}" fill="${C.ice}" opacity="0.55"/>`;
      const wall = ice ? C.ice : C.stone, roof = ice ? C.ice2 : C.roof;
      t += `<path d="M${f1(cx - rr)} ${f1(cy - Ht)} L${f1(cx - rr)} ${f1(cy)} A${f1(rr)} ${f1(rr * 0.4)} 0 0 0 ${f1(cx + rr)} ${f1(cy)} L${f1(cx + rr)} ${f1(cy - Ht)} Z" fill="${wall}" ${line(sw)}/>`;
      if (ice) t += `<path d="M${f1(cx - rr * 0.4)} ${f1(cy - 8 * k)} L${f1(cx - rr * 0.3)} ${f1(cy - Ht + 10 * k)}" stroke="#fff" stroke-width="${f1(3 * k)}" stroke-linecap="round"/>`;
      else t += `<path d="M${f1(cx + rr * 0.25)} ${f1(cy - Ht)} L${f1(cx + rr * 0.25)} ${f1(cy + rr * 0.38)} A${f1(rr)} ${f1(rr * 0.4)} 0 0 0 ${f1(cx + rr - sw)} ${f1(cy)} L${f1(cx + rr - sw)} ${f1(cy - Ht)} Z" fill="${C.stoneShade}"/>`;
      if (k > 0.3) for (const f of [0.32, 0.62]) t += `<rect x="${f1(cx - 5 * k)}" y="${f1(cy - Ht * f - 7 * k)}" width="${f1(10 * k)}" height="${f1(14 * k)}" rx="${f1(5 * k)}" fill="${ice ? C.ice3 : C.yellow}" ${line(sw * 0.6)}/>`;
      t += `<ellipse cx="${f1(cx)}" cy="${f1(cy - Ht)}" rx="${f1(rr)}" ry="${f1(rr * 0.4)}" fill="${wall}" ${line(sw)}/>`;
      t += `<path d="M${f1(cx - rr - 4 * k)} ${f1(cy - Ht)} Q${f1(cx)} ${f1(cy - Ht + rr * 0.5)} ${f1(cx + rr + 4 * k)} ${f1(cy - Ht)} L${f1(cx)} ${f1(cy - Ht - cone)} Z" fill="${roof}" ${line(sw)}/>`;
      t += `<path d="M${f1(cx)} ${f1(cy - Ht - cone)} l0 ${f1(-10 * k)}" ${line(sw * 0.8)}/>`;
      t += ice ? snowflake(cx, cy - Ht - cone - 16 * k, Math.max(3, 7 * k)) : `<path d="M${f1(cx)} ${f1(cy - Ht - cone - 10 * k)} l${f1(13 * k)} ${f1(5 * k)} l${f1(-13 * k)} ${f1(5 * k)} Z" fill="${C.rasp}" ${line(sw * 0.6)}/>`;
      return t;
    };
    o += tower(PLAN.star, false) + tower(PLAN.ice, true);
    return o;
  }
  /** The castle centred on (x, y), S map pixels per plan unit (levels 1-3). */
  function castleAt(x, y, S, opts) {
    return castleView(S, x - (CENTER[0] - 120) * S, y - (CENTER[1] - 160) * S, opts);
  }

  // =============== LEVEL 4 ===============
  const S4 = 0.6, X4 = 300, Y4 = 190;
  const toL4 = (x, y) => [X4 + (x - 120) * S4, Y4 + (y - 160) * S4];
  function levelCastle() {
    const r = rng(44);
    let o = `<g clip-path="url(#clip-castle)"><rect width="1000" height="700" fill="#FBFAF4"/>`;
    // north: the wooded hillside behind the castle, as on level 3
    o += `<path d="${smooth([[-20, -20], [1020, -20], [1020, 120], [860, 136], [700, 104], [540, 118], [380, 98], [220, 116], [-20, 104]])}" fill="${C.tree}" opacity="0.35"/>`;
    for (let i = 0; i < 34; i++) {
      const x = 330 + i * 20 + r() * 10, y = 26 + r() * 46;
      if (x < 820) o += spruce(x, y, 0.6);
    }
    for (const [x, y] of [[50, 380], [86, 440], [40, 510]]) o += spruce(x, y, 0.75);
    // south: the fjord (the harbour lies south-east, beyond the right edge)
    const water = [[-20, 584], [80, 600], [180, 630], [300, 656], [460, 668], [620, 664], [780, 650], [900, 630], [1020, 612], [1020, 720], [-20, 720]];
    o += P(smooth(water), C.sea, 2.4);
    // the rocky rise the castle stands on
    const rim = [[200, 126], [460, 116], [720, 116], [900, 156], [936, 300], [916, 470], [866, 566], [760, 636], [600, 664], [420, 664], [300, 648], [200, 612], [148, 520], [138, 380], [150, 240]];
    const top = [[214, 140], [460, 130], [716, 130], [886, 168], [920, 300], [900, 460], [852, 552], [752, 618], [600, 644], [424, 644], [306, 630], [214, 598], [166, 516], [156, 380], [168, 250]];
    o += P(smooth(rim), C.rock, 2.4);
    o += waves(r, 22, [10, 600, 980, 100], (x, y) => !inPoly(x, y, water) || inPoly(x, y, rim));
    o += `<path d="${smooth(top)}" fill="${C.snow}"/><path d="${smooth(top)}" fill="url(#dots-castle)" opacity="0.4"/>`;
    for (const [x, y] of [[180, 560], [250, 626], [420, 652], [620, 652], [800, 610], [900, 520]]) o += `<path d="M${x} ${y} l10 -6 l8 6" fill="none" stroke="${C.rockShade}" stroke-width="2" stroke-linecap="round"/>`;
    // the town edge to the east
    for (let i = 0; i < 5; i++) o += house(972, 150 + i * 44, ['#F2C14E', '#D9577A', '#3FB0A8', '#C8453C', '#96D4F4'][i], 1.1);
    // Slottsbacken: up from the square, round the east wing, in through the gate
    const road = 'M1020 560 Q900 566 820 540 Q720 506 600 508';
    o += `<path d="${road}" fill="none" stroke="${C.stoneShade}" stroke-width="26" stroke-linecap="round"/><path d="${road}" fill="none" stroke="${C.stone}" stroke-width="21" stroke-linecap="round"/>`;
    // Kälkbacken on the west slope
    o += P('M826 140 Q846 64 896 58 Q946 56 966 140 Z', C.snow, 2) + `<path d="M896 58 Q946 56 966 140 L930 140 Q928 84 896 58 Z" fill="${C.shade}"/>` + P('M826 140 Q846 64 896 58 Q946 56 966 140 Z', 'none', 2) +
      `<path d="M888 64 Q858 96 846 134" fill="none" stroke="${C.ice2}" stroke-width="3" stroke-dasharray="1 6" stroke-linecap="round"/>` + rect(846, 122, 16, 6, C.red, 2, 1.4);
    // kitchen garden, outside the kitchen in the west wing
    for (let i = 0; i < 3; i++) o += rect(200 + i * 28, 252, 20, 46, '#C9A57A', 3, 1.6) + `<path d="M${208 + i * 28} 262 l0 26 M${216 + i * 28} 262 l0 26" stroke="${C.treeShade}" stroke-width="3" stroke-dasharray="3 5"/>`;
    // the castle garden, between the courtyard wall and the cliff
    o += `<ellipse cx="440" cy="562" rx="54" ry="22" fill="${C.ice}" ${ol(2)}/>` + `<path d="M414 558 q10 -4 20 0 M450 568 q10 -4 20 0" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    for (const [x, y, w] of [[300, 534, 60], [330, 606, 70], [700, 586, 60]]) o += rect(x - w / 2, y - 8, w, 16, C.treeShade, 8, 1.8);
    for (const [x, y] of [[250, 540], [370, 532], [520, 540], [640, 590], [380, 614]]) o += roundTree(x, y, 0.8, C.tree) + circ(x - 4, y - 18, 2.2, C.red, 0) + circ(x + 5, y - 22, 2.2, C.red, 0);
    // stables by the road
    o += rect(830, 386, 104, 48, C.red, 3, 2.2) + P('M826 386 L850 362 L914 362 L938 386 Z', C.roof, 2) + [842, 870, 898].map((x) => P(`M${x} 434 L${x} 410 Q${x + 9} 402 ${x + 18} 410 L${x + 18} 434 Z`, C.woodDark, 1.4)).join('');
    // lookout terrace on the cliff edge
    o += P('M636 616 Q690 646 744 612 L736 602 Q690 632 644 604 Z', C.stone, 1.8);
    // cliff stairs, jetty and boathouse
    const stairs = 'M330 588 L280 604 L306 622 L246 640 L272 656 L190 676';
    o += `<path d="${stairs}" fill="none" stroke="${C.stoneShade}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><path d="${stairs}" fill="none" stroke="${C.stone}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 3"/>`;
    o += rect(46, 664, 150, 12, C.wood, 2, 2) + house(64, 664, C.red, 1.1, C.woodDark) + boat(150, 694, 0.8, C.ice3);
    // the castle, from the same footprint as the floor plans
    o += castleView(S4, X4, Y4);
    // the secret passage: from the ice cellar under the west wing, out through the rock to the jetty
    const [sx, sy] = toL4(120, 435);
    o += `<path d="M${f1(sx)} ${f1(sy)} Q196 372 178 470 Q164 600 120 664" fill="none" stroke="${C.rasp}" stroke-width="3" stroke-dasharray="4 8" stroke-linecap="round" opacity="0.85"/>`;
    o += drawPlaces('castle');
    o += label('… hemliga gången', 112, 560, { size: 11, stroke: C.rasp, opacity: 0.9 });
    o += edgeArrow(930, 590, 'ner till Stortorget', '→') + compass(930, 660, 0.6) + `</g>`;
    return o + frame(nm('{castle}'), 'The castle and its grounds', 4);
  }

  // =============== LEVEL 5: ONE FLOOR PLAN PER FLOOR ===============
  const TINT = { kallaren: '#E6E6F7', botten: '#FBF1D6', over: '#FBE3EA', torn: '#D8F1EF' };
  const HALL = { kallaren: '#F2F2FB', botten: '#FFF9EC', over: '#FFF3F6', torn: '#D8F1EF' }; // corridor floors
  const FLOOR_ORDER = ['torn', 'over', 'botten', 'kallaren']; // top to bottom, for the little stack
  // Extra doors (outside doors and between rooms); every room also gets a door onto its corridor.
  const EXTRA_DOORS = {
    kallaren: [[500, 400, 'h'], [120, 435, 'v']],
    botten: [[500, 400, 'h', 46], [360, 350, 'v', 40], [640, 350, 'v', 40], [240, 300, 'h', 44], [760, 300, 'h', 44], [360, 600, 'v'], [640, 600, 'v'], [120, 238, 'v'], [475, 160, 'h']],
    over: [[470, 350, 'v'], [555, 400, 'h', 40]],
    torn: [],
  };
  // Stairs: the grand staircase (ground -> upper -> attic) and the cellar stair from the kitchen.
  const STAIRS = {
    kallaren: [[290, 198, 34, 52, 'upp', 'up', true]],
    botten: [[368, 330, 38, 64, 'upp', 'up'], [290, 198, 34, 52, 'ner', 'down', true]],
    over: [[368, 330, 38, 64, 'ner · upp', 'both']],
    torn: [[368, 330, 38, 64, 'ner', 'down']],
  };

  // Every room gets a door onto the corridor it sits beside.
  function corridorDoor(p) {
    if (p.corridor || p.circ || p.rects || p.secret || p.id === 'balkongen') return null;
    const [x, y, w, h] = p.rect, cx = x + w / 2, cy = y + h / 2;
    if (h >= 300 && w >= 200) return null; // the great halls have their own double doors
    if (y === 160) return [cx, 260, 'h'];
    if (y === 300 && x >= 360 && x + w <= 640) return p.id === 'balsalen' ? null : [cx, 300, 'h'];
    if (x === 120) return [220, cy, 'v'];
    if (x === 260) return [260, cy, 'v'];
    if (x === 640) return [740, cy, 'v'];
    if (x === 780) return [780, cy, 'v'];
    return null;
  }
  function windows(rooms, fid) {
    const w = [];
    const along = (a0, a1, step = 90) => { const n = Math.max(1, Math.round((a1 - a0) / step)); return Array.from({ length: n }, (_, i) => a0 + ((i + 0.5) * (a1 - a0)) / n); };
    for (const p of rooms) {
      if (!p.rect || p.corridor) continue;
      const [x, y, rw, rh] = p.rect;
      if (y === 160) for (const cx of along(Math.max(x, 190), Math.min(x + rw, 810))) w.push([cx, 160, 'h']);
      if (x === 120 && y >= 300) for (const cy of along(y, y + rh)) w.push([120, cy, 'v']);
      if (x + rw === 880 && y >= 300) for (const cy of along(y, y + rh)) w.push([880, cy, 'v']);
      if (y + rh === 660) for (const cx of along(x, x + rw, 100)) w.push([cx, 660, 'h']);
      if (x + rw === 360 && y + rh > 400) for (const cy of along(Math.max(y, 400) + 10, y + rh - 80)) w.push([360, cy, 'v']);
      if (x === 640 && y + rh > 400) for (const cy of along(Math.max(y, 400) + 10, y + rh - 80)) w.push([640, cy, 'v']);
    }
    w.push([120, 280, 'v'], [880, 280, 'v']);
    if (fid !== 'botten') w.push([240, 660, 'h'], [760, 660, 'h']);
    return w;
  }

  function levelFloor(fid) {
    const fl = W.floors.find((f) => f.id === fid);
    const rooms = W.places.filter((p) => p.level === `floor-${fid}`);
    const tint = TINT[fid], hall = HALL[fid];
    let o = `<g clip-path="url(#clip-floor-${fid})">`;
    o += fid === 'kallaren'
      ? `<rect width="1000" height="700" fill="#EDE3D3"/><rect width="1000" height="700" fill="url(#dots-floor-${fid})" opacity="0.9"/>`
      : `<rect width="1000" height="700" fill="#F7FBFF"/>`;
    // the courtyard (outside, so only above ground)
    const [qx, qy, qw, qh] = PLAN.yard;
    if (fid !== 'kallaren') {
      o += rect(qx, qy, qw, qh, fid === 'botten' ? C.stone : '#EEF4FA', 0, 0) + `<rect x="${qx}" y="${qy}" width="${qw}" height="${qh}" fill="url(#dots-floor-${fid})" opacity="0.6"/>`;
      if (fid === 'botten') {
        o += circ(PLAN.well[0], PLAN.well[1], 20, C.stoneShade, 2.4) + circ(PLAN.well[0], PLAN.well[1], 10, '#4A4F8C', 1.6);
        o += `<text x="500" y="470" text-anchor="middle" font-size="16" fill="#8C8778">Borggården</text><text x="500" y="648" text-anchor="middle" font-size="12" fill="#8C8778">↓ porten och trädgården</text>`;
      } else o += `<text x="500" y="540" text-anchor="middle" font-size="13" fill="#9BA6C4">${fid === 'over' ? 'öppet ner mot Borggården' : 'Borggården, långt ner'}</text>`;
    }
    // corridors: one floor for the main corridor and both wing corridors (attic: all one room)
    if (fid !== 'torn') for (const [x, y, w, h] of corridorsOn(fid)) o += rect(x, y, w, h, hall, 0, 0);
    if (fid !== 'torn') o += runner(fid);
    // room floors
    const shapes = (p) => (p.rects ? p.rects : p.rect ? [p.rect] : []);
    for (const p of rooms) {
      if (p.corridor) continue;
      const fill = p.secret ? '#FFF0F4' : p.id === 'istornet' ? C.ice : tint;
      o += `<g class="place" data-id="${p.id}">`;
      if (p.circ) o += circ(p.circ[0], p.circ[1], p.circ[2], fill, 0);
      for (const [x, y, w, h] of shapes(p)) o += rect(x, y, w, h, fill, 0, 0);
      o += `</g>`;
    }
    // the corridors are places too: an invisible hit area so they can be tapped
    for (const p of rooms.filter((q) => q.corridor)) {
      const [x, y, w, h] = p.rect;
      o += `<g class="place" data-id="${p.id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="transparent"/>` +
        corridorsOn(fid).slice(1).map(([cx, cy, cw, ch]) => `<rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" fill="transparent"/>`).join('') + `</g>`;
    }
    // towers below the top floor: a spiral stair (in the cellar, solid foundations)
    if (fid !== 'torn') for (const [cx, cy, cr] of [PLAN.ice, PLAN.star]) {
      const ice = cx === PLAN.ice[0];
      const tx = ice ? cx - 8 : cx + 8, anchor = ice ? 'end' : 'start', ty = cy + cr + 26;
      if (fid === 'kallaren') o += circ(cx, cy, cr, '#D9CFBF', 7) + `<path d="M${cx - cr * 0.6} ${cy - cr * 0.6} L${cx + cr * 0.6} ${cy + cr * 0.6} M${cx - cr * 0.6} ${cy + cr * 0.6} L${cx + cr * 0.6} ${cy - cr * 0.6}" stroke="#B9AE9A" stroke-width="3"/>` + `<text x="${tx}" y="${ty}" text-anchor="${anchor}" font-size="11" fill="#7D7466">${ice ? 'Istornets' : 'Stjärntornets'} grund</text>`;
      else o += circ(cx, cy, cr, ice ? C.ice : tint, 7) + spiral(cx, cy, cr * 0.7) + `<text x="${tx}" y="${ty}" text-anchor="${anchor}" font-size="12" fill="${C.navy}">${ice ? 'Istornet ↑' : 'Stjärntornet ↑'}</text>`;
    }
    // walls: every room outline (corridors get theirs from the rooms beside them), then the outside wall
    for (const p of rooms) {
      if (p.corridor) continue;
      const dash = p.secret ? 'stroke-dasharray="10 7"' : '';
      if (p.circ) o += circ(p.circ[0], p.circ[1], p.circ[2], 'none', 6, dash);
      else if (!p.rects) for (const [x, y, w, h] of shapes(p)) o += rect(x, y, w, h, 'none', 0, p.secret ? 4 : 6, dash);
    }
    if (fid === 'kallaren') o += rect(486, 396, 28, 96, tint, 0, 0) + `<path d="M486 400 L486 492 M514 400 L514 492" ${ol(5)}/>`;
    o += `<path d="${OUTLINE}" fill="none" ${ol(11)}/>`;
    if (fid !== 'kallaren') for (const [x, y, d] of windows(rooms, fid)) o += d === 'h' ? rect(x - 14, y - 3, 28, 6, C.ice2, 2, 0) : rect(x - 3, y - 14, 6, 28, C.ice2, 2, 0);
    const doors = rooms.map(corridorDoor).filter(Boolean).concat(EXTRA_DOORS[fid]);
    for (const [x, y, d, w = 26] of doors) o += door(x, y, d, w, fid === 'kallaren' && d === 'h' && y === 400 ? tint : hall);
    for (const s of STAIRS[fid]) o += stair(...s);
    if (fid === 'torn') for (const p of rooms.filter((q) => q.circ)) o += circ(p.circ[0], p.circ[1], p.circ[2], 'none', 9);
    // furniture and names
    for (const p of rooms) {
      const box = p.circ ? [p.circ[0] - p.circ[2], p.circ[1] - p.circ[2], p.circ[2] * 2, p.circ[2] * 2] : p.rects ? p.rects[0] : p.rect;
      const [x, y, w, h] = box;
      o += `<g class="place" data-id="${p.id}">` + furniture(p.id, x, y, w, h) + roomName(p, fid, x, y, w, h) + `</g>`;
    }
    o += floorStack(fid);
    o += compass(950, 600, 0.55);
    o += `<text x="26" y="684" font-size="12" fill="#5A5E8C">streckad = hemlig · dashed = secret · blå streck = fönster</text>`;
    o += `</g>`;
    return o + frame(fl.name, `${nm('Inne i {castle}')} · ${fl.en}`, 5);
  }

  // A long striped rug down every corridor: the corridors read as one connected path.
  function runner(fid) {
    const col = { kallaren: '#C9C6E6', botten: '#E8B9A8', over: '#F2B8C9' }[fid];
    const wings = fid === 'botten' ? '' : `<rect x="233" y="287" width="14" height="356" rx="4" fill="${col}"/><rect x="753" y="287" width="14" height="356" rx="4" fill="${col}"/>`;
    return `<g opacity="0.75"><rect x="140" y="273" width="720" height="14" rx="4" fill="${col}"/>${wings}</g>`;
  }

  function roomName(p, fid, x, y, w, h) {
    const name = nm(p.name);
    if (p.id === 'hemliga-gangen') return `<text x="112" y="${y + h + 20}" text-anchor="end" font-size="11.5" fill="#B8405F">Hemliga gången</text><text x="112" y="${y + h + 34}" text-anchor="end" font-size="10.5" fill="#B8405F">↙ till bryggan</text>`;
    if (p.id === 'hemliga-trappan') return `<text x="${x}" y="${y - 22}" font-size="11.5" fill="#B8405F">Hemliga trappan</text><text x="${x}" y="${y - 8}" font-size="10.5" fill="#B8405F">↓ familjerummet</text>`;
    if (p.corridor) return `<text x="${p.rect[0] + 120}" y="${p.rect[1] + 26}" font-size="13" fill="#5A5E8C" font-style="italic">${esc(name)}</text>`;
    if (p.circ && fid === 'torn') { const left = p.circ[0] < 500; return `<text x="${p.circ[0] + (left ? -8 : 8)}" y="${p.circ[1] + p.circ[2] + 26}" text-anchor="${left ? 'end' : 'start'}" font-size="14" fill="${C.navy}">${esc(name)}</text>`; }
    if (p.circ) return `<text x="${p.circ[0]}" y="${p.circ[1] + p.circ[2] + 20}" text-anchor="middle" font-size="13" fill="${C.navy}">${esc(name)}</text>`;
    if (h < 50) return `<text x="${x + 10}" y="${y + h / 2 + 5}" font-size="12" fill="${C.navy}">${esc(name)}</text>`;
    // fit the name to the room, on two lines if it is long
    const shift = (x === 120 && y === 160 ? 24 : 0) - (x + w === 880 && y === 160 ? 24 : 0);
    const room = w - 12 - 2 * Math.abs(shift), cx = x + w / 2 + shift;
    let size = Math.min(14, room / (name.length * 0.58));
    if (size >= 10.5) return `<text x="${f1(cx)}" y="${y + 22}" text-anchor="middle" font-size="${f1(size)}" fill="${C.navy}">${esc(name)}</text>`;
    const words = name.split(' '), cut = Math.ceil(words.length / 2);
    const [a, b] = [words.slice(0, cut).join(' '), words.slice(cut).join(' ')];
    size = Math.min(13, room / (Math.max(a.length, b.length) * 0.58));
    return `<text x="${f1(cx)}" y="${y + 19}" text-anchor="middle" font-size="${f1(size)}" fill="${C.navy}">${esc(a)}</text><text x="${f1(cx)}" y="${f1(y + 21 + size)}" text-anchor="middle" font-size="${f1(size)}" fill="${C.navy}">${esc(b)}</text>`;
  }

  function door(x, y, d, w, floor) {
    const gap = d === 'h' ? rect(x - w / 2, y - 7, w, 14, floor, 0, 0) : rect(x - 7, y - w / 2, 14, w, floor, 0, 0);
    const swing = d === 'h'
      ? `<path d="M${x - w / 2} ${y} L${x - w / 2} ${y - w * 0.7} A${w * 0.7} ${w * 0.7} 0 0 1 ${x - w / 2 + w * 0.7} ${y}" fill="none" stroke="${C.navy}" stroke-width="1.5" stroke-dasharray="3 3"/>`
      : `<path d="M${x} ${y - w / 2} L${x + w * 0.7} ${y - w / 2} A${w * 0.7} ${w * 0.7} 0 0 1 ${x} ${y - w / 2 + w * 0.7}" fill="none" stroke="${C.navy}" stroke-width="1.5" stroke-dasharray="3 3"/>`;
    return gap + swing;
  }
  function stair(x, y, w, h, text, dir, labelLeft) {
    let s = rect(x, y, w, h, '#FFFFFF', 3, 2);
    for (let yy = y + 8; yy < y + h - 3; yy += 8) s += `<path d="M${x + 3} ${yy} L${x + w - 3} ${yy}" stroke="${C.navy}" stroke-width="1.3"/>`;
    const ax = x + w / 2;
    if (dir === 'up' || dir === 'both') s += `<path d="M${ax} ${y + h - 6} L${ax} ${y + 10}" ${ol(2.2)}/><path d="M${ax - 5} ${y + 18} L${ax} ${y + 9} L${ax + 5} ${y + 18}" fill="none" ${ol(2.2)}/>`;
    if (dir === 'down') s += `<path d="M${ax} ${y + 8} L${ax} ${y + h - 10}" ${ol(2.2)}/><path d="M${ax - 5} ${y + h - 18} L${ax} ${y + h - 9} L${ax + 5} ${y + h - 18}" fill="none" ${ol(2.2)}/>`;
    return s + (labelLeft ? `<text x="${x - 5}" y="${y + h - 4}" text-anchor="end" font-size="10.5" fill="#5A5E8C">${text}</text>` : `<text x="${ax + w / 2 + 6}" y="${y + h - 4}" font-size="10.5" fill="#5A5E8C">${text}</text>`);
  }
  function spiral(cx, cy, r) {
    let s = circ(cx, cy, r, '#FFFFFF', 1.6);
    for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5; s += `<path d="M${f1(cx + Math.cos(a) * 6)} ${f1(cy + Math.sin(a) * 6)} L${f1(cx + Math.cos(a) * r)} ${f1(cy + Math.sin(a) * r)}" stroke="${C.navy}" stroke-width="1.2"/>`; }
    return s + circ(cx, cy, 6, C.navy, 0);
  }
  function floorStack(fid) {
    let s = `<g><text x="760" y="36" text-anchor="middle" font-size="12" fill="#5A5E8C">våningar</text>`;
    FLOOR_ORDER.forEach((f, i) => {
      const on = f === fid, y = 44 + i * 20;
      s += rect(706, y, 108, 16, on ? C.rasp : TINT[f], 4, 1.6) + `<text x="760" y="${y + 12}" text-anchor="middle" font-size="10.5" fill="${on ? '#FFFFFF' : C.navy}">${esc(W.floors.find((q) => q.id === f).name)}</text>`;
    });
    return s + `</g>`;
  }

  // Furniture: a small picture per room, drawn below its name.
  function furniture(id, x, y, w, h) {
    const cx = x + w / 2, cy = y + h / 2 + 12;
    const bed = (bx, by, col, bw = 34, bh = 24) => rect(bx, by, bw, bh, col, 6, 1.6) + rect(bx, by, bw, 9, '#fff', 4, 1.3);
    const shelf = (sx, sy, n, cols) => Array.from({ length: n }, (_, i) => rect(sx + i * 8, sy, 6, 20, cols[i % cols.length], 1, 1)).join('');
    switch (id) {
      case 'gamla-forradet': return rect(cx - 30, cy - 34, 40, 26, C.wood, 3, 1.8) + rect(cx - 26, cy + 10, 50, 8, C.red, 2, 1.6) + `<path d="M${cx - 26} ${cy + 18} q-6 10 6 12 M${cx + 24} ${cy + 18} q6 10 -6 12" fill="none" ${ol(1.6)}/>` + circ(cx + 24, cy - 26, 9, C.yellow, 1.4) + rect(x + 6, 404, 22, 22, '#C9A57A', 2, 1.4) + rect(x + 6, 444, 22, 22, '#C9A57A', 2, 1.4);
      case 'matkallaren': return [0, 1, 2, 3].map((i) => circ(cx - 54 + i * 36, cy + 14, 12, C.wood, 1.8)).join('') + `<path d="M${cx - 70} ${cy - 10} l140 0" ${ol(2.2)}/>` + [0, 1, 2, 3, 4, 5].map((i) => rect(cx - 66 + i * 23, cy - 22, 11, 12, [C.rasp, C.yellow, C.orange, C.red][i % 4], 2, 1.2)).join('');
      case 'vedboden': return [0, 1, 2].map((r) => [0, 1, 2, 3, 4, 5].map((i) => circ(cx - 55 + i * 22 + (r % 2) * 11, cy + 18 - r * 15, 8, '#C9A57A', 1.5) + circ(cx - 55 + i * 22 + (r % 2) * 11, cy + 18 - r * 15, 3, C.wood, 0)).join('')).join('');
      case 'saftkallaren': return `<path d="M${cx - 70} ${cy + 18} l140 0" ${ol(2.2)}/>` + [0, 1, 2, 3, 4, 5, 6].map((i) => rect(cx - 64 + i * 19, cy - 8, 10, 26, [C.rasp, '#F6E7B0', C.red][i % 3], 3, 1.3)).join('');
      case 'iskallaren': return rect(x + 70, cy, 20, 18, '#fff', 2, 1.5) + rect(x + 92, cy, 20, 18, C.ice, 2, 1.5) + rect(x + 81, cy - 18, 20, 18, C.ice, 2, 1.5) + rect(x + 124, cy + 4, 20, 18, '#fff', 2, 1.5) + rect(x + 146, cy + 4, 20, 18, C.ice, 2, 1.5) + `<ellipse cx="${x + 220}" cy="${cy + 14}" rx="30" ry="9" fill="${C.ice2}" opacity="0.7"/>`;
      case 'potatiskallaren': return [0, 1, 2].map((i) => P(`M${cx - 36 + i * 26} ${cy + 26} q-10 -2 -8 -18 q2 -10 8 -10 q6 0 8 10 q2 16 -8 18 Z`, '#C9A57A', 1.5)).join('') + `<path d="M${cx + 20} ${cy - 6} l14 -4 l-2 10 Z" fill="${C.orange}" ${ol(1.2)}/>`;
      case 'julforradet': return rect(cx - 30, cy - 46, 34, 28, C.red, 3, 1.8) + `<path d="M${cx - 13} ${cy - 46} l0 28 M${cx - 30} ${cy - 32} l34 0" stroke="${C.yellow}" stroke-width="4"/>` + P(`M${cx + 18} ${cy - 10} l6 12 l13 2 l-10 9 l3 13 l-12 -6 l-12 6 l3 -13 l-10 -9 l13 -2 Z`, C.yellow, 1.6);
      case 'sommarforradet': return P(`M${cx - 30} ${cy - 40} Q${cx} ${cy - 70} ${cx + 30} ${cy - 40} Z`, C.rasp, 1.6) + `<path d="M${cx} ${cy - 40} l0 50" ${ol(2)}/>` + P(`M${cx - 20} ${cy + 40} l20 -26 l20 26 l-20 26 Z`, C.yellow, 1.6) + `<path d="M${cx} ${cy + 92} q10 10 0 20 q-10 10 0 20" fill="none" stroke="${C.teal}" stroke-width="2"/>`;
      case 'skidforradet': return [0, 1, 2].map((i) => `<path d="M${cx - 24 + i * 20} ${cy - 70} L${cx - 24 + i * 20} ${cy + 30} q0 10 8 8" fill="none" stroke="${[C.red, C.ice3, C.yellow][i]}" stroke-width="5" stroke-linecap="round"/>`).join('') + rect(cx - 26, cy + 60, 52, 10, C.red, 3, 1.6) + `<path d="M${cx - 26} ${cy + 70} q-6 10 6 12 M${cx + 26} ${cy + 70} q6 10 -6 12" fill="none" ${ol(1.6)}/>`;
      case 'brunnskammaren': return circ(x + w / 2, y + h / 2, 12, '#4A4F8C', 1.8);
      case 'hemliga-gangen': return `<path d="M${x + 6} ${y + h / 2} L${x + w - 4} ${y + h / 2}" stroke="${C.rasp}" stroke-width="2.4" stroke-dasharray="3 6"/>` + circ(x + 22, y + h / 2, 4, C.yellow, 1.2);
      case 'stora-salen': return rect(cx - 16, y + 52, 32, h - 92, C.wood, 10, 1.8) + Array.from({ length: 9 }, (_, i) => circ(cx - 28, y + 70 + i * 28, 6, C.stoneShade, 1.2) + circ(cx + 28, y + 70 + i * 28, 6, C.stoneShade, 1.2)).join('') + rect(x + 8, y + 130, 24, 70, C.stoneShade, 3, 1.8) + P(`M${x + 14} ${y + 180} q6 -16 12 0 Z`, C.orange, 1.2) + [0, 1, 2].map((i) => circ(cx, y + 90 + i * 100, 10, C.yellow, 1.4) + circ(cx, y + 90 + i * 100, 4, '#fff', 1)).join('');
      case 'arbetsrummet': return rect(cx - 60, cy - 4, 56, 24, C.wood, 3, 1.6) + circ(cx + 40, cy + 6, 16, C.ice, 1.6) + `<path d="M${cx + 24} ${cy + 6} l32 0 M${cx + 40} ${cy - 10} q8 16 0 32" fill="none" ${ol(1.2)}/>` + `<path d="M${cx - 50} ${cy - 2} l14 -14" ${ol(1.6)}/>`;
      case 'tronsalen': return `<path d="M${cx} ${y + 40} L${cx} ${y + h - 78}" stroke="${C.rasp}" stroke-width="36" opacity="0.45"/>` + rect(cx - 70, y + h - 84, 140, 52, C.stoneShade, 6, 1.8) + [-28, 28].map((d) => P(`M${cx + d - 20} ${y + h - 44} L${cx + d - 20} ${y + h - 80} Q${cx + d} ${y + h - 96} ${cx + d + 20} ${y + h - 80} L${cx + d + 20} ${y + h - 44} Z`, C.ice2, 2) + snowflake(cx + d, y + h - 70, 8) + rect(cx + d - 22, y + h - 48, 44, 9, C.yellow, 3, 1.6)).join('') + [0, 1, 2, 3].map((i) => P(`M${x + 16} ${y + 50 + i * 60} l18 0 l0 34 l-9 -7 l-9 7 Z`, [C.rasp, C.ice3][i % 2], 1.4) + P(`M${x + w - 34} ${y + 50 + i * 60} l18 0 l0 34 l-9 -7 l-9 7 Z`, [C.ice3, C.rasp][i % 2], 1.4) + circ(cx - 60, y + 66 + i * 60, 7, C.stone, 1.4) + circ(cx + 60, y + 66 + i * 60, 7, C.stone, 1.4)).join('');
      case 'entrehallen': return `<path d="M${cx} ${y + h - 6} L${cx} ${cy - 6}" stroke="${C.rasp}" stroke-width="22" opacity="0.45"/>` + circ(cx + 70, cy, 13, C.yellow, 1.6) + circ(cx + 70, cy, 5, '#fff', 1.2);
      case 'koket': return rect(x + 62, y + 52, 42, 30, C.roof, 4, 1.8) + circ(x + 74, y + 62, 4, C.orange, 0) + circ(x + 92, y + 62, 4, C.orange, 0) + rect(x + 112, y + 58, 44, 20, C.wood, 4, 1.6) + circ(x + 134, y + 54, 7, '#D9822E', 1.3);
      case 'kapprummet': return `<path d="M${x + 12} ${y + 40} l${w - 24} 0" ${ol(2)}/>` + [0, 1, 2].map((i) => circ(x + 30 + i * 25, y + 48, 6, [C.rasp, C.ice2, C.yellow][i], 1.2)).join('') + [0, 1, 2].map((i) => P(`M${x + 20 + i * 26} ${y + 88} l0 -14 q8 0 8 8 l6 0 l0 6 Z`, [C.wood, C.red, C.teal][i], 1.4)).join('');
      case 'skafferiet': return shelf(cx - 30, cy - 6, 8, [C.yellow, '#C9A57A', C.orange, '#F6E7B0']);
      case 'matsalen': return circ(cx, cy + 4, 16, C.wood, 1.8) + [0, 1, 2, 3].map((i) => circ(cx + Math.cos(i * 1.57) * 26, cy + 4 + Math.sin(i * 1.57) * 26, 5, C.stoneShade, 1.2)).join('');
      case 'verkstaden': return rect(cx - 36, cy - 2, 72, 16, C.wood, 2, 1.6) + `<path d="M${cx - 24} ${cy - 2} l8 -16 M${cx + 10} ${cy - 2} l0 -14 l10 0" fill="none" ${ol(2)}/>` + rect(cx - 30, cy + 30, 52, 8, C.red, 2, 1.4);
      case 'syrummet': return rect(cx - 30, cy - 10, 36, 30, C.wood, 2, 1.6) + `<path d="M${cx - 26} ${cy - 4} l28 0 M${cx - 26} ${cy + 4} l28 0 M${cx - 26} ${cy + 12} l28 0" stroke="${C.rasp}" stroke-width="2"/>` + circ(cx + 22, cy + 4, 9, C.yellow, 1.4) + circ(cx + 22, cy + 26, 8, C.teal, 1.4);
      case 'blomsterrummet': return [0, 1, 2].map((i) => rect(cx - 34 + i * 26, cy + 8, 16, 14, '#C8643B', 2, 1.4) + circ(cx - 26 + i * 26, cy, 8, [C.rasp, C.yellow, C.pink][i], 1.3)).join('');
      case 'vaktrummet': return rect(cx - 26, cy - 4, 52, 30, C.wood, 3, 1.6) + rect(cx - 12, cy + 2, 24, 18, '#fff', 1, 1.2) + `<path d="M${cx} ${cy + 2} l0 18 M${cx - 12} ${cy + 11} l24 0" stroke="${C.navy}" stroke-width="1"/>` + circ(cx + 34, cy - 16, 7, C.roof, 1.4);
      case 'lekrummet': return P(`M${cx - 24} ${cy - 34} l0 -22 l10 0 l0 8 l8 0 l0 -8 l12 0 l0 8 l8 0 l0 -8 l10 0 l0 22 Z`, C.ice2, 1.6) + P(`M${cx - 20} ${cy + 12} q10 -26 30 -14 l8 -8 l5 5 l-8 8 q12 12 -8 18 Z`, '#C9A57A', 1.6) + rect(cx - 22, cy + 42, 44, 30, C.pink, 4, 1.6) + P(`M${cx - 22} ${cy + 42} L${cx} ${cy + 28} L${cx + 22} ${cy + 42} Z`, C.rasp, 1.6);
      case 'systrarnas-rum': return bed(x + 16, cy - 10, C.ice2, 46, 28) + snowflake(x + 39, cy + 30, 6) + bed(x + w - 62, cy - 10, C.rasp, 46, 28) + `<path d="M${x + w - 56} ${cy + 10} q12 -8 34 -2" fill="none" stroke="${C.yellow}" stroke-width="3"/>` + `<ellipse cx="${cx}" cy="${cy + 6}" rx="22" ry="10" fill="${C.yellow}" opacity="0.6"/>`;
      case 'foraldrarnas-rum': return bed(cx - 36, cy - 12, C.ice3, 72, 34) + P(`M${cx - 42} ${cy - 16} Q${cx} ${cy - 34} ${cx + 42} ${cy - 16}`, 'none', 2);
      case 'gastrummet': return bed(cx - 24, cy - 8, C.tree, 48, 28);
      case 'biblioteket': return shelf(x + 14, cy - 10, 7, [C.rasp, C.teal, C.yellow, C.ice3, C.red, C.orange]) + rect(cx + 14, cy, 44, 18, C.pink, 6, 1.4);
      case 'trapphallen': return '';
      case 'balsalen': return circ(cx, cy, 24, 'none', 2) + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => circ(cx + Math.cos(i * 0.785) * 24, cy + Math.sin(i * 0.785) * 24, 4, C.yellow, 1.1)).join('') + circ(cx, cy, 8, C.ice, 1.5);
      case 'balkongen': return `<path d="M${x + 76} ${y + h / 2} L${x + w - 10} ${y + h / 2}" stroke="${C.woodDark}" stroke-width="2" stroke-dasharray="2 5"/>`;
      case 'familjerummet': return rect(x + 12, cy + 30, 30, 34, C.stoneShade, 2, 1.6) + P(`M${x + 20} ${cy + 62} q7 -16 14 0 Z`, C.orange, 1.2) + `<ellipse cx="${cx + 8}" cy="${cy}" rx="34" ry="14" fill="${C.rasp}" opacity="0.35"/>` + rect(cx - 8, cy - 8, 30, 18, C.wood, 3, 1.4) + rect(x + w - 22, y + 30, 12, 60, C.wood, 2, 1.6);
      case 'badrummet': return rect(cx - 30, cy - 4, 60, 32, '#fff', 14, 1.8) + `<path d="M${cx - 24} ${cy + 6} q24 8 48 0" fill="none" stroke="${C.ice2}" stroke-width="3"/>` + circ(cx + 14, cy + 2, 5, C.yellow, 1.2);
      case 'pysselrummet': return rect(cx - 34, cy - 10, 68, 30, C.wood, 3, 1.6) + [0, 1, 2].map((i) => circ(cx - 20 + i * 20, cy + 4, 6, [C.rasp, C.yellow, C.teal][i], 1.2)).join('') + snowflake(cx, cy + 50, 9);
      case 'linneforradet': return [0, 1, 2, 3].map((i) => rect(cx - 30, cy - 30 + i * 20, 60, 14, [C.ice, C.pink, '#fff', C.field][i], 3, 1.4)).join('');
      case 'musikrummet': return P(`M${cx - 36} ${cy - 10} l50 0 q22 0 22 24 l0 10 l-72 0 Z`, '#3B2E4A', 1.8) + `<path d="M${cx - 30} ${cy + 16} l60 0" stroke="#fff" stroke-width="3" stroke-dasharray="4 3"/>` + P(`M${cx - 10} ${cy + 44} q-10 20 0 34 q10 -14 0 -34`, C.wood, 1.6);
      case 'lektionsrummet': return rect(cx - 36, cy - 16, 72, 26, '#3E5A4A', 2, 1.8) + `<path d="M${cx - 26} ${cy - 4} l20 0 M${cx + 4} ${cy - 4} l16 0" stroke="#fff" stroke-width="2"/>` + [0, 1].map((i) => rect(cx - 30 + i * 36, cy + 30, 24, 18, C.wood, 2, 1.4)).join('');
      case 'sagorummet': return P(`M${cx - 30} ${cy + 20} L${cx} ${cy - 30} L${cx + 30} ${cy + 20} Z`, C.yellow, 1.8) + `<path d="M${cx} ${cy - 30} L${cx} ${cy + 20}" stroke="${C.rasp}" stroke-width="2"/>` + circ(cx - 22, cy + 40, 9, C.pink, 1.3) + circ(cx + 22, cy + 40, 9, C.ice2, 1.3);
      case 'kladkammaren': return `<path d="M${cx - 34} ${cy - 24} l68 0" ${ol(2.4)}/>` + [0, 1, 2, 3].map((i) => P(`M${cx - 28 + i * 18} ${cy - 24} l-6 30 l12 0 Z`, [C.ice2, C.rasp, C.yellow, C.teal][i], 1.3)).join('') + P(`M${cx - 10} ${cy + 40} l4 -10 l6 6 l6 -6 l4 10 Z`, C.yellow, 1.3);
      case 'vinden': return rect(x + 120, y + 60, 44, 30, C.wood, 3, 1.8) + circ(x + 210, y + 78, 13, C.red, 1.6) + P(`M${x + 330} ${y + 112} q10 -30 30 -16 l10 -10 l6 6 l-10 10 q14 14 -10 22 Z`, '#C9A57A', 1.6) + circ(x + w - 160, y + 80, 16, C.ice, 1.8) + `<path d="M${x + w - 160} ${y + 64} l0 32 M${x + w - 176} ${y + 80} l32 0" stroke="#fff" stroke-width="2"/>` + rect(x + w - 280, y + 70, 60, 22, '#B9A2D8', 4, 1.6);
      case 'hemliga-trappan': return `<path d="M${x + 8} ${y + h - 8} l11 0 l0 -11 l11 0 l0 -11 l11 0 l0 -11 l10 0" fill="none" stroke="${C.rasp}" stroke-width="2.4"/>`;
      case 'istornet': { const ax = cx - 20, ay = cy - 28; return `<path d="M${ax} ${ay + 22} q-16 -9 0 -16 q16 -8 0 -16" fill="none" stroke="${C.ice3}" stroke-width="4" stroke-linecap="round"/>` + snowflake(ax - 20, ay + 10, 6) + snowflake(ax + 6, ay + 30, 5); }
      case 'stjarntornet': { const ax = cx + 18, ay = cy - 24; return `<path d="M${ax - 12} ${ay + 16} L${ax + 8} ${ay - 4}" ${ol(6)}/><path d="M${ax - 12} ${ay + 16} L${ax + 8} ${ay - 4}" stroke="${C.yellow}" stroke-width="3"/>` + [[14, 16], [-4, -12]].map(([dx, dy]) => `<path d="M${ax + dx} ${ay + dy - 5} l0 10 M${ax + dx - 5} ${ay + dy} l10 0" stroke="${C.yellow}" stroke-width="2.4" stroke-linecap="round"/>`).join(''); }
      default: return '';
    }
  }

  return { levelCastle, levelFloor, castleAt, PLAN };
};
