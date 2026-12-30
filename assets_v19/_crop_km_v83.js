// KM 板块四联裁剪 (1920x1920 -> 4 张 png)
// 依赖 /Users/zhoululu/.workbuddy/binaries/node/workspace/node_modules/pngjs
const fs = require('fs');
const path = require('path');
const { PNG } = require('/Users/zhoululu/.workbuddy/binaries/node/workspace/node_modules/pngjs');

const SRC_FULL = process.argv[2];
const OUTDIR = process.argv[3] || '.';

// 1920x1920 估算坐标（v83-2：覆盖板块+下方标签完整范围）
const RECT = {
  chinese : { x:  30, y:  80, w: 680, h: 750 }, // 语文森林（树林绿岛） — 左上 + 下方"语文森林"标签
  math    : { x:1110, y: 150, w: 670, h: 750 }, // 数学峡谷（岩石海湾） — 右上 + 下方"数学峡谷"标签
  english : { x:  30, y: 880, w: 700, h: 870 }, // 英语海湾（棕榈岛塔） — 左下 + 下方"英语海湾"标签
  mixed   : { x: 750, y: 620, w: 510, h: 500 }, // 综合神殿（中央希腊神殿，无标签，构图居中）
};

const buf = fs.readFileSync(SRC_FULL);
const src = PNG.sync.read(buf);
const W = src.width, H = src.height;
console.error(`src ${path.basename(SRC_FULL)}: ${W}x${H}`);

function clipRect(name, r){
  const x = Math.max(0, Math.min(r.x, W-1));
  const y = Math.max(0, Math.min(r.y, H-1));
  const w = Math.max(8, Math.min(r.w, W - x));
  const h = Math.max(8, Math.min(r.h, H - y));
  const out = new PNG({ width: w, height: h });
  for (let yy=0; yy<h; yy++){
    for (let xx=0; xx<w; xx++){
      const si = ((yy+y) * W + (xx+x)) * 4;
      const di = (yy * w + xx) * 4;
      out.data[di  ] = src.data[si  ];
      out.data[di+1] = src.data[si+1];
      out.data[di+2] = src.data[si+2];
      out.data[di+3] = src.data[si+3];
    }
  }
  const tag = { chinese:'10_km_chinese.png', math:'11_km_math.png', english:'12_km_english.png', mixed:'13_km_mixed.png' }[name];
  const outPath = path.join(OUTDIR, tag);
  fs.writeFileSync(outPath, PNG.sync.write(out));
  console.error(`  ${name} -> ${tag} (${w}x${h})`);
}

Object.entries(RECT).forEach(([k,r])=>clipRect(k,r));
console.error('done');
