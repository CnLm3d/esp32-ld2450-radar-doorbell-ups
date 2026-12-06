'use strict';

const fs = require('fs');
const path = require('path');

const OUT_DIR = path.resolve(__dirname, '..');
const CANVAS_W = 2200;
const CANVAS_H = 1450;

let idCounter = 1;
const usedIds = new Set();
function nextId(prefix = 'gge') {
  let id;
  do {
    id = `${prefix}${idCounter++}`;
  } while (usedIds.has(id));
  usedIds.add(id);
  return id;
}

function escXml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Sections (5 framed schematic blocks on 2200x1450 grid)
const SECTIONS = [
  { x: 20, y: 20, w: 720, h: 720, title: '1. 5V KLEMENS GIRIS + TP4056 SARJ + DW01-HT/FL8205 KORUMA + UPS POWER-PATH' },
  { x: 20, y: 760, w: 720, h: 660, title: '2. 3.3V LDO (AP2112K) + 5V RADAR BOOST (MT3608+SS34) + VBUS SENSE' },
  { x: 760, y: 980, w: 580, h: 440, title: '3. INA219 I2C PIL VOLTAJ & AKIM OLCEGI (SOT-23-8)' },
  { x: 760, y: 20, w: 580, h: 940, title: '4. ESP32-WROOM-32E MODUL + 6-PIN PROG (EN/IO0)' },
  { x: 1360, y: 20, w: 820, h: 1400, title: '5. ILI9341 14-PIN EKRAN + BL SWITCH + LD2450 4-PIN + PC817C ZIL + KAPI KONTAK' },
];

/**
 * Helper to create standard component pin objects:
 * side: 'L' | 'R' | 'T' | 'B'
 */
function makeIC(cfg) {
  const pinSpacing = cfg.pinSpacing || 20;
  const left = cfg.left || [];
  const right = cfg.right || [];
  const top = cfg.top || [];
  const bottom = cfg.bottom || [];

  const maxLR = Math.max(left.length, right.length, 1);
  const maxTB = Math.max(top.length, bottom.length, 0);
  const w = cfg.w || Math.max(120, maxTB * pinSpacing + 40);
  const h = cfg.h || Math.max(40, (maxLR - 1) * pinSpacing + 40);

  // Align x, y, w, h to 10-pixel grid
  const gx = Math.round(cfg.x / 10) * 10;
  const gy = Math.round(cfg.y / 10) * 10;
  const gw = Math.round(w / 10) * 10;
  const gh = Math.round(h / 10) * 10;

  const pins = [];
  left.forEach((p, idx) => {
    const py = gy + 20 + idx * pinSpacing;
    pins.push({ num: p.num, name: p.name, net: p.net, side: 'L', bx: gx, by: py, px: gx - 20, py });
  });
  right.forEach((p, idx) => {
    const py = gy + 20 + idx * pinSpacing;
    pins.push({ num: p.num, name: p.name, net: p.net, side: 'R', bx: gx + gw, by: py, px: gx + gw + 20, py });
  });
  top.forEach((p, idx) => {
    const px = gx + 20 + idx * pinSpacing;
    pins.push({ num: p.num, name: p.name, net: p.net, side: 'T', bx: px, by: gy, px, py: gy - 20 });
  });
  bottom.forEach((p, idx) => {
    const px = gx + 20 + idx * pinSpacing;
    pins.push({ num: p.num, name: p.name, net: p.net, side: 'B', bx: px, by: gy + gh, px, py: gy + gh + 20 });
  });

  return {
    des: cfg.des,
    val: cfg.val,
    pkg: cfg.pkg,
    lcsc: cfg.lcsc,
    mfg: cfg.mfg || cfg.val,
    kind: cfg.kind || 'IC',
    x: gx,
    y: gy,
    w: gw,
    h: gh,
    pins,
  };
}

function makeTwoPinH(des, val, pkg, lcsc, x, y, net1, net2, n1 = '1', n2 = '2', kind = 'PASSIVE', p1 = '1', p2 = '2') {
  const gx = Math.round(x / 10) * 10;
  const gy = Math.round(y / 10) * 10;
  const gw = 40;
  const gh = 20;
  return {
    des,
    val,
    pkg,
    lcsc,
    mfg: val,
    kind,
    x: gx,
    y: gy,
    w: gw,
    h: gh,
    pins: [
      { num: p1, name: n1, net: net1, side: 'L', bx: gx, by: gy + 10, px: gx - 10, py: gy + 10 },
      { num: p2, name: n2, net: net2, side: 'R', bx: gx + gw, by: gy + 10, px: gx + gw + 10, py: gy + 10 },
    ],
  };
}

function makeTwoPinV(des, val, pkg, lcsc, x, y, net1, net2, n1 = '1', n2 = '2', kind = 'PASSIVE') {
  const gx = Math.round(x / 10) * 10;
  const gy = Math.round(y / 10) * 10;
  const gw = 20;
  const gh = 40;
  return {
    des,
    val,
    pkg,
    lcsc,
    mfg: val,
    kind,
    x: gx,
    y: gy,
    w: gw,
    h: gh,
    pins: [
      { num: '1', name: n1, net: net1, side: 'T', bx: gx + 10, by: gy, px: gx + 10, py: gy - 10 },
      { num: '2', name: n2, net: net2, side: 'B', bx: gx + 10, by: gy + gh, px: gx + 10, py: gy + gh + 10 },
    ],
  };
}

function makeCapV(des, val, pkg, lcsc, x, y, netTop, netBot) {
  return makeTwoPinV(des, val, pkg, lcsc, x, y, netTop, netBot, '+', '-', 'CAP');
}

function makeResH(des, val, pkg, lcsc, x, y, netL, netR) {
  return makeTwoPinH(des, val, pkg, lcsc, x, y, netL, netR, '1', '2', 'RES');
}

function makeResV(des, val, pkg, lcsc, x, y, netT, netB) {
  return makeTwoPinV(des, val, pkg, lcsc, x, y, netT, netB, '1', '2', 'RES');
}

function makePMOS(des, val, pkg, lcsc, x, y, netG, netS, netD) {
  return makeIC({
    des, val, pkg, lcsc, kind: 'MOSFET', x, y, w: 60, h: 60,
    left: [{ num: '1', name: 'G', net: netG }],
    right: [
      { num: '2', name: 'S', net: netS },
      { num: '3', name: 'D', net: netD },
    ],
  });
}

function buildCircuit() {
  const C = [];

  // =========================================================================
  // SECTION 1: 5V KLEMENS + TP4056 + DW01A/FS8205A + UPS POWER-PATH (x:20..740, y:20..740)
  // =========================================================================
  C.push(makeIC({
    des: 'J1', val: 'KF301-5.0-2P (5V GIRIS)', pkg: 'CONN-TH_2P-P5.00_KF301-5.0-2P', lcsc: 'C474881',
    kind: 'CONN', x: 70, y: 100, w: 150, h: 70,
    right: [
      { num: '1', name: '+5V', net: 'VBUS_5V' },
      { num: '2', name: 'GND', net: 'GND' },
    ],
  }));

  C.push(makeCapV('C1', '10uF', 'C0805', 'C15850', 290, 200, 'VBUS_5V', 'GND'));

  // TP4056
  C.push(makeIC({
    des: 'U2', val: 'TP4056', pkg: 'ESOP-8_L4.9-W3.9-P1.27-LS6.0-BL-EP', lcsc: 'C725790',
    x: 450, y: 70, w: 130, h: 130,
    left: [
      { num: '4', name: 'VCC', net: 'VBUS_5V' },
      { num: '8', name: 'CE', net: 'VBUS_5V' },
      { num: '2', name: 'PROG', net: 'TP_PROG' },
      { num: '1', name: 'TEMP', net: 'GND' },
      { num: '3', name: 'GND', net: 'GND' },
      { num: '9', name: 'EP', net: 'GND' },
    ],
    right: [
      { num: '5', name: 'BAT', net: 'VBAT' },
      { num: '7', name: 'CHRG#', net: 'CHG_STAT' },
      { num: '6', name: 'STDBY#', net: 'STDBY_LED' },
    ],
  }));

  C.push(makeCapV('C3', '10uF', 'C0805', 'C15850', 380, 90, 'VBUS_5V', 'GND'));
  C.push(makeResV('R5', '2k (580mA)', 'R0603', 'C22975', 380, 170, 'TP_PROG', 'GND'));
  C.push(makeCapV('C4', '10uF', 'C0805', 'C15850', 670, 70, 'VBAT', 'GND'));

  // Charge/Standby LEDs powered from 3V3 so CHG_STAT stays <=3.3V safe for ESP32 IO35
  C.push(makeResH('R6', '1k', 'R0603', 'C21190', 600, 140, '3V3', 'LED_CHG_A'));
  C.push(makeTwoPinH('D1', 'LED-RED', 'LED-SMD_L1.6-W0.8-R-RD', 'C2286', 670, 140, 'LED_CHG_A', 'CHG_STAT', 'A', 'K', 'LED', '1', '2'));
  C.push(makeResH('R7', '1k', 'R0603', 'C21190', 600, 180, '3V3', 'LED_STD_A'));
  C.push(makeTwoPinH('D2', 'LED-GRN', 'LED0603-RD', 'C72043', 670, 180, 'LED_STD_A', 'STDBY_LED', 'A', 'C', 'LED', '2', '1'));

  // Battery connector J2 + DW01-HT + FL8205 (TSSOP-8) Protection
  C.push(makeIC({
    des: 'J2', val: 'PH2.0-2P (18650)', pkg: 'CONN-SMD_2P-P2.00_S2B-PH-SM4-TB', lcsc: 'C295747',
    kind: 'CONN', x: 70, y: 340, w: 120, h: 70,
    right: [
      { num: '1', name: 'B+', net: 'VBAT_CELL' },
      { num: '2', name: 'B-', net: 'BAT_N' },
    ],
  }));

  C.push(makeResH('R3', '100R', 'R0603', 'C22775', 250, 340, 'VBAT', 'DW01_VCC'));
  C.push(makeCapV('C2', '100nF', 'C0603', 'C14663', 260, 410, 'DW01_VCC', 'BAT_N'));

  C.push(makeIC({
    des: 'U1', val: 'DW01-HT', pkg: 'SOT-23-6_L2.9-W1.6-P0.95-LS2.8-BL', lcsc: 'C351410',
    x: 360, y: 330, w: 110, h: 90,
    left: [
      { num: '5', name: 'VCC', net: 'DW01_VCC' },
      { num: '6', name: 'GND', net: 'BAT_N' },
      { num: '4', name: 'TD', net: 'NC_U1_TD' },
    ],
    right: [
      { num: '1', name: 'OD', net: 'DW01_OD' },
      { num: '3', name: 'OC', net: 'DW01_OC' },
      { num: '2', name: 'VM', net: 'DW01_VM' },
    ],
  }));

  C.push(makeResH('R4', '1k', 'R0603', 'C21190', 540, 430, 'DW01_VM', 'GND'));

  C.push(makeIC({
    des: 'Q1', val: 'FL8205 (TSSOP-8)', pkg: 'TSSOP-8_L3.0-W4.4-P0.65', lcsc: 'C16052',
    kind: 'MOSFET', x: 560, y: 300, w: 110, h: 110,
    left: [
      { num: '4', name: 'G1', net: 'DW01_OD' },
      { num: '5', name: 'G2', net: 'DW01_OC' },
      { num: '2', name: 'S1A', net: 'BAT_N' },
      { num: '3', name: 'S1B', net: 'BAT_N' },
    ],
    right: [
      { num: '6', name: 'S2A', net: 'GND' },
      { num: '7', name: 'S2B', net: 'GND' },
      { num: '1', name: 'D1', net: 'FS_DRAIN' },
      { num: '8', name: 'D2', net: 'FS_DRAIN' },
    ],
  }));

  // UPS Power-Path (Zero-Glitch Switchover)
  C.push(makeTwoPinH('D3', 'B5819W', 'SOD-123_L2.7-W1.6-LS3.7-RD-1', 'C8598', 110, 540, 'VSYS', 'VBUS_5V', '-', '+', 'DIODE'));
  C.push(makePMOS('Q2', 'AO3401A', 'SOT-23_L2.9-W1.3-P1.90-LS2.4-BR', 'C15127', 270, 540, 'VBUS_5V', 'VSYS', 'VBAT'));
  C.push(makeResV('R8', '10k', 'R0603', 'C25804', 200, 620, 'VBUS_5V', 'GND'));
  C.push(makeCapV('C5', '22uF', 'C0805', 'C45783', 440, 550, 'VSYS', 'GND'));
  C.push(makeCapV('C6', '22uF', 'C0805', 'C45783', 520, 550, 'VSYS', 'GND'));

  // =========================================================================
  // SECTION 2: 3.3V LDO + 5V RADAR BOOST + VBUS SENSE (x:20..740, y:760..1420)
  // =========================================================================
  C.push(makeIC({
    des: 'U3', val: 'AP2112K-3.3TRG1', pkg: 'SOT-25-5_L2.9-W1.6-P0.95-LS2.8-BL', lcsc: 'C51118',
    x: 150, y: 810, w: 140, h: 80,
    left: [
      { num: '1', name: 'VIN', net: 'VSYS' },
      { num: '3', name: 'EN', net: 'VSYS' },
      { num: '2', name: 'GND', net: 'GND' },
    ],
    right: [
      { num: '5', name: 'VOUT', net: '3V3' },
      { num: '4', name: 'NC', net: 'NC_U3_4' },
    ],
  }));
  C.push(makeCapV('C8', '10uF', 'C0805', 'C15850', 70, 830, 'VSYS', 'GND'));
  C.push(makeCapV('C9', '10uF', 'C0805', 'C15850', 370, 810, '3V3', 'GND'));
  C.push(makeCapV('C10', '100nF', 'C0603', 'C14663', 440, 810, '3V3', 'GND'));

  // VBUS Mains-Cut Sense Divider (5V -> 2.5V safe on GPIO34)
  C.push(makeResH('R9', '100k', 'R0603', 'C25803', 540, 820, 'VBUS_5V', 'VBUS_SENSE'));
  C.push(makeResV('R10', '100k', 'R0603', 'C25803', 640, 850, 'VBUS_SENSE', 'GND'));
  C.push(makeCapV('C7', '100nF', 'C0603', 'C14663', 690, 850, 'VBUS_SENSE', 'GND'));

  // MT3608 5V Radar Boost (MT3608 + 22uH + SS34 + 2x 22uF donor module compatible)
  C.push(makeCapV('C11', '22uF', 'C0805', 'C45783', 70, 1070, 'VSYS', 'GND'));
  C.push(makeTwoPinH('L1', '22uH (MT3608 Modul)', 'IND-SMD_L5.8-W5.2_CD54', 'C2826664', 140, 1060, 'VSYS', 'BOOST_SW', '1', '2', 'IND'));
  C.push(makeResH('R11', '100k', 'R0603', 'C25803', 140, 1140, '3V3', 'RADAR_5V_EN'));

  C.push(makeIC({
    des: 'U4', val: 'MT3608', pkg: 'SOT-23-6_L2.9-W1.6-P0.95-LS2.8-BL', lcsc: 'C84817',
    x: 270, y: 1050, w: 130, h: 110,
    left: [
      { num: '5', name: 'IN', net: 'VSYS' },
      { num: '1', name: 'SW', net: 'BOOST_SW' },
      { num: '4', name: 'EN', net: 'RADAR_5V_EN' },
      { num: '2', name: 'GND', net: 'GND' },
    ],
    right: [
      { num: '3', name: 'FB', net: 'BOOST_FB' },
      { num: '6', name: 'NC', net: 'NC_U4_6' },
    ],
  }));

  C.push(makeTwoPinH('D4', 'SS34 (3A 40V)', 'SMA_L4.3-W2.6-LS5.2-RD', 'C8678', 470, 1050, 'BOOST_SW', '5V_RADAR', 'A', 'K', 'DIODE', '2', '1'));
  C.push(makeResH('R12', '22k 1%', 'R0603', 'C2907128', 470, 1120, '5V_RADAR', 'BOOST_FB'));
  C.push(makeResV('R13', '3k 1%', 'R0603', 'C2907162', 570, 1160, 'BOOST_FB', 'GND'));
  C.push(makeCapV('C12', '22uF', 'C0805', 'C45783', 630, 1060, '5V_RADAR', 'GND'));
  C.push(makeCapV('C13', '22uF', 'C0805', 'C45783', 690, 1060, '5V_RADAR', 'GND'));

  // =========================================================================
  // SECTION 3: INA219 BATTERY VOLTAGE & CURRENT MONITOR (x:760..1340, y:980..1420)
  // =========================================================================
  C.push(makeResH('R24', '0.1R 1%', 'R1206', 'C25334', 810, 1050, 'VBAT_CELL', 'VBAT'));
  C.push(makeCapV('C14', '100nF', 'C0603', 'C14663', 820, 1150, '3V3', 'GND'));

  C.push(makeIC({
    des: 'U5', val: 'INA219AIDCNR', pkg: 'SOT-23-8_L2.9-W1.6-P0.65-LS2.8-BL', lcsc: 'C87469',
    x: 960, y: 1050, w: 140, h: 120,
    left: [
      { num: '1', name: 'IN+', net: 'VBAT_CELL' },
      { num: '2', name: 'IN-', net: 'VBAT' },
      { num: '4', name: 'VS', net: '3V3' },
      { num: '3', name: 'GND', net: 'GND' },
    ],
    right: [
      { num: '6', name: 'SDA', net: 'I2C_SDA' },
      { num: '5', name: 'SCL', net: 'I2C_SCL' },
      { num: '7', name: 'A0', net: 'GND' },
      { num: '8', name: 'A1', net: 'GND' },
    ],
  }));

  C.push(makeResH('R16', '4.7k', 'R0603', 'C23162', 1190, 1050, '3V3', 'I2C_SDA'));
  C.push(makeResH('R15', '4.7k', 'R0603', 'C23162', 1190, 1100, '3V3', 'I2C_SCL'));

  // =========================================================================
  // SECTION 4: ESP32-WROOM-32E MODULE + RESET/BOOT + 6-PIN PROG (x:760..1340, y:20..960)
  // =========================================================================
  C.push(makeIC({
    des: 'U6', val: 'ESP32-WROOM-32E-N4', pkg: 'WIFI-SMD_ESP32-WROOM-32E', lcsc: 'C701341',
    x: 940, y: 70, w: 180, h: 460,
    left: [
      { num: '1', name: 'GND', net: 'GND' },
      { num: '2', name: '3V3', net: '3V3' },
      { num: '3', name: 'EN', net: 'ESP_EN' },
      { num: '4', name: 'IO36/VP', net: 'DOOR_SW' },
      { num: '5', name: 'IO39/VN', net: 'NC_U6_5' },
      { num: '6', name: 'IO34', net: 'VBUS_SENSE' },
      { num: '7', name: 'IO35', net: 'CHG_STAT' },
      { num: '8', name: 'IO32', net: 'TOUCH_IRQ' },
      { num: '9', name: 'IO33', net: 'NC_U6_9' },
      { num: '10', name: 'IO25', net: 'BELL_TRIG' },
      { num: '11', name: 'IO26', net: 'TFT_BL_CTRL' },
      { num: '12', name: 'IO27', net: 'TFT_DC' },
      { num: '13', name: 'IO14', net: 'TOUCH_CS' },
      { num: '14', name: 'IO12', net: 'NC_U6_14' },
      { num: '15', name: 'GND', net: 'GND' },
      { num: '16', name: 'IO13', net: 'RADAR_5V_EN' },
      { num: '38', name: 'GND', net: 'GND' },
      { num: '39', name: 'GND_EP', net: 'GND' },
    ],
    right: [
      { num: '37', name: 'IO23', net: 'SPI_MOSI' },
      { num: '36', name: 'IO22', net: 'I2C_SCL' },
      { num: '35', name: 'TXD0', net: 'UART_TX' },
      { num: '34', name: 'RXD0', net: 'UART_RX' },
      { num: '33', name: 'IO21', net: 'I2C_SDA' },
      { num: '31', name: 'IO19', net: 'SPI_MISO' },
      { num: '30', name: 'IO18', net: 'SPI_SCK' },
      { num: '29', name: 'IO5', net: 'TFT_CS' },
      { num: '28', name: 'IO17', net: 'LD2450_RX' },
      { num: '27', name: 'IO16', net: 'LD2450_TX' },
      { num: '26', name: 'IO4', net: 'TFT_RST' },
      { num: '25', name: 'IO0', net: 'ESP_IO0' },
      { num: '24', name: 'IO2', net: 'NC_U6_24' },
      { num: '23', name: 'IO15', net: 'NC_U6_23' },
    ],
  }));

  C.push(makeCapV('C15', '10uF', 'C0805', 'C15850', 810, 550, '3V3', 'GND'));
  C.push(makeCapV('C16', '100nF', 'C0603', 'C14663', 870, 550, '3V3', 'GND'));

  // EN RC Delay & IO0 Pull-up (No onboard RESET/BOOT switches; wired to J3)
  C.push(makeResH('R17', '10k', 'R0603', 'C25804', 810, 640, '3V3', 'ESP_EN'));
  C.push(makeCapV('C17', '1uF', 'C0603', 'C15849', 820, 700, 'ESP_EN', 'GND'));

  C.push(makeResH('R18', '10k', 'R0603', 'C25804', 960, 640, '3V3', 'ESP_IO0'));

  // J3 6-pin UART Programming Header
  C.push(makeIC({
    des: 'J3', val: 'HDR-1x6P 2.54mm (PROG)', pkg: 'HDR-TH_6P-P2.54-V-M', lcsc: 'C492405',
    kind: 'CONN', x: 1150, y: 630, w: 120, h: 140,
    left: [
      { num: '1', name: '3V3', net: '3V3' },
      { num: '2', name: 'GND', net: 'GND' },
      { num: '3', name: 'TX', net: 'UART_TX' },
      { num: '4', name: 'RX', net: 'UART_RX' },
      { num: '5', name: 'EN', net: 'ESP_EN' },
      { num: '6', name: 'IO0', net: 'ESP_IO0' },
    ],
  }));

  // =========================================================================
  // SECTION 5: ILI9341 14-PIN + BL SWITCH + LD2450 + TLP222A + REED (x:1360..2180, y:20..1420)
  // =========================================================================
  C.push(makeIC({
    des: 'J4', val: 'ILI9341 2.4" + XPT2046 (14P)', pkg: 'HDR-TH_14P-P2.54-V-F-1', lcsc: 'C2897377',
    kind: 'CONN', x: 1520, y: 70, w: 180, h: 300,
    left: [
      { num: '1', name: 'VCC', net: '3V3' },
      { num: '2', name: 'GND', net: 'GND' },
      { num: '3', name: 'CS', net: 'TFT_CS' },
      { num: '4', name: 'RST', net: 'TFT_RST' },
      { num: '5', name: 'DC', net: 'TFT_DC' },
      { num: '6', name: 'MOSI', net: 'SPI_MOSI' },
      { num: '7', name: 'SCK', net: 'SPI_SCK' },
      { num: '8', name: 'LED', net: 'TFT_LED_SW' },
      { num: '9', name: 'MISO', net: 'SPI_MISO' },
      { num: '10', name: 'T_CLK', net: 'SPI_SCK' },
      { num: '11', name: 'T_CS', net: 'TOUCH_CS' },
      { num: '12', name: 'T_DIN', net: 'SPI_MOSI' },
      { num: '13', name: 'T_DO', net: 'SPI_MISO' },
      { num: '14', name: 'T_IRQ', net: 'TOUCH_IRQ' },
    ],
  }));

  // SPI CS pull-ups & TFT Backlight Switch Q3
  C.push(makeResH('R19', '10k', 'R0603', 'C25804', 1860, 90, '3V3', 'TFT_CS'));
  C.push(makeResH('R20', '10k', 'R0603', 'C25804', 1860, 140, '3V3', 'TOUCH_CS'));
  C.push(makePMOS('Q3', 'AO3401A', 'SOT-23_L2.9-W1.3-P1.90-LS2.4-BR', 'C15127', 1860, 230, 'TFT_BL_CTRL', '3V3', 'TFT_LED_SW'));
  C.push(makeResV('R21', '10k', 'R0603', 'C25804', 1800, 310, '3V3', 'TFT_BL_CTRL'));

  // J5 HLK-LD2450 4-pin Header
  C.push(makeIC({
    des: 'J5', val: 'HLK-LD2450 (4P)', pkg: 'HDR-TH_4P-P2.54-V-M', lcsc: 'C492403',
    kind: 'CONN', x: 1520, y: 470, w: 160, h: 100,
    left: [
      { num: '1', name: '5V', net: '5V_RADAR' },
      { num: '2', name: 'GND', net: 'GND' },
      { num: '3', name: 'TX', net: 'LD2450_TX' },
      { num: '4', name: 'RX', net: 'LD2450_RX' },
    ],
  }));

  // J7 Optional Door Magnetic Reed Switch Header
  C.push(makeResH('R22', '10k', 'R0603', 'C25804', 1520, 680, '3V3', 'DOOR_SW'));
  C.push(makeIC({
    des: 'J7', val: 'KAPI KONTAK (REED)', pkg: 'HDR-TH_2P-P2.54-V-M', lcsc: 'C492401',
    kind: 'CONN', x: 1520, y: 740, w: 160, h: 60,
    left: [
      { num: '1', name: 'SW', net: 'DOOR_SW' },
      { num: '2', name: 'GND', net: 'GND' },
    ],
  }));

  // U7 PC817C Wireless Doorbell Trigger + J6 Screw Terminal
  C.push(makeResH('R23', '330R', 'R0603', 'C23138', 1480, 960, 'BELL_TRIG', 'OPTO_AN'));
  C.push(makeIC({
    des: 'U7', val: 'PC817C', pkg: 'DIP-4_L6.5-W4.6-P2.54-LS7.6-BL', lcsc: 'C3008368',
    x: 1640, y: 950, w: 140, h: 80,
    left: [
      { num: '1', name: 'AN', net: 'OPTO_AN' },
      { num: '2', name: 'CAT', net: 'GND' },
    ],
    right: [
      { num: '4', name: 'COL(+)', net: 'BELL_OUT_P' },
      { num: '3', name: 'EM(-)', net: 'BELL_OUT_N' },
    ],
  }));

  C.push(makeIC({
    des: 'J6', val: 'KF301-5.0-2P (ZIL VERICI)', pkg: 'CONN-TH_2P-P5.00_KF301-5.0-2P', lcsc: 'C474881',
    kind: 'CONN', x: 1900, y: 950, w: 170, h: 70,
    left: [
      { num: '1', name: 'ZIL+', net: 'BELL_OUT_P' },
      { num: '2', name: 'ZIL-', net: 'BELL_OUT_N' },
    ],
  }));

  return C;
}

// =========================================================================
// ERC VALIDATOR
// =========================================================================
function runERC(components) {
  const nets = new Map();
  const seenDesignators = new Set();
  let totalPins = 0;

  for (const comp of components) {
    if (seenDesignators.has(comp.des)) {
      throw new Error(`ERC ERROR: Duplicate designator ${comp.des}`);
    }
    seenDesignators.add(comp.des);

    const seenPinNums = new Set();
    for (const pin of comp.pins) {
      totalPins++;
      if (seenPinNums.has(pin.num)) {
        throw new Error(`ERC ERROR: Duplicate pin ${comp.des}.${pin.num}`);
      }
      seenPinNums.add(pin.num);
      if (!pin.net) {
        throw new Error(`ERC ERROR: Missing net on ${comp.des}.${pin.num}`);
      }
      if (!nets.has(pin.net)) nets.set(pin.net, []);
      nets.get(pin.net).push(`${comp.des}.${pin.num}`);
    }
  }

  const singlePinWarnings = [];
  for (const [net, conns] of nets.entries()) {
    if (net.startsWith('NC_')) continue;
    if (conns.length < 2) {
      singlePinWarnings.push(`${net} -> only [${conns.join(', ')}]`);
    }
  }

  if (singlePinWarnings.length > 0) {
    throw new Error(`ERC ERROR: Single-pin nets found:\n  - ${singlePinWarnings.join('\n  - ')}`);
  }

  return {
    components: components.length,
    totalPins,
    netCount: nets.size,
    nets,
  };
}

// =========================================================================
// EASYEDA STANDARD v6.5 JSON SERIALIZER
// =========================================================================
function buildEasyEDAJson(components, lcscCache) {
  const shapes = [];

  // Section frames & titles
  for (const sec of SECTIONS) {
    shapes.push(`R~${sec.x}~${sec.y}~0~0~${sec.w}~${sec.h}~#446688~1~1~none~${nextId()}~0~`);
    shapes.push(`T~L~${sec.x + 12}~${sec.y + 22}~0~#1E3A8A~Times New Roman~11pt~bold~~~comment~${sec.title}~1~start~${nextId()}~0`);
  }

  for (let compIdx = 0; compIdx < components.length; compIdx++) {
    const comp = components[compIdx];
    const meta = lcscCache[comp.lcsc];
    if (!meta || !meta.puuid || !meta.uuid) {
      throw new Error(`Missing EasyEDA puuid/uuid in lcsc_cache.json for ${comp.des} (${comp.lcsc})`);
    }
    const pkgName = meta.package || comp.pkg;
    const subShapes = [];
    const cx = comp.x + comp.w / 2;
    const cy = comp.y + comp.h / 2;

    // Component body rectangle
    subShapes.push(`R~${comp.x}~${comp.y}~0~0~${comp.w}~${comp.h}~#880000~1~0~none~${nextId()}~0~`);

    // Designator & value text (index 12 = text)
    subShapes.push(`T~P~${comp.x}~${comp.y - 6}~0~#000080~Times New Roman~8pt~bold~~~comment~${comp.des}~1~start~${nextId()}~0`);
    subShapes.push(`T~N~${comp.x}~${comp.y + comp.h + 13}~0~#000000~Times New Roman~7pt~~~~comment~${comp.val}~1~start~${nextId()}~0`);

    // Pins
    for (const p of comp.pins) {
      let rot = 0;
      let path = '';
      let nameX = p.bx;
      let nameY = p.by;
      let nameAnchor = 'start';
      let numX = p.bx;
      let numY = p.by;
      let numAnchor = 'end';

      if (p.side === 'L') {
        rot = 180;
        const len = p.bx - p.px;
        path = `M ${p.px} ${p.py} h ${len}`;
        nameX = p.bx + 4;
        nameY = p.by + 3;
        nameAnchor = 'start';
        numX = p.bx - 4;
        numY = p.by - 2;
        numAnchor = 'end';
      } else if (p.side === 'R') {
        rot = 0;
        const len = p.px - p.bx;
        path = `M ${p.px} ${p.py} h -${len}`;
        nameX = p.bx - 4;
        nameY = p.by + 3;
        nameAnchor = 'end';
        numX = p.bx + 4;
        numY = p.by - 2;
        numAnchor = 'start';
      } else if (p.side === 'T') {
        rot = 90;
        const len = p.by - p.py;
        path = `M ${p.px} ${p.py} v ${len}`;
        nameX = p.bx;
        nameY = p.by + 11;
        nameAnchor = 'middle';
        numX = p.bx - 3;
        numY = p.by - 3;
        numAnchor = 'end';
      } else {
        rot = 270;
        const len = p.py - p.by;
        path = `M ${p.px} ${p.py} v -${len}`;
        nameX = p.bx;
        nameY = p.by - 4;
        nameAnchor = 'middle';
        numX = p.bx - 3;
        numY = p.by + 9;
        numAnchor = 'end';
      }

      const pinStr =
        `P~show~0~${p.num}~${p.px}~${p.py}~${rot}~${nextId()}~0^^` +
        `${p.px}~${p.py}^^` +
        `${path}~#880000^^` +
        `1~${nameX}~${nameY}~0~${p.name}~${nameAnchor}~~~#0000FF^^` +
        `1~${numX}~${numY}~0~${p.num}~${numAnchor}~~~#0000FF^^` +
        `0~${p.px}~${p.py}^^0~`;

      subShapes.push(pinStr);
    }

    const cPara = [
      'package', pkgName,
      'pre', comp.des.replace(/\d+$/, '?'),
      'name', comp.val,
      'BOM_Supplier', 'LCSC',
      'BOM_Supplier Part', comp.lcsc,
      'BOM_Manufacturer Part', comp.mfg,
      'Contributor', 'LCSC',
      'Supplier', 'LCSC',
      'Supplier Part', comp.lcsc,
      'Manufacturer Part', comp.mfg,
    ].join('`');

    const bindId = (compIdx + 1).toString(16).padStart(16, '0');
    const libStr = `LIB~${cx}~${cy}~${cPara}~~0~${nextId()}~${meta.puuid}~${meta.uuid}~0~${bindId}~yes~yes#@$${subShapes.join('#@$')}`;
    shapes.push(libStr);

    // Wire stubs + Net labels / GND flags
    for (const p of comp.pins) {
      if (p.net.startsWith('NC_')) continue;

      let wx = p.px;
      let wy = p.py;
      if (p.side === 'L') wx -= 20;
      else if (p.side === 'R') wx += 20;
      else if (p.side === 'T') wy -= 10;
      else wy += 10;

      shapes.push(`W~${p.px} ${p.py} ${wx} ${wy}~#008800~1~0~none~${nextId()}~0`);

      if (p.net === 'GND') {
        const gndRot = p.side === 'L' ? 90 : p.side === 'R' ? 270 : p.side === 'T' ? 180 : 0;
        const gndStr =
          `F~part_netLabel_gnD~${wx}~${wy}~${gndRot}~${nextId()}~~0^^` +
          `${wx}~${wy}^^` +
          `GND~#000000~${wx}~${wy + 16}~0~middle~1~Times New Roman~7pt~${nextId()}^^` +
          `PL~${wx - 7} ${wy + 5} ${wx + 7} ${wy + 5}~#000000~1~0~transparent~${nextId()}~0^^` +
          `PL~${wx - 4} ${wy + 8} ${wx + 4} ${wy + 8}~#000000~1~0~transparent~${nextId()}~0^^` +
          `PL~${wx - 1} ${wy + 11} ${wx + 1} ${wy + 11}~#000000~1~0~transparent~${nextId()}~0`;
        shapes.push(gndStr);
      } else {
        const anchor = p.side === 'L' ? 'end' : p.side === 'R' ? 'start' : 'middle';
        const tx = p.side === 'L' ? wx - 3 : p.side === 'R' ? wx + 3 : wx;
        const ty = p.side === 'T' ? wy - 4 : p.side === 'B' ? wy + 10 : wy + 3;
        const netColor = (p.net === '3V3' || p.net === 'VBAT' || p.net === 'VSYS' || p.net === 'VBUS_5V' || p.net === '5V_RADAR')
          ? '#CC0000'
          : '#0000CC';
        shapes.push(`N~${wx}~${wy}~0~${netColor}~${p.net}~${nextId()}~${anchor}~${tx}~${ty}~Times New Roman~7pt~0`);
      }
    }
  }

  return {
    head: {
      docType: '1',
      editorVersion: '6.5.50',
      x: 0,
      y: 0,
      c_para: {
        name: 'ESP32_LD2450_ILI9341_UPS_Doorbell',
        version: '1.0',
      },
      hasIdFlag: true,
    },
    canvas: `CA~${CANVAS_W}~${CANVAS_H}~#FFFFFF~yes~#CCCCCC~10~${CANVAS_W}~${CANVAS_H}~line~10~pixel~5~0~0`,
    shape: shapes,
    BBox: { x: 0, y: 0, width: CANVAS_W, height: CANVAS_H },
    colors: [],
  };
}

// =========================================================================
// SVG GENERATOR (EXACT SAME COORDINATES & NETS)
// =========================================================================
function buildSVG(components) {
  const parts = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CANVAS_W} ${CANVAS_H}" width="${CANVAS_W}" height="${CANVAS_H}" style="background:#f8fafc;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;">`);

  // Subtle 20px EDA grid
  parts.push(`<defs><pattern id="edaGrid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e2e8f0" stroke-width="0.6"/></pattern></defs>`);
  parts.push(`<rect width="${CANVAS_W}" height="${CANVAS_H}" fill="url(#edaGrid)"/>`);

  // Title Block
  parts.push(`<rect x="1360" y="1290" width="800" height="110" fill="#ffffff" stroke="#1e293b" stroke-width="1.5"/>`);
  parts.push(`<text x="1376" y="1320" font-size="16" font-weight="700" fill="#0f172a">ESP32-WROOM-32E + LD2450 + ILI9341 + 1S Li-Ion UPS + INA219 + PC817C</text>`);
  parts.push(`<text x="1376" y="1346" font-size="12" fill="#334155">Rev 3.0 (TR Stoklu SMD) | 5V Klemens | DW01-HT+FL8205 | MT3608+SS34 | INA219 | PC817C | TX/RX+EN/IO0 Prog</text>`);
  parts.push(`<text x="1376" y="1370" font-size="11" fill="#64748b">EasyEDA Standard Import: esp32_radar_bell_ups_easyeda.json | JLCEDA/EasyEDA Official Library Uyumlu</text>`);

  // Section frames
  for (const sec of SECTIONS) {
    parts.push(`<rect x="${sec.x}" y="${sec.y}" width="${sec.w}" height="${sec.h}" rx="6" fill="rgba(255,255,255,0.68)" stroke="#64748b" stroke-width="1.4" stroke-dasharray="6,4"/>`);
    parts.push(`<rect x="${sec.x + 8}" y="${sec.y + 6}" width="${Math.min(sec.w - 16, sec.title.length * 7.6 + 18)}" height="22" rx="4" fill="#1e293b"/>`);
    parts.push(`<text x="${sec.x + 16}" y="${sec.y + 21}" font-size="11.5" font-weight="700" fill="#f8fafc">${escXml(sec.title)}</text>`);
  }

  for (const comp of components) {
    const fill = comp.kind === 'IC' ? '#fef3c7' : comp.kind === 'CONN' ? '#e0f2fe' : comp.kind === 'MOSFET' ? '#fce7f3' : '#ffffff';
    const stroke = comp.kind === 'IC' ? '#991b1b' : comp.kind === 'CONN' ? '#0369a1' : '#334155';

    parts.push(`<g class="component" data-des="${escXml(comp.des)}">`);
    parts.push(`<rect x="${comp.x}" y="${comp.y}" width="${comp.w}" height="${comp.h}" rx="3" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`);
    parts.push(`<text x="${comp.x}" y="${comp.y - 5}" font-size="11" font-weight="700" fill="#1e3a8a">${escXml(comp.des)}</text>`);
    parts.push(`<text x="${comp.x}" y="${comp.y + comp.h + 13}" font-size="10" fill="#0f172a">${escXml(comp.val)}</text>`);
    parts.push(`<text x="${comp.x + comp.w}" y="${comp.y - 5}" text-anchor="end" font-size="8.5" fill="#64748b">${escXml(comp.lcsc)}</text>`);

    for (const p of comp.pins) {
      // Pin line from body edge to pin tip
      parts.push(`<line x1="${p.bx}" y1="${p.by}" x2="${p.px}" y2="${p.py}" stroke="#991b1b" stroke-width="1.5"/>`);

      // Pin name inside body
      if (p.side === 'L') {
        parts.push(`<text x="${p.bx + 4}" y="${p.by + 3.5}" font-size="9" fill="#0f172a">${escXml(p.name)}</text>`);
        parts.push(`<text x="${p.bx - 3}" y="${p.by - 2.5}" text-anchor="end" font-size="8" fill="#475569">${escXml(p.num)}</text>`);
      } else if (p.side === 'R') {
        parts.push(`<text x="${p.bx - 4}" y="${p.by + 3.5}" text-anchor="end" font-size="9" fill="#0f172a">${escXml(p.name)}</text>`);
        parts.push(`<text x="${p.bx + 3}" y="${p.by - 2.5}" text-anchor="start" font-size="8" fill="#475569">${escXml(p.num)}</text>`);
      } else if (p.side === 'T') {
        parts.push(`<text x="${p.bx}" y="${p.by + 11}" text-anchor="middle" font-size="8.5" fill="#0f172a">${escXml(p.name)}</text>`);
      } else {
        parts.push(`<text x="${p.bx}" y="${p.by - 4}" text-anchor="middle" font-size="8.5" fill="#0f172a">${escXml(p.name)}</text>`);
      }

      if (p.net.startsWith('NC_')) {
        parts.push(`<text x="${p.px}" y="${p.py + 3}" text-anchor="middle" font-size="9" fill="#94a3b8">×</text>`);
        continue;
      }

      // Wire stub
      let wx = p.px;
      let wy = p.py;
      if (p.side === 'L') wx -= 20;
      else if (p.side === 'R') wx += 20;
      else if (p.side === 'T') wy -= 10;
      else wy += 10;

      parts.push(`<line x1="${p.px}" y1="${p.py}" x2="${wx}" y2="${wy}" stroke="#15803d" stroke-width="1.6"/>`);
      parts.push(`<circle cx="${wx}" cy="${wy}" r="2" fill="#15803d"/>`);

      if (p.net === 'GND') {
        const gy = p.side === 'T' ? wy - 2 : wy + 2;
        const dir = p.side === 'T' ? -1 : 1;
        parts.push(`<g class="net-label" data-net="GND" style="cursor:pointer;">`);
        parts.push(`<line x1="${wx - 6}" y1="${gy + 2 * dir}" x2="${wx + 6}" y2="${gy + 2 * dir}" stroke="#0f172a" stroke-width="1.3"/>`);
        parts.push(`<line x1="${wx - 3.5}" y1="${gy + 5 * dir}" x2="${wx + 3.5}" y2="${gy + 5 * dir}" stroke="#0f172a" stroke-width="1.3"/>`);
        parts.push(`<text x="${wx}" y="${p.side === 'T' ? gy - 8 : gy + 15}" text-anchor="middle" font-size="8" font-weight="700" fill="#334155">GND</text>`);
        parts.push(`</g>`);
      } else {
        const anchor = p.side === 'L' ? 'end' : p.side === 'R' ? 'start' : 'middle';
        const tx = p.side === 'L' ? wx - 4 : p.side === 'R' ? wx + 4 : wx;
        const ty = p.side === 'T' ? wy - 4 : p.side === 'B' ? wy + 10 : wy + 3.5;
        const isPower = ['3V3', 'VBAT', 'VSYS', 'VBUS_5V', '5V_RADAR'].includes(p.net);
        const col = isPower ? '#dc2626' : '#1d4ed8';
        parts.push(`<g class="net-label" data-net="${escXml(p.net)}" style="cursor:pointer;">`);
        parts.push(`<text x="${tx}" y="${ty}" text-anchor="${anchor}" font-size="9" font-weight="700" fill="${col}">${escXml(p.net)}</text>`);
        parts.push(`</g>`);
      }
    }

    parts.push(`</g>`);
  }

  parts.push(`</svg>`);
  return parts.join('\n');
}

// =========================================================================
// BOM CSV GENERATOR
// =========================================================================
function buildBOMCsv(components) {
  const groups = new Map();
  for (const c of components) {
    const key = `${c.val}|${c.pkg}|${c.lcsc}`;
    if (!groups.has(key)) {
      groups.set(key, { comment: c.val, designators: [], footprint: c.pkg, lcsc: c.lcsc });
    }
    groups.get(key).designators.push(c.des);
  }

  const lines = ['Comment,Designator,Footprint,LCSC Part #,Qty'];
  for (const g of groups.values()) {
    const desList = g.designators.join(' ');
    lines.push(`"${g.comment}","${desList}","${g.footprint}","${g.lcsc}",${g.designators.length}`);
  }
  return { csv: lines.join('\n') + '\n', rows: Array.from(groups.values()) };
}

// =========================================================================
// MAIN
// =========================================================================
function main() {
  const cachePath = path.join(__dirname, 'lcsc_cache.json');
  const lcscCache = JSON.parse(fs.readFileSync(cachePath, 'utf8'));

  const components = buildCircuit();
  // Sync component package names to exact cached EasyEDA footprint names
  for (const c of components) {
    const meta = lcscCache[c.lcsc];
    if (!meta) throw new Error(`Missing LCSC cache entry for ${c.des} (${c.lcsc})`);
    if (meta.package) c.pkg = meta.package;
  }

  const erc = runERC(components);

  const easyedaObj = buildEasyEDAJson(components, lcscCache);
  const easyedaJson = JSON.stringify(easyedaObj, null, 2);

  // Verify JSON parses cleanly, prefixes are unique, and every component has valid 32-hex puuid/uuid + matching padNums
  const parsed = JSON.parse(easyedaJson);
  if (parsed.head.docType !== '1' || !Array.isArray(parsed.shape) || parsed.shape.length === 0) {
    throw new Error('EasyEDA JSON sanity check failed');
  }

  const hex32 = /^[0-9a-f]{32}$/i;
  const seenPrefixes = new Set();
  const libShapes = [];
  for (const s of parsed.shape) {
    if (!s.startsWith('LIB~')) continue;
    libShapes.push(s);
    const parts = s.split('#@$');
    const hdr = parts[0].split('~');
    const puuid = hdr[7];
    const uuid = hdr[8];
    if (!hex32.test(puuid) || !hex32.test(uuid)) {
      throw new Error(`Invalid EasyEDA puuid/uuid in LIB header: puuid="${puuid}" uuid="${uuid}"`);
    }
    const tp = parts.find((part) => part.startsWith('T~P~'));
    if (!tp) throw new Error('EasyEDA LIB missing T~P~ prefix');
    const fields = tp.split('~');
    const prefix = fields[12];
    if (!prefix || prefix === '0') {
      throw new Error(`Invalid EasyEDA T~P~ prefix at index 12: "${prefix}"`);
    }
    if (seenPrefixes.has(prefix)) {
      throw new Error(`Duplicate EasyEDA T~P~ prefix: "${prefix}"`);
    }
    seenPrefixes.add(prefix);
  }
  if (seenPrefixes.size !== components.length) {
    throw new Error(`Prefix count mismatch: ${seenPrefixes.size} vs ${components.length}`);
  }

  // Footprint Pad Number ERC
  let padChecks = 0;
  for (const comp of components) {
    const meta = lcscCache[comp.lcsc];
    const padSet = new Set(meta.padNums || []);
    for (const p of comp.pins) {
      if (!padSet.has(p.num)) {
        throw new Error(`Footprint Pad ERC FAIL: ${comp.des} (${comp.lcsc} / ${meta.package}) schematic pin "${p.num}" missing from PCB pads [${meta.padNums.join(',')}]`);
      }
      padChecks++;
    }
  }

  const svg = buildSVG(components);
  const bom = buildBOMCsv(components);

  const jsonPath = path.join(OUT_DIR, 'esp32_radar_bell_ups_easyeda.json');
  const bomPath = path.join(OUT_DIR, 'BOM_JLCPCB.csv');
  const svgPath = path.join(OUT_DIR, 'schematic_preview.svg');

  fs.writeFileSync(jsonPath, easyedaJson, 'utf8');
  fs.writeFileSync(bomPath, bom.csv, 'utf8');
  fs.writeFileSync(svgPath, svg, 'utf8');

  const prefixSample = Array.from(seenPrefixes).slice(0, 6).join(', ');
  console.log('=== ERC & BUILD SUMMARY ===');
  console.log(`Components      : ${erc.components}`);
  console.log(`Total Pins      : ${erc.totalPins}`);
  console.log(`Unique Nets     : ${erc.netCount}`);
  console.log(`Shapes          : ${parsed.shape.length}`);
  console.log(`BOM Lines       : ${bom.rows.length}`);
  console.log(`EasyEDA Prefixes: ${seenPrefixes.size} unique (sample: ${prefixSample}, ...)`);
  console.log(`Footprint ERC   : ${libShapes.length}/${components.length} puuid + ${padChecks}/${erc.totalPins} pad numbers matched PASS`);
  console.log('ERC Status      : PASS (0 errors)');
  console.log(`Written    : ${jsonPath}`);
  console.log(`Written    : ${bomPath}`);
  console.log(`Written    : ${svgPath}`);
}

main();
