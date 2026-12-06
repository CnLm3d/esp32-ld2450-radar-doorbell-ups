'use strict';

const fs = require('fs');
const path = require('path');

const PROJ_DIR = path.resolve(__dirname, '..');
const ARTIFACT_PATH = 'C:/Users/otoem/.gemini/antigravity/brain/35d4bb6c-0696-400a-9b16-5fd59e8938d9/schematic_viewer.html';

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const svg = fs.readFileSync(path.join(PROJ_DIR, 'schematic_preview.svg'), 'utf8');
const bomLines = fs.readFileSync(path.join(PROJ_DIR, 'BOM_JLCPCB.csv'), 'utf8').trim().split('\n').slice(1);
const bom = bomLines.map((l) => {
  const m = l.match(/^"([^"]*)","([^"]*)","([^"]*)","([^"]*)",(\d+)$/);
  return m ? { comment: m[1], des: m[2], pkg: m[3], lcsc: m[4], qty: +m[5] } : null;
}).filter(Boolean);

const pins = [
  ['GPIO4', 'TFT_RST', 'J4.4 (ILI9341 RST)'],
  ['GPIO5', 'TFT_CS', 'J4.3 (ILI9341 CS + 10k PU)'],
  ['GPIO13', 'RADAR_5V_EN', 'U4.2 (TPS61023 EN + 100k PU)'],
  ['GPIO14', 'TOUCH_CS', 'J4.11 (XPT2046 CS + 10k PU)'],
  ['GPIO16', 'LD2450_TX', 'J5.3 (Radar TX -> ESP RX2)'],
  ['GPIO17', 'LD2450_RX', 'J5.4 (ESP TX2 -> Radar RX)'],
  ['GPIO18', 'SPI_SCK', 'J4.7 & J4.10 (TFT + Touch CLK)'],
  ['GPIO19', 'SPI_MISO', 'J4.9 & J4.13 (TFT + Touch DO)'],
  ['GPIO21', 'I2C_SDA', 'U5.8 (MAX17048 SDA + 4.7k PU)'],
  ['GPIO22', 'I2C_SCL', 'U5.7 (MAX17048 SCL + 4.7k PU)'],
  ['GPIO23', 'SPI_MOSI', 'J4.6 & J4.12 (TFT + Touch DIN)'],
  ['GPIO25', 'BELL_TRIG', 'U7.1 (TLP222A 330R -> J6 ZİL)'],
  ['GPIO26', 'TFT_BL_CTRL', 'Q3.1 (AO3401A Gate -> J4.8 LED)'],
  ['GPIO27', 'TFT_DC', 'J4.5 (ILI9341 DC/RS)'],
  ['GPIO32', 'TOUCH_IRQ', 'J4.14 (XPT2046 IRQ)'],
  ['GPIO33', 'BAT_ALRT', 'U5.5 (MAX17048 ALRT# + 10k PU)'],
  ['GPIO34', 'VBUS_SENSE', 'R9/R10 100k/100k (5V Kesinti Alg.)'],
  ['GPIO35', 'CHG_STAT', 'U2.7 (TP4056 CHRG# - 3.3V LED)'],
  ['GPIO36/VP', 'DOOR_SW', 'J7.1 (Opsiyonel Kapı Kontak)'],
  ['TXD0 / RXD0', 'UART0', 'J3.3 / J3.4 (6-Pin Prog Header)'],
  ['EN / IO0', 'BOOT/RST', 'SW1/SW2 + J3.5/J3.6'],
];

const bomRows = bom.map((r) => (
  `<tr class="border-b border-[var(--border)] hover:bg-[var(--card)]/70">` +
  `<td class="py-1.5 px-2 font-medium">${esc(r.comment)}</td>` +
  `<td class="py-1.5 px-2 font-mono text-xs text-[var(--muted-foreground)]">${esc(r.des)}</td>` +
  `<td class="py-1.5 px-2 font-mono text-xs">${esc(r.pkg)}</td>` +
  `<td class="py-1.5 px-2 font-mono text-xs text-[var(--primary)]">${esc(r.lcsc)}</td>` +
  `<td class="py-1.5 px-2 text-right font-mono tabular-nums">${r.qty}</td></tr>`
)).join('');

const pinRows = pins.map((p) => (
  `<tr class="border-b border-[var(--border)]">` +
  `<td class="py-1.5 px-2 font-mono font-semibold text-[var(--primary)]">${esc(p[0])}</td>` +
  `<td class="py-1.5 px-2 font-mono text-xs">${esc(p[1])}</td>` +
  `<td class="py-1.5 px-2 text-xs text-[var(--muted-foreground)]">${esc(p[2])}</td></tr>`
)).join('');

const html = `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ESP32 LD2450 UPS Şematik &amp; BOM</title>
  <script src="https://www.gstatic.com/antigravity/web/dev/tailwindcss.min.js"></script>
  <style>
    .net-highlight text { fill: #f59e0b !important; font-size: 11px !important; text-decoration: underline; }
    .net-highlight line { stroke: #f59e0b !important; stroke-width: 2.5 !important; }
    #svgHost svg { width: 100%; height: 100%; display: block; user-select: none; }
  </style>
</head>
<body class="bg-[var(--background)] text-[var(--foreground)] antialiased p-3 m-0 min-h-screen">
  <div class="max-w-7xl mx-auto space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2 bg-[var(--card)] border border-[var(--border)] rounded-lg px-3 py-2">
      <div>
        <div class="text-sm font-semibold">ESP32-WROOM-32E + LD2450 + ILI9341 + 1S Li-Ion UPS + MAX17048 + TLP222A</div>
        <div class="text-xs text-[var(--muted-foreground)]">Rev 2.0 • ERC: PASS (61 bileşen, 51 net, 203 pin) • USB-C Yok / 5V Klemens • EasyEDA Standard v6.5</div>
      </div>
      <div class="flex items-center gap-1.5 text-xs">
        <button id="tabSch" class="px-2.5 py-1 rounded bg-[var(--primary)] text-[var(--primary-foreground)] font-medium">Şematik</button>
        <button id="tabBom" class="px-2.5 py-1 rounded bg-[var(--secondary)] text-[var(--secondary-foreground)]">BOM (${bom.length} kalem)</button>
        <button id="tabPin" class="px-2.5 py-1 rounded bg-[var(--secondary)] text-[var(--secondary-foreground)]">Pin Haritası</button>
      </div>
    </div>

    <div id="paneSch" class="bg-[var(--card)] border border-[var(--border)] rounded-lg overflow-hidden">
      <div class="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 border-b border-[var(--border)] text-xs">
        <div class="flex items-center gap-2 text-[var(--muted-foreground)]">
          <span>Yakınlaştır: Tekerlek • Kaydır: Sürükle • Net vurgula: Net adına tıkla</span>
          <span id="activeNet" class="font-mono text-[var(--primary)] font-semibold"></span>
        </div>
        <div class="flex items-center gap-1.5">
          <button id="zoomIn" class="px-2 py-0.5 rounded bg-[var(--secondary)] text-[var(--secondary-foreground)]">+</button>
          <button id="zoomOut" class="px-2 py-0.5 rounded bg-[var(--secondary)] text-[var(--secondary-foreground)]">-</button>
          <button id="zoomFit" class="px-2 py-0.5 rounded bg-[var(--secondary)] text-[var(--secondary-foreground)]">Fit</button>
          <button id="clearNet" class="px-2 py-0.5 rounded bg-[var(--secondary)] text-[var(--secondary-foreground)]">Vurguyu Temizle</button>
        </div>
      </div>
      <div id="viewport" class="relative w-full overflow-hidden bg-slate-50" style="height:78vh;cursor:grab;">
        <div id="svgHost" style="transform-origin:0 0;width:2200px;height:1450px;">${svg}</div>
      </div>
    </div>

    <div id="paneBom" class="hidden bg-[var(--card)] border border-[var(--border)] rounded-lg p-3 overflow-x-auto">
      <table class="w-full text-xs text-left border-collapse">
        <thead><tr class="border-b border-[var(--border)] text-[var(--muted-foreground)]"><th class="py-1.5 px-2">Değer / Parça</th><th class="py-1.5 px-2">Designator</th><th class="py-1.5 px-2">Footprint</th><th class="py-1.5 px-2">LCSC</th><th class="py-1.5 px-2 text-right">Adet</th></tr></thead>
        <tbody>${bomRows}</tbody>
      </table>
    </div>

    <div id="panePin" class="hidden bg-[var(--card)] border border-[var(--border)] rounded-lg p-3 overflow-x-auto">
      <table class="w-full text-xs text-left border-collapse">
        <thead><tr class="border-b border-[var(--border)] text-[var(--muted-foreground)]"><th class="py-1.5 px-2">ESP32 Pin</th><th class="py-1.5 px-2">Net</th><th class="py-1.5 px-2">Bağlantı</th></tr></thead>
        <tbody>${pinRows}</tbody>
      </table>
    </div>
  </div>

  <script>
    const panes = { Sch: document.getElementById('paneSch'), Bom: document.getElementById('paneBom'), Pin: document.getElementById('panePin') };
    const tabs = { Sch: document.getElementById('tabSch'), Bom: document.getElementById('tabBom'), Pin: document.getElementById('tabPin') };
    function showTab(k) {
      Object.keys(panes).forEach(key => {
        panes[key].classList.toggle('hidden', key !== k);
        tabs[key].className = key === k
          ? 'px-2.5 py-1 rounded bg-[var(--primary)] text-[var(--primary-foreground)] font-medium'
          : 'px-2.5 py-1 rounded bg-[var(--secondary)] text-[var(--secondary-foreground)]';
      });
    }
    tabs.Sch.onclick = () => showTab('Sch');
    tabs.Bom.onclick = () => showTab('Bom');
    tabs.Pin.onclick = () => showTab('Pin');

    const viewport = document.getElementById('viewport');
    const host = document.getElementById('svgHost');
    let scale = 0.55, panX = 10, panY = 10, dragging = false, sx = 0, sy = 0;

    function applyTransform() {
      host.style.transform = \`translate(\${panX}px, \${panY}px) scale(\${scale})\`;
    }
    function fit() {
      const r = viewport.getBoundingClientRect();
      scale = Math.min((r.width - 20) / 2200, (r.height - 20) / 1450);
      panX = (r.width - 2200 * scale) / 2;
      panY = (r.height - 1450 * scale) / 2;
      applyTransform();
    }
    window.addEventListener('resize', fit);
    setTimeout(fit, 30);

    document.getElementById('zoomIn').onclick = () => { scale = Math.min(3, scale * 1.25); applyTransform(); };
    document.getElementById('zoomOut').onclick = () => { scale = Math.max(0.2, scale / 1.25); applyTransform(); };
    document.getElementById('zoomFit').onclick = fit;

    viewport.addEventListener('wheel', (e) => {
      e.preventDefault();
      const rect = viewport.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      const nextScale = Math.max(0.2, Math.min(3.5, scale * factor));
      panX = mx - (mx - panX) * (nextScale / scale);
      panY = my - (my - panY) * (nextScale / scale);
      scale = nextScale;
      applyTransform();
    }, { passive: false });

    viewport.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.net-label')) return;
      dragging = true; sx = e.clientX - panX; sy = e.clientY - panY;
      viewport.style.cursor = 'grabbing';
    });
    window.addEventListener('pointerup', () => { dragging = false; viewport.style.cursor = 'grab'; });
    viewport.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      panX = e.clientX - sx; panY = e.clientY - sy;
      applyTransform();
    });

    function clearHighlight() {
      document.querySelectorAll('.net-highlight').forEach(el => el.classList.remove('net-highlight'));
      document.getElementById('activeNet').textContent = '';
    }
    document.getElementById('clearNet').onclick = clearHighlight;
    host.addEventListener('click', (e) => {
      const nl = e.target.closest('.net-label');
      if (!nl) return;
      const net = nl.getAttribute('data-net');
      clearHighlight();
      document.querySelectorAll(\`.net-label[data-net="\${CSS.escape(net)}"]\`).forEach(el => el.classList.add('net-highlight'));
      document.getElementById('activeNet').textContent = 'NET: ' + net;
    });
  </script>
</body>
</html>`;

fs.writeFileSync(ARTIFACT_PATH, html, 'utf8');
console.log('Artifact written:', ARTIFACT_PATH, html.length, 'bytes');
