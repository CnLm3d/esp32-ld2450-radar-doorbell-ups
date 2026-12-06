'use strict';

const fs = require('fs');
const path = require('path');

const PROJ_DIR = path.resolve(__dirname, '..');
const SCH_JSON_PATH = path.join(PROJ_DIR, 'esp32_radar_bell_ups_easyeda.json');
const CACHE_PATH = path.join(__dirname, 'pcb_footprints_cache.json');
const OUT_PCB_PATH = path.join(PROJ_DIR, 'esp32_radar_bell_ups_pcb_easyeda.json');

const MM = 1 / 0.254; // 3.937007874 EasyEDA units per mm
const BX = 4000;
const BY = 3000;
const BOARD_W = 82;
const BOARD_H = 54;

let gIdCounter = 100;
const usedIds = new Set();
function nextId(prefix = 'gge') {
  let id;
  do {
    id = `${prefix}${gIdCounter++}`;
  } while (usedIds.has(id));
  usedIds.add(id);
  return id;
}

function mmX(mm) { return +(BX + mm * MM).toFixed(4); }
function mmY(mm) { return +(BY + mm * MM).toFixed(4); }
function r4(n) { return +Number(n).toFixed(4); }

/**
 * EasyEDA PCB screen-coordinate rotation (verified against EasyEDA sample PCBs):
 *   0°:   (dx, dy)
 *   90°:  (dy, -dx)   [CCW visually on Y-down canvas]
 *   180°: (-dx, -dy)
 *   270°: (-dy, dx)   [CW visually on Y-down canvas]
 */
function rotPoint(px, py, ox, oy, tx, ty, rotDeg) {
  const dx = px - ox;
  const dy = py - oy;
  const r = ((rotDeg % 360) + 360) % 360;
  let rx = dx, ry = dy;
  if (r === 90) { rx = dy; ry = -dx; }
  else if (r === 180) { rx = -dx; ry = -dy; }
  else if (r === 270) { rx = -dy; ry = dx; }
  return [r4(tx + rx), r4(ty + ry)];
}

function transformSpacePairs(str, ox, oy, tx, ty, rotDeg) {
  const nums = str.trim().split(/\s+/).map(Number);
  const out = [];
  for (let i = 0; i + 1 < nums.length; i += 2) {
    const [nx, ny] = rotPoint(nums[i], nums[i + 1], ox, oy, tx, ty, rotDeg);
    out.push(nx, ny);
  }
  return out.join(' ');
}

function transformSvgPath(pathStr, ox, oy, tx, ty, rotDeg) {
  // Handles M, L, C, Q, A, H, V, Z tokens by converting pairs (and A rx ry xrot large sweep x y)
  const tokens = pathStr.trim().match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+)/g);
  if (!tokens) return pathStr;
  const out = [];
  let cmd = '';
  let i = 0;
  let curX = ox, curY = oy;

  while (i < tokens.length) {
    if (/^[a-zA-Z]$/.test(tokens[i])) {
      cmd = tokens[i++];
      if (cmd === 'Z' || cmd === 'z') {
        out.push('Z');
        continue;
      }
      out.push(cmd === 'H' || cmd === 'V' ? 'L' : cmd);
    }
    if (cmd === 'M' || cmd === 'L' || cmd === 'T') {
      const x = +tokens[i++], y = +tokens[i++];
      curX = x; curY = y;
      const [nx, ny] = rotPoint(x, y, ox, oy, tx, ty, rotDeg);
      out.push(nx, ny);
    } else if (cmd === 'H') {
      const x = +tokens[i++];
      curX = x;
      const [nx, ny] = rotPoint(x, curY, ox, oy, tx, ty, rotDeg);
      out.push(nx, ny);
    } else if (cmd === 'V') {
      const y = +tokens[i++];
      curY = y;
      const [nx, ny] = rotPoint(curX, y, ox, oy, tx, ty, rotDeg);
      out.push(nx, ny);
    } else if (cmd === 'C') {
      for (let k = 0; k < 3; k++) {
        const x = +tokens[i++], y = +tokens[i++];
        if (k === 2) { curX = x; curY = y; }
        const [nx, ny] = rotPoint(x, y, ox, oy, tx, ty, rotDeg);
        out.push(nx, ny);
      }
    } else if (cmd === 'S' || cmd === 'Q') {
      for (let k = 0; k < 2; k++) {
        const x = +tokens[i++], y = +tokens[i++];
        if (k === 1) { curX = x; curY = y; }
        const [nx, ny] = rotPoint(x, y, ox, oy, tx, ty, rotDeg);
        out.push(nx, ny);
      }
    } else if (cmd === 'A') {
      const rx = +tokens[i++], ry = +tokens[i++];
      const xrot = (+tokens[i++] + rotDeg) % 360;
      const large = tokens[i++], sweep = tokens[i++];
      const x = +tokens[i++], y = +tokens[i++];
      curX = x; curY = y;
      const [nx, ny] = rotPoint(x, y, ox, oy, tx, ty, rotDeg);
      out.push(rx, ry, xrot, large, sweep, nx, ny);
    } else {
      out.push(tokens[i++]);
    }
  }
  return out.join(' ');
}

function transformFootprintShape(shapeStr, ox, oy, tx, ty, rotDeg, padNetMap) {
  if (shapeStr.startsWith('PAD~')) {
    const f = shapeStr.split('~');
    const [nx, ny] = rotPoint(+f[2], +f[3], ox, oy, tx, ty, rotDeg);
    f[2] = String(nx);
    f[3] = String(ny);
    const padNum = f[8];
    f[7] = padNetMap[padNum] || '';
    if (f[10]) f[10] = transformSpacePairs(f[10], ox, oy, tx, ty, rotDeg);
    f[11] = String(((+f[11] || 0) + rotDeg) % 360);
    f[12] = nextId();
    if (f[19] && f[19].includes(',')) {
      const [cx, cy] = f[19].split(',').map(Number);
      const [ncx, ncy] = rotPoint(cx, cy, ox, oy, tx, ty, rotDeg);
      f[19] = `${ncx},${ncy}`;
    }
    return f.join('~');
  }

  if (shapeStr.startsWith('TRACK~')) {
    const f = shapeStr.split('~');
    f[4] = transformSpacePairs(f[4], ox, oy, tx, ty, rotDeg);
    f[5] = nextId();
    return f.join('~');
  }

  if (shapeStr.startsWith('CIRCLE~')) {
    const f = shapeStr.split('~');
    const [nx, ny] = rotPoint(+f[1], +f[2], ox, oy, tx, ty, rotDeg);
    f[1] = String(nx);
    f[2] = String(ny);
    f[6] = nextId();
    return f.join('~');
  }

  if (shapeStr.startsWith('ARC~')) {
    const f = shapeStr.split('~');
    f[4] = transformSvgPath(f[4], ox, oy, tx, ty, rotDeg);
    f[6] = nextId();
    return f.join('~');
  }

  if (shapeStr.startsWith('SOLIDREGION~')) {
    const f = shapeStr.split('~');
    f[3] = transformSvgPath(f[3], ox, oy, tx, ty, rotDeg);
    f[5] = nextId();
    return f.join('~');
  }

  if (shapeStr.startsWith('RECT~')) {
    const f = shapeStr.split('~');
    const x = +f[1], y = +f[2], w = +f[3], h = +f[4];
    const [p1x, p1y] = rotPoint(x, y, ox, oy, tx, ty, rotDeg);
    const [p2x, p2y] = rotPoint(x + w, y + h, ox, oy, tx, ty, rotDeg);
    f[1] = String(Math.min(p1x, p2x));
    f[2] = String(Math.min(p1y, p2y));
    f[3] = String(r4(Math.abs(p2x - p1x)));
    f[4] = String(r4(Math.abs(p2y - p1y)));
    f[7] = nextId();
    return f.join('~');
  }

  if (shapeStr.startsWith('SVGNODE~')) {
    const obj = JSON.parse(shapeStr.slice(8));
    obj.gId = nextId();
    if (obj.attrs) {
      obj.attrs.id = obj.gId;
      if (obj.attrs.c_origin) {
        const [cox, coy] = obj.attrs.c_origin.split(',').map(Number);
        const [ncx, ncy] = rotPoint(cox, coy, ox, oy, tx, ty, rotDeg);
        obj.attrs.c_origin = `${ncx},${ncy}`;
      }
      if (obj.attrs.c_rotation) {
        const cr = obj.attrs.c_rotation.split(',').map(Number);
        cr[2] = ((cr[2] || 0) + rotDeg) % 360;
        obj.attrs.c_rotation = cr.join(',');
      }
    }
    if (Array.isArray(obj.childNodes)) {
      for (const ch of obj.childNodes) {
        ch.gId = nextId();
        if (ch.attrs) {
          ch.attrs.id = ch.gId;
          if (ch.attrs.points) {
            ch.attrs.points = transformSpacePairs(ch.attrs.points, ox, oy, tx, ty, rotDeg);
          }
        }
      }
    }
    return 'SVGNODE~' + JSON.stringify(obj);
  }

  if (shapeStr.startsWith('HOLE~')) {
    const f = shapeStr.split('~');
    const [nx, ny] = rotPoint(+f[1], +f[2], ox, oy, tx, ty, rotDeg);
    f[1] = String(nx);
    f[2] = String(ny);
    f[4] = nextId();
    return f.join('~');
  }

  return shapeStr;
}

/**
 * Extract component metadata + pad->net mapping directly from the verified EasyEDA schematic JSON.
 */
function parseSchematicComponents(schJson) {
  const pinToNet = new Map(); // "x,y" -> net
  const comps = [];

  for (const s of schJson.shape) {
    if (s.startsWith('N~')) {
      const f = s.split('~');
      pinToNet.set(`${Math.round(+f[1])},${Math.round(+f[2])}`, f[5]);
    } else if (s.startsWith('F~part_netLabel_gnD~')) {
      const f = s.split('^^')[0].split('~');
      pinToNet.set(`${Math.round(+f[2])},${Math.round(+f[3])}`, 'GND');
    }
  }

  // Wires connect pin tips (px, py) to label endpoints (wx, wy)
  const wireMap = new Map(); // "px,py" -> "wx,wy"
  for (const s of schJson.shape) {
    if (s.startsWith('W~')) {
      const f = s.split('~');
      const nums = f[1].trim().split(/\s+/).map(Number);
      if (nums.length >= 4) {
        wireMap.set(`${Math.round(nums[0])},${Math.round(nums[1])}`, `${Math.round(nums[2])},${Math.round(nums[3])}`);
      }
    }
  }

  for (const s of schJson.shape) {
    if (!s.startsWith('LIB~')) continue;
    const parts = s.split('#@$');
    const hdr = parts[0].split('~');
    const cParaArr = hdr[3].split('`');
    const cPara = {};
    for (let i = 0; i + 1 < cParaArr.length; i += 2) {
      cPara[cParaArr[i]] = cParaArr[i + 1];
    }
    const tp = parts.find((p) => p.startsWith('T~P~'));
    const des = tp ? tp.split('~')[12] : '';
    const tn = parts.find((p) => p.startsWith('T~N~'));
    const val = tn ? tn.split('~')[12] : (cPara.name || '');

    const padNetMap = {};
    let pinCount = 0;
    for (const p of parts) {
      if (!p.startsWith('P~')) continue;
      pinCount++;
      const segs = p.split('^^');
      const p0 = segs[0].split('~');
      const pnum = p0[3];
      const px = Math.round(+p0[4]);
      const py = Math.round(+p0[5]);
      const tipKey = `${px},${py}`;
      const wireEnd = wireMap.get(tipKey);
      const net = (wireEnd && pinToNet.get(wireEnd)) || pinToNet.get(tipKey) || '';
      padNetMap[pnum] = net;
    }

    comps.push({
      des,
      val,
      lcsc: cPara['Supplier Part'],
      mfg: cPara['Manufacturer Part'] || val,
      pkg: cPara.package,
      puuid: hdr[7],
      uuid: hdr[8],
      bindId: hdr[10],
      padNetMap,
      pinCount,
    });
  }
  return comps;
}

// =========================================================================
// ENGINEERING PLACEMENT TABLE (82 x 54 mm)
// Outward connectors, tight local decoupling (2-4mm), ESP32 antenna right edge
// =========================================================================
const PLACEMENT = {
  // Connectors (Outward facing!)
  J1:  { x: 4.5,  y: 14.5, rot: 270, lbl: [10.5, 14.5] }, // KF301 5V, wire entry LEFT
  J2:  { x: 5.0,  y: 34.5, rot: 270, lbl: [11.0, 34.5] }, // PH2.0-2P, plug opening LEFT (Wait: rot=90 sends -Y to -X)
  J3:  { x: 21.0, y: 3.5,  rot: 0,   lbl: [21.0, 6.5]  }, // 6P PROG top edge
  J5:  { x: 42.5, y: 3.5,  rot: 0,   lbl: [42.5, 6.5]  }, // 4P LD2450 top edge
  J4:  { x: 40.0, y: 51.0, rot: 0,   lbl: [40.0, 48.0] }, // 14P ILI9341 bottom edge
  J6:  { x: 77.5, y: 40.5, rot: 90,  lbl: [70.5, 40.5] }, // KF301 ZIL, wire entry RIGHT
  J7:  { x: 66.0, y: 48.5, rot: 0,   lbl: [66.0, 45.5] }, // 2P DOOR REED

  // ESP32-WROOM-32E (Right edge, antenna extending right into RF keepout!)
  U6:  { x: 65.5, y: 21.0, rot: 180, lbl: [55.5, 10.5] },

  // TP4056 + UPS Power-Path + 3.3V LDO Cluster (Top-Left, tight around J1 & U2)
  C1:  { x: 11.5, y: 12.0, rot: 90,  lbl: [11.5, 9.5]  },
  U2:  { x: 17.5, y: 14.5, rot: 0,   lbl: [17.5, 10.0] },
  C3:  { x: 12.0, y: 16.5, rot: 90,  lbl: [12.0, 19.0] },
  R5:  { x: 12.0, y: 20.5, rot: 0,   lbl: [12.0, 22.5] },
  C4:  { x: 23.0, y: 12.5, rot: 90,  lbl: [23.0, 10.0] },
  D1:  { x: 15.0, y: 22.5, rot: 0,   lbl: [15.0, 24.5] },
  R6:  { x: 15.0, y: 25.0, rot: 0,   lbl: [15.0, 27.0] },
  D2:  { x: 19.0, y: 22.5, rot: 0,   lbl: [19.0, 24.5] },
  R7:  { x: 19.0, y: 25.0, rot: 0,   lbl: [19.0, 27.0] },
  D3:  { x: 26.5, y: 12.5, rot: 0,   lbl: [26.5, 10.5] },
  Q2:  { x: 26.5, y: 17.0, rot: 0,   lbl: [26.5, 19.8] },
  R8:  { x: 22.5, y: 19.5, rot: 90,  lbl: [22.5, 22.0] },
  C5:  { x: 31.5, y: 13.5, rot: 90,  lbl: [31.5, 11.0] },
  C6:  { x: 31.5, y: 17.5, rot: 90,  lbl: [31.5, 20.0] },

  // VBUS_SENSE divider near J1
  R9:  { x: 11.5, y: 7.5,  rot: 0,   lbl: [11.5, 5.8]  },
  R10: { x: 15.5, y: 7.5,  rot: 0,   lbl: [15.5, 5.8]  },
  C7:  { x: 19.5, y: 8.5,  rot: 0,   lbl: [19.5, 10.3] },

  // AP2112K-3.3 LDO + local input/output caps
  U3:  { x: 30.0, y: 26.5, rot: 0,   lbl: [30.0, 23.5] },
  C8:  { x: 25.5, y: 26.5, rot: 90,  lbl: [25.5, 29.0] },
  C9:  { x: 34.5, y: 25.0, rot: 90,  lbl: [34.5, 22.5] },
  C10: { x: 34.5, y: 29.0, rot: 90,  lbl: [34.5, 31.5] },

  // Battery BMS (DW01-HT + FL8205) + INA219 + R24 Shunt Cluster (near J2)
  R24: { x: 13.0, y: 31.0, rot: 0,   lbl: [13.0, 29.0] },
  U5:  { x: 19.5, y: 31.5, rot: 0,   lbl: [19.5, 28.5] },
  C14: { x: 24.0, y: 30.5, rot: 90,  lbl: [24.0, 28.5] },
  R15: { x: 24.5, y: 34.0, rot: 0,   lbl: [24.5, 32.5] },
  R16: { x: 24.5, y: 36.5, rot: 0,   lbl: [24.5, 38.5] },
  U1:  { x: 13.5, y: 38.5, rot: 0,   lbl: [13.5, 35.8] },
  R3:  { x: 10.5, y: 42.5, rot: 0,   lbl: [10.5, 44.5] },
  C2:  { x: 14.0, y: 42.5, rot: 0,   lbl: [14.0, 44.5] },
  R4:  { x: 16.5, y: 45.0, rot: 0,   lbl: [16.5, 47.0] },
  Q1:  { x: 23.5, y: 40.5, rot: 90,  lbl: [23.5, 44.0] },

  // MT3608 5V Boost Tight Loop (directly below J5 LD2450)
  R11: { x: 36.5, y: 9.5,  rot: 0,   lbl: [36.5, 7.8]  },
  C11: { x: 36.5, y: 13.5, rot: 90,  lbl: [36.5, 11.2] },
  U4:  { x: 41.0, y: 14.0, rot: 0,   lbl: [41.0, 11.2] },
  L1:  { x: 47.0, y: 14.0, rot: 0,   lbl: [47.0, 10.0] },
  D4:  { x: 47.0, y: 21.5, rot: 180, lbl: [47.0, 24.0] },
  C12: { x: 41.0, y: 21.5, rot: 90,  lbl: [41.0, 24.0] },
  C13: { x: 41.0, y: 25.5, rot: 90,  lbl: [41.0, 28.0] },
  R12: { x: 36.5, y: 18.5, rot: 0,   lbl: [36.5, 16.8] },
  R13: { x: 36.5, y: 21.5, rot: 0,   lbl: [36.5, 23.5] },

  // ESP32 Local Decoupling & EN/IO0 Pullups (within 3mm of U6 pins!)
  C15: { x: 52.5, y: 13.0, rot: 90,  lbl: [52.5, 10.5] },
  C16: { x: 52.5, y: 17.0, rot: 90,  lbl: [52.5, 19.3] },
  R17: { x: 52.5, y: 21.0, rot: 0,   lbl: [52.5, 22.8] },
  C17: { x: 52.5, y: 24.5, rot: 0,   lbl: [52.5, 26.3] },
  R18: { x: 52.5, y: 28.5, rot: 0,   lbl: [52.5, 30.3] },

  // Display Backlight Switch Q3 & SPI Pullups (above J4)
  R19: { x: 29.5, y: 44.5, rot: 0,   lbl: [29.5, 42.8] },
  R21: { x: 35.5, y: 43.5, rot: 0,   lbl: [35.5, 41.8] },
  Q3:  { x: 40.0, y: 43.5, rot: 0,   lbl: [40.0, 41.0] },
  R20: { x: 45.5, y: 44.5, rot: 0,   lbl: [45.5, 42.8] },

  // PC817C + Door Reed (Bottom-Right near J6 & J7)
  R23: { x: 55.5, y: 39.0, rot: 0,   lbl: [55.5, 37.2] },
  U7:  { x: 63.0, y: 39.0, rot: 0,   lbl: [63.0, 33.5] },
  R22: { x: 59.5, y: 47.0, rot: 0,   lbl: [59.5, 45.2] },
};

// Fix J2 rotation: base plug opening is -Y (UP). rot=90 sends (0, -1) -> (-1, 0) = LEFT (OUTWARD)!
PLACEMENT.J2.rot = 90;

const LAYERS = [
  '1~TopLayer~#FF0000~true~true~true~',
  '2~BottomLayer~#0000FF~true~false~true~',
  '3~TopSilkLayer~#FFCC00~true~false~true~',
  '4~BottomSilkLayer~#66CC33~true~false~true~',
  '5~TopPasteMaskLayer~#808080~true~false~true~',
  '6~BottomPasteMaskLayer~#800000~true~false~true~',
  '7~TopSolderMaskLayer~#800080~true~false~true~0.3',
  '8~BottomSolderMaskLayer~#AA00FF~true~false~true~0.3',
  '9~Ratlines~#6464FF~true~false~true~',
  '10~BoardOutLine~#FF00FF~true~false~true~',
  '11~Multi-Layer~#C0C0C0~true~false~true~',
  '12~Document~#FFFFFF~true~false~true~',
  '13~TopAssembly~#33CC99~false~false~false~',
  '14~BottomAssembly~#5555FF~false~false~false~',
  '15~Mechanical~#F022F0~false~false~false~',
  '19~3DModel~#66CCFF~false~false~false~',
  '21~Inner1~#999966~false~false~false~',
  '22~Inner2~#008000~false~false~false~',
  'Hole~Hole~#222222~false~false~true~',
  'DRCError~DRCError~#FAD609~false~false~true~',
];

function computeTransformedBBox(fp, tx, ty, rotDeg) {
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  const ox = fp.originX, oy = fp.originY;
  for (const s of fp.shapes) {
    if (s.startsWith('PAD~')) {
      const f = s.split('~');
      const [nx, ny] = rotPoint(+f[2], +f[3], ox, oy, tx, ty, rotDeg);
      const r90 = (rotDeg % 180) !== 0;
      const hw = (r90 ? +f[5] : +f[4]) / 2;
      const hh = (r90 ? +f[4] : +f[5]) / 2;
      minX = Math.min(minX, nx - hw); maxX = Math.max(maxX, nx + hw);
      minY = Math.min(minY, ny - hh); maxY = Math.max(maxY, ny + hh);
    } else if (s.startsWith('TRACK~')) {
      const nums = s.split('~')[4].trim().split(/\s+/).map(Number);
      for (let i = 0; i + 1 < nums.length; i += 2) {
        const [nx, ny] = rotPoint(nums[i], nums[i + 1], ox, oy, tx, ty, rotDeg);
        minX = Math.min(minX, nx); maxX = Math.max(maxX, nx);
        minY = Math.min(minY, ny); maxY = Math.max(maxY, ny);
      }
    }
  }
  return {
    minX: (minX - BX) / MM,
    maxX: (maxX - BX) / MM,
    minY: (minY - BY) / MM,
    maxY: (maxY - BY) / MM,
  };
}

function main() {
  const schJson = JSON.parse(fs.readFileSync(SCH_JSON_PATH, 'utf8'));
  const fpCache = JSON.parse(fs.readFileSync(CACHE_PATH, 'utf8'));
  const schComps = parseSchematicComponents(schJson);

  const shapes = [];
  const placedBoxes = [];
  let matchedPads = 0;
  let totalPads = 0;

  // 1. Board Outline (Layer 10, 82 x 54 mm rounded corners 2mm via polygon or sharp rect)
  const x0 = mmX(0), y0 = mmY(0), x1 = mmX(BOARD_W), y1 = mmY(BOARD_H);
  shapes.push(`TRACK~1~10~~${x0} ${y0} ${x1} ${y0} ${x1} ${y1} ${x0} ${y1} ${x0} ${y0}~${nextId()}~0`);

  // 2. 4x M3 Mounting Holes (Layer 11 Multi-Layer, 3.2mm drill = radius 1.6mm = 6.299 units, 5.6mm pad = 22.047 units)
  const m3Holes = [[4, 4], [78, 4], [4, 50], [78, 50]];
  for (const [hx, hy] of m3Holes) {
    const px = mmX(hx), py = mmY(hy);
    shapes.push(`PAD~ELLIPSE~${px}~${py}~22.0472~22.0472~11~~MH~6.2992~~0~${nextId()}~0~~Y~0~0~0.2~${px},${py}`);
    placedBoxes.push({ des: `MH_${hx}_${hy}`, minX: hx - 2.9, maxX: hx + 2.9, minY: hy - 2.9, maxY: hy + 2.9 });
  }

  // 3. Place all 60 Components with real footprints, 3D models, and pad nets
  for (const comp of schComps) {
    const pl = PLACEMENT[comp.des];
    if (!pl) throw new Error(`Missing placement entry for ${comp.des}`);
    const fp = fpCache[comp.lcsc];
    if (!fp) throw new Error(`Missing PCB footprint cache for ${comp.des} (${comp.lcsc})`);

    const tx = mmX(pl.x);
    const ty = mmY(pl.y);
    const bbox = computeTransformedBBox(fp, tx, ty, pl.rot);
    placedBoxes.push({ des: comp.des, ...bbox });

    const subShapes = [];
    for (const rawShape of fp.shapes) {
      if (rawShape.startsWith('PAD~')) {
        totalPads++;
        const pNum = rawShape.split('~')[8];
        if (comp.padNetMap[pNum]) matchedPads++;
      }
      subShapes.push(transformFootprintShape(rawShape, fp.originX, fp.originY, tx, ty, pl.rot, comp.padNetMap));
    }

    // Add clean Top Silkscreen Designator label (Layer 3)
    const lx = mmX(pl.lbl[0]);
    const ly = mmY(pl.lbl[1]);
    subShapes.push(`TEXT~P~${lx}~${ly}~0.6~0~0~3~~3.5~${comp.des}~~${nextId()}~NotoSerifCJKsc-Medium~0~pinpart`);

    const cPara = [
      'package', fp.package || comp.pkg,
      'BOM_Supplier', 'LCSC',
      'BOM_Supplier Part', comp.lcsc,
      'BOM_Manufacturer Part', comp.mfg,
      'name', comp.val,
    ].join('`');

    const libStr = `LIB~${tx}~${ty}~${cPara}~${pl.rot}~~${nextId()}~1~${fp.puuid}~1629873954~0~~yes~~#@$${subShapes.join('#@$')}`;
    shapes.push(libStr);
  }

  // 4. Crisp Top Silkscreen Pin Labels & Title (Layer 3)
  const silkLabels = [
    [10.2, 12.2, '+5V'], [10.2, 17.2, 'GND'],
    [10.2, 33.0, 'B+'],  [10.2, 36.2, 'B-'],
    [13.8, 6.6, '3V3 GND TX RX EN IO0'],
    [37.8, 6.6, '5V GND TX RX'],
    [23.5, 48.2, 'VCC GND CS RST DC MOSI SCK LED MISO TCLK TCS TDIN TDO IRQ'],
    [71.8, 38.0, 'ZIL+'], [71.8, 43.0, 'ZIL-'],
    [64.5, 46.2, 'SW GND'],
    [75.8, 21.0, 'RF KEEPOUT'],
    [30.0, 52.8, 'ESP32-LD2450 UPS v3.0'],
  ];
  for (const [sx, sy, txt] of silkLabels) {
    shapes.push(`TEXT~L~${mmX(sx)}~${mmY(sy)}~0.55~0~0~3~~3.0~${txt}~~${nextId()}~NotoSerifCJKsc-Medium~0~`);
  }

  // 5. Common GND Copper Pours (TopLayer = 1, BottomLayer = 2) with RF Keepout cutout around U6 antenna [75.2..82, 11..31]
  const pourPts = [
    [0.8, 0.8], [81.2, 0.8], [81.2, 11.0], [75.2, 11.0],
    [75.2, 31.0], [81.2, 31.0], [81.2, 53.2], [0.8, 53.2],
  ];
  const pourPath = 'M ' + pourPts.map(([px, py]) => `${mmX(px)} ${mmY(py)}`).join(' L ') + ' Z';
  // COPPERAREA~strokeWidth~layer~net~path~clearance~fillStyle~gId~padConn~none~[[]]~0~subId~1~thermal~spokeW~keepIsland~rebuild~0
  shapes.push(`COPPERAREA~1~1~GND~${pourPath}~1.18~solid~${nextId()}~spoke~none~[[]]~0~${nextId()}~1~1~2~1~yes~0`);
  shapes.push(`COPPERAREA~1~2~GND~${pourPath}~1.18~solid~${nextId()}~spoke~none~[[]]~0~${nextId()}~1~1~2~1~yes~0`);

  // 6. GND Stitching Vias across open board zones (0.6mm pad = 2.362, 0.3mm hole = 0.591 radius)
  const viaSpots = [
    [9, 25], [29, 9], [34, 36], [49, 28], [49, 36], [56, 34], [62, 43], [70, 8], [72, 34], [18, 48], [52, 46], [30, 36],
  ];
  for (const [vx, vy] of viaSpots) {
    shapes.push(`VIA~${mmX(vx)}~${mmY(vy)}~2.3622~GND~0.5906~${nextId()}~0`);
  }

  // =========================================================================
  // AUTOMATED COLLISION & BOUNDARY VERIFICATION
  // =========================================================================
  const collisions = [];
  for (let i = 0; i < placedBoxes.length; i++) {
    const a = placedBoxes[i];
    // Allow antenna overhang on U6 up to 83mm; all other parts strictly within [-0.5, 82.5] x [-0.5, 54.5]
    const maxAllowedX = a.des === 'U6' ? 84.0 : 82.5;
    if (a.minX < -0.5 || a.maxX > maxAllowedX || a.minY < -0.5 || a.maxY > 54.5) {
      throw new Error(`BOUNDARY ERROR: ${a.des} out of board bounds [${a.minX.toFixed(1)}..${a.maxX.toFixed(1)}, ${a.minY.toFixed(1)}..${a.maxY.toFixed(1)}]`);
    }
    for (let j = i + 1; j < placedBoxes.length; j++) {
      const b = placedBoxes[j];
      const ox = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
      const oy = Math.min(a.maxY, b.maxY) - Math.max(a.minY, b.minY);
      if (ox > 0.05 && oy > 0.05) {
        collisions.push(`${a.des} <-> ${b.des} (overlap ${ox.toFixed(2)}x${oy.toFixed(2)}mm)`);
      }
    }
  }
  if (collisions.length > 0) {
    throw new Error(`PCB COLLISION ERROR:\n  - ${collisions.join('\n  - ')}`);
  }

  const pcbDoc = {
    head: {
      docType: '3',
      editorVersion: '6.5.34',
      newgId: true,
      c_para: { name: 'ESP32_LD2450_UPS_v3_PCB' },
      x: String(BX),
      y: String(BY),
      hasIdFlag: true,
      importFlag: 0,
      transformList: '',
    },
    canvas: `CA~1000~1000~#000000~yes~#FFFFFF~10~1000~1000~line~0.5~mil~1~45~visible~0.5~${BX}~${BY}~0~yes`,
    shape: shapes,
    layers: LAYERS,
    objects: [
      'All~true~false', 'Component~true~true', 'Prefix~true~true', 'Name~true~false',
      'Track~true~true', 'Pad~true~true', 'Via~true~true', 'Hole~true~true',
      'Copper_Area~true~true', 'Circle~true~true', 'Arc~true~true', 'Solid_Region~true~true',
      'Text~true~true', 'Image~true~true', 'Rect~true~true', 'Dimension~true~true',
    ],
    netColors: {
      VBUS_5V: '#FF4444', VBAT: '#FF8800', VBAT_CELL: '#FFAA00',
      VSYS: '#FF00AA', '5V_RADAR': '#FF5500', '3V3': '#FFCC00', GND: '#00CC66',
    },
    DRCRULE: {
      Default: { trackWidth: 1, clearance: 0.6, viaHoleDiameter: 2.4, viaHoleD: 1.2 },
      isRealtime: false,
      isDrcOnRoutingOrPlaceVia: false,
      checkObjectToCopperarea: true,
      showDRCRangeLine: true,
    },
    BBox: { x: BX, y: BY, width: +(BOARD_W * MM).toFixed(2), height: +(BOARD_H * MM).toFixed(2) },
  };

  const libShapes = shapes.filter((s) => s.startsWith('LIB~'));
  const libLayerOk = libShapes.filter((s) => s.split('#@$')[0].split('~')[7] === '1').length;
  if (libLayerOk !== schComps.length) {
    throw new Error(`LIB Layer check failed: ${libLayerOk}/${schComps.length} on TopLayer (layer=1)`);
  }

  fs.writeFileSync(OUT_PCB_PATH, JSON.stringify(pcbDoc, null, 2), 'utf8');

  console.log('=== PCB BUILD & VERIFICATION ===');
  console.log(`Board Size   : ${BOARD_W} x ${BOARD_H} mm (2-Layer FR4)`);
  console.log(`Components   : ${schComps.length}/60 placed`);
  console.log(`LIB Layer    : ${libLayerOk}/${schComps.length} on TopLayer (layer=1) PASS`);
  console.log(`Pads Netted  : ${matchedPads}/${totalPads} connected pads`);
  console.log(`Collisions   : 0 (PASS, including 4x M3 mounting holes)`);
  console.log(`Copper Pours : TopLayer GND + BottomLayer GND (RF Keepout x=75.2..82, y=11..31)`);
  console.log(`GND Vias     : ${viaSpots.length}`);
  console.log(`Written      : ${OUT_PCB_PATH}`);
}

main();
