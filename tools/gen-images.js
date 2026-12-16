const fs = require('fs');

// ---------- Утилиты рисования SVG ----------
const W = 600, H = 400;

function svgWrap(inner, w = W, h = H) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${inner}</svg>`;
}

function save(name, inner, w = W, h = H) {
  fs.writeFileSync(`images/${name}`, svgWrap(inner, w, h));
  console.log('written images/' + name);
}

const bg = `<rect width="${W}" height="${H}" fill="#FDF6EC"/>`;

// ============================================================
// 1. Подрез (undercut) — канавка вдоль края шва
// ============================================================
(() => {
  let s = bg;
  // две пластины
  s += `<rect x="40" y="120" width="520" height="90" fill="#8D99AE"/>`;
  s += `<rect x="40" y="215" width="520" height="90" fill="#7A869B"/>`;
  s += `<line x1="40" y1="212" x2="560" y2="212" stroke="#5C6678" stroke-width="3"/>`;
  // валик шва
  s += `<path d="M60 212 Q120 186 200 208 Q300 184 400 208 Q480 188 540 212 L540 216 Q480 232 400 218 Q300 236 200 216 Q120 234 60 216 Z" fill="#B9C4D6" stroke="#6E7A8F" stroke-width="2"/>`;
  // подрез — тёмные канавки по краю
  s += `<path d="M110 196 Q150 190 190 199" fill="none" stroke="#3B3F51" stroke-width="6" stroke-linecap="round"/>`;
  s += `<path d="M330 194 Q370 188 415 197" fill="none" stroke="#3B3F51" stroke-width="7" stroke-linecap="round"/>`;
  s += `<path d="M455 199 Q490 192 520 199" fill="none" stroke="#3B3F51" stroke-width="5" stroke-linecap="round"/>`;
  // стрелка-подсказка на верный hotspot (33% x, 49% y ≈ 200,196)
  s += `<g stroke="#FF6B00" stroke-width="5" fill="none"><path d="M200 120 L200 178"/><path d="M188 165 L200 182 L212 165" fill="#FF6B00" stroke="none"/></g>`;
  s += `<text x="200" y="105" text-anchor="middle" font-family="Arial" font-size="26" fill="#FF6B00" font-weight="bold">?</text>`;
  save('defect-undercut.svg', s);
})();

// ============================================================
// 2. Пористость (pores) — пузырьки газа в шве
// ============================================================
(() => {
  let s = bg;
  s += `<rect x="40" y="140" width="520" height="120" fill="#8D99AE"/>`;
  // широкий валик
  s += `<path d="M60 200 Q160 160 300 178 Q440 160 540 200 Q440 244 300 228 Q160 244 60 200 Z" fill="#B9C4D6" stroke="#6E7A8F" stroke-width="2"/>`;
  // поры — кружки с тёмным ободком
  const pores = [[150,196,9],[190,210,7],[235,192,11],[280,206,8],[330,196,12],[380,212,7],[420,194,10],[465,206,8],[250,220,6],[350,218,6]];
  for (const [x,y,r] of pores) {
    s += `<circle cx="${x}" cy="${y}" r="${r}" fill="#5C6678" stroke="#3B3F51" stroke-width="2"/>`;
    s += `<circle cx="${x-r*0.3}" cy="${y-r*0.3}" r="${r*0.35}" fill="#8D99AE"/>`;
  }
  save('defect-porosity.svg', s);
})();

// ============================================================
// 3. Шлаковые включения
// ============================================================
(() => {
  let s = bg;
  s += `<rect x="40" y="140" width="520" height="120" fill="#8D99AE"/>`;
  s += `<path d="M60 200 Q160 165 300 180 Q440 165 540 200 Q440 240 300 226 Q160 240 60 200 Z" fill="#B9C4D6" stroke="#6E7A8F" stroke-width="2"/>`;
  // шлак — неправильные тёмные пятна
  const blobs = [
    'M170 195 l22 -8 l16 12 l-8 16 l-24 4 z',
    'M300 200 l26 -10 l18 14 l-10 18 l-28 2 z',
    'M420 192 l20 -6 l14 12 l-8 14 l-22 2 z',
  ];
  for (const d of blobs) s += `<path d="${d}" fill="#4A3728" stroke="#2E2118" stroke-width="2"/>`;
  save('defect-slag.svg', s);
})();

// ============================================================
// 4. Непровар (lack of fusion) — стык двух пластин
// ============================================================
(() => {
  let s = bg;
  s += `<rect x="40" y="150" width="250" height="110" fill="#8D99AE"/>`;
  s += `<rect x="310" y="150" width="250" height="110" fill="#8D99AE"/>`;
  // валик сверху, но между пластинами видна щель (непровар)
  s += `<path d="M60 165 Q170 130 300 148 Q430 130 540 165 L540 178 Q430 196 300 180 Q170 196 60 178 Z" fill="#B9C4D6" stroke="#6E7A8F" stroke-width="2"/>`;
  // тёмная щель по центру
  s += `<rect x="296" y="182" width="8" height="78" fill="#2E2118"/>`;
  s += `<path d="M288 150 q12 20 0 40 q12 20 0 40" fill="none" stroke="#3B3F51" stroke-width="4"/>`;
  s += `<path d="M312 150 q-12 20 0 40 q-12 20 0 40" fill="none" stroke="#3B3F51" stroke-width="4"/>`;
  save('defect-nofusion.svg', s);
})();

// ============================================================
// 5. Схема MMA (электродная сварка)
// ============================================================
(() => {
  let s = bg;
  // аппарат
  s += `<rect x="60" y="120" width="160" height="110" rx="12" fill="#FF6B00"/>`;
  s += `<rect x="80" y="140" width="80" height="40" rx="6" fill="#2D2A32"/>`;
  s += `<text x="120" y="166" text-anchor="middle" font-family="Arial" font-size="18" fill="#FFD54F">160A</text>`;
  s += `<circle cx="190" cy="160" r="14" fill="#2D2A32"/><circle cx="190" cy="160" r="6" fill="#FFD54F"/>`;
  s += `<text x="140" y="212" text-anchor="middle" font-family="Arial" font-size="16" fill="#fff">Сварочный аппарат</text>`;
  // кабель к электрододержателю
  s += `<path d="M220 150 C300 100 380 120 430 90" fill="none" stroke="#3B3F51" stroke-width="6"/>`;
  s += `<rect x="425" y="70" width="70" height="26" rx="6" fill="#C0392B" transform="rotate(20 460 83)"/>`;
  // электрод
  s += `<line x1="452" y1="102" x2="360" y2="200" stroke="#95A5A6" stroke-width="7"/>`;
  s += `<line x1="470" y1="82" x2="452" y2="102" stroke="#7F8C8D" stroke-width="9"/>`;
  // дуга
  s += `<path d="M360 200 l-10 14 l14 -4 l-8 16" stroke="#4FC3F7" stroke-width="4" fill="none"/>`;
  s += `<circle cx="352" cy="216" r="16" fill="#FFD54F" opacity="0.85"/>`;
  s += `<circle cx="352" cy="216" r="8" fill="#FFF3C4"/>`;
  // деталь
  s += `<rect x="180" y="230" width="330" height="60" fill="#8D99AE"/>`;
  s += `<path d="M200 236 Q280 220 360 232 Q440 222 490 234 L490 244 Q400 256 300 246 Q240 252 200 246 Z" fill="#B9C4D6"/>`;
  // масса
  s += `<path d="M220 230 C200 200 180 210 220 150" fill="none" stroke="#3B3F51" stroke-width="6"/>`;
  s += `<rect x="196" y="218" width="34" height="18" rx="4" fill="#F1C40F"/>`;
  s += `<text x="300" y="330" text-anchor="middle" font-family="Arial" font-size="20" fill="#5C6678">Схема ручной дуговой сварки (MMA)</text>`;
  save('mma-setup.svg', s);
})();

// ============================================================
// 6. Цвета баллонов (ГОСТ 949-73)
// ============================================================
(() => {
  const tanks = [
    { color: '#1976D2', label: 'Кислород', sub: 'голубой' },
    { color: '#212121', label: 'Ацетилен', sub: 'белый' },
    { color: '#43A047', label: 'Пропан', sub: 'красный' },
    { color: '#9E9E9E', label: 'Аргон', sub: 'серый' },
    { color: '#FDD835', label: 'Азот', sub: 'чёрный' },
  ];
  let s = bg;
  tanks.forEach((t, i) => {
    const x = 50 + i * 110;
    s += `<rect x="${x}" y="90" width="72" height="200" rx="30" fill="${t.color}" stroke="#3B3F51" stroke-width="3"/>`;
    s += `<rect x="${x+24}" y="66" width="24" height="30" rx="6" fill="#616161"/>`;
    s += `<text x="${x+36}" y="320" text-anchor="middle" font-family="Arial" font-size="19" fill="#2D2A32" font-weight="bold">${t.label}</text>`;
    s += `<text x="${x+36}" y="345" text-anchor="middle" font-family="Arial" font-size="16" fill="#5C6678">${t.sub}</text>`;
  });
  s += `<text x="${W/2}" y="45" text-anchor="middle" font-family="Arial" font-size="22" fill="#2D2A32" font-weight="bold">Цвет баллонов с газами (ГОСТ 949-73)</text>`;
  save('gas-cylinders.svg', s);
})();

// ============================================================
// 7. СИЗ сварщика
// ============================================================
(() => {
  let s = bg;
  // маска
  s += `<path d="M300 60 C230 60 190 105 190 170 C190 250 245 320 300 340 C355 320 410 250 410 170 C410 105 370 60 300 60 Z" fill="#2D2A32" stroke="#1B1820" stroke-width="4"/>`;
  s += `<rect x="215" y="150" width="170" height="52" rx="10" fill="#1976D2"/>`;
  s += `<rect x="226" y="160" width="62" height="32" rx="6" fill="#4FC3F7"/>`;
  s += `<rect x="312" y="160" width="62" height="32" rx="6" fill="#4FC3F7"/>`;
  // краги
  s += `<path d="M80 240 h70 v70 q0 20 -20 20 h-30 q-20 0 -20 -20 z" fill="#B77B4F" stroke="#8A5A34" stroke-width="4"/>`;
  s += `<path d="M70 250 q-18 8 -6 26 l16 -6" fill="#B77B4F" stroke="#8A5A34" stroke-width="4"/>`;
  s += `<path d="M450 240 h70 v70 q0 20 -20 20 h-30 q-20 0 -20 -20 z" fill="#B77B4F" stroke="#8A5A34" stroke-width="4"/>`;
  s += `<path d="M530 250 q18 8 6 26 l-16 -6" fill="#B77B4F" stroke="#8A5A34" stroke-width="4"/>`;
  // искры
  for (const [x, y] of [[120,120],[480,110],[150,340],[470,350],[300,380]]) {
    s += `<path d="M${x} ${y} l6 12 l12 6 l-12 6 l-6 12 l-6 -12 l-12 -6 l12 -6 z" fill="#FFD54F"/>`;
  }
  s += `<text x="115" y="355" text-anchor="middle" font-family="Arial" font-size="18" fill="#5C6678">Краги</text>`;
  s += `<text x="300" y="40" text-anchor="middle" font-family="Arial" font-size="22" fill="#2D2A32" font-weight="bold">Масок и краг не хватает — защитись!</text>`;
  s += `<text x="485" y="355" text-anchor="middle" font-family="Arial" font-size="18" fill="#5C6678">Краги</text>`;
  save('siz-kit.svg', s);
})();

// ============================================================
// 8. Полярность: прямая и обратная
// ============================================================
(() => {
  let s = bg;
  function half(x0, title, heatOn, plusLeft) {
    let g = `<text x="${x0+130}" y="60" text-anchor="middle" font-family="Arial" font-size="22" fill="#2D2A32" font-weight="bold">${title}</text>`;
    // плюс и минус
    const leftSym = plusLeft ? '+' : '−';
    const rightSym = plusLeft ? '−' : '+';
    g += `<circle cx="${x0+40}" cy="110" r="24" fill="${plusLeft ? '#C0392B' : '#3B6EA5'}"/><text x="${x0+40}" y="119" text-anchor="middle" font-family="Arial" font-size="28" fill="#fff">${leftSym}</text>`;
    g += `<circle cx="${x0+220}" cy="110" r="24" fill="${plusLeft ? '#3B6EA5' : '#C0392B'}"/><text x="${x0+220}" y="119" text-anchor="middle" font-family="Arial" font-size="28" fill="#fff">${rightSym}</text>`;
    // электрод справа, деталь слева
    g += `<line x1="${x0+220}" y1="134" x2="${x0+220}" y2="200" stroke="#95A5A6" stroke-width="8"/>`;
    g += `<rect x="${x0+30}" y="210" width="180" height="40" fill="#8D99AE"/>`;
    // дуга
    g += `<circle cx="${x0+220}" cy="212" r="12" fill="#FFD54F"/>`;
    // стрелки тепла
    if (heatOn === 'electrode') {
      g += `<path d="M${x0+250} 180 l0 -50 m-12 14 l12 -16 l12 16" stroke="#FF6B00" stroke-width="5" fill="none"/>`;
      g += `<text x="${x0+220}" y="300" text-anchor="middle" font-family="Arial" font-size="16" fill="#FF6B00">≈70% тепла на электроде</text>`;
    } else {
      g += `<path d="M${x0+120} 265 l0 30 m-12 -14 l12 16 l12 -16" stroke="#FF6B00" stroke-width="5" fill="none"/>`;
      g += `<text x="${x0+120}" y="330" text-anchor="middle" font-family="Arial" font-size="16" fill="#FF6B00">≈70% тепла на детали</text>`;
    }
    return g;
  }
  s += half(20, 'Прямая (− на электроде)', 'detail', false);
  s += `<line x1="300" y1="40" x2="300" y2="360" stroke="#DDD" stroke-width="2"/>`;
  s += half(310, 'Обратная (+ на электроде)', 'electrode', true);
  save('polarity.svg', s);
})();

// ============================================================
// 9. Электрод: покрытие и диаметр
// ============================================================
(() => {
  let s = bg;
  s += `<text x="${W/2}" y="60" text-anchor="middle" font-family="Arial" font-size="24" fill="#2D2A32" font-weight="bold">Строение электрода</text>`;
  // корпус
  s += `<rect x="80" y="150" width="380" height="70" rx="14" fill="#8D6E63" stroke="#5D4037" stroke-width="3"/>`;
  // сердечник
  s += `<rect x="460" y="168" width="110" height="34" rx="8" fill="#B0BEC5" stroke="#78909C" stroke-width="3"/>`;
  // штамп на покрытии
  s += `<text x="270" y="196" text-anchor="middle" font-family="monospace" font-size="26" fill="#FFF3E0">УОНИ-13/55 ⌀3</text>`;
  // выноски
  s += `<path d="M270 150 L270 105" stroke="#5C6678" stroke-width="2"/><text x="270" y="95" text-anchor="middle" font-family="Arial" font-size="18" fill="#5C6678">Покрытие</text>`;
  s += `<path d="M515 204 L515 260" stroke="#5C6678" stroke-width="2"/><text x="515" y="285" text-anchor="middle" font-family="Arial" font-size="18" fill="#5C6678">Сердечник (проволока)</text>`;
  s += `<text x="${W/2}" y="350" text-anchor="middle" font-family="Arial" font-size="18" fill="#FF6B00">⌀3 мм — для металла толщиной ~3–6 мм</text>`;
  save('electrode-parts.svg', s);
})();

console.log('all images done');
