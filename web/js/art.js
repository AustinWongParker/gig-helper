// Illustrated placeholder pictures. Replace them with real photos when they are ready.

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
    ${[[-1, -105], [1, -110], [-1, -115], [1, -120]].map(([d, y]) => `<path d="M0,${y} H${d * 12}" stroke="#2a1218" stroke-width="2.6"/><ellipse cx="${d * 14.5}" cy="${y}" rx="4.4" ry="3" fill="#2a1218"/><path d="M${d * 12.5},${y - 1.2} h${d * 3.6}" stroke="#8a6470" stroke-width=".9" stroke-linecap="round"/>`).join('')}
    <path d="M-6.4,-98 L-5.4,-124 C-9.5,-131 -6,-141 2,-141 C10,-141 13,-132 8.5,-126.5 C7.5,-125.2 6.4,-124.5 5.4,-124 L6.4,-98Z" fill="url(#${wood})" stroke="#3a100a" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M5.4,-124 C-1,-122 -5,-128 -3.5,-133 C-1.5,-138.5 7,-138 7,-132 C7,-127.5 1,-127 1.2,-131" fill="none" stroke="#3a100a" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M-2.8,-101 L-2.3,-120 Q0,-122 2.3,-120 L2.8,-101Z" fill="#1c0a08"/><path d="M-3.5,-99 L-1.4,-105 M3.5,-99 L1.4,-110 M-1.2,-99 L-.6,-115 M1.2,-99 L.6,-119" stroke="#f6eee6" stroke-width=".7"/><path d="M-5.4,-99.5 H5.4" stroke="#f6eee6" stroke-width="1.8"/>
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
// Venezuelan cuatro: four nylon strings, small guitar body, wooden plate around the sound hole. Strummed, so it has no bow.
const CHALF = 'C12,-1 18,3 27,3 C45,3 51,18 46,36 C42,50 41,56 49,68 C59,82 69,97 67,119 C64,150 34,168 0,168';
const CUATRO = `M0,0 ${CHALF} C-34,168 -64,150 -67,119 C-69,97 -59,82 -49,68 C-41,56 -42,50 -46,36 C-51,18 -45,3 -27,3 C-18,3 -12,-1 0,0Z`;
function cuatro(x, y, s, r) {
  const frets = [0, 11, 21.5, 31.5, 41, 50, 58.5, 66.5, 74, 81, 87.5].map(d => { const w = 8 + d / 75; return `M${-w},${-88 + d} H${w}`; }).join(' ');
  const strs = [-5.4, -1.8, 1.8, 5.4], pegs = [-128, -108];
  return at(x, y, s, r, `
    <path d="${CUATRO}" transform="translate(7 6)" fill="#12060f" opacity=".45"/>
    <path d="${CUATRO}" fill="url(#pale)" stroke="#5a2412" stroke-width="4.4"/>
    <path d="M0,0 ${CHALF}Z" fill="#7a2c10" opacity=".14"/>
    <path d="M-41,22 C-40,12 -32,9 -24,9 M-61,118 C-62,102 -56,90 -49,81" fill="none" stroke="#fff3d6" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>
    <path d="M-10,34 C-34,32 -38,52 -32,66 C-26,80 -37,92 -28,104 C-20,112 20,112 28,104 C37,92 26,80 32,66 C38,52 34,32 10,34Z" fill="#7d3115" stroke="#4a1a0c" stroke-width="1.4"/>
    <circle cy="68" r="17" fill="#1c0a08"/><circle cy="68" r="19.5" fill="none" stroke="#f6dcae" stroke-width="1.8" stroke-dasharray="2.4 1.8"/>
    <path d="M-8,-90 H8 L9.4,8 H-9.4Z" fill="#1b1016"/><path d="M-9.4,8 H9.4 L9.8,40 H-9.8Z" fill="#7d3115"/><path d="${frets}" stroke="#d9c7b6" stroke-width="1"/>
    <path d="M-8,-90 L-12,-99 L-11,-138 Q-6,-147 0,-141 Q6,-147 11,-138 L12,-99 L8,-90Z" fill="url(#wood)" stroke="#3a100a" stroke-width="1.6"/>
    <path d="M-6,-133 V-103 M6,-133 V-103" stroke="#2a0f0a" stroke-width="3.4" stroke-linecap="round"/>
    <path d="${pegs.map(p => `M-11,${p} h-5 M11,${p} h5`).join(' ')}" stroke="#d9d3da" stroke-width="2.4"/><path d="${pegs.map(p => `M-17.5,${p - 2.5} v5 M17.5,${p - 2.5} v5`).join(' ')}" stroke="#ecd9b8" stroke-width="5" stroke-linecap="round"/>
    <path d="M-8.5,-90.5 h17" stroke="#f6eee6" stroke-width="2.6"/>
    <path d="M-25,128 h50 v8 h-50Z" fill="#4a1a0c"/><path d="M-11,130 h22" stroke="#f6eee6" stroke-width="2"/>
    <g class="str"><path d="${strs.map(p => `M${p},-90 L${p * 1.55},130`).join(' ')}" fill="none" stroke="#fffaf0" stroke-width="1.1"/></g>`);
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
  quartet: ['garden', () => strings(110, 190, .84, -10, { chin: true }) + strings(248, 188, .84, 6, { wood: 'amberw', chin: true }) + strings(388, 176, .96, -5, { wood: 'wood', chin: true }) + strings(532, 180, 1.2, 8, { wood: 'deep', pin: true }) + bow(40, 252, .84, -8) + bow(196, 374, .84, 86) + bow(316, 256, .9, 5) + bow(608, 240, 1.08, -5)],
  trio: ['hall', () => strings(150, 186, .95, -8, { chin: true }) + strings(312, 178, 1.02, 5, { wood: 'amberw', chin: true }) + strings(486, 180, 1.2, 6, { wood: 'deep', pin: true }) + bow(62, 254, .95, 11) + bow(382, 250, .95, -7) + bow(588, 236, 1.12, 7)],
  duo: ['chapel', () => strings(206, 182, 1.1, -10, { chin: true, wood: 'amberw' }) + strings(424, 180, 1.2, 7, { pin: true }) + bow(116, 252, 1.02, 13) + bow(532, 232, 1.22, -9)],
  jazz: ['club', () => piano(36, 140, 1) + strings(364, 180, 1.2, 4, { wood: 'deep', pin: true }) + drums(456, 206, .86)],
  spanish: ['terrace', () => guitar(230, 194, 1.04, -14) + strings(440, 176, 1.1, 10, { chin: true }) + bow(542, 252, 1.02, -14)],
  harp: ['loft', () => harp(166, 52, 1.1) + strings(446, 180, 1.1, 9, { chin: true }) + bow(552, 252, 1.02, 10)],
  cuatro: ['terrace', () => cuatro(140, 200, 1.06, -12) + strings(318, 184, 1.02, 6, { wood: 'amberw', chin: true }) + strings(500, 172, 1.3, 6, { wood: 'deep', pin: true }) + bow(400, 250, 1, -7)],
  caracas: ['club', () => piano(30, 140, .96) + strings(352, 184, 1.06, 8, { chin: true }) + bow(436, 246, 1, -9) + drums(462, 206, .84)],
  violin: ['hall', () => strings(320, 180, 1.2, 14, { chin: true }) + bow(446, 238, 1.16, -11)], cello: ['chapel', () => strings(320, 180, 1.2, 8, { pin: true }) + bow(456, 226, 1.26, 9)],
  viola: ['garden', () => strings(320, 180, 1.2, -12, { wood: 'deep', chin: true }) + bow(196, 242, 1.16, 12)], piano: ['loft', () => piano(196, 136, 1.06)],
  solharp: ['hall', () => harp(256, 44, 1.14)], guitar: ['terrace', () => guitar(320, 196, 1.06, 14)], bass: ['club', () => strings(320, 180, 1.2, -5, { wood: 'deep', pin: true })],
  drums: ['club', () => drums(212, 142, 1.16)], voice: ['club', () => mic(320, 96, 1)], dj: ['club', () => decks(160, 206, 1)],
};
const scene = (k, label = '') => `<svg class="scene" viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${backs[casts[k][0]]}${casts[k][1]()}</svg>`;

// The guests: raising a glass, toasting in pairs or chatting. In the windows they show from the waist up; outside they stand on y.
// `sway` (site.css) moves them a little. It is on an inner group, because CSS would replace the outer one's position.
const LOOKS = [ // clothes, skin, hair, and 1 for a dress with long hair or 0 for a suit
  ['#c04a6c', '#d9a583', '#2b1015', 1], ['#33457f', '#a86a4a', '#160a0a', 0], ['#3f8a86', '#e0b08c', '#5a2c16', 1], ['#5b2a3c', '#d9a583', '#2b1015', 0], ['#c99a45', '#9a5f41', '#160a0a', 1],
  ['#2f5a4a', '#e0b08c', '#6b3a1c', 0], ['#7a5bb0', '#c08a66', '#2b1015', 1], ['#3a3350', '#8a5236', '#120808', 0], ['#d9694a', '#e0b08c', '#3a1a10', 1],
];
const guest = (x, y, side, look, arm, glass) => { const [cloth, skin, hair, dress] = LOOKS[look]; return `<g transform="translate(${x} ${y}) scale(${side} 1)"><g class="sway">${dress ? `<path d="M-8,-18 V-36 A8,8 0 0 1 8,-37 L5,-24Z" fill="${hair}"/>` : ''}
  <path d="M-9,0 V-17 Q-8,-26 0,-26 Q8,-26 9,-17 V0Z" fill="${cloth}"/><path d="${dress ? 'M-6,-25 H6 L0,-17Z' : 'M-3.5,-26 H3.5 L0,-13Z'}" fill="${dress ? skin : '#fff'}"/><path d="M-2,-30 h4 v5 h-4Z" fill="${skin}"/><circle cx="1" cy="-35" r="6.2" fill="${skin}"/>
  <path d="${dress ? 'M-6,-30 Q-8,-43 1,-42.5 Q8,-42 7.5,-36 Q2,-37 -1,-40 Q-3,-36 -3.5,-28Z' : 'M-5.6,-34 Q-7,-42.5 1,-42.5 Q8,-42 7,-36.5 Q2,-39 -3,-37.5Z'}" fill="${hair}"/>
  <path d="${arm}" fill="none" stroke="${dress ? skin : cloth}" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M${glass} h7 l-2.6,6 h-1.8Z" fill="#c0304f"/></g></g>`; };
const cheers = (x, y, side, look) => guest(x, y, side, look, 'M6,-22 L13,-29 L12,-40', '8.5,-48'); // glass up high
const clink = (x, y, side, look) => guest(x, y, side, look, 'M6,-21 L13,-20 L17,-27', '14.5,-35'); // glass held out to someone
const chat = (x, y, side, look) => guest(x, y, side, look, 'M6,-20 L11,-12 L18,-17 M-7,-20 L-11,-10', '16,-24'); // talking with the hands
const gent = (x, y, look, side = 1) => { const [cloth, skin, hair] = LOOKS[look]; return `<g transform="translate(${x} ${y}) scale(${side} 1)"><ellipse cy="1" rx="13" ry="3" fill="#1d0818" opacity=".5"/><path d="M-9,-60 H9 V-28 H-9Z M-8,-30 H-.6 V0 H-7Z M.6,-30 H8 L7,0 H.6Z" fill="${cloth}"/><path d="M-3.5,-60 H3.5 L0,-45Z" fill="#fff"/>
  <path d="M7,-57 L15,-45 L20,-55 M-7,-57 L-11,-37" fill="none" stroke="${cloth}" stroke-width="4.6" stroke-linejoin="round" stroke-linecap="round"/><path d="M15.5,-66 h9 l-3.5,8 h-2Z" fill="#ffe9a8"/><path d="M20,-58 v5" stroke="#ffe9a8" stroke-width="1.6"/>
  <circle cy="-69" r="7" fill="${skin}"/><path d="M-7.4,-68 Q-8,-77.5 0,-77.5 Q8,-77.5 7.4,-70.5 Q2,-73.5 -4,-71.5Z" fill="${hair}"/></g>`; };
const lady = (x, y, dress, skin, hair, side = 1) => `<g transform="translate(${x} ${y}) scale(${side} 1)"><ellipse cy="1" rx="15" ry="3" fill="#1d0818" opacity=".5"/><path d="M-4,-4 v4 M4,-4 v4" stroke="${skin}" stroke-width="3"/><path d="M-6,-58 H6 L5,-40 L14,-4 H-14 L-5,-40Z" fill="${dress}"/>
  <path d="M7,-55 L15,-44 L20,-55 M-7,-55 L-11,-36" fill="none" stroke="${skin}" stroke-width="4.4" stroke-linejoin="round" stroke-linecap="round"/><path d="M15.5,-66 h9 l-3.5,8 h-2Z" fill="#ffe9a8"/><path d="M20,-58 v5" stroke="#ffe9a8" stroke-width="1.6"/>
  <circle cy="-67" r="7" fill="${skin}"/><path d="M-8,-54 V-68 A8,8 0 0 1 8,-69 Q2,-73 -3,-67 V-54Z" fill="${hair}"/></g>`;
// The road winds on below the drawing, to the bottom of the picture: wider bends and a wider road the nearer it gets.
const winding = () => {
  const t = [...Array(170)].map((_, i) => i * 12), mid = d => 320 - (44 + .34 * d) * Math.sin(2.6 * Math.log(1 + d / 90)), half = d => 66 + .3 * d;
  const side = (l, k) => l.map(d => `${(mid(d) + k * half(d)).toFixed(1)},${560 + d}`).join(' ');
  return `<polygon points="${side(t, -1)} ${side([...t].reverse(), 1)}" fill="#8f4a5f"/>${[-1, 1].map(k => `<polyline points="${side(t, k)}" fill="none" stroke="#c98f9d" stroke-width="5" opacity=".55"/>`).join('')}`;
};
// The villa, about 640 wide and standing on y = 560: a columned veranda and a wing with a balcony, a columned entrance with arched double doors in the middle (x = 320),
// a steep-roofed wing, and an arcade with a roof terrace.
const villa = () => {
  const wall = '#5a2348', dark = '#3b1230', trim = '#c98f9d', cream = '#f3cfc0', light = '#ffe0ae', wood = '#9a4a22', edge = '#4a1a10';
  const rect = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`;
  const both = f => `${f}<g transform="translate(640 0) scale(-1 1)">${f}</g>`;
  const pane = (x, y, w, h, who = '') => arch(x - 5, y - 6, w + 10, h + 6, trim) + arch(x, y, w, h, light) + `<g>${who}</g><path d="M${x + w / 2},${y} V${y + h} M${x},${y + w / 2 + 4} H${x + w}" stroke="${wall}" stroke-width="${w > 50 ? 2 : 3}"/>` + rect(x - 8, y + h, w + 16, 6, trim);
  const rail = (x, y, w) => rect(x, y, w, 4, cream) + [...Array(Math.floor(w / 10))].map((_, i) => rect(x + 4 + i * 10, y + 4, 3, 13, cream)).join('') + rect(x, y + 17, w, 5, cream);
  const column = x => rect(x, 222, 17, 322, 'url(#pillar)') + rect(x - 4, 214, 25, 9, cream) + rect(x - 4, 540, 25, 10, cream);
  const leaf = x => `<path d="M${x},444 h46 v42 h-46Z M${x},498 h46 v42 h-46Z" fill="#7a3519" stroke="${edge}" stroke-width="3"/>`;
  const lamp = `<circle cx="222" cy="430" r="26" fill="#ffd9a0" opacity=".22"/><path d="M215,419 h14 l-3,23 h-8Z" fill="#ffe9c4"/><path d="M212,419 L222,406 L232,419Z" fill="${dark}"/>`;
  const ivy = [[184, 556], [178, 538], [186, 520], [180, 500], [186, 480], [181, 460], [186, 440], [179, 422], [186, 404], [182, 386]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="${10 - i % 3}" ry="${12 - i % 4}" fill="${i % 2 ? '#33513f' : '#27402f'}"/>`).join('');
  return `<defs><linearGradient id="pillar"><stop offset="0" stop-color="#f7dccf"/><stop offset=".6" stop-color="#d9a7a4"/><stop offset="1" stop-color="#a86f80"/></linearGradient></defs>
    ${winding()}
    ${rect(120, 196, 20, 44, dark)}${rect(116, 190, 28, 8, trim)}${rect(92, 282, 104, 278, wall)}<path d="M80,284 L112,226 H200 V284Z" fill="${dark}"/>${rect(82, 280, 116, 9, trim)}
    ${pane(108, 312, 64, 80, clink(123, 392, 1, 0) + clink(157, 392, -1, 1))}${rail(100, 378, 80)}${rect(92, 414, 104, 6, trim)}${pane(136, 446, 34, 86)}
    ${rect(-10, 456, 104, 104, '#4c1b3d')}${arch(8, 478, 30, 82, cream)}${arch(11, 481, 24, 79, light)}${arch(50, 478, 30, 82, cream)}${arch(53, 481, 24, 79, light)}
    <g>${clink(24, 560, 1, 4)}${cheers(66, 560, -1, 3)}</g><path d="M34,532 H56 M45,532 V558 M38,559 H52" stroke="${cream}" stroke-width="3" stroke-linecap="round"/>
    <path d="M-26,458 L-6,420 H94 V458Z" fill="${dark}"/><path d="M-14,436 H94 M-20,447 H94" stroke="#5b2249" stroke-width="2"/>${rect(-28, 456, 122, 8, cream)}
    ${[-20, 38, 82].map(x => rect(x, 464, 9, 90, 'url(#pillar)') + rect(x - 3, 464, 15, 5, cream) + rect(x - 3, 550, 15, 6, cream)).join('')}
    ${[14, 65].map(x => `<path d="M${x},464 V472" stroke="${cream}" stroke-width="1.5"/><circle cx="${x}" cy="477" r="10" fill="#ffd9a0" opacity=".28"/><circle cx="${x}" cy="477" r="4.6" fill="#ffe9c4"/>`).join('')}${rect(-28, 555, 124, 8, trim)}${ivy}
    ${rect(530, 432, 124, 128, '#4c1b3d')}${[540, 578, 616].map(x => arch(x - 3, 464, 34, 96, cream) + arch(x, 468, 28, 92, light)).join('')}<g>${chat(588, 560, 1, 6) + chat(633, 560, -1, 1)}</g>
    <path d="M540,404 V336 M644,404 V336" stroke="${trim}" stroke-width="5"/><path d="M530,336 H654 M534,328 H650" stroke="${trim}" stroke-width="4"/><path d="M540,338 Q592,366 644,338" fill="none" stroke="${dark}" stroke-width="1.5"/>${[[553, 345], [572, 350], [592, 352], [612, 350], [631, 345]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#ffd9a0" opacity=".3"/><circle cx="${x}" cy="${y}" r="3.2" fill="#ffe9c4"/>`).join('')}
    <g>${cheers(562, 416, 1, 8) + clink(592, 416, 1, 5) + clink(626, 416, -1, 2)}</g>${rail(526, 404, 132)}${rect(526, 426, 132, 9, trim)}
    ${rect(494, 176, 22, 60, dark)}${rect(490, 170, 30, 8, trim)}${rect(446, 262, 88, 298, wall)}<path d="M438,264 L456,190 H528 L546,264Z" fill="${dark}"/><path d="M470,262 V230 L488,210 L506,230 V262Z" fill="${wall}"/><path d="M464,232 L488,204 L512,232" fill="none" stroke="${trim}" stroke-width="5"/>${arch(479, 230, 18, 28, light)}${rect(438, 260, 108, 9, trim)}
    ${pane(462, 300, 60, 92, clink(476, 392, 1, 0) + clink(508, 392, -1, 7))}${rect(446, 412, 88, 6, trim)}${pane(474, 446, 34, 86, cheers(488, 532, 1, 4))}
    ${rect(190, 200, 260, 360, '#6f2d56')}<path d="M172,192 L320,104 L468,192Z" fill="${dark}"/><path d="M206,182 L320,115 L434,182Z" fill="#7f3a63"/><circle cx="320" cy="156" r="17" fill="${trim}"/><circle cx="320" cy="156" r="12" fill="${light}"/><path d="M314,104 q-8,-14 6,-22 q14,8 6,22Z" fill="${cream}"/>${rect(170, 190, 300, 12, cream)}${rect(182, 202, 276, 12, trim)}
    ${pane(258, 232, 30, 50, chat(268, 282, 1, 6))}${pane(305, 232, 30, 50)}${pane(352, 232, 30, 50, cheers(364, 282, 1, 3))}
    ${arch(244, 316, 152, 244, cream)}${arch(254, 326, 132, 234, edge)}${arch(259, 331, 122, 229, wood)}
    <path d="M265,428 V392 a55,55 0 0 1 110,0 V428Z" fill="${light}"/><path d="M320,337 V428 M265,392 H375 M282,352 L320,392 L358,352" stroke="${wood}" stroke-width="5" fill="none"/><path d="M259,431 H381" stroke="${edge}" stroke-width="6"/>
    ${leaf(267)}${leaf(327)}<path d="M320,431 V560" stroke="${edge}" stroke-width="5"/><circle cx="313" cy="492" r="5" fill="#ffd78a"/><circle cx="327" cy="492" r="5" fill="#ffd78a"/>
    ${both(lamp + column(194) + column(232))}
    ${rect(226, 550, 188, 9, cream)}${rect(212, 558, 216, 10, '#e0b4a8')}${rect(198, 567, 244, 11, '#c08f8f')}
    ${both('<path d="M184,562 q-22,-14 -14,-44 q14,-30 28,0 q8,30 -14,44Z" fill="#2c0f26"/><path d="M172,558 h24 l-4,18 h-16Z" fill="#c08f8f"/>')}
    ${lady(98, 577, '#c04a6c', '#d9a583', '#2b1015')}${gent(142, 578, 1, -1)}${lady(500, 578, '#c99a45', '#9a5f41', '#160a0a')}${lady(544, 578, '#3f8a86', '#c08a66', '#2b1015', -1)}`;
};
// Three layers: the landscape may be cropped to fill any screen; site.css puts the villa midway between the text and the instruments.
const heroArt = () => `<svg class="scene" viewBox="0 0 1440 900" preserveAspectRatio="xMaxYMid slice" role="img" aria-label="Illustration of a cello and a cuatro in front of a villa lit for an evening party">
  <rect width="1440" height="900" fill="url(#dusk)"/><circle cx="640" cy="210" r="46" fill="#ffe9d6"/>
  <path d="M0,500 Q240,390 520,470 T1000,430 T1440,470 V900 H0Z" fill="#a9486a"/><path d="M0,575 Q340,505 760,540 T1440,520 V900 H0Z" fill="#7b2b50"/>
  ${[60, 150, 226, 470, 1120, 1210, 1330].map((x, i) => `<path d="M${x},680 Q${x - 26},${500 - i % 3 * 40} ${x},${400 - i % 3 * 46} Q${x + 26},${500 - i % 3 * 40} ${x},680Z" fill="${i % 2 ? '#431436' : '#54193f'}"/>`).join('')}
  <path d="M0,650 Q500,600 1440,640 V900 H0Z" fill="#431436"/><path d="M0,800 Q700,740 1440,790 V900 H0Z" fill="#260a20"/>${bulbs(1440, 170, 30, 50)}
  </svg><svg class="house" viewBox="0 0 640 560" aria-hidden="true">${villa()}</svg><svg class="scene front" viewBox="810 96 630 804" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
  ${cuatro(1000, 540, 1.75, -18)}${strings(1226, 452, 2.38, 10, { pin: true })}${bow(1376, 610, 1.9, -7)}</svg>`;

// Platform logos in their own colors, 24 x 24 (shapes from simple-icons, CC0). Trademarks of their owners, used only to link to them.
const NETICON = {
  instagram: '<path fill="url(#insta)" d="M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"/>',
  youtube: '<path d="M8 7h10v10H8z" fill="#fff"/><path fill="#f03" d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>',
  facebook: '<circle cx="12" cy="12" r="11" fill="#fff"/><path fill="#0866ff" d="M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"/>',
  tiktok: '<g transform="translate(1.2 1.2) scale(.9)"><path fill="#25f4ee" transform="translate(-.9 -.7)" d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/><path fill="#fe2c55" transform="translate(.9 .7)" d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></g>',
  website: '<g fill="none" stroke="#4b1a48" stroke-width="1.8"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.4" ry="10"/><path d="M2.6 8.6h18.8M2.6 15.4h18.8"/></g>',
};
const netIcon = (k, size = 34) => `<svg class="net" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${NETICON[k]}</svg>`;
