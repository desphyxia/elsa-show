// Level 4 (the castle and its grounds) and level 5 (one floor plan per floor), for tools/world-maps.cjs.
// Both are drawn from one footprint (PLAN), so the castle on level 4 has exactly the outline the floor plans
// have, and stairs and towers sit in the same place on every floor. Level 4 matches level 3: land to the
// north and west, the town and Slottsbacken to the east, the fjord only to the south.
module.exports = function castleLevels(K) {
  const { C, W, nm, esc, f1, rng, smooth, inPoly, P, circ, rect, ol, spruce, roundTree, house, boat, waves, label, edgeArrow, compass, drawPlaces, frame, snowflake } = K;

  // ---- the footprint, in floor-plan coordinates (1000x700) ----
  const PLAN = {
    main: [180, 170, 640, 170], west: [180, 340, 160, 230], east: [660, 340, 160, 230], yard: [340, 340, 320, 230],
    ice: [180, 170, 62], star: [820, 170, 54], well: [500, 470],
  };
  const OUTLINE = 'M180 170 L820 170 L820 570 L660 570 L660 340 L340 340 L340 570 L180 570 Z';
  // floor plan -> level-4 map
  const S4 = 0.72, X4 = 340, Y4 = 200;
  const toL4 = (x, y) => [X4 + (x - 180) * S4, Y4 + (y - 170) * S4];

  // =============== LEVEL 4 ===============
  function levelCastle() {
    const r = rng(44);
    let o = `<g clip-path="url(#clip-castle)"><rect width="1000" height="700" fill="#FBFAF4"/>`;
    // north: the wooded hillside behind the castle, as on level 3
    o += `<path d="${smooth([[-20, -20], [1020, -20], [1020, 120], [860, 136], [700, 104], [540, 118], [380, 98], [220, 116], [-20, 104]])}" fill="${C.tree}" opacity="0.35"/>`;
    for (let i = 0; i < 34; i++) {
      const x = 330 + i * 20 + r() * 10, y = 26 + r() * 46;
      if (x < 940) o += spruce(x, y, 0.6);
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
    const road = 'M1020 560 Q900 566 820 540 Q740 512 652 500';
    o += `<path d="${road}" fill="none" stroke="${C.stoneShade}" stroke-width="26" stroke-linecap="round"/><path d="${road}" fill="none" stroke="${C.stone}" stroke-width="21" stroke-linecap="round"/>`;
    // Kälkbacken on the hillside behind the castle
    o += P('M140 300 Q160 214 214 206 Q268 202 292 300 Z', C.snow, 2) + `<path d="M214 206 Q268 202 292 300 L252 300 Q252 236 214 206 Z" fill="${C.shade}"/>` + P('M140 300 Q160 214 214 206 Q268 202 292 300 Z', 'none', 2) +
      `<path d="M206 212 Q176 246 160 292" fill="none" stroke="${C.ice2}" stroke-width="3" stroke-dasharray="1 6" stroke-linecap="round"/>` + rect(162, 280, 16, 6, C.red, 2, 1.4);
    // kitchen garden, west of the kitchen wing
    for (let i = 0; i < 3; i++) o += rect(206 + i * 30, 360, 20, 56, '#C9A57A', 3, 1.6) + `<path d="M${214 + i * 30} 370 l0 36 M${222 + i * 30} 370 l0 36" stroke="${C.treeShade}" stroke-width="3" stroke-dasharray="3 5"/>`;
    // the castle garden, between the courtyard wall and the cliff
    o += `<ellipse cx="440" cy="560" rx="54" ry="22" fill="${C.ice}" ${ol(2)}/>` + `<path d="M414 556 q10 -4 20 0 M450 566 q10 -4 20 0" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    for (const [x, y, w] of [[300, 530, 60], [560, 534, 56], [330, 604, 70]]) o += rect(x - w / 2, y - 8, w, 16, C.treeShade, 8, 1.8);
    for (const [x, y] of [[250, 540], [370, 532], [520, 520], [600, 584], [380, 612]]) o += roundTree(x, y, 0.8, C.tree) + circ(x - 4, y - 18, 2.2, C.red, 0) + circ(x + 5, y - 22, 2.2, C.red, 0);
    // stables by the road
    o += rect(830, 386, 104, 48, C.red, 3, 2.2) + P('M826 386 L850 362 L914 362 L938 386 Z', C.roof, 2) + [842, 870, 898].map((x) => P(`M${x} 434 L${x} 410 Q${x + 9} 402 ${x + 18} 410 L${x + 18} 434 Z`, C.woodDark, 1.4)).join('');
    // lookout terrace on the cliff edge
    o += P('M636 616 Q690 646 744 612 L736 602 Q690 632 644 604 Z', C.stone, 1.8);
    // cliff stairs, jetty and boathouse
    const stairs = 'M330 588 L280 604 L306 622 L246 640 L272 656 L190 676';
    o += `<path d="${stairs}" fill="none" stroke="${C.stoneShade}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><path d="${stairs}" fill="none" stroke="${C.stone}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 3"/>`;
    o += rect(46, 664, 150, 12, C.wood, 2, 2) + house(64, 664, C.red, 1.1, C.woodDark) + boat(150, 694, 0.8, C.ice3);
    // the castle itself, seen from the south at an angle
    o += castleAngled();
    // the secret passage: from the ice cellar under the west wing, down through the rock to the jetty
    const [sx, sy] = toL4(232, 570);
    o += `<path d="M${f1(sx)} ${f1(sy)} Q300 560 240 610 Q170 650 120 664" fill="none" stroke="${C.rasp}" stroke-width="3" stroke-dasharray="4 8" stroke-linecap="round" opacity="0.85"/>`;
    o += drawPlaces('castle');
    o += label('… hemliga gången', 214, 520, { size: 11, stroke: C.rasp, opacity: 0.9 });
    o += edgeArrow(930, 590, 'ner till Stortorget', '→') + compass(930, 660, 0.6) + `</g>`;
    return o + frame(nm('{castle}'), 'The castle and its grounds', 4);
  }

  // Blocks with their roofs and their south walls; round towers with cone roofs.
  function castleAngled() {
    const H = 34; // wall height on the map
    let o = '';
    const yard = PLAN.yard, [yx0, yy0] = toL4(yard[0], yard[1]), [yx1, yy1] = toL4(yard[0] + yard[2], yard[1] + yard[3]);
    o += `<rect x="${f1(yx0)}" y="${f1(yy0)}" width="${f1(yx1 - yx0)}" height="${f1(yy1 - yy0)}" fill="${C.stone}" ${ol(2)}/><rect x="${f1(yx0)}" y="${f1(yy0)}" width="${f1(yx1 - yx0)}" height="${f1(yy1 - yy0)}" fill="url(#dots-castle)" opacity="0.6"/>`;
    const [wx, wy] = toL4(...PLAN.well);
    o += circ(wx, wy, 13, C.stoneShade, 2) + circ(wx, wy, 6.5, '#4A4F8C', 1.4) + `<path d="M${f1(wx - 12)} ${f1(wy - 4)} L${f1(wx - 12)} ${f1(wy - 22)} L${f1(wx + 12)} ${f1(wy - 22)} L${f1(wx + 12)} ${f1(wy - 4)}" fill="none" ${ol(2)}/>`;
    const block = ([x, y, w, h], wins) => {
      const [x0, y0] = toL4(x, y), [x1, y1] = toL4(x + w, y + h);
      let b = '';
      // south wall
      b += rect(x0, y1 - H, x1 - x0, H, C.stone, 0, 2.2) + `<rect x="${f1(x0 + (x1 - x0) * 0.55)}" y="${f1(y1 - H)}" width="${f1((x1 - x0) * 0.45)}" height="${H}" fill="${C.stoneShade}"/>` + rect(x0, y1 - H, x1 - x0, H, 'none', 0, 2.2);
      b += `<path d="M${f1(x0)} ${f1(y1 - H + 5)} L${f1(x1)} ${f1(y1 - H + 5)}" stroke="${C.woodDark}" stroke-width="3"/>`;
      const n = Math.max(1, Math.round((x1 - x0) / 34));
      for (let i = 0; i < n; i++) {
        const cx = x0 + ((i + 0.5) * (x1 - x0)) / n;
        if (wins === 'door' && i === Math.floor(n / 2)) b += P(`M${f1(cx - 9)} ${f1(y1)} L${f1(cx - 9)} ${f1(y1 - 16)} Q${f1(cx)} ${f1(y1 - 26)} ${f1(cx + 9)} ${f1(y1 - 16)} L${f1(cx + 9)} ${f1(y1)} Z`, C.woodDark, 1.6);
        else b += rect(cx - 4.5, y1 - H + 11, 9, 14, C.yellow, 4, 1.3);
      }
      // roof (seen from above), with its ridge
      b += rect(x0, y0 - H, x1 - x0, y1 - y0, '#7183AA', 2, 2.2);
      b += w > h
        ? `<path d="M${f1(x0 + 6)} ${f1((y0 + y1) / 2 - H)} L${f1(x1 - 6)} ${f1((y0 + y1) / 2 - H)}" ${ol(2.4)}/><rect x="${f1(x0)}" y="${f1((y0 + y1) / 2 - H)}" width="${f1(x1 - x0)}" height="${f1((y1 - y0) / 2)}" fill="#4C5C7A" opacity="0.45"/>`
        : `<path d="M${f1((x0 + x1) / 2)} ${f1(y0 - H + 6)} L${f1((x0 + x1) / 2)} ${f1(y1 - H - 6)}" ${ol(2.4)}/><rect x="${f1((x0 + x1) / 2)}" y="${f1(y0 - H)}" width="${f1((x1 - x0) / 2)}" height="${f1(y1 - y0)}" fill="#4C5C7A" opacity="0.45"/>`;
      return b;
    };
    o += block(PLAN.main, 'door');
    o += block(PLAN.west) + block(PLAN.east);
    // the low courtyard wall to the south, with the gatehouse
    o += `<path d="M${f1(yx0)} ${f1(yy1)} L${f1(yx1)} ${f1(yy1)}" ${ol(9)}/><path d="M${f1(yx0)} ${f1(yy1)} L${f1(yx1)} ${f1(yy1)}" stroke="${C.stone}" stroke-width="6"/>`;
    o += rect(616, 460, 48, 34, C.stone, 3, 2.2) + P('M612 460 L640 438 L668 460 Z', C.roof, 2) + P('M630 494 L630 478 Q640 468 650 478 L650 494 Z', C.woodDark, 1.6);
    // centre tower on the main hall, with the flag
    const [mx] = toL4(500, 0);
    o += rect(mx - 14, 150, 28, 40, C.stone, 2, 2) + P(`M${f1(mx - 18)} 150 L${f1(mx)} 112 L${f1(mx + 18)} 150 Z`, C.roof, 2) + `<path d="M${f1(mx)} 112 l0 -14" ${ol(1.6)}/>` + P(`M${f1(mx)} 98 l14 5 l-14 5 Z`, C.rasp, 1.2);
    // the two round towers at the north corners
    const tower = ([px, py, pr], ice) => {
      const [cx, cy] = toL4(px, py), rr = pr * S4, Ht = 86, cone = 58;
      let t = '';
      if (ice) t += `<ellipse cx="${f1(cx)}" cy="${f1(cy - Ht * 0.6)}" rx="${f1(rr * 2)}" ry="${f1(Ht)}" fill="${C.ice}" opacity="0.55"/>`;
      const wall = ice ? C.ice : C.stone, roof = ice ? C.ice2 : C.roof;
      t += P(`M${f1(cx - rr)} ${f1(cy - Ht)} L${f1(cx - rr)} ${f1(cy)} A${f1(rr)} ${f1(rr * 0.4)} 0 0 0 ${f1(cx + rr)} ${f1(cy)} L${f1(cx + rr)} ${f1(cy - Ht)} Z`, wall, 2.2);
      if (!ice) t += `<path d="M${f1(cx + rr * 0.25)} ${f1(cy - Ht)} L${f1(cx + rr * 0.25)} ${f1(cy + rr * 0.38)} A${f1(rr)} ${f1(rr * 0.4)} 0 0 0 ${f1(cx + rr - 1)} ${f1(cy)} L${f1(cx + rr - 1)} ${f1(cy - Ht)} Z" fill="${C.stoneShade}"/>`;
      else t += `<path d="M${f1(cx - rr * 0.4)} ${f1(cy - 8)} L${f1(cx - rr * 0.3)} ${f1(cy - Ht + 10)} M${f1(cx + rr * 0.35)} ${f1(cy - Ht * 0.3)} L${f1(cx + rr * 0.45)} ${f1(cy - Ht * 0.8)}" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;
      for (const k of [0.32, 0.62]) t += rect(cx - 5, cy - Ht * k - 7, 10, 14, ice ? C.ice3 : C.yellow, 5, 1.3);
      t += `<ellipse cx="${f1(cx)}" cy="${f1(cy - Ht)}" rx="${f1(rr)}" ry="${f1(rr * 0.4)}" fill="${wall}" ${ol(2)}/>`;
      t += P(`M${f1(cx - rr - 4)} ${f1(cy - Ht)} Q${f1(cx)} ${f1(cy - Ht + rr * 0.5)} ${f1(cx + rr + 4)} ${f1(cy - Ht)} L${f1(cx)} ${f1(cy - Ht - cone)} Z`, roof, 2);
      t += `<path d="M${f1(cx)} ${f1(cy - Ht - cone)} l0 -10" ${ol(1.6)}/>`;
      t += ice ? snowflake(cx, cy - Ht - cone - 16, 7) : P(`M${f1(cx)} ${f1(cy - Ht - cone - 10)} l13 5 l-13 5 Z`, C.rasp, 1.2);
      return t;
    };
    o += tower(PLAN.star, false) + tower(PLAN.ice, true);
    return o;
  }

  // =============== LEVEL 5: ONE FLOOR PLAN PER FLOOR ===============
  const TINT = { kallaren: '#E6E6F7', botten: '#FBF1D6', over: '#FBE3EA', torn: '#D8F1EF' };
  const FLOOR_ORDER = ['torn', 'over', 'botten', 'kallaren']; // top to bottom, for the little stack
  // Doors: [x, y, 'h' | 'v'] = a doorway in a horizontal or vertical wall.
  const DOORS = {
    kallaren: [[380, 300, 'v'], [620, 300, 'v'], [260, 340, 'h'], [740, 340, 'h'], [500, 340, 'h'], [232, 570, 'h']],
    botten: [[500, 340, 'h', 46], [380, 290, 'v'], [620, 290, 'v'], [260, 340, 'h'], [260, 480, 'h'], [180, 410, 'v'], [180, 530, 'v'], [340, 525, 'v'], [740, 340, 'h'], [660, 520, 'v']],
    over: [[380, 300, 'v'], [460, 300, 'v'], [260, 340, 'h'], [260, 450, 'h'], [740, 340, 'h'], [740, 450, 'h'], [565, 340, 'h', 50]],
    torn: [],
  };
  // Windows on the outside walls and the walls facing the courtyard.
  const WINDOWS = [
    ...[260, 330, 450, 550, 690, 760].map((x) => [x, 170, 'h']), ...[400, 520].map((y) => [180, y, 'v']), ...[400, 520].map((y) => [820, y, 'v']),
    ...[230, 290, 710, 770].map((x) => [x, 570, 'h']), ...[420, 580].map((x) => [x, 340, 'h']), ...[400].map((y) => [340, y, 'v']), ...[400, 470].map((y) => [660, y, 'v']),
  ];
  // Stairs: the grand staircase (ground -> upper -> attic), the cellar stair under the kitchen.
  const STAIRS = {
    kallaren: [[192, 384, 44, 68, 'upp', 'up']],
    botten: [[392, 212, 52, 98, 'upp', 'up'], [192, 384, 44, 68, 'ner', 'down']],
    over: [[392, 212, 52, 98, 'ner · upp', 'both']],
    torn: [[392, 212, 52, 98, 'ner', 'down']],
  };

  function levelFloor(fid) {
    const fl = W.floors.find((f) => f.id === fid);
    const rooms = W.places.filter((p) => p.level === `floor-${fid}`);
    const tint = TINT[fid];
    let o = `<g clip-path="url(#clip-floor-${fid})">`;
    // ground around the castle: earth in the cellar, snow above it
    o += fid === 'kallaren'
      ? `<rect width="1000" height="700" fill="#EDE3D3"/><rect width="1000" height="700" fill="url(#dots-floor-${fid})" opacity="0.9"/>`
      : `<rect width="1000" height="700" fill="#F7FBFF"/>`;
    // the courtyard (outside, so only above ground)
    const [qx, qy, qw, qh] = PLAN.yard;
    if (fid !== 'kallaren') {
      o += rect(qx, qy, qw, qh, fid === 'botten' ? C.stone : '#EEF4FA', 0, 0) + `<rect x="${qx}" y="${qy}" width="${qw}" height="${qh}" fill="url(#dots-floor-${fid})" opacity="0.6"/>`;
      if (fid === 'botten') {
        o += circ(PLAN.well[0], PLAN.well[1], 20, C.stoneShade, 2.4) + circ(PLAN.well[0], PLAN.well[1], 10, '#4A4F8C', 1.6);
        o += `<text x="500" y="414" text-anchor="middle" font-size="16" fill="#8C8778">Borggården</text><text x="500" y="560" text-anchor="middle" font-size="12" fill="#8C8778">↓ porten och trädgården</text>`;
      } else o += `<text x="500" y="${fid === 'over' ? 440 : 460}" text-anchor="middle" font-size="13" fill="#9BA6C4">${fid === 'over' ? 'öppet ner mot Borggården' : 'Borggården, långt ner'}</text>`;
    }
    // rooms: floors first, then walls
    const shapes = (p) => p.rects ? p.rects : p.rect ? [p.rect] : [];
    for (const p of rooms) {
      const fill = p.secret ? '#FFF0F4' : p.id === 'istornet' ? C.ice : tint;
      o += `<g class="place" data-id="${p.id}">`;
      if (p.circ) o += circ(p.circ[0], p.circ[1], p.circ[2], fill, 0);
      for (const [x, y, w, h] of shapes(p)) o += rect(x, y, w, h, fill, 0, 0);
      o += `</g>`;
    }
    // the towers on floors where they are only a stair (or, in the cellar, solid foundations)
    if (fid !== 'torn') for (const [cx, cy, cr] of [PLAN.ice, PLAN.star]) {
      const ice = cx === PLAN.ice[0];
      const tx = ice ? cx - cr - 10 : cx + cr + 10, anchor = ice ? 'end' : 'start';
      if (fid === 'kallaren') o += circ(cx, cy, cr, '#D9CFBF', 7) + `<path d="M${cx - cr * 0.6} ${cy - cr * 0.6} L${cx + cr * 0.6} ${cy + cr * 0.6} M${cx - cr * 0.6} ${cy + cr * 0.6} L${cx + cr * 0.6} ${cy - cr * 0.6}" stroke="#B9AE9A" stroke-width="3"/>` + `<text x="${tx}" y="${cy + 30}" text-anchor="${anchor}" font-size="11" fill="#7D7466">${ice ? 'Istornets' : 'Stjärntornets'} grund</text>`;
      else o += circ(cx, cy, cr, ice ? C.ice : tint, 7) + spiral(cx, cy, cr * 0.7) + `<text x="${tx}" y="${cy + 30}" text-anchor="${anchor}" font-size="12" fill="${C.navy}">${ice ? 'Istornet ↑' : 'Stjärntornet ↑'}</text>`;
    }
    if (fid === 'kallaren') o += rect(486, 336, 28, 92, tint, 0, 0) + `<path d="M486 340 L486 428 M514 340 L514 428" ${ol(5)}/>`;
    // walls: every room outline, then the thick outside wall
    for (const p of rooms) {
      const dash = p.secret ? 'stroke-dasharray="10 7"' : '';
      if (p.circ) o += circ(p.circ[0], p.circ[1], p.circ[2], 'none', 6, dash);
      else if (p.rects) o += `<path d="${OUTLINE}" fill="none" ${ol(6)}/>`;
      else for (const [x, y, w, h] of shapes(p)) o += rect(x, y, w, h, 'none', 0, p.secret ? 4 : 6, dash);
    }
    o += `<path d="${OUTLINE}" fill="none" ${ol(11)}/>`;
    if (fid !== 'kallaren') for (const [x, y, d] of WINDOWS) o += d === 'h' ? rect(x - 14, y - 3, 28, 6, C.ice2, 2, 0) : rect(x - 3, y - 14, 6, 28, C.ice2, 2, 0);
    for (const [x, y, d, w = 28] of DOORS[fid]) o += door(x, y, d, w, tint);
    for (const s of STAIRS[fid]) o += stair(...s);
    // the tower rooms at the top
    if (fid === 'torn') for (const p of rooms.filter((q) => q.circ)) o += circ(p.circ[0], p.circ[1], p.circ[2], 'none', 9);
    // furniture and names
    for (const p of rooms) {
      const box = p.circ ? [p.circ[0] - p.circ[2], p.circ[1] - p.circ[2], p.circ[2] * 2, p.circ[2] * 2] : (p.rects ? p.rects[0] : p.rect);
      const [x, y, w, h] = box;
      o += `<g class="place" data-id="${p.id}">`;
      o += furniture(p.id, x, y, w, h);
      const thin = h < 60 || w < 60;
      const name = esc(nm(p.name));
      const shift = (x === 180 && y === 170 ? 26 : 0) - (x + w === 820 && y === 170 ? 26 : 0);
      const fsz = Math.min(w < 120 ? 13 : 15, (w - 16 - 2 * Math.abs(shift)) / (nm(p.name).length * 0.58));
      const nx = x + w / 2 + shift;
      if (p.id === 'hemliga-gangen') o += `<text x="${x + w + 10}" y="${y + 40}" font-size="13" fill="#B8405F">Hemliga gången</text><text x="${x + w + 10}" y="${y + 58}" font-size="11" fill="#B8405F">↙ till Slottsbryggan</text>`;
      else if (p.id === 'hemliga-trappan') o += `<text x="${x}" y="${y - 24}" font-size="12" fill="#B8405F">Hemliga trappan</text><text x="${x}" y="${y - 9}" font-size="11" fill="#B8405F">↓ till familjerummet</text>`;
      else if (thin) o += `<text x="${x + 14}" y="${y + h / 2 + 5}" font-size="14" fill="${C.navy}">${name}</text>`;
      else if (p.circ && fid === 'torn') { const left = p.circ[0] < 500; o += `<text x="${p.circ[0] + (left ? -p.circ[2] - 10 : p.circ[2] + 10)}" y="${p.circ[1] + 30}" text-anchor="${left ? 'end' : 'start'}" font-size="14" fill="${C.navy}">${name}</text>`; }
      else if (p.circ) o += `<text x="${p.circ[0]}" y="${p.circ[1] + p.circ[2] + 20}" text-anchor="middle" font-size="14" fill="${C.navy}">${name}</text>`;
      else o += `<text x="${f1(nx)}" y="${y + 28}" text-anchor="middle" font-size="${f1(fsz)}" fill="${C.navy}">${name}</text>`;
      o += `</g>`;
    }
    // where we are in the building
    o += floorStack(fid);
    o += compass(940, 630, 0.6);
    o += `<text x="26" y="680" font-size="12" fill="#5A5E8C">streckad = hemlig · dashed = secret · blå streck = fönster</text>`;
    o += `</g>`;
    return o + frame(fl.name, `${nm('Inne i {castle}')} · ${fl.en}`, 5);
  }

  function door(x, y, d, w, tint) {
    if (d === 'd') return circ(x, y, w / 2.4, tint, 0) + `<path d="M${x - w / 3} ${y + w / 3} A${w / 2} ${w / 2} 0 0 1 ${x + w / 3} ${y - w / 3}" fill="none" ${ol(2)}/>`;
    const gap = d === 'h' ? rect(x - w / 2, y - 7, w, 14, tint, 0, 0) : rect(x - 7, y - w / 2, 14, w, tint, 0, 0);
    const swing = d === 'h'
      ? `<path d="M${x - w / 2} ${y} L${x - w / 2} ${y - w * 0.7} A${w * 0.7} ${w * 0.7} 0 0 1 ${x - w / 2 + w * 0.7} ${y}" fill="none" stroke="${C.navy}" stroke-width="1.6" stroke-dasharray="3 3"/>`
      : `<path d="M${x} ${y - w / 2} L${x + w * 0.7} ${y - w / 2} A${w * 0.7} ${w * 0.7} 0 0 1 ${x} ${y - w / 2 + w * 0.7}" fill="none" stroke="${C.navy}" stroke-width="1.6" stroke-dasharray="3 3"/>`;
    return gap + swing;
  }
  function stair(x, y, w, h, text, dir) {
    let s = rect(x, y, w, h, '#FFFFFF', 3, 2);
    for (let yy = y + 9; yy < y + h - 4; yy += 9) s += `<path d="M${x + 3} ${yy} L${x + w - 3} ${yy}" stroke="${C.navy}" stroke-width="1.4"/>`;
    const ax = x + w / 2;
    if (dir === 'up' || dir === 'both') s += `<path d="M${ax} ${y + h - 8} L${ax} ${y + 12}" ${ol(2.4)}/><path d="M${ax - 6} ${y + 20} L${ax} ${y + 10} L${ax + 6} ${y + 20}" fill="none" ${ol(2.4)}/>`;
    if (dir === 'down') s += `<path d="M${ax} ${y + 10} L${ax} ${y + h - 12}" ${ol(2.4)}/><path d="M${ax - 6} ${y + h - 20} L${ax} ${y + h - 10} L${ax + 6} ${y + h - 20}" fill="none" ${ol(2.4)}/>`;
    return s + `<text x="${ax}" y="${y + h + 16}" text-anchor="middle" font-size="11" fill="#5A5E8C">${text}</text>`;
  }
  function spiral(cx, cy, r) {
    let s = circ(cx, cy, r, '#FFFFFF', 1.6);
    for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5; s += `<path d="M${f1(cx + Math.cos(a) * 6)} ${f1(cy + Math.sin(a) * 6)} L${f1(cx + Math.cos(a) * r)} ${f1(cy + Math.sin(a) * r)}" stroke="${C.navy}" stroke-width="1.2"/>`; }
    return s + circ(cx, cy, 6, C.navy, 0);
  }
  function floorStack(fid) {
    let s = `<g><text x="922" y="36" text-anchor="middle" font-size="12" fill="#5A5E8C">våningar</text>`;
    FLOOR_ORDER.forEach((f, i) => {
      const on = f === fid, y = 44 + i * 20;
      s += rect(868, y, 108, 16, on ? C.rasp : TINT[f], 4, 1.6) + `<text x="922" y="${y + 12}" text-anchor="middle" font-size="10.5" fill="${on ? '#FFFFFF' : C.navy}">${esc(W.floors.find((q) => q.id === f).name)}</text>`;
    });
    return s + `</g>`;
  }

  // Furniture: small pictures so each room reads at a glance; drawn in the room below its name.
  function furniture(id, x, y, w, h) {
    const cx = x + w / 2, cy = y + h / 2 + 12;
    switch (id) {
      case 'gamla-forradet': return rect(cx - 50, cy - 10, 40, 28, C.wood, 3, 1.8) + rect(cx + 4, cy - 2, 50, 8, C.red, 2, 1.6) + `<path d="M${cx + 4} ${cy + 6} q-6 10 6 12 M${cx + 54} ${cy + 6} q6 10 -6 12" fill="none" ${ol(1.6)}/>` + circ(cx - 30, cy - 26, 9, C.yellow, 1.4);
      case 'matkallaren': return [0, 1, 2, 3].map((i) => circ(cx - 54 + i * 36, cy + 14, 13, C.wood, 1.8)).join('') + `<path d="M${cx - 70} ${cy - 16} l140 0" ${ol(2.4)}/>` + [0, 1, 2, 3, 4, 5].map((i) => rect(cx - 66 + i * 23, cy - 30, 12, 14, [C.rasp, C.yellow, C.orange, C.red][i % 4], 2, 1.2)).join('') + `<path d="M${cx + 40} ${cy + 30} l14 -4 l-2 10 Z" fill="${C.orange}" ${ol(1.2)}/>`;
      case 'vedboden': return [0, 1, 2].map((r) => [0, 1, 2, 3, 4].map((i) => circ(cx - 44 + i * 22 + (r % 2) * 11, cy + 20 - r * 18, 9, '#C9A57A', 1.6) + circ(cx - 44 + i * 22 + (r % 2) * 11, cy + 20 - r * 18, 3, C.wood, 0)).join('')).join('');
      case 'iskallaren': return rect(cx - 34, cy + 10, 22, 20, '#fff', 2, 1.6) + rect(cx - 10, cy + 10, 22, 20, C.ice, 2, 1.6) + rect(cx + 14, cy + 10, 22, 20, '#fff', 2, 1.6) + rect(cx - 22, cy - 12, 22, 20, C.ice, 2, 1.6) + rect(cx - 30, cy + 46, 60, 16, C.ice2, 6, 1.6);
      case 'julforradet': return rect(cx - 46, cy - 4, 36, 30, C.red, 3, 1.8) + `<path d="M${cx - 28} ${cy - 4} l0 30 M${cx - 46} ${cy + 11} l36 0" stroke="${C.yellow}" stroke-width="4"/>` + P(`M${cx + 24} ${cy - 30} l7 14 l15 2 l-11 10 l3 15 l-14 -7 l-14 7 l3 -15 l-11 -10 l15 -2 Z`, C.yellow, 1.6) + rect(cx - 2, cy + 34, 40, 26, C.wood, 3, 1.6);
      case 'brunnskammaren': return circ(x + w / 2, y + h / 2 + 8, 12, '#4A4F8C', 1.8);
      case 'hemliga-gangen': return `<path d="M${cx} ${y + 8} L${cx} ${y + h - 6}" stroke="${C.rasp}" stroke-width="2.4" stroke-dasharray="3 6"/>` + circ(cx, y + 30, 4, C.yellow, 1.2) + circ(cx, y + 70, 4, C.yellow, 1.2);
      case 'stora-salen': return rect(cx - 70, cy - 14, 140, 26, C.wood, 8, 1.8) + [0, 1, 2, 3, 4, 5].map((i) => circ(cx - 60 + i * 24, cy - 24, 6, C.stoneShade, 1.3) + circ(cx - 60 + i * 24, cy + 22, 6, C.stoneShade, 1.3)).join('') + rect(x + 10, y + h - 26, 34, 18, C.stoneShade, 3, 1.6) + `<path d="M${x + 20} ${y + h - 12} q7 -12 14 0" fill="${C.orange}"/>`;
      case 'entrehallen': return `<path d="M${cx - 10} ${y + h - 10} L${cx + 60} ${y + h - 10}" stroke="${C.rasp}" stroke-width="18" opacity="0.45"/>` + circ(cx + 40, cy - 14, 16, C.yellow, 1.6) + circ(cx + 40, cy - 14, 6, '#fff', 1.2);
      case 'tronsalen': return `<path d="M${cx} ${y + h - 6} L${cx} ${cy - 4}" stroke="${C.rasp}" stroke-width="24" opacity="0.45"/>` + [-22, 22].map((d) => P(`M${cx + d - 15} ${cy - 2} L${cx + d - 15} ${cy - 30} Q${cx + d} ${cy - 42} ${cx + d + 15} ${cy - 30} L${cx + d + 15} ${cy - 2} Z`, C.ice2, 1.8) + snowflake(cx + d, cy - 24, 6)).join('');
      case 'koket': return rect(x + w - 66, y + 40, 52, 34, C.roof, 4, 1.8) + circ(x + w - 52, y + 50, 5, C.orange, 0) + circ(x + w - 30, y + 50, 5, C.orange, 0) + rect(cx - 8, cy + 14, 64, 26, C.wood, 4, 1.6) + circ(cx + 24, cy + 8, 9, '#D9822E', 1.4);
      case 'kapprummet': return [0, 1, 2, 3].map((i) => P(`M${x + 22 + i * 28} ${y + h - 10} l0 -14 q8 0 8 8 l6 0 l0 6 Z`, [C.wood, C.red, C.teal, C.yellow][i], 1.4)).join('') + `<path d="M${x + 16} ${y + 40} l${w - 32} 0" ${ol(2)}/>` + [0, 1, 2].map((i) => circ(x + 40 + i * 40, y + 50, 7, [C.rasp, C.ice2, C.yellow][i], 1.2)).join('');
      case 'portrattgalleriet': return [0, 1, 2, 3].map((i) => rect(x + 12, y + 46 + i * 44, 22, 28, [C.ice2, C.rasp, C.yellow, C.teal][i], 2, 1.4) + rect(x + w - 34, y + 46 + i * 44, 22, 28, [C.teal, C.yellow, C.rasp, C.ice2][i], 2, 1.4)).join('') + `<path d="M${cx} ${y + 40} L${cx} ${y + h - 8}" stroke="${C.rasp}" stroke-width="22" opacity="0.4"/>`;
      case 'systrarnas-rum': return rect(x + 18, cy - 20, 54, 34, C.ice2, 8, 1.8) + rect(x + 18, cy - 20, 54, 12, '#fff', 6, 1.4) + snowflake(x + 45, cy + 36, 7) + rect(x + w - 72, cy - 20, 54, 34, C.rasp, 8, 1.8) + rect(x + w - 72, cy - 20, 54, 12, '#fff', 6, 1.4) + `<path d="M${x + w - 66} ${cy + 4} q14 -10 40 -2" fill="none" stroke="${C.yellow}" stroke-width="3"/>` + `<ellipse cx="${cx}" cy="${cy + 2}" rx="20" ry="10" fill="${C.yellow}" opacity="0.6"/>`;
      case 'balsalen': return circ(cx, cy, 34, 'none', 2) + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => circ(cx + Math.cos(i * 0.785) * 34, cy + Math.sin(i * 0.785) * 34, 5, C.yellow, 1.2)).join('') + circ(cx, cy, 11, C.ice, 1.6);
      case 'balkongen': return `<path d="M${x + 110} ${y + h / 2} L${x + w - 16} ${y + h / 2}" stroke="${C.woodDark}" stroke-width="2" stroke-dasharray="2 5"/>`;
      case 'foraldrarnas-rum': return rect(cx - 36, cy - 18, 72, 40, C.rasp, 8, 1.8) + rect(cx - 36, cy - 18, 72, 13, '#fff', 6, 1.4) + P(`M${cx - 42} ${cy - 22} Q${cx} ${cy - 44} ${cx + 42} ${cy - 22}`, 'none', 2);
      case 'familjerummet': return P(`M${x + 14} ${y + h - 8} L${x + 14} ${cy - 8} L${x + 46} ${cy - 8} L${x + 46} ${y + h - 8}`, C.stoneShade, 1.8) + P(`M${x + 24} ${y + h - 10} q6 -16 12 0 Z`, C.orange, 1.2) + `<ellipse cx="${cx + 16}" cy="${cy + 10}" rx="40" ry="16" fill="${C.rasp}" opacity="0.35"/>` + rect(cx + 2, cy - 2, 34, 22, C.wood, 3, 1.4) + rect(x + w - 32, y + 40, 20, 70, C.wood, 2, 1.6);
      case 'biblioteket': return [0, 1, 2, 3, 4, 5].map((i) => rect(x + 14 + i * 9, y + 38, 7, 26, [C.rasp, C.teal, C.yellow, C.ice3, C.red, C.orange][i], 1, 1)).join('') + circ(cx + 30, cy + 8, 15, C.ice, 1.6) + `<path d="M${cx + 15} ${cy + 8} l30 0 M${cx + 30} ${cy - 7} q8 15 0 30" fill="none" ${ol(1.2)}/>` + rect(x + 18, cy + 18, 46, 18, C.pink, 6, 1.4);
      case 'gastrummet': return rect(cx - 30, cy - 12, 60, 34, C.tree, 6, 1.6) + rect(cx - 30, cy - 12, 60, 11, '#fff', 5, 1.4);
      case 'vinden': return rect(x + 60, y + 70, 44, 30, C.wood, 3, 1.8) + circ(x + 150, y + 86, 14, C.red, 1.6) + P(`M${x + 320} ${y + 120} q10 -30 30 -16 l10 -10 l6 6 l-10 10 q14 14 -10 22 Z`, '#C9A57A', 1.6) + circ(x + w - 90, y + 84, 18, C.ice, 1.8) + `<path d="M${x + w - 90} ${y + 66} l0 36 M${x + w - 108} ${y + 84} l36 0" stroke="#fff" stroke-width="2"/>` + rect(x + w - 210, y + 76, 60, 22, '#B9A2D8', 4, 1.6);
      case 'hemliga-trappan': return `<path d="M${x + 10} ${y + h - 10} l12 0 l0 -12 l12 0 l0 -12 l12 0 l0 -12 l10 0" fill="none" stroke="${C.rasp}" stroke-width="2.4"/>`;
      case 'istornet': { const ax = cx - 24, ay = cy - 22; return `<path d="M${ax} ${ay + 22} q-18 -10 0 -18 q18 -9 0 -18" fill="none" stroke="${C.ice3}" stroke-width="4" stroke-linecap="round"/>` + snowflake(ax - 22, ay + 10, 6) + snowflake(ax + 4, ay + 30, 5); }
      case 'stjarntornet': { const ax = cx + 22, ay = cy - 18; return `<path d="M${ax - 14} ${ay + 18} L${ax + 10} ${ay - 6}" ${ol(6)}/><path d="M${ax - 14} ${ay + 18} L${ax + 10} ${ay - 6}" stroke="${C.yellow}" stroke-width="3"/>` + [[16, 18], [-4, -12]].map(([dx, dy]) => `<path d="M${ax + dx} ${ay + dy - 5} l0 10 M${ax + dx - 5} ${ay + dy} l10 0" stroke="${C.yellow}" stroke-width="2.4" stroke-linecap="round"/>`).join(''); }
      default: return '';
    }
  }

  return { levelCastle, levelFloor, PLAN };
};
