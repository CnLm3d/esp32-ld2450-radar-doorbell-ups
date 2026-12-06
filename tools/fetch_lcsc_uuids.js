'use strict';

const fs = require('fs');
const path = require('path');

const PROJ_DIR = path.resolve(__dirname, '..');
const BOM_PATH = path.join(PROJ_DIR, 'BOM_JLCPCB.csv');
const CACHE_PATH = path.join(__dirname, 'lcsc_cache.json');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchComponent(lcsc) {
  const url = `https://easyeda.com/api/products/${lcsc}/components?version=6.4.19.5`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Accept': 'application/json',
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = await res.json();
  if (!data.success || !data.result) {
    throw new Error('Missing result in EasyEDA API response');
  }
  const r = data.result;
  const ds = r.dataStr || {};
  const head = ds.head || {};
  const cPara = head.c_para || {};
  const pkgShapes = (r.packageDetail && r.packageDetail.dataStr && r.packageDetail.dataStr.shape) || [];

  const symbolPins = [];
  for (const s of (ds.shape || [])) {
    if (s.startsWith('P~')) {
      const parts = s.split('^^');
      const p0 = parts[0].split('~');
      const num = p0[3];
      const name = parts[3] ? (parts[3].split('~')[4] || '') : '';
      symbolPins.push({ num, name });
    }
  }

  const padSet = new Set();
  for (const s of pkgShapes) {
    if (s.startsWith('PAD~')) {
      const f = s.split('~');
      if (f[8]) padSet.add(f[8]);
    }
  }

  return {
    lcsc,
    title: r.title,
    uuid: r.uuid,
    puuid: head.puuid,
    package: cPara.package || (r.packageDetail && r.packageDetail.title) || '',
    symbolPins,
    padNums: Array.from(padSet),
  };
}

async function main() {
  const bomLines = fs.readFileSync(BOM_PATH, 'utf8').trim().split('\n').slice(1);
  const lcscIds = [];
  const seen = new Set();
  for (const l of bomLines) {
    const m = l.match(/^"([^"]*)","([^"]*)","([^"]*)","([^"]*)",(\d+)$/);
    if (m && !seen.has(m[4])) {
      seen.add(m[4]);
      lcscIds.push(m[4]);
    }
  }

  let cache = {};
  if (fs.existsSync(CACHE_PATH)) {
    cache = JSON.parse(fs.readFileSync(CACHE_PATH, 'utf8'));
  }

  const extraIds = process.argv.slice(2);
  const targets = extraIds.length > 0 ? extraIds : lcscIds;

  let okCount = 0;
  const failed = [];

  for (const id of targets) {
    if (cache[id] && cache[id].puuid && cache[id].uuid && cache[id].padNums && cache[id].padNums.length > 0) {
      okCount++;
      continue;
    }
    try {
      await sleep(1050);
      const info = await fetchComponent(id);
      cache[id] = info;
      fs.writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 2), 'utf8');
      okCount++;
      console.log(`OK   ${id} | ${info.title} | pkg=${info.package} | puuid=${info.puuid} | pads=[${info.padNums.join(',')}]`);
    } catch (err) {
      failed.push({ id, err: err.message });
      console.log(`FAIL ${id} | ${err.message}`);
    }
  }

  console.log(`\nSummary: ${okCount}/${targets.length} cached, ${failed.length} failed`);
  if (failed.length > 0) {
    process.exitCode = 1;
  }
}

main();
