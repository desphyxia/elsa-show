// Slottets adventskalender: builds the printables as PDFs in print/julkalender-2026/.
//   npx tsx tools/advent.ts            everything
//   npx tsx tools/advent.ts 7 8        only those days (plus nothing else)
//   npx tsx tools/advent.ts --html     also keep the HTML next to each PDF (for checking)
// Output:
//   0-foraldraguide.pdf   the guide for grown-ups: how it works, the 24 days, shopping, the evening before
//   0-kalendern.pdf       the poster, front (windows to cut) and back (the pictures), A4 landscape
//   lucka-01.pdf …        each day: the day's sheet, plus its template page(s) if it has any
//   alla-luckor.pdf       all 24 days in one file
// Content: src/advent/days.ts. Drawings: src/advent/{art,poster,templates}.ts.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { C, characterSvg, windowPic } from '../src/advent/art';
import { DAYS, SPEAKER_NAME, YEAR, dateLabel, daysLeft, type AdventDay } from '../src/advent/days';
import { posterBack, posterFront } from '../src/advent/poster';
import { T_H, T_W, template } from '../src/advent/templates';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, `print/julkalender-${YEAR}`);
const args = process.argv.slice(2);
const keepHtml = args.includes('--html');
const only = args.filter((a) => /^\d+$/.test(a)).map(Number);

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const CSS = `
@page { size: A4; margin: 0 }
* { box-sizing: border-box }
body { margin: 0; font-family: Fredoka, 'Trebuchet MS', sans-serif; color: ${C.navy}; -webkit-print-color-adjust: exact; print-color-adjust: exact }
.page { width: 210mm; height: 297mm; padding: 10mm 12mm; position: relative; overflow: hidden; break-after: page; background: #fff }
.land .page { width: 297mm; height: 210mm; padding: 0 }
h1, h2, h3 { margin: 0; font-weight: 600 }
.head { display: flex; align-items: center; gap: 5mm }
.head .num { width: 30mm; height: 34mm; flex: none }
.head .what { flex: 1 }
.head .lucka { font-size: 11pt; letter-spacing: 1.5pt; text-transform: uppercase; color: ${C.ink} }
.head h1 { font-size: 25pt; line-height: 1.05; margin: 1mm 0 1.5mm }
.head .date { font-size: 12pt; color: ${C.ink} }
.head .pic { width: 30mm; height: 30mm; flex: none; border-radius: 50%; background: ${C.windowLight}; border: 0.6mm solid ${C.navy}; overflow: hidden }
.dots { display: flex; gap: 1.2mm; margin: 3mm 0 0; align-items: center }
.dots i { width: 4.6mm; height: 4.6mm; border-radius: 50%; border: 0.4mm solid ${C.bgLine}; display: block }
.dots i.on { background: ${C.yellow}; border-color: ${C.navy} }
.dots i.today { background: ${C.raspberry}; border-color: ${C.navy} }
.dots span { margin-left: 2mm; font-size: 10.5pt; color: ${C.ink} }
.msg { display: flex; gap: 3mm; align-items: flex-end; margin-top: 4mm; background: ${C.skyLight}; border-radius: 6mm; padding: 3mm 4mm 0 2mm; border: 0.4mm solid #D6E6F2 }
.msg .who { width: 48mm; flex: none; height: 70mm }
.msg .who svg { width: 100%; height: 100% }
.bubble { flex: 1; position: relative; background: #fff; border: 0.6mm solid ${C.navy}; border-radius: 6mm; padding: 4mm 5mm 4.5mm; font-size: 16pt; line-height: 1.4; margin-bottom: 8mm; font-weight: 400 }
.bubble:before { content: ''; position: absolute; left: -4.2mm; bottom: 7mm; border: 2.2mm solid transparent; border-right: 3.2mm solid ${C.navy} }
.bubble .from { display: flex; justify-content: space-between; font-size: 10pt; color: ${C.ink}; margin-bottom: 1.5mm; font-weight: 500; letter-spacing: .5pt; text-transform: uppercase }
.ep { margin-top: 3.5mm; display: flex; align-items: center; gap: 3mm; background: #FCE3EA; border: 0.5mm solid ${C.raspberry}; border-radius: 4mm; padding: 2.2mm 4mm; font-size: 12.5pt }
.ep b { font-weight: 600 }
.ep svg { width: 9mm; height: 9mm; flex: none }
.pyssel { margin-top: 6mm }
.pyssel h2 { font-size: 17pt; display: flex; align-items: baseline; gap: 3mm; color: ${C.raspberry} }
.pyssel h2 small { font-size: 10.5pt; font-weight: 500; color: ${C.ink}; background: ${C.skyLight}; border: 0.3mm solid #D6E6F2; border-radius: 3mm; padding: .4mm 2.4mm }
.pyssel .kicker { font-size: 10pt; letter-spacing: 1.5pt; text-transform: uppercase; color: ${C.raspberry}; font-weight: 600 }
.cols { display: grid; grid-template-columns: 54mm 1fr; gap: 6mm; margin-top: 3mm }
.cols h3 { font-size: 11pt; letter-spacing: 1pt; text-transform: uppercase; color: ${C.ink}; margin-bottom: 1.5mm; font-weight: 500 }
.need { list-style: none; margin: 0; padding: 0; font-size: 12pt; line-height: 1.3; font-weight: 400 }
.need li { padding: 1.2mm 0 1.2mm 5mm; position: relative; border-bottom: 0.3mm dashed #D6E6F2 }
.need li:before { content: ''; position: absolute; left: 0; top: 2.6mm; width: 2.4mm; height: 2.4mm; border-radius: 50%; background: ${C.teal} }
.steps { margin: 0; padding: 0; list-style: none; counter-reset: s; font-size: 12.8pt; line-height: 1.4; font-weight: 400 }
.steps li { counter-increment: s; position: relative; padding: 0 0 3mm 9.5mm }
.steps li:before { content: counter(s); position: absolute; left: 0; top: -.2mm; width: 6.2mm; height: 6.2mm; border-radius: 50%; background: ${C.yellow}; border: 0.4mm solid ${C.navy}; font-size: 10pt; font-weight: 600; text-align: center; line-height: 6mm }
.talk { margin-top: 4mm; display: flex; gap: 3mm; align-items: center; background: #E6F6F4; border-radius: 4mm; padding: 3.2mm 4.5mm; font-size: 13.5pt }
.talk b { font-weight: 600; white-space: nowrap }
.learn { margin-top: 2.5mm; font-size: 10.5pt; color: ${C.ink}; font-weight: 400 }
.learn b { font-weight: 500 }
.foot { position: absolute; left: 12mm; right: 12mm; bottom: 9mm; display: flex; flex-direction: column; gap: 2mm }
.prep { background: #FEF4D6; border: 0.5mm solid ${C.yellow}; border-radius: 4mm; padding: 2.2mm 4mm; font-size: 11pt; font-weight: 400 }
.prep b { font-weight: 600 }
.tmpl { font-size: 10pt; color: ${C.ink}; display: flex; justify-content: space-between; font-weight: 400 }
.thead h1 { font-size: 20pt }
.thead p { margin: .8mm 0 0; font-size: 10.5pt; color: ${C.ink}; font-weight: 400 }
.thead { display: flex; justify-content: space-between; align-items: flex-end; gap: 4mm; border-bottom: 0.4mm solid #D6E6F2; padding-bottom: 1.6mm }
.thead .tag { font-size: 10pt; color: ${C.ink}; white-space: nowrap }
.tsvg { display: block; margin: 2mm auto 0; width: 178mm; height: 250mm }
/* the guide */
.g h1 { font-size: 26pt; margin-bottom: 1mm }
.g h2 { font-size: 15pt; margin: 4.5mm 0 1.5mm }
.g p, .g li { font-size: 10.8pt; line-height: 1.42; font-weight: 400; margin: 0 0 1.6mm }
.g ul, .g ol { margin: 0; padding-left: 5mm }
.g .lead { font-size: 12pt; color: ${C.ink} }
.g table { width: 100%; border-collapse: collapse; font-size: 9.6pt; font-weight: 400 }
.g th { text-align: left; font-weight: 500; color: ${C.ink}; border-bottom: 0.5mm solid ${C.navy}; padding: 1.2mm 1.5mm }
.g td { border-bottom: 0.3mm solid #D6E6F2; padding: 1.05mm 1.5mm; vertical-align: top }
.g td.n { font-weight: 600; text-align: center; width: 9mm }
.g tr.epi td { background: #FCE3EA }
.g .cols2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6mm }
.g .box { background: ${C.skyLight}; border: 0.4mm solid #D6E6F2; border-radius: 4mm; padding: 3mm 4mm; margin-top: 2mm }
.g .warm { background: #FEF4D6; border-color: ${C.yellow} }
`;

const html = (body: string, land = false) =>
  `<!doctype html><html lang="sv"><head><meta charset="utf-8"><title>Slottets adventskalender</title>` +
  `<link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600&display=swap" rel="stylesheet">` +
  `<style>${CSS}</style></head><body class="${land ? 'land' : ''}">${body}</body></html>`;

/** The day's number in a castle window, as on the poster. */
const numberWindow = (n: number) =>
  `<svg class="num" viewBox="0 0 300 340"><rect x="12" y="12" width="276" height="316" rx="${n === 24 ? 138 : 40}" fill="${n === 24 ? '#8A5A3B' : C.windowLight}" stroke="${C.navy}" stroke-width="10"/>` +
  `<circle cx="150" cy="${n === 24 ? 196 : 170}" r="104" fill="#fff" stroke="${C.navy}" stroke-width="8"/>` +
  `<text x="150" y="${(n === 24 ? 196 : 170) + 46}" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="600" font-size="${n > 9 ? 124 : 140}" fill="${n === 24 ? C.raspberry : C.navy}">${n}</text></svg>`;

const PLAY = `<svg viewBox="0 0 40 40"><rect x="2" y="6" width="36" height="26" rx="6" fill="#fff" stroke="${C.navy}" stroke-width="3"/><path d="M16 13 L27 19 L16 25Z" fill="${C.raspberry}"/><path d="M14 36 H26" stroke="${C.navy}" stroke-width="3" stroke-linecap="round"/></svg>`;

function daySheet(d: AdventDay): string {
  const dots = Array.from({ length: 24 }, (_, i) => `<i class="${i + 1 < d.n ? 'on' : i + 1 === d.n ? 'today' : ''}"></i>`).join('');
  const pose = d.from === 'sven' ? 'happy' : d.from === 'olof' ? 'hello' : 'wave';
  const tmpl = d.templates?.length ? `<div class="tmpl"><span>Mallen finns på nästa sida.</span><span>Slottets adventskalender ${YEAR}</span></div>` : `<div class="tmpl"><span></span><span>Slottets adventskalender ${YEAR}</span></div>`;
  return `<section class="page">
  <div class="head">${numberWindow(d.n)}
    <div class="what"><div class="lucka">Lucka ${d.n}</div><h1>${esc(d.pyssel.title)}</h1><div class="date">${dateLabel(d.n)}</div></div>
    <svg class="pic" viewBox="0 0 200 200">${windowPic(d.window)}</svg>
  </div>
  <div class="dots">${dots}<span>${daysLeft(d.n)}</span></div>
  <div class="msg"><div class="who">${characterSvg(d.from, { expression: 'glad', pose })}</div>
    <div class="bubble"><div class="from"><span>Från ${SPEAKER_NAME[d.from]}</span><span>Läs högt</span></div>${esc(d.message)}</div></div>
  ${d.episode ? `<div class="ep">${PLAY}<span>Dagens avsnitt: <b>${esc(d.episode)}</b></span></div>` : ''}
  <div class="pyssel"><h2>Dagens pyssel <small>ca ${d.pyssel.minutes} min</small></h2>
    <div class="cols">
      <div><h3>Du behöver</h3><ul class="need">${d.pyssel.need.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
      <div><h3>Så gör ni</h3><ol class="steps">${d.pyssel.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></div>
    </div>
    <div class="talk"><b>Prata om:</b><span>${esc(d.talk)}</span></div>
    <div class="learn"><b>Det här tränar:</b> ${esc(d.learn)}</div>
  </div>
  <div class="foot">${d.prep ? `<div class="prep"><b>Till i morgon:</b> ${esc(d.prep)}</div>` : ''}${tmpl}</div>
</section>`;
}

function templatePages(d: AdventDay): string {
  return (d.templates ?? [])
    .map((id) => {
      const t = template(id);
      return `<section class="page"><div class="thead"><div><h1>${esc(t.title)}</h1><p>${esc(t.hint)}</p></div><div class="tag">Lucka ${d.n}</div></div>` +
        `<svg class="tsvg" viewBox="0 0 ${T_W} ${T_H}" preserveAspectRatio="xMidYMid meet">${t.svg}</svg></section>`;
    })
    .join('');
}

/** What to have ready on the evening before day n (shopping included). */
const EVENING_BEFORE: Record<number, string> = {
  1: 'Skriv ut och gör i ordning kalendern. Skriv ut lucka 1.',
  5: 'Pepparkaksdeg och formar.',
  6: 'En papptallrik (eller kartong) och en splint eller piprensare.',
  7: 'Ta med en påse för kottar när ni går hem i morgon.',
  8: 'En potatis och färg till stämpeln, och kartong till kortet.',
  11: 'En låda med vatten i frysen (det står på lucka 10).',
  12: 'Ingredienser till lussekatter: saffran, jäst, russin och ägg.',
  13: 'Ett batteriljus till luciatåget.',
  16: 'En liten sak att ge bort, en kartong och omslagspapper.',
  18: 'Bomullspinnar (tops).',
  19: 'Ingen snö? Frys en hink vatten med en burk i mitten (det står på lucka 18). Värmeljus.',
  21: 'Piprensare och röda och vita pärlor.',
  22: 'Ett pepparkakshus att bygga, florsocker och godis.',
  24: 'Ta ett stort bett av moroten när Elsa sover!',
};

function guide(): string {
  const rows = DAYS.map(
    (d) =>
      `<tr class="${d.episode ? 'epi' : ''}"><td class="n">${d.n}</td><td>${dateLabel(d.n).replace(' december', '/12')}</td><td>${esc(d.pyssel.title)}${d.episode ? ` <span style="color:${C.raspberry}">· avsnitt: ${esc(d.episode)}</span>` : ''}</td><td>${d.pyssel.minutes} min</td><td>${d.templates ? 'ja' : ''}</td><td>${EVENING_BEFORE[d.n] ? esc(EVENING_BEFORE[d.n]) : ''}</td></tr>`,
  ).join('');
  return `<section class="page g">
  <h1>Slottets adventskalender</h1>
  <p class="lead">En lucka om dagen, 1–24 december ${YEAR}. Varje dag har en hälsning från någon på slottet och ett pyssel att göra tillsammans. Den här guiden är till dig som vuxen.</p>
  <h2>Berättelsen</h2>
  <p>Slottet ska pyntas till jul, och prinsessan Elsa behöver en julhjälpare: Elsa hemma. Varje dag ber någon på slottet om hjälp med något. Det kan vara snöflingor till Stora salen, en stjärna till Stjärntornet eller en morot till Sven. Det Elsa gör blir pynt hemma, och på julafton visar avsnittet slottet pyntat med hennes saker.</p>
  <h2>Så går det till varje dag</h2>
  <ol>
    <li>Hitta dagens nummer på kalendern och öppna luckan. Vem eller vad finns där inne?</li>
    <li>Läs hälsningen högt. Den står i pratbubblan på dagens blad.</li>
    <li>Gör pysslet tillsammans: ungefär 15–20 minuter på vardagar och längre på helgerna. Stegen på bladet är till dig. Låt Elsa göra så mycket som möjligt själv.</li>
    <li>Ställ frågan under <b>Prata om</b>. Där sitter lärandet: siffror, bokstäver, klockan, former och naturvetenskap.</li>
  </ol>
  <p>På söndagarna (2:a, 3:e och 4:e advent) och på julafton finns ett kort avsnitt av Elsas Vinterland, 1–2 minuter. Avsnitten kommer separat.</p>
  <div class="cols2">
    <div>
      <h2>I kväll: kalendern</h2>
      <ol>
        <li>Skriv ut <b>0-kalendern.pdf</b> i <b>verklig storlek (100 %)</b>, gärna framsidan på tjockare papper. Den går också att skriva ut i A3.</li>
        <li>Skär luckorna på framsidan med en hobbykniv: längs kanten på tre sidor. Den prickade kanten är gångjärnet.</li>
        <li>Lägg framsidan på baksidan och stryk lim bara <i>mellan</i> luckorna. Häng upp den i Elsas höjd.</li>
      </ol>
      <p>Utan kniv: skriv bara ut framsidan. Elsa färglägger dagens lucka eller sätter ett klistermärke på den.</p>
    </div>
    <div>
      <h2>Dagens blad</h2>
      <p>Varje <b>lucka-NN.pdf</b> är dagens blad, plus mallen om pysslet har en. Skriv ut dagen innan, eller alla på en gång: <b>alla-luckor.pdf</b>. Mallarna till klockan, stjärnan och sagokorten blir bäst på tjockt papper.</p>
      <div class="box warm"><b>Till slottet:</b> spara (eller fotografera) porträttet från lucka 1, en snöflinga från lucka 2 och stjärnan från lucka 10. Skicka bilderna senast den 20 december, så hänger de i Stora salen i julaftonens avsnitt.</div>
      <h2>Säkerhet</h2>
      <ul>
        <li>Vuxen tänder alla ljus (lucka 19). Batteriljus i luciatåget.</li>
        <li>Pärlor (lucka 21) och små saker: sitt med hela tiden.</li>
        <li>Salt svider i små sår (lucka 11): tvätta händerna efteråt.</li>
        <li>Karamellfärg och vattenfärg färgar: ha en bricka och gamla kläder.</li>
      </ul>
    </div>
  </div>
</section>
<section class="page g">
  <h1 style="font-size:20pt">De 24 luckorna</h1>
  <p class="lead" style="font-size:10.5pt">Rosa rader har ett avsnitt. ”Kvällen innan” är det som behöver finnas hemma, eller göras, kvällen före luckan.</p>
  <table><thead><tr><th>Lucka</th><th>Dag</th><th>Pyssel</th><th>Tid</th><th>Mall</th><th>Kvällen innan</th></tr></thead><tbody>${rows}</tbody></table>
</section>
<section class="page g">
  <h1 style="font-size:20pt">Inköpslista</h1>
  <p class="lead" style="font-size:10.5pt">Det mesta finns hemma. Det som är <b>fetstilt</b> behöver de flesta köpa.</p>
  <div class="cols2">
    <div>
      <h2>Pyssel</h2>
      <ul>
        <li>färgpennor eller kritor, en barnsax, tejp, limstift och hobbylim</li>
        <li>tjockt papper eller kartong, och vanligt skrivarpapper</li>
        <li><b>papptallrikar</b> och en <b>splint</b> (lucka 6, går att byta mot piprensare)</li>
        <li><b>piprensare</b> och <b>röda och vita pärlor</b> (lucka 21)</li>
        <li><b>bomullspinnar (tops)</b> (lucka 18)</li>
        <li>vit färg och pensel, vattenfärg eller karamellfärg</li>
        <li>snöre, häftmassa, omslagspapper och presentsnöre</li>
        <li><b>batteriljus</b> (lucka 13) och värmeljus (lucka 19)</li>
      </ul>
      <h2>Bra att ha</h2>
      <ul>
        <li>en muffinsform, en plastlåda (glassbytta), en bricka eller ugnsform</li>
        <li>en hink och en mindre burk, om det inte finns snö (lucka 19)</li>
        <li>ett förstoringsglas, om ni har (lucka 18)</li>
      </ul>
    </div>
    <div>
      <h2>Kök</h2>
      <ul>
        <li><b>pepparkaksdeg</b> och pepparkaksformar (lucka 5)</li>
        <li><b>saffran</b>, jäst, russin och ägg till lussekatter (lucka 12)</li>
        <li><b>ett pepparkakshus att bygga</b>, florsocker och godis (lucka 22)</li>
        <li>salt (lucka 11 och 15), mjöl</li>
        <li>lingon, apelsin eller granris (lucka 3)</li>
        <li>en potatis (lucka 8)</li>
        <li>morötter (lucka 23)</li>
      </ul>
      <div class="box"><b>Om det inte snöar:</b> lucka 15 fungerar med salt eller mjöl på en bricka, lucka 18 med mörkt papper och lucka 19 med en islykta från frysen.</div>
      <div class="box warm"><b>Hemligt till lucka 23–24:</b> när Elsa sover på kvällen den 23 tar du ett stort bett av moroten och tar med teckningen. Sven har varit där!</div>
    </div>
  </div>
</section>`;
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const require = createRequire(import.meta.url);
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ args: ['--disable-gpu'] });
  const pdf = async (name: string, body: string, land = false) => {
    const page = await browser.newPage();
    const doc = html(body, land);
    await page.setContent(doc, { waitUntil: 'networkidle', timeout: 120000 });
    await page.evaluate(() => document.fonts.ready);
    const file = path.join(OUT, name);
    await page.pdf({ path: file, format: 'A4', landscape: land, printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
    if (keepHtml) fs.writeFileSync(file.replace(/\.pdf$/, '.html'), doc);
    await page.close();
    console.log('wrote', path.relative(ROOT, file));
  };

  const days = only.length ? DAYS.filter((d) => only.includes(d.n)) : DAYS;
  if (!only.length) {
    await pdf('0-foraldraguide.pdf', guide());
    await pdf('0-kalendern.pdf', `<section class="page">${posterFront()}</section><section class="page">${posterBack()}</section>`.replace(/<svg xmlns/g, '<svg style="width:297mm;height:210mm;display:block" xmlns'), true);
  }
  for (const d of days) await pdf(`lucka-${String(d.n).padStart(2, '0')}.pdf`, daySheet(d) + templatePages(d));
  if (!only.length) await pdf('alla-luckor.pdf', DAYS.map((d) => daySheet(d) + templatePages(d)).join(''));
  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
