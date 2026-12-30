/* Elest Screenshot Recognition (Free Visual Sprite Matcher + Optional Gemini Vision AI) & Big-Icon Batch Tagging */
(function () {
  "use strict";

  const GEMINI_MODELS = [
    "gemini-3.5-flash-lite",
    "gemini-flash-lite-latest",
    "gemini-3.8-flash",
  ];
  const ROMAN = ["", "I", "II", "III", "IV", "V"];
  const ROMAN_MAP = { "Ⅰ": 1, "Ⅱ": 2, "Ⅲ": 3, "Ⅳ": 4, "Ⅴ": 5, "I": 1, "II": 2, "III": 3, "IV": 4, "V": 5 };

  function B() {
    return window.__elestScannerBridge;
  }

  // ---------- Visual Feature Extractor (Engine A) ----------
  const GRID_N = 12;
  const EDGE_N = 10;
  const MONSTER_MASK = [];
  for (let y = 0; y < GRID_N; y++) {
    for (let x = 0; x < GRID_N; x++) {
      const dx = (x + 0.5) / GRID_N - 0.5;
      const dy = (y + 0.5) / GRID_N - 0.5;
      if (dx * dx + dy * dy <= 0.48 * 0.48) MONSTER_MASK.push(y * GRID_N + x);
    }
  }
  const MONSTER_EDGE_MASK = [];
  for (let y = 1; y < EDGE_N - 1; y++) {
    for (let x = 1; x < EDGE_N - 1; x++) {
      const dx = (x + 0.5) / EDGE_N - 0.5;
      const dy = (y + 0.5) / EDGE_N - 0.5;
      if (dx * dx + dy * dy <= 0.44 * 0.44) MONSTER_EDGE_MASK.push(y * EDGE_N + x);
    }
  }
  const WEAPON_MASK = [];
  for (let i = 0; i < GRID_N * GRID_N; i++) WEAPON_MASK.push(i);
  const WEAPON_EDGE_MASK = [];
  for (let y = 1; y < EDGE_N - 1; y++) {
    for (let x = 1; x < EDGE_N - 1; x++) WEAPON_EDGE_MASK.push(y * EDGE_N + x);
  }

  const RGB_DIM_M = MONSTER_MASK.length * 3;
  const EDGE_DIM_M = MONSTER_EDGE_MASK.length * 2;
  const RGB_DIM_W = WEAPON_MASK.length * 3;
  const EDGE_DIM_W = WEAPON_EDGE_MASK.length * 2;

  let _tmpCv12 = null, _tmpCtx12 = null;
  let _tmpCv10 = null, _tmpCtx10 = null;
  function getWorkCanvases() {
    if (!_tmpCv12) {
      _tmpCv12 = document.createElement("canvas");
      _tmpCv12.width = GRID_N;
      _tmpCv12.height = GRID_N;
      _tmpCtx12 = _tmpCv12.getContext("2d", { willReadFrequently: true });
      _tmpCv10 = document.createElement("canvas");
      _tmpCv10.width = EDGE_N;
      _tmpCv10.height = EDGE_N;
      _tmpCtx10 = _tmpCv10.getContext("2d", { willReadFrequently: true });
    }
    return { ctx12: _tmpCtx12, ctx10: _tmpCtx10 };
  }

  function normalizeZeroMeanL2(arr) {
    let mean = 0;
    for (let i = 0; i < arr.length; i++) mean += arr[i];
    mean /= arr.length || 1;
    let sumSq = 0;
    for (let i = 0; i < arr.length; i++) {
      const v = arr[i] - mean;
      arr[i] = v;
      sumSq += v * v;
    }
    const norm = Math.sqrt(sumSq) || 1;
    for (let i = 0; i < arr.length; i++) arr[i] /= norm;
    return arr;
  }

  function extractFeaturesFromRect(sourceImg, sx, sy, sw, sh, isWeapon) {
    const { ctx12, ctx10 } = getWorkCanvases();
    const trimL = 0.14, trimR = 0.14;
    const trimT = isWeapon ? 0.14 : 0.12;
    const trimB = isWeapon ? 0.16 : 0.18;
    const rx = sx + sw * trimL;
    const ry = sy + sh * trimT;
    const rw = Math.max(4, sw * (1 - trimL - trimR));
    const rh = Math.max(4, sh * (1 - trimT - trimB));

    ctx12.clearRect(0, 0, GRID_N, GRID_N);
    ctx12.imageSmoothingEnabled = true;
    ctx12.imageSmoothingQuality = "medium";
    ctx12.drawImage(sourceImg, rx, ry, rw, rh, 0, 0, GRID_N, GRID_N);
    const d12 = ctx12.getImageData(0, 0, GRID_N, GRID_N).data;

    const mask = isWeapon ? WEAPON_MASK : MONSTER_MASK;
    const rgb = new Float32Array(mask.length * 3);
    for (let k = 0; k < mask.length; k++) {
      const p = mask[k] * 4;
      rgb[k * 3] = d12[p];
      rgb[k * 3 + 1] = d12[p + 1];
      rgb[k * 3 + 2] = d12[p + 2];
    }
    normalizeZeroMeanL2(rgb);

    ctx10.clearRect(0, 0, EDGE_N, EDGE_N);
    ctx10.imageSmoothingEnabled = true;
    ctx10.drawImage(sourceImg, rx, ry, rw, rh, 0, 0, EDGE_N, EDGE_N);
    const d10 = ctx10.getImageData(0, 0, EDGE_N, EDGE_N).data;
    const lum = new Float32Array(EDGE_N * EDGE_N);
    for (let i = 0; i < EDGE_N * EDGE_N; i++) {
      lum[i] = 0.299 * d10[i * 4] + 0.587 * d10[i * 4 + 1] + 0.114 * d10[i * 4 + 2];
    }
    const emask = isWeapon ? WEAPON_EDGE_MASK : MONSTER_EDGE_MASK;
    const edge = new Float32Array(emask.length * 2);
    for (let k = 0; k < emask.length; k++) {
      const idx = emask[k];
      edge[k * 2] = lum[idx + 1] - lum[idx - 1];
      edge[k * 2 + 1] = lum[idx + EDGE_N] - lum[idx - EDGE_N];
    }
    normalizeZeroMeanL2(edge);
    return { rgb, edge };
  }

  function dotProduct(a, b, bOffset) {
    let s = 0;
    for (let i = 0; i < a.length; i++) s += a[i] * b[bOffset + i];
    return s;
  }

  let SPRITE_INDEX = null;
  let INDEX_PROMISE = null;

  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      const timer=setTimeout(()=>{img.src="";reject(new Error("圖集載入逾時"));},30000);
      img.onload = () => {clearTimeout(timer);resolve(img)};
      img.onerror = () => {clearTimeout(timer);reject(new Error("無法載入精靈圖：" + url))};
      img.src = url;
    });
  }

  async function earlierForms(CM){
    const ctrl=new AbortController(), timer=setTimeout(()=>ctrl.abort(),6500);
    try {
      const r=await fetch("/assets/evolution-icons.json",{signal:ctrl.signal});
      if(!r.ok)return [];
      const {forms}=await r.json();
      const out=[];
      for(const [id,f] of Object.entries(forms)){
        if(!/^\d+$/.test(id)||CM[id]||!CM[f.parent]||!/^[a-zA-Z0-9+/=]+$/.test(f.icon))continue;
        out.push({...f,id,url:"data:image/webp;base64,"+f.icon});
      }
      return out;
    } catch {return [];} finally {clearTimeout(timer);}
  }

  // Download one sheet per 784 official portraits. Keep the small incremental
  // feed as a fallback and avoid decoding a separate Image for every form.
  async function portraitLibrary(CM,DB) {
    const extra=new Map();
    const fallback=earlierForms(CM);
    let expected=0,available=0;
    const ctrl=new AbortController(), timer=setTimeout(()=>ctrl.abort(),15000);
    try{
      const response=await fetch('/assets/wiki-forms.json?v=full1',{signal:ctrl.signal});
      if(!response.ok)throw Error('index');
      const {forms}=await response.json();
      const groups=new Map();
      for(const [id,row] of Object.entries(forms)){
        if(!/^\d+$/.test(id)||!Array.isArray(row)||DB.mp[id]!==undefined)continue;
        const [name,stars,element,species,,parent,pos]=row;
        if(!Number.isSafeInteger(pos)||pos<0||pos>30000||typeof name!=='string')continue;
        const sheet=Math.floor(pos/784);
        if(!groups.has(sheet))groups.set(sheet,[]);
        groups.get(sheet).push({id,parent:CM[id]?id:(CM[parent]?parent:null),name,stars,element,species,pos});
        expected++;
      }
      await Promise.all([...groups].map(async([key,rows])=>{
        const url='/assets/wiki-forms-'+key+'.webp?v=full1';
        try {
          const img=await loadImage(url);
          if(img.width!==1568||img.height%56)return;
          for(const f of rows){
            if((Math.floor(f.pos%784/28)+1)*56>img.height)continue;
            extra.set(f.id,{...f,img,url});
            available++;
          }
        }catch{}
      }));
    }catch{}finally{clearTimeout(timer);}
    for(const f of await fallback){
      if(extra.has(f.id))continue;
      try{f.img=await loadImage(f.url);extra.set(f.id,f)}catch{}
    }
    return {extra,partial:expected===0||available!==expected};
  }

  async function ensureSpriteIndex(onProgress, inventoryOnly=false) {
    if (SPRITE_INDEX && (inventoryOnly || !SPRITE_INDEX.inventoryOnly)) return SPRITE_INDEX;
    if (INDEX_PROMISE) {
      const current=await INDEX_PROMISE;
      if(inventoryOnly||!current.inventoryOnly) return current;
    }
    INDEX_PROMISE = (async () => {
      const { DB, CM, ASM, W, N } = B();
      const sheets = inventoryOnly?["M0","M1","M2","M3"]:["M0","M1","M2","M3","W0","W1"];
      const loaded = {};
      let count=0, lastYield=performance.now();
      const extras=portraitLibrary(CM,DB);
      onProgress?.(5,"載入頭像圖庫…");
      await Promise.all(sheets.map(async nm=>{
        loaded[nm]=await loadImage("/assets/sprites/"+nm+".webp");
        onProgress?.(5+Math.round(45*++count/sheets.length),"載入頭像圖庫（"+count+"/"+sheets.length+"）…");
      }));
      const {extra:forms,partial}=await extras;
      // Some assist portraits are embedded directly in the guide outside DB.mp.
      for(const id of Object.keys(ASM)){
        if(DB.mp[id]!==undefined || forms.has(id))continue;
        const src=B().rawMonsterIcon(id).match(/src="(data:image\/webp;base64,[A-Za-z0-9+/=]+)"/)?.[1];
        if(!src)continue;
        try{
          const icon=await loadImage(src),img=document.createElement('canvas');
          img.width=img.height=56;
          const ctx=img.getContext('2d');
          ctx.imageSmoothingQuality='high';
          // No.5081 uses a tightly cropped 96px icon with an off-center ring.
          if(id==='k5081')ctx.drawImage(icon,-7,-5,116,116,0,0,56,56);
          else ctx.drawImage(icon,0,0,56,56);
          forms.set(id,{img,parent:id,species:id==='k5081'?2:0});
        }catch{}
      }
      const mKeys = Object.keys(DB.mp).filter(id=>CM[id]||ASM[id]).concat([...forms.keys()]);
      const mRgb = new Float32Array(inventoryOnly?0:mKeys.length * RGB_DIM_M);
      const mEdge = new Float32Array(inventoryOnly?0:mKeys.length * EDGE_DIM_M);
      const mMeta = new Array(mKeys.length);
      const faceCanvas = document.createElement("canvas");
      faceCanvas.width=faceCanvas.height=16;
      const faceCtx=faceCanvas.getContext("2d",{willReadFrequently:true});
      faceCtx.imageSmoothingQuality="high";
      const detailCanvas=document.createElement("canvas");
      detailCanvas.width=detailCanvas.height=28;
      const detailCtx=detailCanvas.getContext("2d",{willReadFrequently:true});
      detailCtx.imageSmoothingQuality="high";
      const detailPixels=new Uint8Array(mKeys.length*28*28*4);
      const faces=new Float32Array(mKeys.length*220);

      for (let i = 0; i < mKeys.length; i++) {
        const id = mKeys[i];
        const alias=forms.get(id);
        const v = alias?(alias.pos??0):DB.mp[id];
        const sheetName = "M" + ((v / 784) | 0);
        const q = v % 784;
        const cx = (q % 28) * 56;
        const cy = ((q / 28) | 0) * 56;
        const source=alias?.img||loaded[sheetName];
        const feat = inventoryOnly?null:extractFeaturesFromRect(source, cx, cy, 56, 56, false);
        detailCtx.clearRect(0,0,28,28);
        detailCtx.drawImage(source,cx+12,cy+12,32,32,0,0,28,28);
        detailPixels.set(detailCtx.getImageData(0,0,28,28).data,i*28*28*4);
        faces.set(faceVector(faceCtx,source,cx,cy,56),i*220);
        if(feat){mRgb.set(feat.rgb,i*RGB_DIM_M);mEdge.set(feat.edge,i*EDGE_DIM_M);}
        const ch = CM[alias?.parent||id];
        const sup = ASM[id];
        mMeta[i] = {
          id: String(id),
          kind: ch ? "character" : "assist",
          baseId: ch ? String(ch.b) : String(id),
          wikiPos:alias?.pos,
          wikiUrl:alias?.url,
          reference:!!alias && !ch && !sup,
          earlier:alias && alias.parent!==id ? alias.url : null,
          rarity: +(alias?.stars || ch?.r || sup?.r || 0),
          element: +(alias?.element || ch?.a || sup?.a || 0), species: +(alias?.species || ch?.sp || 0),
          formId: String(alias?.parent||id),
          name: alias?.name || N(id) || (sup ? sup.n : id),
        };
        if ((i%16===0 && performance.now()-lastYield>10) || i%400===0) {
          onProgress?.(50 + Math.round((i / mKeys.length) * 35), "建立角色與助攻視覺索引（" + i + "/" + mKeys.length + "）…");
          await new Promise((r) => setTimeout(r, 0));
          lastYield=performance.now();
        }
      }

      const wKeys = inventoryOnly?[]:Object.keys(DB.wp).filter((id) => W[id]);
      const wRgb = new Float32Array(wKeys.length * RGB_DIM_W);
      const wEdge = new Float32Array(wKeys.length * EDGE_DIM_W);
      const wMeta = new Array(wKeys.length);

      for (let i = 0; i < wKeys.length; i++) {
        if(i%32===0 && performance.now()-lastYield>10){await new Promise(r=>setTimeout(r,0));lastYield=performance.now();}
        const id = wKeys[i];
        const v = DB.wp[id];
        const sheetName = "W" + ((v / 784) | 0);
        const q = v % 784;
        const cx = (q % 28) * 56;
        const cy = ((q / 28) | 0) * 56;
        const feat = extractFeaturesFromRect(loaded[sheetName], cx, cy, 56, 56, true);
        wRgb.set(feat.rgb, i * RGB_DIM_W);
        wEdge.set(feat.edge, i * EDGE_DIM_W);
        wMeta[i] = {
          id: String(id),
          kind: "weapon",
          baseId: String(id),
          formId: null,
          name: W[id].n || ("武器 #" + id),
        };
      }

      if (onProgress) onProgress(100, "視覺索引建置完成！");
      SPRITE_INDEX = { partial,inventoryOnly,detailPixels,detailCtx,faces,faceCtx,mRgb, mEdge, mMeta, wRgb, wEdge, wMeta };
      return SPRITE_INDEX;
    })();

    try {
      return await INDEX_PROMISE;
    } finally {
      INDEX_PROMISE = null;
    }
  }

  function matchTileAgainstIndex(index, sourceImg, box, scope) {
    if (box.inventory && scope !== "weapon") return matchInventory(index,sourceImg,box);
    const candidates = [];
    if (scope !== "weapon") {
      const feat = extractFeaturesFromRect(sourceImg, box.x, box.y, box.w, box.h, false);
      const { mRgb, mEdge, mMeta } = index;
      const top = [];
      for (let i = 0; i < mMeta.length; i++) {
        const sRgb = dotProduct(feat.rgb, mRgb, i * RGB_DIM_M);
        if (top.length >= 5 && sRgb < top[top.length - 1].score - 0.18) continue;
        const sEdge = dotProduct(feat.edge, mEdge, i * EDGE_DIM_M);
        const score = 0.72 * sRgb + 0.28 * sEdge;
        if (top.length < 5 || score > top[top.length - 1].score) {
          top.push({ meta: mMeta[i], score });
          top.sort((a, b) => b.score - a.score);
          if (top.length > 5) top.pop();
        }
      }
      candidates.push(...top);
    }
    if (scope !== "monster") {
      const feat = extractFeaturesFromRect(sourceImg, box.x, box.y, box.w, box.h, true);
      const { wRgb, wEdge, wMeta } = index;
      const top = [];
      for (let i = 0; i < wMeta.length; i++) {
        const sRgb = dotProduct(feat.rgb, wRgb, i * RGB_DIM_W);
        if (top.length >= 5 && sRgb < top[top.length - 1].score - 0.18) continue;
        const sEdge = dotProduct(feat.edge, wEdge, i * EDGE_DIM_W);
        const score = 0.72 * sRgb + 0.28 * sEdge;
        if (top.length < 5 || score > top[top.length - 1].score) {
          top.push({ meta: wMeta[i], score });
          top.sort((a, b) => b.score - a.score);
          if (top.length > 5) top.pop();
        }
      }
      candidates.push(...top);
    }
    candidates.sort((a, b) => b.score - a.score);
    // Fast ±4% y-nudge refinement on top 10 candidates if best score < 0.85
    if (candidates.length && candidates[0].score < 0.85) {
      const topN = candidates.slice(0, 10);
      for (const dyFrac of [-0.04, 0.04]) {
        const ny = Math.max(0, box.y + box.h * dyFrac);
        const fM = scope !== "weapon" ? extractFeaturesFromRect(sourceImg, box.x, ny, box.w, box.h, false) : null;
        const fW = scope !== "monster" ? extractFeaturesFromRect(sourceImg, box.x, ny, box.w, box.h, true) : null;
        for (const c of topN) {
          if (c.meta.kind === "weapon" && fW) {
            const idx = index.wMeta.indexOf(c.meta);
            if (idx >= 0) {
              const s = 0.72 * dotProduct(fW.rgb, index.wRgb, idx * RGB_DIM_W) + 0.28 * dotProduct(fW.edge, index.wEdge, idx * EDGE_DIM_W);
              if (s > c.score) c.score = s;
            }
          } else if (c.meta.kind !== "weapon" && fM) {
            const idx = index.mMeta.indexOf(c.meta);
            if (idx >= 0) {
              const s = 0.72 * dotProduct(fM.rgb, index.mRgb, idx * RGB_DIM_M) + 0.28 * dotProduct(fM.edge, index.mEdge, idx * EDGE_DIM_M);
              if (s > c.score) c.score = s;
            }
          }
        }
      }
      candidates.sort((a, b) => b.score - a.score);
    }
    const out = [];
    const seen = new Set();
    for (const c of candidates) {
      const k = c.meta.kind + ":" + c.meta.id;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({
        ...c.meta,
        score: c.score,
        conf: Math.max(0, Math.min(99, Math.round(c.score * 100))),
      });
      if (out.length >= 3) break;
    }
    return out;
  }

  // ---------- Adaptive Tile Detector ----------
  function computeCellStats(imgData, W, H, x, y, w, h) {
    const x0 = Math.max(0, Math.floor(x + w * 0.15));
    const y0 = Math.max(0, Math.floor(y + h * 0.15));
    const x1 = Math.min(W - 1, Math.floor(x + w * 0.85));
    const y1 = Math.min(H - 1, Math.floor(y + h * 0.85));
    let n = 0, sumR = 0, sumG = 0, sumB = 0, sumSat = 0;
    const step = Math.max(1, Math.floor((x1 - x0) / 14));
    for (let py = y0; py <= y1; py += step) {
      for (let px = x0; px <= x1; px += step) {
        const idx = (py * W + px) * 4;
        const r = imgData[idx], g = imgData[idx + 1], b = imgData[idx + 2];
        sumR += r; sumG += g; sumB += b;
        sumSat += Math.max(r, g, b) - Math.min(r, g, b);
        n++;
      }
    }
    if (!n) return { std: 0, sat: 0, meanLum: 0 };
    const mR = sumR / n, mG = sumG / n, mB = sumB / n;
    let varSum = 0;
    for (let py = y0; py <= y1; py += step) {
      for (let px = x0; px <= x1; px += step) {
        const idx = (py * W + px) * 4;
        const dr = imgData[idx] - mR, dg = imgData[idx + 1] - mG, db = imgData[idx + 2] - mB;
        varSum += (dr * dr + dg * dg + db * db) / 3;
      }
    }
    return {
      std: Math.sqrt(varSum / n),
      sat: sumSat / n,
      meanLum: 0.299 * mR + 0.587 * mG + 0.114 * mB,
    };
  }

  // Four-column monster inventory. Match the Lv glyph and NEW separately
  // so scrolling and sorting do not change which slots are selected.
  // Locate the parchment edges around the fixed party panel. All scanner
  // paths use the same clipped list, including manual recuts and Gemini.
  function listSource(img) {
    const width=img.naturalWidth, height=img.naturalHeight;
    const unit=width/709, h=Math.round(height/unit);
    if(h<400 || h>3600) return img;
    const probe=document.createElement("canvas");
    probe.width=709; probe.height=h;
    const ctx=probe.getContext("2d",{willReadFrequently:true});
    ctx.drawImage(img,0,0,709,h);
    const p=ctx.getImageData(0,0,709,h).data;
    function paper(x,y){
      const i=4*(709*y+x);
      return p[i]>155 && p[i+1]>105 && p[i]-p[i+2]>38;
    }
    let edge=0;
    for(let y=90;y<Math.min(h-100,Math.round(h*.55));y++){
      if(!paper(44,y) || !paper(663,y) || paper(44,y+4) || paper(663,y+4)) continue;
      let hits=0;
      for(let dy=5;dy<=90;dy+=5)
        if(paper(44,y-dy) && paper(663,y-dy)) hits++;
      if(hits>=15){edge=y;break;}
    }
    if(!edge) return img;
    const top=Math.round((edge+29)*unit);
    const bottom=Math.min(height,Math.round((edge+876)*unit));
    const list=document.createElement("canvas");
    list.width=width; list.height=bottom-top;
    list.getContext("2d").drawImage(img,0,top,width,list.height,0,0,width,list.height);
    list.partyList=true;
    return list;
  }

  function dimmedSlot(p,x,y){
    let bright=0, total=0;
    for(let dy=-40;dy<42;dy+=2) for(let dx=-44;dx<44;dx+=2){
      const i=4*((y+dy)*709+x+dx);
      if(Math.max(p[i],p[i+1],p[i+2])>145) bright++;
      total++;
    }
    return bright/total<0.12;
  }

  // Mean RGB and channel spread inside each badge. Abstain on cut-off
  // or ambiguous badges rather than assigning the nearest class blindly.
  const elements={1:[234,106,90,21,69,67],2:[107,153,221,64,56,33],3:[148,215,118,63,38,64],4:[214,177,94,36,54,64],5:[196,117,192,45,66,48]};
  const speciesColors={1:[153,143,101,70,72,72],2:[92,153,132,64,88,93],3:[181,112,59,69,61,51],4:[102,51,81,53,33,74],5:[164,153,107,76,79,78],6:[116,129,93,76,83,82],7:[108,138,138,67,70,74],9:[81,108,90,49,55,57]};
  function badgeClass(p,x,y,classes){
    let n=0;
    const v=[0,0,0,0,0,0];
    for(let dy=-13;dy<=13;dy++) for(let dx=-13;dx<=13;dx++){
      if(dx*dx+dy*dy>169) continue;
      const i=4*((y+dy)*709+x+dx);
      for(let c=0;c<3;c++){v[c]+=p[i+c];v[c+3]+=p[i+c]*p[i+c];}
      n++;
    }
    for(let c=0;c<3;c++){
      v[c]/=n;
      v[c+3]=Math.sqrt(Math.max(0,v[c+3]/n-v[c]*v[c]));
    }
    let best=Infinity, next=Infinity, id=0;
    for(const [key,ref] of Object.entries(classes)){
      let d=0;
      for(let i=0;i<6;i++) d+=(v[i]-ref[i])**2;
      if(d<best){next=best;best=d;id=+key;}
      else next=Math.min(next,d);
    }
    return best<900 && next>best*1.35 ? id : 0;
  }

  // The lower-left orb is independent of element and the soul count.
  // 1 denotes the shared 1–2 star badge. 0 means unreadable.
  function readRarity(p,x,y){
    let r=0,g=0,b=0,chroma=0,n=0;
    for(let j=-11;j<=11;j++) for(let i=-11;i<=11;i++){
      if(i*i+j*j>121) continue;
      const k=4*((y+j)*709+x+i);
      r+=p[k];g+=p[k+1];b+=p[k+2];n++;
      chroma+=Math.max(p[k],p[k+1],p[k+2])-Math.min(p[k],p[k+1],p[k+2]);
    }
    r/=n;g/=n;b/=n;
    if(r>165 && g>120 && b<95) return 4;
    if(r>75 && r<155 && g<145 && b<140 && r>b+12) return 1;
    if(r<160 || g<140 || b<115) return 0;
    if(chroma/n<20) return 3;
    function patch(dx,dy,c){
      let total=0;
      for(let j=-2;j<=2;j++) for(let i=-2;i<=2;i++){
        const k=4*((y+dy+j)*709+x+dx+i);
        total+=c===-1?(p[k]+p[k+1]+p[k+2])/3:p[k+c];
      }
      return total/25;
    }
    // A blue upper point distinguishes a star from a rainbow orb.
    // The ring on a seven-star badge crosses the lower-left face.
    if(patch(9,-15,2)>140 && patch(-12,-9,1)<205) return patch(-8,4,-1)<188 ? 7 : 6;
    return 5;
  }
  function rarityLabel(rank){
    return rank===1 ? "★1–2" : rank ? "★"+rank : "";
  }

  function inventoryGrid(img, width, height) {
    const scale = width / 709, h = Math.round(height / scale);
    if (h < 220 || h > 3600) return null;
    const cv = document.createElement("canvas");
    cv.width = 709; cv.height = h;
    const ctx = cv.getContext("2d");
    ctx.drawImage(img,0,0,709,h);
    const pixels = ctx.getImageData(0,0,709,h).data;
    const white = new Uint8Array(709*h), bright = new Uint8Array(709*h);
    for(let i=0,j=0;i<white.length;i++,j+=4){
      const r=pixels[j],g=pixels[j+1],b=pixels[j+2];
      white[i]=r>150 && g>150 && b>150;
      bright[i]=r>170 && g>138 && r+10>b;
    }
    const lvOn=[[-43,60],[-43,63],[-43,66],[-43,69],[-43,71],[-39,71],[-33,64],[-32,66],[-31,69],[-30,70],[-28,67]];
    const lvOff=[[-39,60],[-39,65],[-39,68],[-35,60],[-30,61],[-29,63],[-35,68],[-35,70],[-26,70],[-30,73],[-43,74]];
    const goldOn=[[-15,3],[-15,17],[1,5],[1,18],[13,4],[13,17],[20,3],[20,20],[33,3],[38,18],[47,4],[50,18],[58,3]];
    const goldOff=[[-7,4],[-9,18],[7,4],[7,17],[25,7],[26,16],[41,4],[54,4],[46,18],[61,16],[17,-2],[3,25]];
    for(const list of [lvOn,lvOff,goldOn,goldOff])
      list.forEach(([dx,dy],i)=>list[i]=dx+709*dy);
    function score(mask,base,on,off) {
      let n=0;
      for(let i=0;i<on.length;i++) n+=mask[base+on[i]];
      for(let i=0;i<off.length;i++) n+=1-mask[base+off[i]];
      return n;
    }
    const rows=[];
    for(let y=70;y<h-75;y++){
      let sum=0;
      const cells=[];
      for(let col=0;col<4;col++){
        const x=138+145*col;
        let best=0;
        for(let dx=-2;dx<=2;dx++) best=Math.max(best,score(white,y*709+x+dx,lvOn,lvOff));
        if(best>=17) cells.push(x);
        sum+=best;
      }
      if(cells.length<3 || sum<72) continue;
      const prev=rows[rows.length-1];
      if(prev && y-prev.y<120){
        if(prev.sum>=sum) continue;
        rows.pop();
      }
      rows.push({y,sum,cells});
    }
    const boxes=[], hidden=[];
    for(const {y,cells} of rows) for(const x of cells) {
      let best=0;
      for(let dy=-4;dy<=4;dy++) for(let dx=-3;dx<=3;dx++)
        best=Math.max(best,score(bright,(y-67+dy)*709+x+dx,goldOn,goldOff));
      const box={x:(x-66+(img.partyList?3:0))*scale,y:(y-66-(img.partyList?2:0))*scale,w:132*scale,h:132*scale,inventory:true,isNew:best>=22};
      const bx=x-55+(img.partyList?3:0), by=y-(img.partyList?2:0);
      box.rarity=readRarity(pixels,bx,by+58);
      box.element=badgeClass(pixels,bx,by-44,elements);
      box.species=badgeClass(pixels,bx,by-6,speciesColors);
      if(img.partyList && dimmedSlot(pixels,x,y)) hidden.push(box);
      else boxes.push(box);
    }
    if(!rows.length && !img.partyList) return null;
    return {boxes,hidden,detectedMode:"box",tune:{cols:4,marginX:9,topPct:Math.round(((rows[0]?.y??66)-66)*100/h),botPct:Math.round(((rows.at(-1)?.y??(h-66))+66)*100/h),rowPitch:1.08}};
  }

  // Ignore overlapping rarity, element, skill and level labels.
  function faceVector(ctx, img, x, y, size) {
    ctx.clearRect(0,0,16,16);
    ctx.drawImage(img,x,y,size,size,0,0,16,16);
    const p=ctx.getImageData(0,0,16,16).data;
    const v=new Float32Array(220);
    let sum=0,n=0;
    for(let row=4;row<13;row++) for(let col=4;col<12;col++)
      for(let c=0;c<3;c++) sum+=(v[n++]=p[(row*16+col)*4+c]);
    for(let i=0;i<n;i++) v[216+i%3]+=v[i]/72;
    let norm=0;
    for(let i=0;i<n;i++){v[i]-=sum/n;norm+=v[i]*v[i];}
    v[219]=Math.sqrt(norm/n);
    norm=Math.sqrt(norm)||1;
    for(let i=0;i<n;i++) v[i]/=norm;
    return v;
  }

  // Compare spatial detail independently of overall color. Each channel
  // is centered so two portraits with similar palettes cannot win on hue.
  function verifyDetail(index,img,box,top,span=64,side=24){
    if(!top.length) return top;
    const {detailCtx,detailPixels}=index, offset=(28-side)/2;
    const size=box.w*span/132;
    detailCtx.drawImage(img,box.x+(box.w-size)/2,box.y+(box.h-size)/2,size,size,0,0,side,side);
    const data=detailCtx.getImageData(0,0,side,side).data;
    const sum=[0,0,0], q=new Float32Array(side*side*3);
    for(let i=0;i<side*side;i++) for(let c=0;c<3;c++) sum[c]+=data[4*i+c];
    let norm=0;
    for(let i=0;i<side*side;i++) for(let c=0;c<3;c++){
      const v=data[i*4+c]-sum[c]/(side*side);
      q[i*3+c]=v; norm+=v*v;
    }
    for(const cand of top){
      let best=0;
      const start=cand.spriteIndex*28*28*4;
      for(let dy=offset-1;dy<=offset+1;dy++) for(let dx=offset-1;dx<=offset+1;dx++){
        let dot=0, energy=0, red=0,green=0,blue=0, j=0;
        for(let y=0;y<side;y++){
          let ptr=start+4*((y+dy)*28+dx);
          for(let x=0;x<side;x++,ptr+=4){
            const r=detailPixels[ptr],g=detailPixels[ptr+1],b=detailPixels[ptr+2];
            red+=r;green+=g;blue+=b;
            energy+=r*r+g*g+b*b;
            dot+=r*q[j++]+g*q[j++]+b*q[j++];
          }
        }
        energy-=(red*red+green*green+blue*blue)/(side*side);
        best=Math.max(best,dot/Math.sqrt(Math.max(1,norm*energy)));
      }
      cand.detail=best;
      cand.score=0.35*cand.score+0.65*best;
      cand.conf=Math.min(99,Math.round(100*cand.score));
    }
    top.sort((a,b)=>b.score-a.score);
    return top;
  }

  function matchInventory(index,img,box,relaxed=false) {
    const {faceCtx,faces,mMeta}=index;
    const queries=[62,65,68].map(radius=>{
      const size=box.w*radius/66;
      return faceVector(faceCtx,img,box.x+(box.w-size)/2,box.y+(box.h-size)/2,size);
    });
    const top=[];
    for(let i=0;i<mMeta.length;i++){
      const m=mMeta[i];
      const wrongElement=box.element && m.element && m.element!==box.element;
      const wrongSpecies=box.species && m.species && m.species!==box.species;
      const wrongRarity=box.rarity && m.rarity && (box.rarity===1 ? m.rarity>2 : m.rarity!==box.rarity);
      if(wrongElement || (!relaxed && wrongSpecies) || (wrongRarity && box.rarity<=4)) continue;
      let best=-1;
      for(const q of queries) {
        const offset=i*q.length;
        let correlation=0, colorError=0;
        for(let k=0;k<216;k++) correlation+=q[k]*faces[offset+k];
        for(let k=216;k<220;k++) colorError+=(q[k]-faces[offset+k])**2;
        best=Math.max(best,correlation-Math.max(0,Math.sqrt(colorError)-14)/240);
      }
      if(best<0.48 || (top.length===3 && best<=top[2].score)) continue;
      top.push({...mMeta[i],spriteIndex:i,score:best,conf:Math.min(99,Math.round(100*best))});
      top.sort((a,b)=>b.score-a.score);
      if(top.length>3) top.pop();
    }
    // A form can change species upon evolution. Retry uncertain tiles
    // with strong image evidence, always requiring manual review.
    const original=top.map(c=>({...c}));
    verifyDetail(index,img,box,top);
    if(top.length && top[0].conf<70){
      for(const span of [58,70]){
        const test=verifyDetail(index,img,box,original.map(c=>({...c})),span);
        for(const c of test){
          const p=top.findIndex(v=>v.id===c.id);
          if(c.score>top[p].score) top[p]=c;
        }
      }
      top.sort((a,b)=>b.score-a.score);
    }
    if(!top.length || top[0].conf<64 || top[0].detail<0.60){
      // Check the unobscured center separately when badges cover the edges.
      if(!relaxed && top.length && top[0].detail>=0.54 && box.species && box.element && box.rarity && top[0].rarity===box.rarity){
        const center=verifyDetail(index,img,box,original.map(c=>({...c})),45,16);
        if(center[0].id===top[0].id && center[0].detail>=0.72 && center[0].conf-(center[1]?.conf||0)>=12){
          for(const c of center)c.review=true;
          return center;
        }
      }
      if(!relaxed && box.species) return matchInventory(index,img,box,true);
      return [];
    }
    if(relaxed && (top[0].conf<73 || top[0].detail<0.70 || top[0].conf-(top[1]?.conf||0)<9 || top[0].rarity!==box.rarity))return [];
    for(const [i,c] of top.entries()) c.review=relaxed || !!c.earlier || i!==0 || c.conf<75 || c.detail<0.73 || c.conf-(top[1]?.conf||0)<9 || !box.species || !c.species || !box.rarity || box.rarity!==c.rarity;
    return top;
  }

  function detectGridTiles(img, mode, customTune) {
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    if(!customTune && (img.partyList || mode==="auto" || mode==="box")){
      const grid=inventoryGrid(img,natW,natH);
      if(grid) return grid;
    }
    const aspect = natH / Math.max(1, natW);

    const scale = Math.min(1, 360 / natW);
    const dw = Math.max(60, Math.round(natW * scale));
    const dh = Math.max(60, Math.round(natH * scale));
    const cv = document.createElement("canvas");
    cv.width = dw; cv.height = dh;
    const ctx = cv.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, dw, dh);
    const data = ctx.getImageData(0, 0, dw, dh).data;

    if (customTune) {
      const cols = Math.max(1, Math.min(8, +customTune.cols || 4));
      const padX = Math.max(0, Math.min(0.25, (+customTune.marginX || 2) / 100)) * natW;
      const topY = Math.max(0, Math.min(0.8, (+customTune.topPct || 16) / 100)) * natH;
      const botY = Math.max(topY + 50, Math.min(1, (+customTune.botPct || 86) / 100)) * natH;
      const rowScale = Math.max(0.85, Math.min(1.5, +customTune.rowPitch || 1.06));
      const usableW = natW - padX * 2;
      const cellW = usableW / cols;
      const tileSize = cellW * 0.92;
      const gapX = (cellW - tileSize) / 2;
      const stepY = cellW * rowScale;
      const boxes = [];
      for (let y = topY; y + tileSize * 0.85 <= botY; y += stepY) {
        for (let c = 0; c < cols; c++) {
          const bx = padX + c * cellW + gapX;
          const by = y;
          const st = computeCellStats(data, dw, dh, bx * scale, by * scale, tileSize * scale, tileSize * scale);
          if (st.std >= 14 && (st.sat >= 10 || st.std >= 24)) {
            boxes.push({ x: bx, y: by, w: tileSize, h: tileSize });
          }
        }
      }
      return { boxes, detectedMode: mode, tune: customTune };
    }

    if (mode === "detail") {
      const size = Math.min(natW * 0.34, natH * 0.22);
      const bx = (natW - size) * 0.5;
      const by = natH * 0.16;
      return {
        boxes: [{ x: bx, y: by, w: size, h: size }],
        detectedMode: "detail",
        tune: { cols: 1, topPct: 16, botPct: 45, marginX: 33, rowPitch: 1.0 },
      };
    }


    // Auto-detect Party Edit (パーティ編成) screen: bright cream scroll at top + green confirm button at bottom-right.
    // Automatically exclude top party strip & bottom button rows so only the BOX grid is scanned.
    const isPortrait = aspect >= 1.35;
    let partyTopCut = 0, partyBotCut = 0;
    if (isPortrait && mode !== "gacha") {
      let creamFirst = -1, creamLast = -1, creamRows = 0;
      const cx0 = Math.floor(dw * 0.08), cx1 = Math.floor(dw * 0.92), cSpan = Math.max(1, cx1 - cx0);
      for (let y = Math.floor(dh * 0.04); y < Math.floor(dh * 0.35); y++) {
        let hits = 0;
        for (let x = cx0; x < cx1; x += 2) {
          const k = (y * dw + x) * 4;
          const r = data[k], g = data[k + 1], b = data[k + 2];
          if (r > 200 && g > 170 && b > 95 && (r - b) > 38) hits++;
        }
        if ((hits * 2) / cSpan > 0.22) {
          creamRows++;
          if (creamFirst === -1) creamFirst = y;
          creamLast = y;
        }
      }
      // Check for green confirm button (○) in bottom-right x=70%..92%, y=62%..92%
      let greenFirst = -1, greenRows = 0;
      const gx0 = Math.floor(dw * 0.70), gx1 = Math.floor(dw * 0.92), gSpan = Math.max(1, gx1 - gx0);
      for (let y = Math.floor(dh * 0.62); y < Math.floor(dh * 0.92); y++) {
        let hits = 0;
        for (let x = gx0; x < gx1; x += 2) {
          const k = (y * dw + x) * 4;
          const r = data[k], g = data[k + 1], b = data[k + 2];
          if (g > 95 && (g - r) > 25 && (g - b) > 35) hits++;
        }
        if ((hits * 2) / gSpan > 0.35) {
          greenRows++;
          if (greenFirst === -1) greenFirst = y;
        }
      }
      const isPartyScreen = (creamRows >= 4 && (creamLast - creamFirst) >= dh * 0.07) || (greenRows >= 6 && creamRows >= 2);
      if (isPartyScreen) {
        if (creamLast > 0) partyTopCut = Math.min(Math.floor(dh * 0.40), creamLast + Math.floor(dh * 0.045));
        if (greenFirst > 0) partyBotCut = Math.max(Math.floor(dh * 0.55), greenFirst - Math.floor(dh * 0.018));
      }
    }

    const rowActivity = new Float32Array(dh);
    for (let y = 0; y < dh; y++) {
      let edgeSum = 0, satSum = 0;
      for (let x = 2; x < dw - 2; x += 2) {
        const i = (y * dw + x) * 4;
        const j = (y * dw + x - 2) * 4;
        const dr = Math.abs(data[i] - data[j]) + Math.abs(data[i + 1] - data[j + 1]) + Math.abs(data[i + 2] - data[j + 2]);
        edgeSum += dr / 3;
        satSum += Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]);
      }
      rowActivity[y] = (edgeSum + satSum * 0.75) / (dw / 2);
    }

    const searchTop = Math.floor(dh * (mode === "gacha" ? 0.20 : isPortrait ? 0.12 : 0.06));
    const searchBot = Math.floor(dh * (mode === "gacha" ? 0.82 : isPortrait ? 0.90 : 0.95));
    const effSearchTop = partyTopCut > 0 ? Math.max(searchTop, partyTopCut) : searchTop;
    const effSearchBot = partyBotCut > 0 ? Math.min(searchBot, partyBotCut) : searchBot;

    let maxAct = 0;
    for (let y = effSearchTop; y < effSearchBot; y++) if (rowActivity[y] > maxAct) maxAct = rowActivity[y];
    const actThresh = Math.max(18, maxAct * 0.38);

    // Find contiguous vertical segments of active rows; ignore thin UI divider lines (< 40% of 1/5 width)
    const minSegH = Math.max(10, Math.floor((dw / 4) * 0.45));
    const segs = [];
    let segStart = -1;
    for (let y = effSearchTop; y <= effSearchBot; y++) {
      const active = y < effSearchBot && rowActivity[y] >= actThresh;
      if (active && segStart === -1) segStart = y;
      else if (!active && segStart !== -1) {
        if (y - segStart >= minSegH) segs.push([segStart, y - 1]);
        segStart = -1;
      }
    }
    const bandTop = segs.length ? segs[0][0] : effSearchTop;
    const bandBot = segs.length ? segs[segs.length - 1][1] : effSearchBot;

    // Horizontal active bounds inside real icon segments
    const colActivity = new Float32Array(dw);
    for (let x = 0; x < dw; x++) {
      let s = 0, cnt = 0;
      for (const [sy0, sy1] of (segs.length ? segs : [[bandTop, bandBot]])) {
        for (let y = sy0; y <= sy1; y += 2) {
          const i = (y * dw + x) * 4;
          s += Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]);
          cnt++;
        }
      }
      colActivity[x] = s / (cnt || 1);
    }
    let maxCol = 0;
    for (let x = 0; x < dw; x++) if (colActivity[x] > maxCol) maxCol = colActivity[x];
    const colThresh = Math.max(10, maxCol * 0.28);
    let leftX = Math.floor(dw * 0.02), rightX = Math.floor(dw * 0.98);
    for (let x = 0; x < Math.floor(dw * 0.22); x++) {
      if (colActivity[x] >= colThresh) { leftX = x; break; }
    }
    for (let x = dw - 1; x > Math.floor(dw * 0.78); x--) {
      if (colActivity[x] >= colThresh) { rightX = x; break; }
    }
    const rawMarginX = Math.max(0, Math.min(leftX, dw - 1 - rightX));
    const isBox4 = (isPortrait && mode !== "gacha" && rawMarginX < Math.floor(dw * 0.06));
    const marginX = isBox4 ? Math.floor(dw * 0.088) : rawMarginX;
    const rightPadX = isBox4 ? Math.floor(dw * 0.098) : marginX;

    const cols = 4;
    // Detect exact tile width and pitch from horizontal gaps between columns
    const spanX = Math.max(40, (dw - marginX - rightPadX));
    // First tile starts at marginX, last tile ends at dw - marginX.
    // With 5 tiles and 4 gaps of ~0.10*cell: spanX = 4*cellDw + tileDw = (4 + 0.90)*cellDw
    const cellDw = spanX / (cols - 0.06);
    const tileDw = cellDw * 0.94;
    const natLeftX = (marginX / dw) * natW;
    const natCellW = (cellDw / dw) * natW;
    const natTile = (tileDw / dw) * natW;

    // If segments cleanly separated individual rows (gap between rows had low activity), use exact segment tops!
    let rowYs = [];
    const distinctRows = segs.length >= 2 && segs.every(([a, b]) => (b - a) >= tileDw * 0.50 && (b - a) <= tileDw * 1.35);
    let bestPitch = mode === "gacha" ? 1.18 : 1.11;
    let natTopY = (bandTop / dh) * natH;
    let natBotY = Math.min(natH, ((bandBot + 2) / dh) * natH);

    if (distinctRows) {
      rowYs = segs.map(([a]) => (a / dh) * natH);
      if (segs.length >= 2) {
        const avgDy = (segs[segs.length - 1][0] - segs[0][0]) / (segs.length - 1);
        bestPitch = Math.max(0.95, Math.min(1.45, avgDy / cellDw));
      }
      natTopY = rowYs[0];
    } else {
      // Fallback: pitch search when rows touch vertically
      let bestStartY = bandTop;
      let bestScore = -1e9;
      const pitchList = mode === "gacha" ? [1.06, 1.12, 1.18, 1.24, 1.30] : [1.02, 1.06, 1.08, 1.12, 1.16, 1.20];
      const maxOffset = Math.min(Math.floor(cellDw * 0.35), Math.max(2, Math.floor((bandBot - bandTop) * 0.15)));
      for (const pitch of pitchList) {
        const stepDy = cellDw * pitch;
        for (let off = 0; off <= maxOffset; off += Math.max(1, Math.floor(cellDw / 20))) {
          const sy0 = bandTop + off;
          let interiorScore = 0, gapPenalty = 0, rowCount = 0;
          for (let y = sy0; y + tileDw * 0.85 <= bandBot + tileDw * 0.15; y += stepDy) {
            let rowSum = 0;
            for (let c = 0; c < cols; c++) {
              const st = computeCellStats(data, dw, dh, marginX + c * cellDw, y, tileDw, tileDw);
              if (st.std >= 16) rowSum += st.std + st.sat * 0.5;
            }
            interiorScore += rowSum / cols;
            const gy = Math.min(dh - 1, Math.floor(y + tileDw + (stepDy - tileDw) * 0.5));
            gapPenalty += rowActivity[gy] * 0.7;
            rowCount++;
          }
          if (rowCount === 0) continue;
          const sc = interiorScore / rowCount - gapPenalty / rowCount;
          if (sc > bestScore) { bestScore = sc; bestPitch = pitch; bestStartY = sy0; }
        }
      }
      natTopY = (bestStartY / dh) * natH;
      const natStepY = natCellW * bestPitch;
      const maxRows = mode === "gacha" ? 3 : 12;
      for (let y = natTopY; y + natTile * 0.8 <= natBotY && rowYs.length < maxRows; y += natStepY) {
        rowYs.push(y);
      }
    }

    const boxes = [];
    for (const by of rowYs) {
      for (let c = 0; c < cols; c++) {
        const bx = natLeftX + c * natCellW;
        const st = computeCellStats(data, dw, dh, bx * scale, by * scale, natTile * scale, natTile * scale);
        if (st.std >= 15 && (st.sat >= 10 || st.std >= 26)) {
          boxes.push({ x: bx, y: by, w: natTile, h: natTile });
        }
      }
    }
    const natPadX = natLeftX;

    return {
      boxes,
      detectedMode: mode === "auto" ? (boxes.length <= 10 && boxes.length >= 2 ? "gacha" : "box") : mode,
      tune: {
        cols,
        topPct: Math.round((natTopY / natH) * 100),
        botPct: Math.round((natBotY / natH) * 100),
        marginX: Math.round((natPadX / natW) * 100),
        rowPitch: Number(bestPitch.toFixed(2)),
      },
    };
  }

  function makeCropDataUrl(img, box) {
    const cv = document.createElement("canvas");
    cv.width = 64; cv.height = 64;
    const ctx = cv.getContext("2d");
    ctx.drawImage(img, box.x, box.y, box.w, box.h, 0, 0, 64, 64);
    return cv.toDataURL("image/jpeg", 0.82);
  }

  function drawAnnotatedPreview(canvas, img, boxes) {
    const maxW = 420;
    const scale = Math.min(1, maxW / (img.naturalWidth || img.width));
    canvas.width = Math.round((img.naturalWidth || img.width) * scale);
    canvas.height = Math.round((img.naturalHeight || img.height) * scale);
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    ctx.lineWidth = 2;
    const palette = getComputedStyle(document.documentElement);
    ctx.font = "bold " + palette.getPropertyValue("--size-12") + " " + palette.getPropertyValue("--font");
    boxes.forEach((b, idx) => {
      const x = b.x * scale, y = b.y * scale, w = b.w * scale, h = b.h * scale;
      ctx.strokeStyle = palette.getPropertyValue(b.isNew ? "--text" : "--text-muted");
      ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = palette.getPropertyValue('--bg');
      ctx.fillRect(x, y, 20, 15);
      ctx.fillStyle = palette.getPropertyValue('--text');
      ctx.fillText(String(idx + 1), x + 3, y + 12);
    });
  }

  // ---------- Engine B: Optional Free Gemini Vision AI ----------
  function getGeminiKey() {
    try { return (localStorage.getItem("elest_gemini_key") || "").trim(); } catch (e) { return ""; }
  }

  function getModelChain(selected) {
    if (!selected || selected === "auto") return [...GEMINI_MODELS];
    return [selected, ...GEMINI_MODELS.filter((m) => m !== selected)];
  }

  function resizeImageToBase64(img, maxDim, hidden=[]) {
    const nw = img.naturalWidth || img.width;
    const nh = img.naturalHeight || img.height;
    const sc = Math.min(1, maxDim / Math.max(nw, nh));
    const cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.round(nw * sc));
    cv.height = Math.max(1, Math.round(nh * sc));
    const ctx = cv.getContext("2d");
    ctx.drawImage(img, 0, 0, cv.width, cv.height);
    for(const box of hidden) ctx.fillRect(box.x*sc,box.y*sc,box.w*sc,box.h*sc);
    return cv.toDataURL("image/jpeg", 0.85).split(",")[1];
  }

  async function callGeminiWithFallback(apiKey, selectedModel, bodyObj) {
    const chain = getModelChain(selectedModel);
    let lastErr = null;
    for (const model of chain) {
      const url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent";
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 35000);
      let res, json;
      try {
        res = await fetch(url, {
          method: "POST", signal: ctrl.signal,
          headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
          body: JSON.stringify(bodyObj),
        });
        if (res.ok) json = await res.json();
      } catch (e) {
        throw new Error(ctrl.signal.aborted ? "連線逾時，請稍後重試。" : res ? "回應格式異常，請重試。" : "無法連線至 Gemini，請檢查網路。");
      } finally { clearTimeout(timer); }
      if (res.ok) return { model, json };
      const reasons = {400:"請檢查 API Key 或圖片格式",401:"請重新設定 API Key",403:"請檢查 API Key 權限",404:"模型無法使用",429:"已達用量或頻率限制，請稍後再試",500:"服務異常",503:"服務忙碌"};
      const error = new Error("Gemini HTTP " + res.status + " " + (reasons[res.status] || "請稍後重試"));
      if (![404,429,500,503].includes(res.status)) throw error;
      if (!lastErr || res.status !== 404) lastErr = error;
    }
    throw lastErr || new Error("所有備援模型皆無法回應");
  }

  function readAnswer(json) {
    const candidate = json?.candidates?.[0];
    if (json?.promptFeedback?.blockReason || candidate?.finishReason === "SAFETY")
      throw new Error("Gemini 未接受這張圖片，請裁切至遊戲畫面再試。");
    if (candidate?.finishReason === "MAX_TOKENS") throw new Error("回覆遭截斷，請將截圖分成較小區塊。");
    const text = candidate?.content?.parts?.filter(p => !p.thought && typeof p.text === "string").map(p => p.text).join("").trim();
    if (!text) throw new Error("Gemini 沒有回傳辨識內容，請重試。");
    return text;
  }

  function readItems(json) {
    const text = readAnswer(json).replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    let data;
    try { data = JSON.parse(text); }
    catch { throw new Error("無法解析 Gemini 回覆，請重新辨識。"); }
    const rows = Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : [data];
    return rows.filter(x => x && typeof x === "object").map(x => {
      const name = x.jp_name || x.jpName || x.name || "";
      return {...x, jp_name: typeof name === "string" ? name.trim() : "",
        monster_no: String(x.monster_no ?? x.monsterNo ?? "").normalize("NFKC").replace(/^\s*(?:no\.?|#)?\s*0*(\d+)\s*$/i,"$1")};
    }).filter(x => x.jp_name || /^\d+$/.test(x.monster_no));
  }
  window.__elestGemini = { request: callGeminiWithFallback, readItems };

  async function testGeminiKey(apiKey, selectedModel) {
    const { model, json } = await callGeminiWithFallback(apiKey, selectedModel, {
      contents: [{ parts: [{ text: "Reply with OK only." }] }],
      generationConfig: { temperature: 0 },
    });
    const txt = readAnswer(json);
    return { model, reply: txt.trim() };
  }

  function matchAiItemToDb(item) {
    const { DB, CM, ASM, ALL_SUP, W, N, nz, formLabel } = B();
    const kindHint = item.kind || "";
    const rawName = String(item.jp_name || "").trim();
    const noStr = /^\d+$/.test(item.monster_no) ? String(item.monster_no) : "";
    let stageNum = item.weapon_stage ? Math.max(1, Math.min(5, +item.weapon_stage)) : null;

    let cleanName = rawName;
    const romM = cleanName.match(/([ⅠⅡⅢⅣⅤ]|(?:\s|^)(?:III|II|IV|V|I))$/i);
    if (romM) {
      const tok = romM[1].trim().toUpperCase();
      if (!stageNum && ROMAN_MAP[tok]) stageNum = ROMAN_MAP[tok];
      cleanName = cleanName.slice(0, romM.index).trim();
    }
    const qNorm = nz(cleanName);
    const qFullNorm = nz(rawName);

    let formHint = item.form_stage || null;
    if (!formHint) {
      if (/^真究極/.test(rawName)) formHint = "真究極";
      else if (/^究極/.test(rawName)) formHint = "究極";
    }

    function pickFormId(c, exactFid) {
      if (exactFid && c.i.map(String).includes(String(exactFid))) return String(exactFid);
      if (formHint) {
        const hit = c.i.find((fid) => formLabel(c, fid) === formHint);
        if (hit) return String(hit);
      }
      return String(c.i[0]);
    }

    if (noStr) {
      if (kindHint === "weapon" && W[noStr] && (!rawName || nz(W[noStr].n) === qNorm)) {
        return [{ kind: "weapon", id: noStr, baseId: noStr, formId: null, name: W[noStr].n, weaponStage: stageNum || 1, conf: 98, isAi: true }];
      }
      if ((!kindHint || kindHint === "character") && CM[noStr] && (!rawName || nz(N(noStr)) === qFullNorm)) {
        const c = CM[noStr];
        return [{ kind: "character", id: noStr, baseId: String(c.b), formId: pickFormId(c, noStr), name: N(noStr), conf: 98, isAi: true }];
      }
      if ((!kindHint || kindHint === "assist") && ASM[noStr] && (!rawName || nz(ASM[noStr].n) === qFullNorm)) {
        return [{ kind: "assist", id: noStr, baseId: noStr, formId: null, name: ASM[noStr].n, conf: 98, isAi: true }];
      }
    }

    if (!qNorm) return [];
    const scored = [];
    if (kindHint !== "weapon") {
      for (const c of DB.CH) {
        let bestSc = 0, bestFid = String(c.b);
        for (const f of c.f) {
          const fn = nz(f[1]);
          if (!fn) continue;
          if (fn === qFullNorm || fn === qNorm) {
            bestSc = 100; bestFid = String(f[0]); break;
          }
          const stripped = fn.replace(/^(真究極|究極)/, "");
          if (stripped && (stripped === qNorm || stripped === qFullNorm.replace(/^(真究極|究極)/, ""))) {
            if (96 > bestSc) { bestSc = 96; bestFid = pickFormId(c, null); }
          } else if (qNorm.length >= 2 && (fn.includes(qNorm) || qNorm.includes(fn))) {
            const sc = Math.round(70 + 20 * (Math.min(fn.length, qNorm.length) / Math.max(fn.length, qNorm.length)));
            if (sc > bestSc) { bestSc = sc; bestFid = String(f[0]); }
          }
        }
        if (bestSc >= 70) {
          const fid = formHint && bestSc >= 96 && c.i.some(id => formLabel(c,id) === formHint) ? pickFormId(c, null) : bestSc >= 96 ? pickFormId(c, bestSc === 100 ? bestFid : null) : bestFid;
          scored.push({ kind: "character", id: fid, baseId: String(c.b), formId: fid, name: N(fid), conf: bestSc, isAi: true });
        }
      }
      for (const s of ALL_SUP) {
        const sn = nz(s.n);
        if (!sn) continue;
        let sc = 0;
        if (sn === qFullNorm || sn === qNorm) sc = 99;
        else if (qNorm.length >= 2 && (sn.includes(qNorm) || qNorm.includes(sn))) {
          sc = Math.round(68 + 20 * (Math.min(sn.length, qNorm.length) / Math.max(sn.length, qNorm.length)));
        }
        if (sc >= 68) {
          scored.push({ kind: "assist", id: String(s.i), baseId: String(s.i), formId: null, name: s.n, conf: sc, isAi: true });
        }
      }
    }
    if (kindHint !== "character" && kindHint !== "assist") {
      for (const w of DB.WE) {
        const wn = nz(w.n);
        if (!wn) continue;
        let sc = 0;
        if (wn === qNorm || wn === qFullNorm) sc = 100;
        else if (qNorm.length >= 2 && (wn.includes(qNorm) || qNorm.includes(wn))) {
          sc = Math.round(70 + 20 * (Math.min(wn.length, qNorm.length) / Math.max(wn.length, qNorm.length)));
        }
        if (sc >= 70) {
          scored.push({ kind: "weapon", id: String(w.i), baseId: String(w.i), formId: null, name: w.n, weaponStage: stageNum || 1, conf: sc, isAi: true });
        }
      }
    }

    scored.sort((a, b) => b.conf - a.conf);
    const out = [];
    const seen = new Set();
    for (const s of scored) {
      const k = s.kind + ":" + s.baseId;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(s);
      if (out.length >= 3) break;
    }
    return out;
  }

  // ---------- Modal State ----------
  const ST = {
    tab: "scan",
    mode: "auto",
    scope: "all",
    images: [],
    results: [],
    unmatched: [],
    batch: { kind: "c", attr: 0, own: 0, q: "", limit: 120, sessionChanges: 0 },
  };
  let _uidSeq = 1;

  function ensureModalDom() {
    if (document.getElementById("sc-ov")) return;
    const ov = document.createElement("div");
    ov.id = "sc-ov";
    ov.innerHTML = [
      '<div id="sc-md" role="dialog" aria-modal="true" aria-label="截圖辨識與批量標記">',
      '  <div class="sc-hd">',
      '    <h2>截圖辨識／批量標記</h2>',
      '    <div class="sc-tabs">',
      '      <button type="button" class="sc-tab on" data-sctab="scan">截圖辨識（支援多張批次）</button>',
      '      <button type="button" class="sc-tab" data-sctab="batch">大頭像連點批量勾選</button>',
      '    </div>',
      '    <button type="button" class="sc-x" id="sc-close">關閉</button>',
      '  </div>',
      '  <div class="sc-body">',
      '    <div class="sc-pane on" id="sc-pane-scan">',
      '      <div class="sc-drop" id="sc-drop">',
      '        <div class="sc-drop-t">拖放多張遊戲截圖到這裡、點擊選圖，或直接按 Ctrl+V 貼上截圖</div>',
      '        <div class="sc-drop-s">支援 iPhone / Android 怪物一覽（BOX）、圖鑑格線、十連抽結果、單隻角色／武器詳細頁（可一次多張批次處理）</div>',
      '        <div class="sc-drop-btns"><button type="button" class="sc-btn pri" id="sc-pick-btn">選擇截圖（可多選）</button></div>',
      '        <input id="sc-file" type="file" accept="image/*" multiple style="display:none">',
      '      </div>',
      '      <div class="sc-card">',
      '        <div class="sc-row" style="margin-bottom:8px">',
      '          <span class="sc-lbl">截圖類型</span>',
      '          <div class="sc-pills" id="sc-mode-pills">',
      '            <button type="button" class="sc-pill on" data-scmode="auto">自動偵測</button>',
      '            <button type="button" class="sc-pill" data-scmode="box">BOX／圖鑑格線</button>',
      '            <button type="button" class="sc-pill" data-scmode="gacha">十連抽／召喚結果</button>',
      '            <button type="button" class="sc-pill" data-scmode="detail">單隻角色／武器詳細頁</button>',
      '          </div>',
      '        </div>',
      '        <div class="sc-row">',
      '          <span class="sc-lbl">比對範圍</span>',
      '          <div class="sc-pills" id="sc-scope-pills">',
      '            <button type="button" class="sc-pill on" data-scscope="all">自動（角色＋助攻＋武器）</button>',
      '            <button type="button" class="sc-pill" data-scscope="monster">僅角色・助攻</button>',
      '            <button type="button" class="sc-pill" data-scscope="weapon">僅武器</button>',
      '          </div>',
      '        </div>',
      '        <div class="sc-act-bar">',
      '          <button type="button" class="sc-btn pri" id="sc-run-free" disabled>免費圖示比對（免 Key）</button>',
      '          <button type="button" class="sc-btn pri" id="sc-run-new" disabled>只辨識 NEW（免 Key）</button>',
      '          <button type="button" class="sc-btn ai" id="sc-run-ai" disabled>Gemini AI 辨識（詳細頁／型態／突破）</button>',
      '          <button type="button" class="sc-btn" id="sc-clear-imgs" style="margin-left:auto" disabled>清除全部截圖</button>',
      '        </div>',
      '      </div>',
      '      <details class="sc-gem" id="sc-gem-box">',
      '        <summary><span>Gemini AI 詳細頁／進階辨識設定（選填・免費額度）</span><span id="sc-gem-badge" class="sc-badge have">未設定 Key</span></summary>',
      '        <div class="sc-gem-bd">',
      '          <div class="sc-gem-in">',
      '            <input type="password" id="sc-gem-key" placeholder="貼上你的免費 Google AI Studio API Key（AIza...）" autocomplete="off">',
      '            <button type="button" class="sc-btn" id="sc-gem-eye" title="顯示/隱藏">顯示/隱藏</button>',
      '            <button type="button" class="sc-btn pri" id="sc-gem-save">儲存 Key</button>',
      '            <button type="button" class="sc-btn" id="sc-gem-test">測試連線</button>',
      '            <button type="button" class="sc-btn" id="sc-gem-clear">清除 Key</button>',
      '          </div>',
      '          <div class="sc-gem-in">',
      '            <span class="sc-lbl">模型選擇</span>',
      '            <select id="sc-gem-model">',
      '              <option value="auto">自動備援（gemini-3.5-flash-lite → flash-lite-latest → 3.8-flash）</option>',
      '              <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite（主力・推薦）</option>',
      '              <option value="gemini-flash-lite-latest">gemini-flash-lite-latest（備援 1）</option>',
      '              <option value="gemini-3.8-flash">gemini-3.8-flash（備援 2）</option>',
      '            </select>',
      '            <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener" style="font-weight:700;font-size:var(--size-12)">前往 Google AI Studio 免費取得 Key ↗</a>',
      '          </div>',
      '          <div id="sc-gem-msg" class="sc-note"></div>',
      '          <div class="sc-note">隱私說明：API Key 僅儲存在你的瀏覽器本機 <code>localStorage</code>；若已登入 Google 帳號，會同步到你專屬私密的 Firestore 路徑 <code>/users/{uid}/private/config</code>（僅本人帳號可讀寫），手機與電腦只需貼一次。</div>',
      '        </div>',
      '      </details>',
      '      <div class="sc-prog" id="sc-prog">',
      '        <div class="sc-prog-t"><span id="sc-prog-txt">準備中…</span><span id="sc-prog-pct">0%</span></div>',
      '        <div class="sc-prog-bar"><div class="sc-prog-fill" id="sc-prog-fill"></div></div>',
      '      </div>',
      '      <div id="sc-imgs" class="sc-imgs"></div>',
      '      <div id="sc-status" class="sc-card" role="status" style="white-space:pre-line;overflow-wrap:anywhere" hidden></div>',
      '      <div id="sc-rev-wrap"></div>',
      '    </div>',
      '    <div class="sc-pane" id="sc-pane-batch">',
      '      <div class="sc-b-flt">',
      '        <div class="sc-row"><span class="sc-lbl">種類</span><div class="sc-pills" id="sc-bk-pills"><button type="button" class="sc-pill on" data-bk="c">角色</button><button type="button" class="sc-pill" data-bk="s">助攻</button><button type="button" class="sc-pill" data-bk="w">武器</button></div></div>',
      '        <div class="sc-row"><span class="sc-lbl">屬性</span><div class="sc-pills" id="sc-ba-pills"><button type="button" class="sc-pill on" data-ba="0">全部</button><button type="button" class="sc-pill" data-ba="1">火</button><button type="button" class="sc-pill" data-ba="2">水</button><button type="button" class="sc-pill" data-ba="3">木</button><button type="button" class="sc-pill" data-ba="4">光</button><button type="button" class="sc-pill" data-ba="5">闇</button><button type="button" class="sc-pill" data-ba="9">無</button></div></div>',
      '        <div class="sc-row"><span class="sc-lbl">狀態</span><div class="sc-pills" id="sc-bo-pills"><button type="button" class="sc-pill on" data-bo="0">全部</button><button type="button" class="sc-pill" data-bo="2">僅看未持有</button><button type="button" class="sc-pill" data-bo="1">僅看已持有</button></div></div>',
      '        <input type="search" id="sc-b-q" class="sc-b-search" placeholder="快速搜尋日文名稱、中文或編號…" autocomplete="off">',
      '      </div>',
      '      <div class="sc-b-bar"><span id="sc-b-stat">載入中…</span><span class="sc-b-cnt" id="sc-b-sess">本次已調整 0 項</span></div>',
      '      <div class="sc-b-grid" id="sc-b-grid"></div>',
      '      <div class="sc-more-wrap" id="sc-b-more"></div>',
      '    </div>',
      '  </div>',
      '  <div class="sc-ft" id="sc-ft">',
      '    <div class="sc-ft-st" id="sc-ft-st">上傳截圖後點「免費圖示比對」或「Gemini AI 辨識」</div>',
      '    <div class="sc-row" id="sc-ft-acts">',
      '      <button type="button" class="sc-btn" id="sc-sel-all" style="display:none">全部勾選</button>',
      '      <button type="button" class="sc-btn" id="sc-sel-new" style="display:none">勾選新項目（略過待確認）</button>',
      '      <button type="button" class="sc-btn" id="sc-sel-none" style="display:none">取消全選</button>',
      '      <button type="button" class="sc-btn ok" id="sc-apply-btn" style="display:none">一鍵標記並同步雲端（+0 項）</button>',
      '    </div>',
      '  </div>',
      '</div>',
    ].join("\n");
    document.body.appendChild(ov);
    bindModalEvents();
    syncGeminiKeyUi();
  }

  function syncGeminiKeyUi() {
    const key = getGeminiKey();
    const inp = document.getElementById("sc-gem-key");
    const badge = document.getElementById("sc-gem-badge");
    if (inp && document.activeElement !== inp) inp.value = key;
    if (badge) {
      badge.className = key ? "sc-badge hi" : "sc-badge have";
      badge.textContent = key ? "已設定 Key" : "未設定 Key";
    }
  }
  window.addEventListener("elest-gemini-key-updated", syncGeminiKeyUi);

  function setProgress(pct, text) {
    const box = document.getElementById("sc-prog");
    const t = document.getElementById("sc-prog-txt");
    const p = document.getElementById("sc-prog-pct");
    const f = document.getElementById("sc-prog-fill");
    if (!box) return;
    if (pct === null) { box.classList.remove("on"); return; }
    box.classList.add("on");
    t.textContent = text || "";
    p.textContent = Math.round(pct) + "%";
    f.style.width = Math.max(0, Math.min(100, pct)) + "%";
  }

  let scanning = false;
  function report(text) {
    const status = document.getElementById("sc-status");
    status.textContent = text;
    status.hidden = !text;
    if (text) requestAnimationFrame(() => {
      if (status.getClientRects().length) status.scrollIntoView({block:"nearest"});
    });
  }
  function updateScanButtons() {
    document.querySelectorAll("#sc-ov .sc-img-rm,#sc-file").forEach(el => el.disabled = scanning);
    const has = !scanning && ST.images.length > 0;
    const bFree = document.getElementById("sc-run-free");
    const bAi = document.getElementById("sc-run-ai");
    const bClr = document.getElementById("sc-clear-imgs");
    if (bFree) bFree.disabled = !has;
    document.getElementById("sc-run-new").disabled = !has || ST.scope==="weapon";
    if (bAi) bAi.disabled = !has;
    if (bClr) bClr.disabled = !has;
    document.getElementById("sc-rev-wrap").inert = scanning;
    document.getElementById("sc-ft-acts").inert = scanning;
  }

  async function addFiles(fileList) {
    if (scanning) return;
    report("");
    const files = [...fileList].filter((f) => f && f.type && f.type.startsWith("image/"));
    if (!files.length) return;
    for (const f of files) {
      const url = URL.createObjectURL(f);
      try {
        const img = listSource(await loadImage(url));
        const det = detectGridTiles(img, ST.mode, null);
        ST.images.push({
          id: "img_" + (_uidSeq++),
          name: f.name || "貼上的截圖.png",
          img, url,
          hidden: det.hidden || [],
          boxes: det.boxes,
          tune: det.tune,
          detectedMode: det.detectedMode,
        });
      } catch (err) {
        URL.revokeObjectURL(url);
      }
    }
    updateScanButtons();
    renderImagePreviews();
    updateFooterApply();
  }

  function renderImagePreviews() {
    const wrap = document.getElementById("sc-imgs");
    if (!wrap) return;
    const { esc } = B();
    if (!ST.images.length) { wrap.innerHTML = ""; return; }
    wrap.innerHTML = ST.images.map((im, idx) => {
      const counts={};
      for(const box of im.boxes) if(box.rarity) counts[box.rarity]=(counts[box.rarity]||0)+1;
      const stars=Object.keys(counts).map(k=>rarityLabel(+k)+" × "+counts[k]).join("　");
      const colOpts = [4, 5, 6].map((c) => '<option value="' + c + '" ' + (im.tune.cols == c ? "selected" : "") + '>' + c + ' 欄</option>').join("");
      return '<div class="sc-img-card" data-imgid="' + im.id + '">' +
        '<div class="sc-img-hd"><span class="sc-img-nm" title="' + esc(im.name) + '">#' + (idx + 1) + ' ' + esc(im.name) + '</span>' +
        '<span class="sc-badge hi">' + (im.img.partyList ? '編隊下方列表 · ' : '') + '偵測 ' + im.boxes.length + ' 格' + (im.boxes.some(b=>b.isNew) ? ' · NEW ' + im.boxes.filter(b=>b.isNew).length : '') + '</span>' +
        '<button type="button" class="sc-img-rm" data-rmimg="' + im.id + '">移除</button></div>' +
        (stars ? '<div class="sc-note" style="line-height:1.8">截圖星級　'+stars+'</div>' : '') +
        (im.img.partyList ? '<div class="sc-note">已排除上方隊伍' + (im.hidden.length ? '，略過 ' + im.hidden.length + ' 個遮擋格' : '') + '</div>' : '') +
        '<canvas class="sc-img-cv" id="cv_' + im.id + '"></canvas>' +
        '<details class="sc-tune"><summary>微調切格（' + im.tune.cols + '欄・上' + im.tune.topPct + '%～下' + im.tune.botPct + '%）</summary>' +
        '<div class="sc-tune-g">' +
        '<label>欄位數<select data-tk="cols" data-ti="' + im.id + '">' + colOpts + '</select></label>' +
        '<label>左右邊距 %<input type="number" min="0" max="25" step="1" value="' + im.tune.marginX + '" data-tk="marginX" data-ti="' + im.id + '"></label>' +
        '<label>上緣偏移 %<input type="number" min="0" max="75" step="1" value="' + im.tune.topPct + '" data-tk="topPct" data-ti="' + im.id + '"></label>' +
        '<label>下緣偏移 %<input type="number" min="20" max="100" step="1" value="' + im.tune.botPct + '" data-tk="botPct" data-ti="' + im.id + '"></label>' +
        '<label>行距係數<input type="number" min="0.90" max="1.45" step="0.02" value="' + im.tune.rowPitch + '" data-tk="rowPitch" data-ti="' + im.id + '"></label>' +
        '<button type="button" class="sc-btn" style="padding:0 8px;font-size:var(--size-12);align-self:end" data-retune="' + im.id + '">套用並重切</button>' +
        '</div></details></div>';
    }).join("");
    ST.images.forEach((im) => {
      const cv = document.getElementById("cv_" + im.id);
      if (cv) drawAnnotatedPreview(cv, im.img, im.boxes);
    });
  }

  function isItemCurrentlyOwned(cand) {
    const { CB, ASM, W } = B();
    if (cand.kind === "character") return !!(CB[cand.baseId] && CB[cand.baseId].o);
    if (cand.kind === "assist") return !!(ASM[cand.baseId] && ASM[cand.baseId].o);
    if (cand.kind === "weapon") return !!(W[cand.baseId] && W[cand.baseId].o);
    return false;
  }

  function renderSpriteHtml(cand) {
    const { mi, wi } = B();
    if(Number.isInteger(cand.wikiPos)){
      const n=cand.wikiPos%784;
      const fallback='<span class="ic" style="--sw:28;--sh:'+ (Math.floor(cand.wikiPos/784)===2?15:28) +';--x:'+(n%28)+';--y:'+Math.floor(n/28)+';background-image:url('+cand.wikiUrl+')"></span>';
      return elestHdIcons.render('M',cand.id,cand.name,fallback,false);
    }
    if(cand.earlier) return elestHdIcons.render('M',cand.id,cand.name,'<img class="ic" alt="" src="'+cand.earlier+'">',false);
    return cand.kind === "weapon" ? wi(cand.baseId) : mi(cand.formId || cand.id || cand.baseId);
  }

  async function runFreeSpriteMatch(onlyNew) {
    if (!ST.images.length) return;
    if (scanning) return;
    scanning = true; report(""); updateScanButtons();
    if (!ST.results.length) document.getElementById("sc-rev-wrap").textContent = "";
    try {
      const newCount=ST.images.reduce((n,im)=>n+im.boxes.filter(b=>b.isNew).length,0);
      if(onlyNew && !newCount){
        ST.results=[]; ST.unmatched=[];
        report("找不到 NEW 標記。請用「自動偵測」上傳保留完整寬度的四欄怪物一覽，或改用免費圖示比對。");
        renderReviewList();
        return;
      }
      const justInventory=ST.scope!=="weapon"&&ST.images.every(im=>im.boxes.length&&im.boxes.every(b=>b.inventory));
      const index = await ensureSpriteIndex((pct, txt) => setProgress(pct * 0.65, txt),justInventory);
      const rawResults = [], unmatched=[];
      let totalBoxes = 0;
      ST.images.forEach((im) => { totalBoxes += im.boxes.length; });
      let done = 0;
      for (const im of ST.images) {
        if (!im.boxes.length && !im.img.partyList) {
          const det = detectGridTiles(im.img, ST.mode, null);
          im.boxes = det.boxes;
          im.tune = det.tune;
          totalBoxes += im.boxes.length;
        }
        for (const box of im.boxes) {
          if(onlyNew && !box.isNew) continue;
          const cands = matchTileAgainstIndex(index, im.img, box, ST.scope);
          if (!cands.length && box.inventory) {
            unmatched.push({imgId:im.id, crop:makeCropDataUrl(im.img,box),rarity:box.rarity,slot:im.boxes.indexOf(box)+1});
          }
          if (cands.length) {
            const top = cands[0];
            const owned = isItemCurrentlyOwned(top);
            rawResults.push({
              uid: "r_" + (_uidSeq++),
              imgId: im.id,
              imgName: im.name,
              cropUrl: makeCropDataUrl(im.img, box),
              candidates: cands,
              pickIdx: 0,
              checked: !top.reference && !top.earlier && !owned && (box.inventory ? !top.review : top.conf>=52),
              rarity:box.rarity, isNew: !!box.isNew,
              face: box.inventory ? faceVector(index.faceCtx,im.img,box.x,box.y,box.w) : null,
              formId: top.formId || top.baseId,
              weaponStage: top.kind === "weapon" ? 1 : null,
              isAi: false,
            });
          }
          done++;
          if (done % 3 === 0) {
            setProgress(65 + (done / Math.max(1, totalBoxes)) * 35, "比對截圖頭像中（" + done + "/" + totalBoxes + "）…");
            await new Promise((r) => setTimeout(r, 0));
          }
        }
      }
      const dedup = [];
      const seen = new Map();
      for (const r of rawResults) {
        const top = r.candidates[0];
        if(r.face){
          const prior=dedup.findIndex(d=>{
            if(!d.face || d.imgId===r.imgId) return false;
            let similarity=0;
            for(let n=0;n<216;n++) similarity+=d.face[n]*r.face[n];
            return similarity>0.90 && Math.abs(d.face[216]-r.face[216])<14 && Math.abs(d.face[218]-r.face[218])<14;
          });
          if(prior>=0){
            const d=dedup[prior];
            if(top.id!==d.candidates[0].id){
              d.checked=false;
              d.candidates[0].review=true;
              d.candidates=[d.candidates[0],{...top,review:true},...d.candidates.slice(1).filter(c=>c.id!==top.id)].slice(0,3);
            }
            continue;
          }
        }
        const key = top.review ? "review:" + r.uid : top.kind + ":" + top.baseId + ":" + (top.formId || "");
        if (seen.has(key)) {
          const prev = seen.get(key);
          if (top.conf > prev.candidates[0].conf) {
            dedup[dedup.indexOf(prev)] = r;
            seen.set(key, r);
          }
        } else {
          seen.set(key, r);
          dedup.push(r);
        }
      }
      for(const r of dedup) delete r.face;
      ST.results = dedup; ST.unmatched=unmatched;
      const merged=rawResults.length-dedup.length;
      if(onlyNew) report("偵測到 " + newCount + " 格 NEW，比對出 " + dedup.length + " 個候選。請核對頭像後再套用。");
      else if(unmatched.length) report("比對出 "+dedup.length+" 個候選，"+unmatched.length+" 格查無可靠比對。"+(merged?"已合併 "+merged+" 個重複項目。":"")+"請核對後再套用。");
      else if(merged) report("合併 "+merged+" 個重複項目，剩下 "+dedup.length+" 個候選。請核對待確認項目。");
      else if(dedup.some(r=>r.candidates[0].review)) report("標示「待確認」的候選未勾選，請核對截圖與圖鑑頭像。相似度僅供參考。");
      else if (!dedup.length) report("沒有比對到圖示。請裁切至角色列表，或用詳細頁試試 Gemini。");
      if(index.partial){
        report((document.getElementById('sc-status').textContent+'\n部分官方頭像未載入，請稍後重試。').trim());
        SPRITE_INDEX=null;
      }
      setProgress(null);
      renderReviewList();
    } catch (err) {
      setProgress(null);
      alert("比對過程發生錯誤：" + err.message);
    } finally {
      scanning = false; updateScanButtons();
    }
  }

  async function runGeminiAiMatch() {
    if (!ST.images.length) return;
    const apiKey = getGeminiKey();
    if (!apiKey) {
      const box = document.getElementById("sc-gem-box");
      if (box) box.open = true;
      const msg = document.getElementById("sc-gem-msg");
      if (msg) msg.innerHTML = '<span style="color:var(--text);font-weight:700">請先在上方輸入並儲存你的免費 Google AI Studio API Key，再按「Gemini AI 辨識」。</span>';
      return;
    }
    const selModel = document.getElementById("sc-gem-model")?.value || "auto";
    if (scanning) return;
    scanning = true; report(""); updateScanButtons();
    if (!ST.results.length) document.getElementById("sc-rev-wrap").textContent = "";
    const prompt = "Read the Elemental Story (エレスト) screenshot. Transcribe Japanese names exactly, including 究極 or 真究極. Read No. only when printed, never infer it from level or stats. Return items for visible characters, assists and weapons. Include form_stage when explicit and weapon_stage for Roman I–V. Omit unknown fields. Never guess from portraits alone.";
    const responseSchema = { type:"OBJECT", required:["items"], properties:{
      items:{type:"ARRAY",items:{type:"OBJECT",required:["kind"],properties:{
        kind:{type:"STRING",enum:["character","assist","weapon"]}, jp_name:{type:"STRING"},
        form_stage:{type:"STRING",enum:["一般","究極","真究極"]},
        weapon_stage:{type:"INTEGER"}, monster_no:{type:"INTEGER"}
      }}}
    }};
    try {
      const collected = [], notes = [];
      const images = ST.images.slice();
      for (const [i, im] of images.entries()) {
        const label = "第 " + (i+1) + " 張　";
        setProgress(Math.round(i / images.length * 90) + 5, "Gemini AI 辨識中（" + (i+1) + "/" + images.length + "）…");
        let items, preview=im.url;
        try {
          const b64 = resizeImageToBase64(im.img, 2048, im.hidden);
          if(im.img.partyList) preview="data:image/jpeg;base64,"+b64;
          const { json } = await callGeminiWithFallback(apiKey, selModel, {
            contents:[{parts:[{text:prompt},{inlineData:{mimeType:"image/jpeg",data:b64}}]}],
            generationConfig:{responseMimeType:"application/json",responseSchema,temperature:0.1}
          });
          items = readItems(json);
        } catch (e) {
          notes.push(label + e.message);
          if (/HTTP (400|401|403|429)/.test(e.message)) {
            if (i+1 < images.length) notes.push("其餘圖片尚未送出。");
            break;
          }
          continue;
        }
        if (!items.length) notes.push(label + "沒讀到名稱或編號。只有頭像的 BOX 請按「免費圖示比對」或「只辨識 NEW」，或改傳有日文名稱的詳細頁。");
        const missing = [];
        for (const it of items) {
          const cands = matchAiItemToDb(it);
          if (!cands.length) { missing.push((it.jp_name || "No." + it.monster_no).slice(0,60)); continue; }
          const top = cands[0];
          const owned = isItemCurrentlyOwned(top);
          collected.push({
            uid: "r_" + (_uidSeq++),
            imgId: im.id,
            imgName: im.name,
            cropUrl: preview,
            candidates: cands,
            pickIdx: 0,
            checked: !owned && top.conf >= 98 && !cands.some((c,i) => i && c.conf >= 98) && (!it.kind || it.kind === top.kind) && (!it.monster_no || it.monster_no === String(top.id)),
            formId: top.formId || top.baseId,
            weaponStage: top.weaponStage || (top.kind === "weapon" ? 1 : null),
            isAi: true,
            aiRawName: it.jp_name || "",
          });
        }
        if (missing.length) notes.push(label + "圖鑑查無相符資料：" + missing.slice(0,8).join("、") + (missing.length > 8 ? "…" : ""));
      }
      ST.results = collected; ST.unmatched=[];
      report(["Gemini 比對到 " + collected.length + " 筆" + (collected.length ? "，請確認候選與勾選項目。" : "。"), ...notes].join("\n"));
      renderReviewList();
    } catch (err) {
      report("Gemini 辨識失敗：" + err.message);
    } finally {
      setProgress(null);

      scanning = false; updateScanButtons();
    }
  }

  function renderReviewList() {
    const wrap = document.getElementById("sc-rev-wrap");
    if (!wrap) return;
    const { CB, W, esc, formLabel } = B();
    const unknown = ST.unmatched.length ? '<details class="sc-card" id="sc-unknown"><summary>查無可靠比對（' + ST.unmatched.length + ' 格）</summary><p class="sc-note">這些格子不會加入持有清單。可能是圖鑑未收錄、頭像被遮擋或型態不同。</p><div style="display:flex;gap:8px;flex-wrap:wrap">' +
      ST.unmatched.map(u=>'<div style="text-align:center"><img width="64" height="64" alt="未配對頭像" src="'+u.crop+'"><div class="sc-note">圖'+(ST.images.findIndex(im=>im.id===u.imgId)+1)+' · 格'+u.slot+'<br>'+rarityLabel(u.rarity)+'</div></div>').join("") + '</div></details>' : "";
    if (!ST.results.length) {
      wrap.innerHTML = unknown || (ST.images.length && document.getElementById("sc-status").hidden ? '<div class="sc-card" style="text-align:center;color:var(--mut)">尚未執行辨識，請點擊上方「免費圖示比對」或「Gemini AI 辨識」。</div>' : "");
      updateFooterApply();
      return;
    }
    const newCount = ST.results.filter((r) => !r.candidates[r.pickIdx].reference && !isItemCurrentlyOwned(r.candidates[r.pickIdx])).length;
    const parts = [
      '<div class="sc-rev-hd"><div><b>辨識結果確認清單</b>（共 ' + ST.results.length + ' 項，其中 <b style="color:var(--text)">' + newCount + '</b> 項尚未持有）</div><span class="sc-note">若有誤判可直接點下方前 3 名候選切換</span></div>',
      '<div class="sc-rev-list">',
    ];
    for (const r of ST.results) {
      const c = r.candidates[r.pickIdx];
      const owned = isItemCurrentlyOwned(c);
      const kindLbl = c.reference ? "Wiki" : c.kind === "character" ? "角色" : c.kind === "assist" ? "助攻" : "武器";
      const confCls = c.review ? "md" : r.isAi ? "ai" : c.conf >= 72 ? "hi" : c.conf >= 52 ? "md" : "lo";
      const confTxt = r.rarity && c.rarity && r.rarity!==c.rarity ? "星級不同，請核對" : c.review ? (r.isNew?"NEW · ":"")+"待確認 "+c.conf+"%" : r.isNew ? "NEW · 相似度 " + c.conf + "%" : r.isAi ? "AI 辨識 " + c.conf + "%" : (c.conf >= 72 ? "高 " : c.conf >= 52 ? "中 " : "低 ") + c.conf + "%";
      let extraCtrl = "";
      if (c.kind === "character") {
        const ch = CB[c.baseId];
        if (ch && ch.i && ch.i.length > 1) {
          const curForm = String(r.formId || c.formId || ch.b);
          extraCtrl = '<select data-rform="' + r.uid + '" aria-label="選擇型態">' + ch.i.map((fid) => '<option value="' + fid + '" ' + (String(fid) === curForm ? "selected" : "") + '>' + esc(formLabel(ch, fid)) + '</option>').join("") + '</select>';
        }
      } else if (c.kind === "weapon") {
        const wObj = W[c.baseId];
        const curSt = r.weaponStage || (wObj && wObj.o) || 1;
        extraCtrl = '<select data-rwep="' + r.uid + '" aria-label="武器突破階段">' + [1, 2, 3, 4, 5].map((st) => '<option value="' + st + '" ' + (st === curSt ? "selected" : "") + '>突破 ' + ROMAN[st] + '</option>').join("") + '</select>';
      }
      if(c.reference) extraCtrl='<div class="sc-note"><a target="_blank" rel="noopener" href="https://elementalstory.com/monster_'+c.id+'/">官方 Wiki ↗</a>　尚未收錄於持有清單，僅供核對。</div>';
      else if(c.earlier) extraCtrl='<div class="sc-note"><a target="_blank" rel="noopener" href="https://elementalstory.com/monster_'+c.id+'/">Wiki 進化前</a> · 勾選後將標記圖鑑的「'+esc(B().N(c.formId))+'」，請確認型態。</div>'+extraCtrl;
      const candPills = r.candidates.map((cd, ci) => '<button type="button" class="sc-cand ' + (ci === r.pickIdx ? "on" : "") + '" data-rcand="' + r.uid + ',' + ci + '">' + renderSpriteHtml(cd) + '<span>' + esc(cd.name) + ' (' + cd.conf + '%)</span></button>').join("");
      parts.push('<div class="sc-rev-item ' + (r.checked ? "checked" : "") + ' ' + (owned ? "owned" : "") + '">' +
        '<input type="checkbox" class="sc-rev-chk" ' + (c.reference ? "disabled " : "") + 'data-rchk="' + r.uid + '" ' + (r.checked ? "checked" : "") + '>' +
        '<img class="sc-crop" src="' + r.cropUrl + '" alt="截圖裁切">' +
        '<div>' + renderSpriteHtml(c) + '</div>' +
        '<div class="sc-rev-info"><div class="sc-rev-nm"><span>' + esc(c.name) + '</span><span class="sc-badge have">' + kindLbl + (r.rarity?' '+rarityLabel(r.rarity):'') + '</span><span class="sc-badge ' + (owned ? "have" : "new") + '">' + (c.reference ? "僅供核對" : owned ? "已持有" : "尚未持有") + '</span><span class="sc-badge ' + confCls + '">' + confTxt + '</span></div><div class="sc-cands">' + candPills + '</div></div>' +
        '<div class="sc-rev-ctrl">' + extraCtrl + '</div></div>');
    }
    parts.push("</div>");
    wrap.innerHTML = unknown+parts.join("");
    updateFooterApply();
  }

  function updateFooterApply() {
    const stEl = document.getElementById("sc-ft-st");
    const bAll = document.getElementById("sc-sel-all");
    const bNew = document.getElementById("sc-sel-new");
    const bNone = document.getElementById("sc-sel-none");
    const bApp = document.getElementById("sc-apply-btn");
    if (!stEl || !bApp) return;
    if (ST.tab === "batch") {
      bAll.style.display = bNew.style.display = "none"; bNone.style.display = "none"; bApp.style.display = "none";
      stEl.textContent = "大頭像連點模式：每次點擊都會立即存檔並自動同步至 Google 雲端";
      return;
    }
    if (!ST.results.length) {
      bAll.style.display = bNew.style.display = "none"; bNone.style.display = "none"; bApp.style.display = "none";
      const status = document.getElementById("sc-status");
      stEl.textContent = status?.textContent ? "沒有符合項目，請查看辨識提示。" : ST.images.length ? "已載入 " + ST.images.length + " 張截圖，請點「免費圖示比對」或「Gemini AI 辨識」" : "上傳截圖後點「免費圖示比對」或「Gemini AI 辨識」";
      return;
    }
    const checkedCount = ST.results.filter((r) => r.checked).length;
    const eligible=ST.results.filter(r=>!r.candidates[r.pickIdx].reference);
    const pending=eligible.filter(r=>r.checked && (r.candidates[r.pickIdx].review || r.candidates[r.pickIdx].earlier)).length;
    bAll.style.display = "";
    bAll.disabled = checkedCount===eligible.length;
    bNew.style.display = ""; bNone.style.display = ""; bApp.style.display = "";
    bApp.disabled = checkedCount === 0;
    bApp.textContent = "一鍵標記並同步雲端（+" + checkedCount + " 項）";
    stEl.textContent = "已勾選 " + checkedCount + " / " + eligible.length + " 項可套用" + (pending?" · 含 "+pending+" 項待確認":"") + (eligible.length<ST.results.length?" · "+(ST.results.length-eligible.length)+" 項僅供核對":"");
  }

  function applyCheckedResults() {
    const picked = ST.results.filter((r) => r.checked && !r.candidates[r.pickIdx].reference);
    if (!picked.length) return;
    const changes = picked.map((r) => {
      const c = r.candidates[r.pickIdx];
      return {
        kind: c.kind,
        baseId: c.baseId,
        formId: c.kind === "character" ? (r.formId || c.formId || c.baseId) : null,
        weaponStage: c.kind === "weapon" ? (r.weaponStage || 1) : null,
      };
    });
    const applied = B().batchApply(changes);
    renderReviewList();
    const stEl = document.getElementById("sc-ft-st");
    if (stEl) stEl.innerHTML = '<b style="color:var(--text)">✓ 已套用 ' + applied + ' 項變更並同步至本機／Google 雲端！</b>';
  }

  // ---------- Tab 2: Big-Icon Batch Tap Mode ----------
  function getBatchItems() {
    const { DB, ALL_SUP, nz } = B();
    const { kind, attr, own, q } = ST.batch;
    const qn = nz(q);
    if (kind === "c") {
      return DB.CH.filter((c) => {
        if (attr && c.a != attr) return false;
        if (own === 1 && !c.o) return false;
        if (own === 2 && c.o) return false;
        if (qn && !nz(c.f.map((f) => f[1]).join(" ") + " " + c.i.join(" ")).includes(qn)) return false;
        return true;
      });
    } else if (kind === "s") {
      return ALL_SUP.filter((s) => {
        if (attr && s.a != attr) return false;
        if (own === 1 && !s.o) return false;
        if (own === 2 && s.o) return false;
        if (qn && !nz(s.n + " " + s.i).includes(qn)) return false;
        return true;
      });
    } else {
      return DB.WE.filter((w) => {
        if (attr && w.a != attr) return false;
        if (own === 1 && !w.o) return false;
        if (own === 2 && w.o) return false;
        if (qn && !nz(w.n + " " + w.i).includes(qn)) return false;
        return true;
      });
    }
  }

  function renderBatchGrid() {
    const grid = document.getElementById("sc-b-grid");
    const stat = document.getElementById("sc-b-stat");
    const sess = document.getElementById("sc-b-sess");
    const more = document.getElementById("sc-b-more");
    if (!grid) return;
    const { mi, wi, N, esc, formLabel, formOf } = B();
    const list = getBatchItems();
    const shown = list.slice(0, ST.batch.limit);
    const kind = ST.batch.kind;
    if (stat) stat.textContent = "符合 " + list.length + " 項（顯示前 " + shown.length + " 項）";
    if (sess) sess.textContent = "本次已調整 " + ST.batch.sessionChanges + " 項";

    grid.innerHTML = shown.map((item) => {
      if (kind === "c") {
        const own = !!item.o;
        const fid = own ? String(item.o) : String(formOf(item, true));
        const nm = N(fid) || item.f[0][1];
        const cyc = own && item.i.length > 1 ? '<button type="button" class="sc-tile-cyc" data-bcyc="c,' + item.b + '">' + esc(formLabel(item, fid)) + '</button>' : "";
        return '<div class="sc-tile ' + (own ? "own" : "") + '" data-btap="c,' + item.b + '" role="button" tabindex="0" aria-pressed="' + own + '"><span class="sc-tile-chk">✓</span>' + mi(fid) + '<span class="sc-tile-nm">' + esc(nm) + '</span>' + cyc + '</div>';
      } else if (kind === "s") {
        const own = !!item.o;
        return '<div class="sc-tile ' + (own ? "own" : "") + '" data-btap="s,' + item.i + '" role="button" tabindex="0" aria-pressed="' + own + '"><span class="sc-tile-chk">✓</span>' + mi(item.i) + '<span class="sc-tile-nm">' + esc(item.n) + '</span></div>';
      } else {
        const own = !!item.o;
        const st = item.o || 1;
        const cyc = own ? '<button type="button" class="sc-tile-cyc" data-bcyc="w,' + item.i + '">突破 ' + (ROMAN[st] || st) + '</button>' : "";
        return '<div class="sc-tile ' + (own ? "own" : "") + '" data-btap="w,' + item.i + '" role="button" tabindex="0" aria-pressed="' + own + '"><span class="sc-tile-chk">✓</span>' + wi(item.i) + '<span class="sc-tile-nm">' + esc(item.n) + '</span>' + cyc + '</div>';
      }
    }).join("");

    if (more) {
      more.innerHTML = list.length > shown.length ? '<button type="button" class="sc-btn" id="sc-b-more-btn">再載入 120 項（尚有 ' + (list.length - shown.length) + ' 項）</button>' : "";
    }
  }

  // ---------- Event Bindings ----------
  function bindModalEvents() {
    const ov = document.getElementById("sc-ov");
    const fileInp = document.getElementById("sc-file");
    const drop = document.getElementById("sc-drop");

    document.getElementById("sc-close").addEventListener("click", closeModal);
    ov.addEventListener("click", (e) => { if (e.target === ov) closeModal(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && ov.classList.contains("on")) closeModal(); });

    document.addEventListener("paste", (e) => {
      if (!ov.classList.contains("on") || ST.tab !== "scan") return;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      const items = e.clipboardData?.items;
      if (!items) return;
      const files = [];
      for (const it of items) {
        if (it.type && it.type.startsWith("image/")) { const f = it.getAsFile(); if (f) files.push(f); }
      }
      if (files.length) { e.preventDefault(); addFiles(files); }
    });

    ov.querySelectorAll("[data-sctab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        ST.tab = btn.dataset.sctab;
        ov.querySelectorAll("[data-sctab]").forEach((b) => b.classList.toggle("on", b.dataset.sctab === ST.tab));
        document.getElementById("sc-pane-scan").classList.toggle("on", ST.tab === "scan");
        document.getElementById("sc-pane-batch").classList.toggle("on", ST.tab === "batch");
        if (ST.tab === "batch") renderBatchGrid();
        updateFooterApply();
      });
    });

    document.getElementById("sc-pick-btn").addEventListener("click", (e) => { e.stopPropagation(); fileInp.click(); });
    drop.addEventListener("click", () => fileInp.click());
    fileInp.addEventListener("change", () => { if (fileInp.files?.length) addFiles(fileInp.files); fileInp.value = ""; });
    drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("drag"); });
    drop.addEventListener("dragleave", () => drop.classList.remove("drag"));
    drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("drag"); if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files); });

    document.getElementById("sc-mode-pills").addEventListener("click", (e) => {
      const b = e.target.closest("[data-scmode]");
      if (!b) return;
      ST.mode = b.dataset.scmode;
      document.querySelectorAll("[data-scmode]").forEach((x) => x.classList.toggle("on", x.dataset.scmode === ST.mode));
      ST.images.forEach((im) => { const det = detectGridTiles(im.img, ST.mode, null); im.boxes = det.boxes; im.hidden = det.hidden || []; im.tune = det.tune; });
      renderImagePreviews();
    });
    document.getElementById("sc-scope-pills").addEventListener("click", (e) => {
      const b = e.target.closest("[data-scscope]");
      if (!b) return;
      ST.scope = b.dataset.scscope;
      updateScanButtons();
      document.querySelectorAll("[data-scscope]").forEach((x) => x.classList.toggle("on", x.dataset.scscope === ST.scope));
    });

    document.getElementById("sc-run-free").addEventListener("click", () => runFreeSpriteMatch(false));
    document.getElementById("sc-run-new").addEventListener("click", () => runFreeSpriteMatch(true));
    document.getElementById("sc-run-ai").addEventListener("click", runGeminiAiMatch);
    document.getElementById("sc-clear-imgs").addEventListener("click", () => {
      ST.images.forEach((im) => URL.revokeObjectURL(im.url));
      report(""); ST.images = []; ST.results = []; ST.unmatched=[];
      updateScanButtons(); renderImagePreviews(); renderReviewList();
    });

    document.getElementById("sc-gem-eye").addEventListener("click", () => {
      const inp = document.getElementById("sc-gem-key");
      inp.type = inp.type === "password" ? "text" : "password";
    });
    document.getElementById("sc-gem-save").addEventListener("click", async () => {
      const val = (document.getElementById("sc-gem-key").value || "").trim();
      const msg = document.getElementById("sc-gem-msg");
      if (window.__elestPrivateConfig) {
        const r = await window.__elestPrivateConfig.saveGeminiKey(val);
        msg.innerHTML = val ? (r.cloud ? '<span style="color:var(--text);font-weight:700">✓ Key 已儲存並同步至你的私密 Google 雲端設定。</span>' : '<span style="color:var(--text);font-weight:700">✓ Key 已儲存於此瀏覽器本機（登入 Google 後可跨裝置同步）。</span>') : "已清除 Key。";
      } else {
        try { if (val) localStorage.setItem("elest_gemini_key", val); else localStorage.removeItem("elest_gemini_key"); } catch (e) {}
        msg.textContent = val ? "✓ Key 已儲存於瀏覽器本機。" : "已清除 Key。";
      }
      syncGeminiKeyUi();
    });
    document.getElementById("sc-gem-clear").addEventListener("click", async () => {
      document.getElementById("sc-gem-key").value = "";
      if (window.__elestPrivateConfig) await window.__elestPrivateConfig.clearGeminiKey();
      else { try { localStorage.removeItem("elest_gemini_key"); } catch (e) {} }
      document.getElementById("sc-gem-msg").textContent = "已清除 Gemini API Key。";
      syncGeminiKeyUi();
    });
    document.getElementById("sc-gem-test").addEventListener("click", async () => {
      const val = (document.getElementById("sc-gem-key").value || "").trim();
      const msg = document.getElementById("sc-gem-msg");
      if (!val) { msg.innerHTML = '<span style="color:var(--text);font-weight:700">請先貼上 API Key 再測試連線。</span>'; return; }
      const btn = document.getElementById("sc-gem-test");
      btn.disabled = true;
      msg.textContent = "測試連線中（自動依序驗證可用模型）…";
      try {
        const sel = document.getElementById("sc-gem-model").value;
        const res = await testGeminiKey(val, sel);
        msg.innerHTML = '<span style="color:var(--text);font-weight:700">✓ 連線成功！目前回應模型：<code>' + res.model + '</code></span>';
      } catch (err) {
        msg.innerHTML = '<span style="color:var(--text);font-weight:700">✕ 連線失敗：' + B().esc(err.message) + '</span>';
      } finally { btn.disabled = false; }
    });

    document.getElementById("sc-imgs").addEventListener("click", (e) => {
      const rm = e.target.closest("[data-rmimg]");
      if (rm) {
        if (scanning) return;
        report("");
        const id = rm.dataset.rmimg;
        const im = ST.images.find((x) => x.id === id);
        if (im) URL.revokeObjectURL(im.url);
        ST.images = ST.images.filter((x) => x.id !== id);
        ST.results = ST.results.filter((r) => r.imgId !== id);
        ST.unmatched=ST.unmatched.filter(r=>r.imgId!==id);
        updateScanButtons(); renderImagePreviews(); renderReviewList();
        return;
      }
      const rt = e.target.closest("[data-retune]");
      if (rt) {
        const id = rt.dataset.retune;
        const im = ST.images.find((x) => x.id === id);
        if (!im) return;
        const card = rt.closest(".sc-img-card");
        const tune = { ...im.tune };
        card.querySelectorAll("[data-tk]").forEach((el) => { tune[el.dataset.tk] = Number(el.value); });
        const det = detectGridTiles(im.img, ST.mode, tune);
        im.boxes = det.boxes; im.tune = tune;
        renderImagePreviews();
      }
    });

    const revWrap = document.getElementById("sc-rev-wrap");
    revWrap.addEventListener("change", (e) => {
      const chk = e.target.closest("[data-rchk]");
      if (chk) {
        const r = ST.results.find((x) => x.uid === chk.dataset.rchk);
        if (r) { r.checked = chk.checked; chk.closest(".sc-rev-item")?.classList.toggle("checked", r.checked); updateFooterApply(); }
        return;
      }
      const rf = e.target.closest("[data-rform]");
      if (rf) { const r = ST.results.find((x) => x.uid === rf.dataset.rform); if (r) { r.formId = rf.value; r.checked = true; renderReviewList(); } return; }
      const rw = e.target.closest("[data-rwep]");
      if (rw) { const r = ST.results.find((x) => x.uid === rw.dataset.rwep); if (r) { r.weaponStage = +rw.value; r.checked = true; renderReviewList(); } }
    });
    revWrap.addEventListener("click", (e) => {
      const cb = e.target.closest("[data-rcand]");
      if (!cb) return;
      const [uid, idxStr] = cb.dataset.rcand.split(",");
      const r = ST.results.find((x) => x.uid === uid);
      if (!r) return;
      r.pickIdx = +idxStr;
      const c = r.candidates[r.pickIdx];
      r.formId = c.formId || c.baseId;
      r.weaponStage = c.kind === "weapon" ? (c.weaponStage || 1) : null;
      r.checked = !c.reference && !c.earlier && !isItemCurrentlyOwned(c);
      renderReviewList();
    });

    document.getElementById("sc-sel-all").addEventListener("click", () => {
      for(const r of ST.results)r.checked=!r.candidates[r.pickIdx].reference;
      renderReviewList();
    });
    document.getElementById("sc-sel-new").addEventListener("click", () => { ST.results.forEach((r) => { r.checked = !r.candidates[r.pickIdx].earlier && !r.candidates[r.pickIdx].reference && !r.candidates[r.pickIdx].review && !isItemCurrentlyOwned(r.candidates[r.pickIdx]); }); renderReviewList(); });
    document.getElementById("sc-sel-none").addEventListener("click", () => { ST.results.forEach((r) => { r.checked = false; }); renderReviewList(); });
    document.getElementById("sc-apply-btn").addEventListener("click", applyCheckedResults);

    document.getElementById("sc-bk-pills").addEventListener("click", (e) => {
      const b = e.target.closest("[data-bk]"); if (!b) return;
      ST.batch.kind = b.dataset.bk; ST.batch.limit = 120;
      document.querySelectorAll("[data-bk]").forEach((x) => x.classList.toggle("on", x.dataset.bk === ST.batch.kind));
      renderBatchGrid();
    });
    document.getElementById("sc-ba-pills").addEventListener("click", (e) => {
      const b = e.target.closest("[data-ba]"); if (!b) return;
      ST.batch.attr = +b.dataset.ba; ST.batch.limit = 120;
      document.querySelectorAll("[data-ba]").forEach((x) => x.classList.toggle("on", +x.dataset.ba === ST.batch.attr));
      renderBatchGrid();
    });
    document.getElementById("sc-bo-pills").addEventListener("click", (e) => {
      const b = e.target.closest("[data-bo]"); if (!b) return;
      ST.batch.own = +b.dataset.bo; ST.batch.limit = 120;
      document.querySelectorAll("[data-bo]").forEach((x) => x.classList.toggle("on", +x.dataset.bo === ST.batch.own));
      renderBatchGrid();
    });
    document.getElementById("sc-b-q").addEventListener("input", (e) => { ST.batch.q = e.target.value; ST.batch.limit = 120; renderBatchGrid(); });
    document.getElementById("sc-b-more").addEventListener("click", (e) => { if (e.target.id === "sc-b-more-btn") { ST.batch.limit += 120; renderBatchGrid(); } });
    document.getElementById("sc-b-grid").addEventListener("click", (e) => {
      const cyc = e.target.closest("[data-bcyc]");
      if (cyc) {
        e.stopPropagation();
        const [k, id] = cyc.dataset.bcyc.split(",");
        if (k === "c") {
          const ch = B().CB[id];
          if (ch && ch.i.length > 1) {
            const cur = String(ch.o || ch.b);
            const idx = ch.i.map(String).indexOf(cur);
            const next = String(ch.i[(idx + 1) % ch.i.length]);
            B().batchApply([{ kind: "character", baseId: id, formId: next }]);
            ST.batch.sessionChanges++;
            renderBatchGrid();
          }
        } else if (k === "w") {
          const wObj = B().W[id];
          if (wObj) {
            const next = ((wObj.o || 1) % 5) + 1;
            B().batchApply([{ kind: "weapon", baseId: id, weaponStage: next }]);
            ST.batch.sessionChanges++;
            renderBatchGrid();
          }
        }
        return;
      }
      const tile = e.target.closest("[data-btap]");
      if (!tile) return;
      const [k, id] = tile.dataset.btap.split(",");
      if (k === "c") { const ch = B().CB[id]; if (!ch) return; B().toggleOwn("c", id, !ch.o); }
      else if (k === "s") { const s = B().ASM[id]; if (!s) return; B().toggleOwn("s", id, !s.o); }
      else if (k === "w") { const w = B().W[id]; if (!w) return; B().toggleOwn("w", id, !w.o ? 1 : 0); }
      ST.batch.sessionChanges++;
      renderBatchGrid();
    });
  }

  function openModal(initialTab) {
    ensureModalDom();
    const ov = document.getElementById("sc-ov");
    ov.classList.add("on");
    syncGeminiKeyUi();
    if (initialTab === "batch" || initialTab === "scan") {
      ST.tab = initialTab;
      ov.querySelectorAll("[data-sctab]").forEach((b) => b.classList.toggle("on", b.dataset.sctab === ST.tab));
      document.getElementById("sc-pane-scan").classList.toggle("on", ST.tab === "scan");
      document.getElementById("sc-pane-batch").classList.toggle("on", ST.tab === "batch");
    }
    if (ST.tab === "batch") renderBatchGrid();
    updateFooterApply();
  }

  function closeModal() {
    const ov = document.getElementById("sc-ov");
    if (ov) ov.classList.remove("on");
  }

  window.openElestScanner = openModal;
  window.__elestScannerTestHooks = {
    ensureSpriteIndex,
    readRarity,
    listSource,
    detectGridTiles,
    matchTileAgainstIndex,
    matchAiItemToDb,
    GEMINI_MODELS,
  };

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-open-scanner]");
    if (btn) openModal(btn.dataset.openScanner || "scan");
  });
})();
