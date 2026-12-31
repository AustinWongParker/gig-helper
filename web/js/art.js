// Illustrated placeholder pictures and the sample "video" player.
// Replace these with real photos and videos when they are ready.

const HALF = 'C22,0 42,8 43,30 C45,44 36,48 40,58 C27,64 26,90 42,100 C41,106 53,116 53,138 C53,165 28,176 0,176';
const BODY = `M0,0 ${HALF} C-28,176 -53,165 -53,138 C-53,116 -41,106 -42,100 C-26,90 -27,64 -40,58 C-36,48 -45,44 -43,30 C-42,8 -22,0 0,0Z`;
const at = (x, y, s, r, inner) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${inner}</g>`;

// Violin, viola, cello and double bass share one body
function strings(x, y, s, r, { wood = 'wood', pin = false, chin = false } = {}) {
  const f = d => `<path d="M${17 * d},68 c${-6 * d},2 ${-4 * d},10 ${1 * d},16 c${5 * d},7 ${7 * d},14 ${1 * d},17" fill="none" stroke="#1c0a08" stroke-width="2.6" stroke-linecap="round"/><circle cx="${17 * d}" cy="69" r="2.6" fill="#1c0a08"/><circle cx="${19 * d}" cy="100" r="3" fill="#1c0a08"/>`;
  return at(x, y, s, r, `
    ${pin ? '<path d="M0,176 V232" stroke="#d9d3da" stroke-width="3"/>' : ''}
    <path d="${BODY}" transform="translate(7 6)" fill="#12060f" opacity=".45"/>
    <path d="${BODY}" fill="url(#${wood})"/>
    <path d="M0,0 ${HALF} Z" fill="#2b0a08" opacity=".2"/>
    <path d="${BODY}" transform="translate(0 7) scale(.92)" fill="none" stroke="#3a100a" stroke-width="1.3" opacity=".8"/>
    <path d="M-38,22 C-34,8 -18,5 -6,5 M-49,132 C-47,118 -40,112 -37,106" fill="none" stroke="#ffe2b8" stroke-width="2.6" stroke-linecap="round" opacity=".75"/>
    ${f(1)}${f(-1)}
    ${chin ? '<path d="M-44,150 c4,-16 26,-18 32,-4 c2,14 -4,26 -12,28 c-14,-4 -22,-12 -20,-24z" fill="#1b1016"/>' : ''}
    <path d="M-5,-100 L5,-100 L8,60 L-8,60Z" fill="#1b1016"/><path d="M-5,-100 L-3,-100 L-5,60 L-8,60Z" fill="#59434f"/>
    <path d="M-5,-99 L-6,-122 C-9,-136 9,-138 8,-125 C7,-118 -1,-119 0,-125" fill="url(#${wood})" stroke="#3a100a" stroke-width="1.5"/>
    <path d="M-15,-108 h10 M5,-108 h10 M-15,-117 h10 M5,-117 h10" stroke="#1b1016" stroke-width="4" stroke-linecap="round"/>
    <path d="M-7,112 L7,112 L10,160 Q0,168 -10,160Z" fill="#1b1016"/>
    <path d="M-14,92 Q0,80 14,92 L11,95 Q0,90 -11,95Z" fill="#edc98f"/>
    <g class="str"><path d="M-3.5,-99 L-6,86 L-4,113 M-1.2,-99 L-2,84 L-1.4,113 M1.2,-99 L2,84 L1.4,113 M3.5,-99 L6,86 L4,113" fill="none" stroke="#f6eee6" stroke-width=".9"/></g>`);
}
// A bow standing or lying beside its instrument. x, y is its centre; r = 0 is upright with the tip at the top.
function bow(x, y, s, r) {
  const stick = 'M4,-122 C-1,-60 0,30 7,128';
  return at(x, y, s, r, `
    <path d="${stick}" transform="translate(6 5)" fill="none" stroke="#12060f" stroke-width="5" opacity=".35"/>
    <path d="M-10,-117 L-9,99 L-5,99 L-7,-117Z" fill="#fffaf0"/><path d="M-7,-117 L-5,99" stroke="#b9a9a4" stroke-width=".9"/>
    <path d="${stick}" fill="none" stroke="#4d0f12" stroke-width="5.4" stroke-linecap="round"/><path d="M3,-118 C-2,-60 -1,30 5.6,122" fill="none" stroke="#b5483a" stroke-width="1.5"/>
    <path d="M-12,-115 C-8,-123 -1,-127 0,-139 C6,-134 9,-122 5,-104 C3,-111 -3,-114 -12,-113Z" fill="#7d1a17"/><path d="M-12,-115.5 L-2,-114 L-2,-111.5 L-12,-112.5Z" fill="#fff4dc"/>
    <path d="M3.6,72 L5.4,98" stroke="#e3dde6" stroke-width="6.4"/><path d="M3.8,77 l3,-.4 M4.2,83 l3,-.4 M4.6,89 l3,-.4" stroke="#8f8496" stroke-width="1"/>
    <path d="M-10,98 H4 L8,124 H1 C-3,124 -2,115 -8,113Z" fill="#17101a"/><path d="M-11,95 H-2 V102 H-10Z" fill="url(#brass)"/><circle cx="0" cy="110" r="2.6" fill="#f2eef4"/>
    <path d="M6.8,126 L7.8,138" stroke="#17101a" stroke-width="6.6"/><path d="M6.8,126 L7,129 M7.6,135 L7.9,139" stroke="#f0c56c" stroke-width="7"/>`);
}
function guitar(x, y, s, r) {
  return at(x, y, s, r, `
    <path d="M0,0 C40,-4 50,20 42,46 C36,64 40,72 52,90 C70,124 48,164 0,164 C-48,164 -70,124 -52,90 C-40,72 -36,64 -42,46 C-50,20 -40,-4 0,0Z" fill="url(#pale)" stroke="#5a2412" stroke-width="4"/>
    <path d="M0,0 C40,-4 50,20 42,46 C36,64 40,72 52,90 C70,124 48,164 0,164Z" fill="#7a2c10" opacity=".18"/>
    <circle cy="66" r="20" fill="#1c0a08"/><circle cy="66" r="23" fill="none" stroke="#8c3a1c" stroke-width="3"/>
    <path d="M-7,-124 H7 L8,50 H-8Z" fill="#2a1218"/>${[...Array(11)].map((_, i) => `<path d="M-7.5,${-110 + i * 14} h15" stroke="#cbb7a8" stroke-width="1"/>`).join('')}
    <path d="M-10,-124 L-12,-164 Q0,-170 12,-164 L10,-124Z" fill="#6d2a14"/><path d="M-18,-156 h8 M-18,-145 h8 M-18,-134 h8 M10,-156 h8 M10,-145 h8 M10,-134 h8" stroke="#efe5da" stroke-width="4" stroke-linecap="round"/>
    <rect x="-24" y="120" width="48" height="9" rx="2" fill="#2a1218"/>
    <g class="str"><path d="${[-5, -3, -1, 1, 3, 5].map(i => `M${i},-124 L${i * 1.1},122`).join('')}" stroke="#fff6ea" stroke-width=".8"/></g>`);
}
function harp(x, y, s) {
  const top = q => 14 + 46 * q / 130 + 20 * Math.sin(q / 130 * Math.PI), bot = q => 60 + (130 - q) * 2.3;
  const pts = [...Array(14)].map((_, i) => i * 10);
  return at(x, y, s, 0, `
    <ellipse cx="50" cy="300" rx="80" ry="8" fill="#12060f" opacity=".45"/>
    <path d="M126,54 L142,62 L58,292 L14,292Z" fill="url(#wood)"/><path d="M142,62 L58,292 L42,292 L136,58Z" fill="#2b0a08" opacity=".35"/>
    <g class="str"><path d="${[...Array(15)].map((_, i) => 14 + i * 7.6).map(q => `M${q},${top(q)} V${Math.min(bot(q), 290)}`).join('')}" stroke="#fff3e2" stroke-width="1.1"/></g>
    <path d="M-2,12 V288" stroke="url(#brass)" stroke-width="13"/><path d="M-6,20 V282" stroke="#fff1c9" stroke-width="2" opacity=".8"/>
    <path d="M${pts.map(q => `${q},${top(q)}`).join(' L')}" fill="none" stroke="url(#brass)" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M-14,4 Q-2,-18 10,4 L8,18 H-12Z" fill="#f0c56c"/><path d="M-16,284 H64 L70,300 H-22Z" fill="#7a2814"/>`);
}
function piano(x, y, s) {
  return at(x, y, s, 0, `
    <ellipse cx="130" cy="222" rx="150" ry="9" fill="#12060f" opacity=".45"/>
    <path d="M34,96 L252,96 L224,-34 C170,-66 120,-10 74,-22 C50,-28 38,10 34,96Z" fill="#1a1119"/><path d="M46,88 L240,88 L216,-24 C172,-48 122,2 78,-10 C58,-12 50,20 46,88Z" fill="url(#lid)"/>
    <path d="M196,96 L206,0" stroke="#d8b36a" stroke-width="3"/>
    <path d="M36,220 V130 M150,220 V130 M238,220 V130" stroke="#1a1119" stroke-width="12"/>
    <rect x="0" y="92" width="262" height="42" rx="7" fill="#24161f"/><path d="M6,96 H256" stroke="#8d6f80" stroke-width="2"/>
    <rect x="-22" y="112" width="120" height="14" fill="#fffaf2"/>${[...Array(13)].map((_, i) => `<rect x="${-15 + i * 8.6}" y="112" width="4" height="8" fill="#1a1119"/>`).join('')}<rect x="-26" y="125" width="128" height="10" rx="3" fill="#24161f"/>`);
}
function drums(x, y, s) {
  const drum = (a, b, w, h) => `<path d="M${a},${b} v${h} a${w / 2},${w / 8} 0 0 0 ${w},0 v${-h}Z" fill="#9b1c3c"/><path d="M${a + w * .7},${b} v${h + 5} q${w * .2},-1 ${w * .3},-5 v${-h}Z" fill="#4f0a20"/><ellipse cx="${a + w / 2}" cy="${b}" rx="${w / 2}" ry="${w / 8}" fill="#fff1e0" stroke="#d9d3da" stroke-width="3"/>`;
  return at(x, y, s, 0, `<ellipse cx="90" cy="194" rx="130" ry="9" fill="#12060f" opacity=".45"/>
    <path d="M-10,190 L-2,20 M190,190 L182,0" stroke="#c9c2cc" stroke-width="4"/>
    <circle cx="90" cy="130" r="60" fill="#6e1029"/><circle cx="90" cy="130" r="51" fill="#fbeee0"/><circle cx="90" cy="130" r="51" fill="none" stroke="#d9d3da" stroke-width="4"/>
    ${drum(30, 38, 56, 34)}${drum(96, 38, 56, 34)}${drum(-14, 104, 58, 26)}
    <g class="cym"><ellipse cx="-2" cy="20" rx="42" ry="7" fill="url(#brass)"/><ellipse cx="182" cy="0" rx="50" ry="8" fill="url(#brass)"/></g>`);
}
function mic(x, y, s) {
  return at(x, y, s, 0, `<ellipse cx="0" cy="262" rx="48" ry="8" fill="#12060f" opacity=".5"/><path d="M0,70 V258" stroke="#cfc7d0" stroke-width="6"/><ellipse cx="0" cy="258" rx="38" ry="7" fill="#cfc7d0"/>
    <rect x="-27" y="-30" width="54" height="88" rx="27" fill="url(#steel)"/><path d="M-27,2 H27 M-27,22 H27 M-14,-26 V54 M0,-30 V58 M14,-26 V54" stroke="#49404d" stroke-width="4"/><rect x="-10" y="58" width="20" height="16" fill="#49404d"/><path d="M-18,-12 Q-14,-24 -4,-25" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`);
}
function decks(x, y, s) {
  const disc = c => `<g transform="translate(${c} 62)"><circle r="50" fill="#120c14"/><g class="disc"><circle r="38" fill="none" stroke="#4b3d4c"/><circle r="29" fill="none" stroke="#4b3d4c"/><circle r="17" fill="#c21f4a"/><path d="M0,0 V-15" stroke="#fff" stroke-width="3"/></g></g>`;
  return at(x, y, s, 0, `<path d="M-10,130 H330 L350,170 H-30Z" fill="#12060f" opacity=".5"/><rect width="320" height="130" rx="10" fill="#3a2b38"/><rect x="6" y="6" width="308" height="10" rx="5" fill="#6a5265"/>${disc(66)}${disc(254)}<rect x="130" y="24" width="60" height="92" rx="5" fill="#120c14"/>${[0, 1, 2].map(i => `<path d="M${145 + i * 15},36 V84" stroke="#6a5265" stroke-width="3"/><rect x="${140 + i * 15}" y="${46 + i * 11}" width="10" height="8" rx="2" fill="#f3cfc9"/>`).join('')}`);
}

const bulbs = (w, y, n, sag = 46) => {
  let out = `<path d="M0,${y} Q${w / 4},${y + sag * 2} ${w / 2},${y} T${w},${y}" fill="none" stroke="#2a1022" stroke-width="2"/>`;
  for (let i = 0; i <= n; i++) {
    const t = i / n * 2, u = t % 1, half = t < 1 ? 0 : w / 2, d = (t < 1 ? 1 : -1) * sag * 4 * u * (1 - u) / 1;
    out += `<g class="bulb d${i % 7}"><circle cx="${half + u * w / 2}" cy="${y + d + 7}" r="13" fill="#ffd9a0" opacity=".22"/><circle cx="${half + u * w / 2}" cy="${y + d + 7}" r="4.6" fill="#fff0cf"/></g>`;
  }
  return out;
};
const arch = (x, y, w, h, f) => `<path d="M${x},${y + h} V${y + w / 2} a${w / 2},${w / 2} 0 0 1 ${w},0 V${y + h}Z" fill="${f}"/>`;
const backs = {
  garden: `<rect width="640" height="400" fill="url(#dusk)"/><path d="M0,250 Q120,190 260,236 T640,206 V400 H0Z" fill="#8f3b5b"/><path d="M0,290 Q180,240 340,280 T640,262 V400 H0Z" fill="#5c1f40"/><rect y="326" width="640" height="74" fill="#33102a"/>${bulbs(640, 44, 18)}`,
  hall: `<rect width="640" height="400" fill="#efd3cd"/>${[30, 190, 350, 510].map(x => arch(x, 40, 100, 260, '#fbeeea') + arch(x + 10, 52, 80, 248, 'url(#dusk)')).join('')}<rect y="316" width="640" height="84" fill="#a65b5e"/><path d="M60,400 L130,316 H190 L170,400Z M380,400 L370,316 H430 L490,400Z" fill="#f7d9cf" opacity=".5"/>`,
  club: `<rect width="640" height="400" fill="#4d0f2c"/>${[...Array(11)].map((_, i) => `<path d="M${i * 62 - 10},0 q22,160 0,330 h30 q14,-170 0,-330Z" fill="${i % 2 ? '#701a3e' : '#8b2149'}"/>`).join('')}<path d="M320,-40 L70,340 H570Z" fill="#ffd9c9" opacity=".2"/><rect y="326" width="640" height="74" fill="#210a1b"/><ellipse cx="320" cy="350" rx="250" ry="26" fill="#ffd9c9" opacity=".22"/>`,
  terrace: `<rect width="640" height="400" fill="url(#noon)"/><circle cx="500" cy="96" r="38" fill="#fff4e2"/><path d="M0,226 H640 V320 H0Z" fill="#3c7f93"/><path d="M430,240 h140 M452,256 h96 M400,272 h190" stroke="#ffe9d2" stroke-width="3" opacity=".7"/><path d="M0,226 Q90,150 200,226Z" fill="#8b5a76"/><rect y="306" width="640" height="94" fill="#e9b9a6"/><path d="M0,306 H640" stroke="#fff1e6" stroke-width="10"/>${[...Array(17)].map((_, i) => `<path d="M${i * 40 + 8},260 q12,22 0,46 h16 q-12,-24 0,-46Z" fill="#fff1e6"/>`).join('')}<path d="M0,258 H640" stroke="#fff1e6" stroke-width="9"/>`,
  chapel: `<rect width="640" height="400" fill="#6d3753"/>${arch(180, 10, 280, 330, '#8d4d69')}${arch(230, 40, 180, 230, 'url(#noon)')}<path d="M320,40 V270 M230,150 H410" stroke="#6d3753" stroke-width="7"/>${arch(20, 80, 90, 240, '#5a2b45')}${arch(530, 80, 90, 240, '#5a2b45')}<path d="M230,270 L120,400 H520 L410,270Z" fill="#ffe0c8" opacity=".22"/><rect y="336" width="640" height="64" fill="#3b1730" opacity=".7"/>`,
  loft: `<rect width="640" height="400" fill="#c98b84"/>${[40, 240, 440].map(x => `<rect x="${x}" y="30" width="160" height="220" fill="url(#noon)"/><path d="M${x + 80},30 v220 M${x},104 h160 M${x},178 h160" stroke="#5a2b38" stroke-width="6"/><rect x="${x}" y="30" width="160" height="220" fill="none" stroke="#5a2b38" stroke-width="8"/>`).join('')}<rect y="314" width="640" height="86" fill="#6e3340"/>`,
};
const casts = {
  quartet: ['garden', () => strings(110, 190, .84, -10, { chin: true }) + strings(248, 188, .84, 6, { wood: 'amberw', chin: true }) + strings(388, 176, .96, -5, { wood: 'wood', chin: true }) + strings(532, 160, 1.2, 8, { wood: 'deep', pin: true }) + bow(40, 252, .84, -8) + bow(196, 374, .84, 86) + bow(316, 256, .9, 5) + bow(608, 240, 1.08, -5)],
  trio: ['hall', () => strings(150, 186, .95, -8, { chin: true }) + strings(312, 178, 1.02, 5, { wood: 'amberw', chin: true }) + strings(486, 150, 1.25, 6, { wood: 'deep', pin: true }) + bow(62, 254, .95, 11) + bow(382, 250, .95, -7) + bow(588, 236, 1.12, 7)],
  duo: ['chapel', () => strings(206, 182, 1.1, -10, { chin: true, wood: 'amberw' }) + strings(424, 142, 1.4, 7, { pin: true }) + bow(116, 252, 1.02, 13) + bow(532, 232, 1.22, -9)],
  jazz: ['club', () => piano(36, 140, 1) + strings(364, 146, 1.32, 4, { wood: 'deep', pin: true }) + drums(456, 206, .86)],
  spanish: ['terrace', () => guitar(230, 176, 1.12, -14) + strings(440, 176, 1.1, 10, { chin: true }) + bow(542, 252, 1.02, -14)],
  harp: ['loft', () => harp(166, 52, 1.1) + strings(446, 180, 1.1, 9, { chin: true }) + bow(552, 252, 1.02, 10)],
  violin: ['hall', () => strings(320, 172, 1.28, 14, { chin: true }) + bow(446, 238, 1.16, -11)], cello: ['chapel', () => strings(320, 142, 1.42, 8, { pin: true }) + bow(456, 226, 1.26, 9)],
  viola: ['garden', () => strings(320, 172, 1.28, -12, { wood: 'deep', chin: true }) + bow(196, 242, 1.16, 12)], piano: ['loft', () => piano(196, 136, 1.06)],
  solharp: ['hall', () => harp(256, 44, 1.14)], guitar: ['terrace', () => guitar(320, 180, 1.24, 14)], bass: ['club', () => strings(320, 136, 1.46, -5, { wood: 'deep', pin: true })],
  drums: ['club', () => drums(212, 142, 1.16)], voice: ['club', () => mic(320, 96, 1)], dj: ['club', () => decks(160, 206, 1)],
};
const scene = (k, label = '') => `<svg class="scene" viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${backs[casts[k][0]]}${casts[k][1]()}</svg>`;

const heroArt = () => {
  const win = [...Array(7)].map((_, i) => arch(596 + i * 62, 506, 34, 74, '#ffe0ae')).join('');
  return `<svg class="scene" viewBox="0 0 1440 900" preserveAspectRatio="xMaxYMid slice" role="img" aria-label="Illustration of a cello and violin in front of a villa lit for an evening party">
  <rect width="1440" height="900" fill="url(#dusk)"/><circle cx="640" cy="210" r="46" fill="#ffe9d6"/>
  <path d="M0,500 Q240,390 520,470 T1000,430 T1440,470 V900 H0Z" fill="#a9486a"/><path d="M0,570 Q260,480 560,560 T1440,520 V900 H0Z" fill="#7b2b50"/>
  <path d="M560,640 V480 H1060 V640Z" fill="#552042"/><path d="M546,482 L600,438 H1020 L1074,482Z" fill="#3b1230"/><path d="M760,440 V392 H860 V440Z" fill="#552042"/><path d="M748,394 L810,360 L872,394Z" fill="#3b1230"/>${arch(792, 402, 36, 38, '#ffe0ae')}${win}
  ${[60, 150, 226, 470, 1120, 1210, 1330].map((x, i) => `<path d="M${x},680 Q${x - 26},${500 - i % 3 * 40} ${x},${400 - i % 3 * 46} Q${x + 26},${500 - i % 3 * 40} ${x},680Z" fill="${i % 2 ? '#431436' : '#54193f'}"/>`).join('')}
  <path d="M0,650 Q500,600 1440,640 V900 H0Z" fill="#431436"/><path d="M640,630 Q700,640 540,900 H1010 Q850,700 900,630Z" fill="#d98784" opacity=".5"/>
  <path d="M0,800 Q700,740 1440,790 V900 H0Z" fill="#260a20"/>${bulbs(1440, 170, 30, 50)}
  ${strings(1000, 520, 1.6, -20, { wood: 'amberw', chin: true })}${strings(1226, 452, 2.38, 10, { pin: true })}${bow(896, 690, 1.4, -15)}${bow(1376, 610, 1.9, -7)}</svg>`;
};

// ---- Sample "videos": animated illustration plus a synthesised public-domain melody ----
const TUNES = {
  canon: { name: 'Canon in D, Pachelbel', bpm: 92, voice: 'bow', a: 'F#5:2 E5:2 D5:2 C#5:2 B4:2 A4:2 B4:2 C#5:2 D5:2 C#5:2 B4:2 A4:2 G4:2 F#4:2 G4:2 E4:2 D5:1 F#5:1 A5:1 G5:1 F#5:1 D5:1 F#5:1 E5:1 D5:1 B4:1 D5:1 A5:1 G5:1 B5:1 A5:1 G5:1 F#5:4', b: 'D3:2 A2:2 B2:2 F#2:2 G2:2 D2:2 G2:2 A2:2 D3:2 A2:2 B2:2 F#2:2 G2:2 D2:2 G2:2 A2:2 D3:2 A2:2 B2:2 F#2:2 G2:2 D2:2 G2:2 A2:2 D3:4' },
  ode: { name: 'Ode to Joy, Beethoven', bpm: 112, voice: 'bow', a: 'F#4:1 F#4:1 G4:1 A4:1 A4:1 G4:1 F#4:1 E4:1 D4:1 D4:1 E4:1 F#4:1 F#4:1.5 E4:.5 E4:2 F#4:1 F#4:1 G4:1 A4:1 A4:1 G4:1 F#4:1 E4:1 D4:1 D4:1 E4:1 F#4:1 E4:1.5 D4:.5 D4:2', b: 'D3:4 A2:4 B2:4 A2:4 D3:4 A2:4 B2:4 A2:2 D3:2' },
  minuet: { name: 'Minuet in G, Petzold', bpm: 126, voice: 'bow', a: 'D5:1 G4:.5 A4:.5 B4:.5 C5:.5 D5:1 G4:1 G4:1 E5:1 C5:.5 D5:.5 E5:.5 F#5:.5 G5:1 G4:1 G4:1 C5:1 D5:.5 C5:.5 B4:.5 A4:.5 B4:1 C5:.5 B4:.5 A4:.5 G4:.5 F#4:1 G4:.5 A4:.5 B4:.5 G4:.5 A4:3', b: 'G2:3 B2:3 C3:3 B2:3 A2:3 G2:3 D3:3 D2:3' },
  saints: { name: 'When the Saints, traditional', bpm: 168, voice: 'keys', a: 'C4:1 E4:1 F4:1 G4:5 C4:1 E4:1 F4:1 G4:5 C4:1 E4:1 F4:1 G4:2 E4:2 C4:2 E4:2 D4:5 E4:1 E4:1 D4:1 C4:3 C4:1 E4:2 G4:1 G4:1 F4:4 E4:1 F4:1 G4:2 E4:2 C4:2 D4:2 C4:4', b: 'C3:1 G2:1 A2:1 C3:1 E3:1 G2:1 A2:1 C3:1 E3:1 G2:1 A2:1 C3:1 E3:1 G2:1 A2:1 C3:1 E3:1 G2:1 A2:1 C3:1 E3:1 G2:1 A2:1 C3:1 G2:1 B2:1 D3:1 G2:1 C3:1 E3:1 G3:1 E3:1 C3:1 E3:1 G3:1 E3:1 F2:1 A2:1 C3:1 F2:1 C3:1 E3:1 G3:1 E3:1 C3:1 A2:1 G2:1 B2:1 C3:4' },
  romance: { name: 'Romance, traditional', bpm: 150, voice: 'pluck', a: 'B4:2 B4:2 B4:2 B4:2 A4:2 G4:2 G4:2 F#4:2 E4:2 E4:2 G4:2 B4:2 E5:2 E5:2 E5:2 E5:2 D5:2 C5:2 C5:2 B4:2 A4:2 A4:2 B4:2 C5:2 B4:6', b: 'E2:1 B3:1 G3:1 B3:1 G3:1 B3:1 E2:1 B3:1 G3:1 B3:1 G3:1 B3:1 E2:1 B3:1 G3:1 B3:1 G3:1 B3:1 E2:1 B3:1 G3:1 B3:1 G3:1 B3:1 E2:1 B3:1 G3:1 B3:1 G3:1 B3:1 E2:1 B3:1 G3:1 B3:1 G3:1 B3:1 A2:1 C4:1 A3:1 C4:1 A3:1 C4:1 A2:1 C4:1 A3:1 C4:1 A3:1 C4:1 E2:6' },
  green: { name: 'Greensleeves, traditional', bpm: 138, voice: 'pluck', a: 'A4:1 C5:2 D5:1 E5:1.5 F5:.5 E5:1 D5:2 B4:1 G4:1.5 A4:.5 B4:1 C5:2 A4:1 A4:1.5 G#4:.5 A4:1 B4:2 G#4:1 E4:2 A4:1 C5:2 D5:1 E5:1.5 F5:.5 E5:1 D5:2 B4:1 G4:1.5 A4:.5 B4:1 C5:1.5 B4:.5 A4:1 G#4:1.5 F#4:.5 G#4:1 A4:4', b: 'R:1 A2:3 A2:3 G2:3 G2:3 A2:3 F2:3 E2:3 E2:3 A2:3 A2:3 G2:3 G2:3 A2:3 E2:3 A2:4' },
};
const parse = (t, bpm) => { let c = 0; return t.split(' ').map(n => { const [p, l] = n.split(':'), d = l * 60 / bpm, o = { t: c, d, f: 0 }; c += d; const m = p.match(/^([A-G])(#?)(\d)$/); if (m) o.f = 440 * 2 ** (({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] ? 1 : 0) + (m[3] - 4) * 12 - 9) / 12); return o; }); };
const player = { ctx: null, timer: 0, len: 0, t0: 0 };
const lenOf = k => { const n = parse(TUNES[k].a, TUNES[k].bpm).at(-1); return n.t + n.d; };
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function stopClip() { clearInterval(player.timer); player.ctx?.close().catch(() => {}); player.ctx = null; }
function startClip(k) {
  stopClip();
  const T = TUNES[k], ctx = player.ctx = new (window.AudioContext || window.webkitAudioContext)(), out = ctx.createGain();
  out.gain.value = .5; out.connect(ctx.destination); player.t0 = ctx.currentTime + .15; player.len = lenOf(k);
  const play = (n, vol) => {
    if (!n.f) return;
    const g = ctx.createGain(), lp = ctx.createBiquadFilter(), t = player.t0 + n.t, bow = T.voice === 'bow', end = t + (bow ? n.d + .12 : Math.max(n.d, 1.1));
    lp.type = 'lowpass'; lp.frequency.value = bow ? 2100 : 3000; g.connect(lp); lp.connect(out);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + (bow ? .09 : .008));
    if (bow) { g.gain.setValueAtTime(vol * .85, t + Math.max(n.d - .05, .1)); g.gain.linearRampToValueAtTime(0, end); } else g.gain.exponentialRampToValueAtTime(.001, end);
    for (const [type, mul, det] of bow ? [['sawtooth', 1, -5], ['sawtooth', 1, 6]] : [['triangle', 1, 0], ['sine', 2, 3]]) {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = n.f * mul; o.detune.value = det; o.connect(g); o.start(t); o.stop(end + .02);
    }
  };
  parse(T.a, T.bpm).forEach(n => play(n, .2)); parse(T.b, T.bpm).forEach(n => play(n, .15));
}
