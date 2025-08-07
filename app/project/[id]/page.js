
'use client';
import { useEffect, useMemo, useState } from 'react';
// dynamic import to avoid server/edge bundling issues
// eslint-disable-next-line
let _jszip;


const GLOBAL_TAGS = ["intimate", "candid laughter", "golden hour", "black and white", "dramatic light", "natural light", "soft focus", "detail shot", "emotional moment", "outdoors", "indoors", "close-up", "wide shot", "silhouette", "romantic", "artistic blur", "moody tones", "storytelling", "joyful", "timeless"];
const CATEGORY_UNIQUE = {"wedding": ["bridal portrait", "groom portrait", "first look", "wedding rings", "bouquet", "boutonniere", "ceremony aisle", "wedding arch", "vows", "first kiss", "confetti toss", "grand exit", "reception d\u00e9cor", "cake cutting", "first dance", "sparkler send-off", "flower girl", "ring bearer", "bridesmaids", "groomsmen", "table setting", "wedding stationery", "veil shot", "champagne toast", "dance floor", "sweetheart table", "aisle d\u00e9cor", "wedding favors", "ceremony backdrop", "couple getaway"], "engagement": ["proposal", "ring close-up", "holding hands", "sunset walk", "coffee date", "urban backdrop", "mountaintop view", "seaside kiss", "picnic blanket", "city lights", "cozy sweaters", "leaning on wall", "forehead kiss", "laughing together", "dancing in street", "walking away", "sitting on steps", "behind the scenes", "warm embrace", "sunrise shoot", "vintage car", "casual outfits", "pets included", "rainy day kiss", "blanket wrap", "nature trail", "matching outfits", "playful chase", "romantic gaze", "shared drink"], "elopement": ["mountain ceremony", "cliffside vows", "barefoot bride", "hiking boots", "small bouquet", "backpack elopement", "waterfall backdrop", "coastal cliffs", "cabin morning", "handwritten vows", "wildflower meadow", "secluded beach", "forest clearing", "sunrise ceremony", "sunset elopement", "champagne pop", "intimate dinner", "campfire", "adventure session", "drone shot", "desert elopement", "vow exchange", "private toast", "handfasting", "micro cake", "barefoot groom", "mountain pass", "riverside kiss", "jeep getaway", "snow-covered vows"], "maternity": ["baby bump", "belly silhouette", "mom-to-be", "parents-to-be", "holding bump", "bump close-up", "flowing dress", "floral crown", "partner embrace", "barefoot in sand", "nursery background", "cozy bed", "soft blanket", "baby shoes", "ultrasound photo", "hands on belly", "belly kiss", "sunset glow", "ethereal fabric", "open field", "boho style", "long dress", "gentle smile", "side profile", "sitting on rock", "white dress", "sun hat", "meadow path", "bare belly", "swaying dress"], "family": ["group hug", "kids running", "playful tickle", "lifted in air", "holding hands", "family walk", "parents kiss", "kids laughing", "candid meal", "baking together", "park play", "fall leaves", "beach day", "reading books", "cozy couch", "matching pajamas", "siblings hug", "piggyback ride", "blanket fort", "sunny picnic", "snow play", "birthday cake", "family dog", "stroller walk", "bedtime story", "bike ride", "garden watering", "board games", "kite flying", "playground fun"], "general": ["portrait close-up", "lifestyle moment", "creative framing", "window light", "backlight", "editorial pose", "desk work", "hobby shot", "travel scene", "street photography", "food shot", "architecture", "abstract texture", "hand details", "shadow play", "color pop", "monochrome", "symmetry", "reflection", "minimalism", "everyday objects", "shoes close-up", "pattern wall", "soft background", "coffee mug", "laughter candid", "wind in hair", "workspace", "musician playing", "candid friends"]};

function loadProjects(){ return JSON.parse(localStorage.getItem('curatist.projects')||'[]'); }
function saveProjects(p){ localStorage.setItem('curatist.projects', JSON.stringify(p)); }

function aspectPadding(ratio){ return ratio==='3:4' ? '133.333%' : '125%'; }

export default function ProjectPage({ params }){
  const [projects, setProjects] = useState([]);
  const [proj, setProj] = useState(null);
  const [category, setCategory] = useState('wedding');
  const [prefs, setPrefs] = useState([]);
  const [search, setSearch] = useState('');
  const [mode, setMode] = useState('smart');
  const [feedRatio, setFeedRatio] = useState('4:5');
  const [busy, setBusy] = useState(false);
  const [exportOnlySelected, setExportOnlySelected] = useState(false);
  const [dirty, setDirty] = useState(false);

  const [page, setPage] = useState(1);
  const pageSize = 50;

  useEffect(()=>{
    const ps = loadProjects();
    setProjects(ps);
    const p = ps.find(x=>x.id===params.id);
    if(!p) return;
    setProj(p);
    setCategory(p.category || 'wedding');
    setPrefs(p.preferences || []);
    setMode(p.mode || 'smart');
    setFeedRatio(p.feedRatio || '4:5');
  }, [params.id]);

  function updateProject(next){
    const list = projects.map(p => p.id===next.id ? next : p);
    setProjects(list); setProj(next); saveProjects(list);
  }

  async function makeThumb(file) {
    const bmp = await createImageBitmap(file);
    const max = 512;
    const scale = Math.min(1, max/Math.max(bmp.width, bmp.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bmp.width*scale));
    canvas.height = Math.max(1, Math.round(bmp.height*scale));
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.8);
  }

  async function onUpload(e){
    const files = Array.from(e.target.files||[]).filter(f=>f.type.startsWith('image/'));
    if(!files.length) return;
    const items = [];
    for(const f of files){
      const id = crypto.randomUUID();
      const objectUrl = URL.createObjectURL(f);
      let thumb = null; try { thumb = await makeThumb(f); } catch{}
      items.push({ id, name: f.name, objectUrl, thumb, size: f.size });
    }
    const next = { ...proj, images:[...(proj.images||[]), ...items] };
    updateProject(next);
    setDirty(true);
  }

  function togglePref(tag){
    let next = prefs.includes(tag) ? prefs.filter(t=>t!==tag) : [...prefs, tag];
    if(next.length>20) next = next.slice(0,20);
    setPrefs(next); setDirty(true);
    updateProject({ ...proj, preferences: next, category, mode, feedRatio });
  }

  function changeCategory(cat){ setCategory(cat); setDirty(true); updateProject({ ...proj, category:cat }); }
  function changeMode(m){ setMode(m); setDirty(true); updateProject({ ...proj, mode:m }); }
  function changeRatio(r){ setFeedRatio(r); setDirty(true); updateProject({ ...proj, feedRatio:r }); }

  const visibleTags = useMemo(()=>{
    const all = [...(CATEGORY_UNIQUE[category]||[]), ...GLOBAL_TAGS];
    if(!search.trim()) return all;
    const s = search.toLowerCase();
    return all.filter(t=>t.toLowerCase().includes(s));
  }, [category, search]);

  async function getImageMetrics(url){
    return new Promise(resolve=>{
      const img = new Image(); img.crossOrigin = 'anonymous'; img.onload = ()=>{
        const w = img.naturalWidth, h = img.naturalHeight;
        const c = document.createElement('canvas'); c.width = Math.min(800,w); c.height = Math.min(800*h/w, h);
        const ctx = c.getContext('2d'); ctx.drawImage(img,0,0,c.width,c.height);
        const data = ctx.getImageData(0,0,c.width,c.height).data;
        let sum=0, sumSq=0, edges=0;
        for(let i=0;i<data.length;i+=4){ const y = 0.2126*data[i]+0.7152*data[i+1]+0.0722*data[i+2]; sum+=y; sumSq+=y*y; }
        const n = data.length/4; const variance = sumSq/n - (sum/n)*(sum/n);
        for(let y=1;y<c.height-1;y+=2){ for(let x=1;x<c.width-1;x+=2){ const p = (y*c.width + x)*4; const gx = data[p+4]-data[p-4]; const gy = data[p+c.width*4]-data[p-c.width*4]; const mag = Math.abs(gx)+Math.abs(gy); if(mag>100) edges++; } }
        resolve({ width:w, height:h, contrast: Math.max(0, Math.min(1, variance/5000)), edges });
      }; img.onerror = ()=>resolve({width:0,height:0,contrast:0,edges:0}); img.src = url;
    });
  }

  function tagMatchScore(fileName, selected){
    const lower = (fileName||'').toLowerCase();
    let score = 0;
    for(const t of selected){ if(lower.includes(t.split(' ')[0])) score += 0.1; }
    return Math.min(0.5, score);
  }

  
// --- Similarity helpers (aHash + color histogram) ---
async function imageDataFromURL(url, size=32){
  return new Promise((res)=>{
    const img = new Image(); img.crossOrigin='anonymous';
    img.onload = ()=>{
      const c = document.createElement('canvas'); c.width = size; c.height = size;
      const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, size, size);
      res(ctx.getImageData(0,0,size,size));
    };
    img.onerror = ()=>res(null);
    img.src = url;
  });
}
function aHashFromImageData(imgData){
  if(!imgData) return 0n;
  const { data, width, height } = imgData;
  // convert to grayscale and downsample to 8x8 average hash
  const w=8,h=8; const stepX = Math.floor(width/w), stepY = Math.floor(height/h);
  const block = new Array(w*h).fill(0);
  let idx=0, sum=0;
  for(let by=0; by<h; by++){
    for(let bx=0; bx<w; bx++){
      let acc=0, count=0;
      for(let y=by*stepY; y<Math.min((by+1)*stepY,height); y++){
        for(let x=bx*stepX; x<Math.min((bx+1)*stepX,width); x++){
          const p=(y*width+x)*4; const r=data[p], g=data[p+1], b=data[p+2];
          const Y=0.2126*r+0.7152*g+0.0722*b; acc+=Y; count++;
        }
      }
      const v=acc/Math.max(1,count); block[idx++]=v; sum+=v;
    }
  }
  const mean=sum/(w*h);
  let hash=0n;
  for(let i=0;i<block.length;i++){ hash = (hash<<1n) | (block[i] > mean ? 1n : 0n); }
  return hash;
}
function hamming(a,b){
  let x = a ^ b; let c=0;
  while(x){ c += Number(x & 1n); x >>= 1n; }
  return c;
}
function colorHist12(imgData){
  if(!imgData) return new Array(12).fill(0);
  const hist=new Array(12).fill(0);
  const d=imgData.data;
  for(let i=0;i<d.length;i+=4){
    const r=d[i], g=d[i+1], b=d[i+2];
    // 12-bin HSV-ish: 6 hues * 2 value levels
    const max=Math.max(r,g,b), min=Math.min(r,g,b); const v=max;
    let h=0;
    if(max!==min){
      const diff=max-min;
      if(max===r) h = (60*((g-b)/diff)+360)%360;
      else if(max===g) h = 60*((b-r)/diff)+120;
      else h = 60*((r-g)/diff)+240;
    }
    const hueBin = Math.floor(h/60)%6; // 0..5
    const vBin = v>127?1:0; // 0..1
    hist[hueBin*2+vBin]++;
  }
  const total = hist.reduce((a,b)=>a+b,0) || 1;
  return hist.map(x=>x/total);
}
function chi2(p,q){
  let s=0;
  for(let i=0;i<p.length;i++){ const a=p[i], b=q[i]; const d=a-b; const denom=(a+b)||1; s += (d*d)/denom; }
  return s/2;
}
function similarity(a,b){
  // normalize 0 (different) .. 1 (very similar)
  const ham = hamming(a.hash, b.hash) / 64; // 0..1 lower is more similar
  const col = Math.min(1, chi2(a.hist, b.hist)); // 0..~
  const diff = (1-ham)*0.6 + (1-Math.min(1,col))*0.4; // similarity 0..1
  return diff;
}
async function enrichForDiversity(items){
  const enriched = [];
  for(const it of items){
    const data = await imageDataFromURL(it.ref.objectUrl, 32);
    const ah = aHashFromImageData(data);
    const hist = colorHist12(data);
    enriched.push({ ...it, hash: ah, hist });
  }
  return enriched;
}
// --- MMR selection: maximize relevance while reducing redundancy ---
function pickMMR(sorted, count, lambda=0.7){
  const chosen=[]; const chosenMeta=[]; const avail=[...sorted];
  while(chosen.length<count && avail.length){
    let bestIdx=0; let bestScore=-1;
    for(let i=0;i<avail.length;i++){
      const cand=avail[i];
      const relevance=cand.score; // 0..1
      let simToSet=0;
      if(chosenMeta.length){
        let maxSim=0;
        for(const m of chosenMeta){
          const s=similarity(cand, m);
          if(s>maxSim) maxSim=s;
        }
        simToSet=maxSim;
      }
      const mmr = lambda*relevance - (1-lambda)*simToSet;
      if(mmr>bestScore){ bestScore=mmr; bestIdx=i; }
    }
    const pick = avail.splice(bestIdx,1)[0];
    chosen.push(pick.ref);
    chosenMeta.push(pick);
  }
  return chosen;
}

async function scoreImages(images){
    const results = [];
    for(const img of images){
      const m = await getImageMetrics(img.objectUrl);
      const orientBonus = m.height >= m.width ? 0.15 : 0;
      const classic = 0.5*m.contrast + 0.2*(m.edges/500) + orientBonus;
      const tags = tagMatchScore(img.name, prefs);
      const favBoost = (proj?.favorites||[]).includes(img.id) ? 0.35 : 0;
      const smart = classic + tags + favBoost;
      const score = mode==='classic' ? classic : smart;
      results.push({ id: img.id, score, metrics:m, ref: img });
    }
    results.sort((a,b)=>b.score-a.score);
    return results;
  }

  
function pickUnique(sorted, count, used){ // keep as fallback
  const out=[];
  for(const r of sorted){ if(out.length>=count) break; if(used.has(r.id)) continue; out.push(r.ref); used.add(r.id);}
  return out;
}

async function generatePack(){

    if(!proj || (proj.images||[]).length===0) return;
    setBusy(true);
    let scores = await scoreImages(proj.images);
    // Enrich for diversity metadata (aHash + color histogram)
    scores = await enrichForDiversity(scores);
    const used = new Set();
    const pack = { category, prefs, mode, feedRatio, carousels:[], singles:[], minis:[], selected: { carousels:{}, singles:{}, minis:{} } };
    for(let c=0;c<10;c++){ const pick = pickMMR(scores.filter(x=>!used.has(x.id)), 10, 0.7); pick.forEach(p=>used.add(p.id)); if(pick.length) pack.carousels.push({ id:crypto.randomUUID(), images: pick }); }
    for(let s=0;s<5;s++){ const pick = pickMMR(scores.filter(x=>!used.has(x.id)), 1, 0.7); pick.forEach(p=>used.add(p.id)); if(pick.length) pack.singles.push({ id:crypto.randomUUID(), images: pick }); }
    for(let m=0;m<5;m++){ const slides = Math.max(2, Math.min(9, Math.floor(Math.random()*8)+2)); const pick = pickMMR(scores.filter(x=>!used.has(x.id)), slides, 0.7); pick.forEach(p=>used.add(p.id)); if(pick.length) pack.minis.push({ id:crypto.randomUUID(), images: pick }); }
    const next = { ...proj, pack, lastGeneratedAt: new Date().toISOString() };
    updateProject(next);
    setDirty(false);
    setTimeout(()=>setBusy(false), 400);
  }

  async function exportZip(selectedOnly=false){
    const JSZip = (_jszip ||= (await import('jszip')).default);

    if(!proj?.pack) return;
    const zip = new JSZip();
    const root = zip.folder(((proj.name || 'Curatist')).toLowerCase().replace(/[^a-z0-9 _-]/g, '-').replace(/\s+/g, '-').trim());
    async function add(folderName, sets){
      const fld = root.folder(folderName);
      let idx=1;
      for(const set of sets){
        const sub = fld.folder(String(idx).padStart(2,'0'));
        let i=1; for(const img of set.images){ const blob = await fetch(img.objectUrl).then(r=>r.blob()); sub.file(`slide_${String(i).padStart(2,'0')}.jpg`, blob); i++; }
        idx++;
      }
    }
    await add("01_Carousels", (selectedOnly ? (proj.pack.carousels||[]).filter(c=>proj.pack.selected.carousels[c.id]) : proj.pack.carousels)||[]);
    await add("02_Singles", (selectedOnly ? (proj.pack.singles||[]).filter(s=>proj.pack.selected.singles[s.id]) : proj.pack.singles)||[]);
    await add("03_Minis", (selectedOnly ? (proj.pack.minis||[]).filter(m=>proj.pack.selected.minis[m.id]) : proj.pack.minis)||[]);
    const blob = await zip.generateAsync({type:'blob'});
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href=url; a.download="Curatist_Pack.zip"; a.click(); URL.revokeObjectURL(url);
    const next = { ...proj, usedPacks:[...(proj.usedPacks||[]), { at:new Date().toISOString() }] };
    updateProject(next);
  }

  if(!proj) return <div className="card"><p>Project not found.</p></div>;

  const total = (proj.images||[]).length;
  const start = (page-1)*pageSize; const end = Math.min(total, start+pageSize);
  const visible = (proj.images||[]).slice(start,end);
  const pad = aspectPadding(feedRatio);

  return (
    <div>
      <div className="card" style={{position:'relative'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <div><h2 style={{marginBottom:4}}>{proj.name}</h2><small style={{color:'#666'}}>{total} images uploaded</small></div>
          <div className="toolbar">
            <a className="btn secondary" href="/">Back to Home</a>
            <button className="btn secondary" onClick={generatePack} disabled={busy || !proj.images?.length}>{dirty ? 'Refresh (tags updated)' : 'Regenerate'}</button>
          </div>
        </div>
        {busy && (
          <div style={{position:'absolute',inset:0,backdropFilter:'blur(2px)',background:'rgba(255,255,255,.7)',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',borderRadius:12}}>
            <div className="spinner" />
            <div style={{marginTop:10,fontFamily:'Playfair Display,serif'}}>Curating your best shots...</div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="toolbar">
          <div style={{flex:1}}>
            <label>Upload Images</label>
            <input type="file" accept="image/*" multiple onChange={onUpload} className="input" />
          </div>
          <div>
            <label>Feed Preview Ratio</label>
            <div style={{display:'flex',gap:8}}>
              <button className={"btn secondary"} style={{opacity:feedRatio==='4:5'?1:0.7}} onClick={()=>changeRatio('4:5')}>4:5</button>
              <button className={"btn secondary"} style={{opacity:feedRatio==='3:4'?1:0.7}} onClick={()=>changeRatio('3:4')}>3:4</button>
            </div>
          </div>
        </div>
        <div className="grid" style={{marginTop:10}}>
          {visible.map(img => (
            <div key={img.id}>
              <div style={{position:'relative',width:'100%',paddingTop:pad,background:'#f6f6f6',borderRadius:8,overflow:'hidden'}}>
                <img src={img.thumb || img.objectUrl} style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover'}} />
                <button title='Favorite' onClick={()=>{
                  const favs = new Set(proj.favorites||[]);
                  const isFav = favs.has(img.id);
                  if(!isFav && favs.size>=10){ alert('You can favorite up to 10 images.'); return; }
                  isFav ? favs.delete(img.id) : favs.add(img.id);
                  const next={...proj, favorites:[...favs]};
                  updateProject(next);
                }}
                style={{position:'absolute',top:6,right:6,background:'rgba(255,255,255,.85)',border:'1px solid #ddd',borderRadius:20,padding:'4px 8px',cursor:'pointer',zIndex:2}}>
                  {(proj.favorites||[]).includes(img.id) ? '★' : '☆'}
                </button>
              </div>
            </div>
          ))}
        </div>
        {total>pageSize && (
          <div style={{marginTop:10,display:'flex',gap:8,alignItems:'center'}}>
            <button className="btn secondary" disabled={page===1} onClick={()=>setPage(p=>p-1)}>Prev</button>
            <span>Page {page} / {Math.ceil(total/pageSize)}</span>
            <button className="btn secondary" disabled={end>=total} onClick={()=>setPage(p=>p+1)}>Next</button>
          </div>
        )}
      </div>

      <div className="card">
        <h3>Category & Tags</h3>
        <div style={{display:'grid',gridTemplateColumns:'1fr 2fr',gap:12}}>
          <div>
            <label>Category</label>
            <select className="select" value={category} onChange={e=>changeCategory(e.target.value)}>
              {Object.keys(CATEGORY_UNIQUE).map(k => <option key={k} value={k}>{k}</option>)}
            </select>
            <div className="hr" />
            <label>AI Mode</label>
            <div style={{display:'flex',gap:8,marginTop:6}}>
              <button className={"btn secondary"} style={{opacity:mode==='classic'?1:0.7}} onClick={()=>changeMode('classic')}>Classic (fast)</button>
              <button className={"btn secondary"} style={{opacity:mode==='smart'?1:0.7}} onClick={()=>changeMode('smart')}>Smart</button>
            </div>
          </div>
          <div>
            <div style={{display:'flex',gap:8,margin:'8px 0'}}>
              <input className="input" placeholder="Search tags..." value={search} onChange={e=>setSearch(e.target.value)} />
              <div className="btn ghost">Selected: {prefs.length}/20</div>
            </div>
            <div className="preferences">
              {[...(CATEGORY_UNIQUE[category]||[]), ...GLOBAL_TAGS].filter(t => !search || t.toLowerCase().includes(search.toLowerCase())).map(t => (
                <div key={t} className={"pref"+(prefs.includes(t)?" active":"")} onClick={()=>togglePref(t)}>{t}</div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <h3>Generate</h3>
        <div className="toolbar">
          <button className="btn" onClick={generatePack} disabled={!proj.images?.length || busy}>{busy?'Generating...':'Generate Posting Pack'}</button>
          {proj.pack && (<>
            <button className="btn secondary" onClick={()=>exportZip(false)}>Export All (ZIP)</button>
            <button className="btn secondary" onClick={()=>exportZip(true)}>Export Selected Only (ZIP)</button>
            <button className="btn ghost" onClick={()=>{ const pack={...proj.pack}; pack.selected = pack.selected || {carousels:{},singles:{},minis:{}}; (pack.carousels||[]).forEach(c=>pack.selected.carousels[c.id]=true); (pack.singles||[]).forEach(s=>pack.selected.singles[s.id]=true); (pack.minis||[]).forEach(m=>pack.selected.minis[m.id]=true); updateProject({...proj, pack}); }}>Select All</button>
            <button className="btn ghost" onClick={()=>{ const pack={...proj.pack}; pack.selected = {carousels:{},singles:{},minis:{}}; updateProject({...proj, pack}); }}>Clear All</button>
          </>)}
        </div>
      </div>

      {proj.pack && (
        <div className="card">
          <h3>Preview — IG {feedRatio}</h3>
          <div>
            <h4>Carousels ({proj.pack.carousels.length})</h4>
            {proj.pack.carousels.map((c,idx)=>(
              <div key={c.id} className="card">
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                  <div style={{display:'flex',alignItems:'center',gap:8}}>
                  <input type='checkbox' checked={(proj.pack.selected && proj.pack.selected.carousels && proj.pack.selected.carousels[c.id]) || false} onChange={e=>{ const pack={...proj.pack}; pack.selected = pack.selected || {carousels:{},singles:{},minis:{}}; pack.selected.carousels[c.id]=e.target.checked; updateProject({...proj, pack}); }} />
                  <strong>Carousel {idx+1}</strong>
                </div>
                </div>
                <div className="grid">
                {c.images.map((img, i)=>(
                  <div key={img.id} style={{position:'relative'}}>
                    <div style={{position:'relative',width:'100%',paddingTop:pad,background:'#f6f6f6',borderRadius:8,overflow:'hidden'}}>
                      <img src={img.thumb||img.objectUrl} style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover'}} />
                    </div>
                  </div>
                ))}
                </div>
              </div>
            ))}
            <h4>Singles ({proj.pack.singles.length})</h4>
            {proj.pack.singles.map((s,idx)=>(
              <div key={s.id} className="card">
                <div style={{display:'flex',alignItems:'center',gap:8}}>
                <input type='checkbox' checked={(proj.pack.selected && proj.pack.selected.singles && proj.pack.selected.singles[s.id]) || false} onChange={e=>{ const pack={...proj.pack}; pack.selected = pack.selected || {carousels:{},singles:{},minis:{}}; pack.selected.singles[s.id]=e.target.checked; updateProject({...proj, pack}); }} />
                <strong>Single {idx+1}</strong>
                </div>
                {s.images[0] && (
                  <div style={{position:'relative',width:'30%'}}>
                    <div style={{position:'relative', width:'100%', paddingTop:pad, background:'#f6f6f6', borderRadius:6, overflow:'hidden'}}>
                      <img src={s.images[0].thumb || s.images[0].objectUrl} style={{position:'absolute', inset:0, width:'100%', height:'100%', objectFit:'cover'}} />
                    </div>
                  </div>
                )}
              </div>
            ))}
            <h4>Minis ({proj.pack.minis.length})</h4>
            {proj.pack.minis.map((m,idx)=>(
              <div key={m.id} className="card">
                <div style={{display:'flex',alignItems:'center',gap:8}}>
                <input type='checkbox' checked={(proj.pack.selected && proj.pack.selected.minis && proj.pack.selected.minis[m.id]) || false} onChange={e=>{ const pack={...proj.pack}; pack.selected = pack.selected || {carousels:{},singles:{},minis:{}}; pack.selected.minis[m.id]=e.target.checked; updateProject({...proj, pack}); }} />
                <strong>Mini {idx+1}</strong>
                </div>
                <div className="grid">
                  {m.images.map((img,i)=>(
                    <div key={img.id} style={{position:'relative'}}>
                      <div style={{position:'relative',width:'100%',paddingTop:pad,background:'#f6f6f6',borderRadius:8,overflow:'hidden'}}>
                        <img src={img.thumb||img.objectUrl} style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover'}} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
