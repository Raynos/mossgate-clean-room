// Walkable-origin and aerial coverage independent of the handpicked media cameras.
// node tools/look/zone-survey.mjs <frozen local URL> <new output directory> [iteration]
import { mkdirSync, readFileSync, writeFileSync, existsSync, renameSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { createServer } from 'vite';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { seedBoot, startupTicks } from './spatial-boot.mjs';

const [base, destination, number = '1'] = process.argv.slice(2);
if (!base || !destination || !/^\d+$/.test(number)) throw new Error('Expected <URL> <new output directory> [iteration]');
const iteration = Number(number);
const out = resolve(destination);
if (existsSync(join(out,'index.json'))) throw new Error('Choose a fresh directory for the next survey');
mkdirSync(out, {recursive:true});
const sites = [];
// The map's physical walls have their inner face at 249 m. Leave room for
// the player capsule and sample each edge at 25 m spacing and at both ends.
const boundaries = [];
for (const sign of [-1,1]) {
  const edge = sign * 248.4;
  for (const other of [-248.4,248.4]) boundaries.push({id:'corner-'+edge+'-'+other,x:edge,z:other,cx:edge,cz:other,layer:'surface'});
  for (let i=0;i<20;i++) {
    const along = -237.5 + i*25;
    boundaries.push({id:'edge-x-'+sign+'-'+i,x:edge,z:along,cx:edge,cz:along,layer:'surface'},
      {id:'edge-z-'+sign+'-'+i,x:along,z:edge,cx:along,cz:edge,layer:'surface'});
  }
}
for (let z = 0; z < 20; z++) for (let x = 0; x < 20; x++) {
  const i = z * 20 + x;
  // A fixed centre on odd passes permits repeat comparisons. The even passes
  // sample a distinct offset in every square, including edges and corners.
  const hash = (k) => { const n = Math.sin(i * 71.71 + iteration * k) * 14391.5; return n - Math.floor(n); };
  const dx = iteration % 2 ? 0 : (hash(117.3) - 0.5) * 21;
  const dz = iteration % 2 ? 0 : (hash(89.1) - 0.5) * 21;
  sites.push({id:'cell-'+String(z).padStart(2,'0')+'-'+String(x).padStart(2,'0'), x:-237.5+25*x+dx, z:-237.5+25*z+dz, layer:'surface', cx:-237.5+25*x, cz:-237.5+25*z});
}
const vite = await createServer({configFile:false,server:{middlewareMode:true,hmr:false},logLevel:'error'});
try {
  const {ROOMS,TUNNELS,SHAFTS} = await vite.ssrLoadModule('/src/world/under.ts');
  for (const r of ROOMS) sites.push({id:'room-'+r.id,x:r.x,z:r.z,layer:'under'});
  for (const t of TUNNELS) {
    for (let i=1;i<t.pts.length;i++) {
      const [x0,z0]=t.pts[i-1], [x1,z1]=t.pts[i];
      const pieces = Math.max(1,Math.ceil(Math.hypot(x1-x0,z1-z0)/12));
      for(let j=0;j<pieces;j++) {
        const frac=(j+0.5)/pieces;
        sites.push({id:'tunnel-'+t.id+'-'+i+'-'+j,x:x0+(x1-x0)*frac,z:z0+(z1-z0)*frac,
          yaw:Math.atan2(x1-x0,z1-z0),layer:'under'});
      }
    }
  }
  for (const s of SHAFTS) for (const layer of ['surface','under']) sites.push({id:'shaft-'+s.id+'-'+layer,x:s.x,z:s.z,layer});
} finally { await vite.close(); }

function prepare() {
  const g=window.__mg;
  g.frame = () => {}; // The diagnostic drives the same renderer with its own lenses.
  g.engine.governor = () => {};
  g.world.sky.running = false;
  g.world.map.baseWake=1; g.world.map.dirty=true;
  for(const fire of g.world.fires.all()) g.world.fires.light(fire.id,true);
  g.world.map.update();
  const r=g.engine.renderer;
  return {bundle:new URL(document.querySelector('script[type="module"][src]').src).pathname,quality:g.engine.quality.name, startup:window.__spatialBoot(),
    viewport:[innerWidth,innerHeight],renderer:r.getContext().getParameter(r.getContext().VERSION)};
}

// The lower hemisphere of the real player capsule rests above a sloped
// triangle. Its lowest point can be higher than the height directly below its
// centre. Probe with that same radius before asking whether the body fits.
function supportAt(x,z,underground) {
  const g=window.__mg, H=g.world.H, ph=g.physics;
  const ground=underground?H.floorAt(x,z):H.h(x,z);
  const hole=underground?!H.caveOpen(x,z):H.isHole(x,z);
  const water=g.world.waterAt(x,z,ground+1);
  if(hole) return {floor:ground,kind:'opening'};
  const start=ground+1.65, radius=ph.capsuleR;
  const fall=ph.sweep(x,start,z,0,-1,0,3.3,radius);
  const floor=start-fall-radius;
  if(fall<=0.001||fall>=3.3) return {floor:ground,kind:'no clear ground'};
  if(Number.isFinite(water)&&water>floor+0.5) return {floor,kind:'water'};
  if(underground && H.ceilAt(x,z)-floor<1.8) return {floor,kind:'low ceiling'};
  if(!ph.fitsPlayer(x,floor,z)) return {floor,kind:'occupied'};
  const height=(px,pz)=>underground?H.floorAt(px,pz):H.h(px,pz);
  const slope=Math.hypot(height(x+.4,z)-ground,height(x,z+.4)-ground);
  return {floor,kind:slope>.46?'steep':'walkable'};
}

function probeLattice() {
  const records=[];
  for(let z=-250;z<=250;z+=5) for(let x=-250;x<=250;x+=5) {
    const {floor,kind}=window.__surveySupport(x,z,false);
    records.push([x,z,Number(floor.toFixed(3)),kind]);
  }
  return records;
}

function record(site, hour, iteration, mode, lock) {
  const g=window.__mg, e=g.engine, w=g.world, H=w.H, cam=e.camera;
  const underground=site.layer==='under';
  w.sky.tod=hour/24;
  w.sky.cave=underground?1:0;
  let x=site.x, z=site.z;
  const surface=(x,z)=>underground?H.floorAt(x,z):H.h(x,z);
  // Choose an origin from the cell's surveyed 5 m lattice. Missing walkable
  // terrain remains an explicit result for cliff, water and shaft diagnostics.
  let support=window.__surveySupport(x,z,underground);
  const anchors = site.id.startsWith('cell-') ?
    (window.__surveyAnchors[site.id] || []) : [];
  let ox=x, oz=z;
  if(support.kind!=='walkable' && anchors.length) {
    const best=anchors.reduce((a,b)=>(a[0]-x)**2+(a[1]-z)**2 <= (b[0]-x)**2+(b[1]-z)**2 ? a:b);
    ox=x=best[0]; oz=z=best[1]; support=window.__surveySupport(x,z,underground);
  }
  const candidate=(px,pz)=>{
    if((site.id.startsWith('corner-')||site.id.startsWith('edge-')) && (Math.abs(px)>248.4||Math.abs(pz)>248.4)) return false;
    if(site.id.startsWith('cell-') && (Math.abs(px-site.cx)>12.49||Math.abs(pz-site.cz)>12.49)) return false;
    const test=window.__surveySupport(px,pz,underground);
    if(test.kind!=='walkable')return false;
    support=test;return true;
  };
  let found=candidate(x,z);
  for(const radius of [.5,1,1.5,2,2.5,3]) {
    if(found)break;
    for(let k=0;k<12;k++) {
      const a=k*Math.PI/6, px=ox+Math.cos(a)*radius, pz=oz+Math.sin(a)*radius;
      if(candidate(px,pz)){x=px;z=pz;found=true;break;}
    }
  }
  const floor=support.floor, water=w.waterAt(x,z,floor+1);
  const currentOrigin={x,z,floor,kind:support.kind,walkable:found};
  const eye=Math.max(floor+1.55,Number.isFinite(water)?water+.68:-Infinity);
  const roof=underground?H.ceilAt(x,z):Infinity;
  const viewY=Math.min(eye,roof-.25);
  const uniforms=w.grass.uniforms;
  const subject=e.shadowFocus;
  subject.set(lock?.x??x,lock?.floor??floor,lock?.z??z);
  uniforms.uPlayer.value.set(subject.x,subject.y,subject.z,1);
  const canvas=e.renderer.domElement, sheet=window.__surveySheet ??= document.createElement('canvas');
  const dense = mode !== 'overview';
  const wide = innerWidth, high = innerHeight;
  const headings = dense ? 12 : 4;
  const count = dense ? 72 : 5;
  const sheetWidth = wide * (dense ? headings : count), sheetHeight = high * (dense ? 6 : 1);
  if (sheet.width !== sheetWidth) sheet.width = sheetWidth;
  if (sheet.height !== sheetHeight) sheet.height = sheetHeight;
  const ctx=sheet.getContext('2d');
  ctx.clearRect(0, 0, sheet.width, sheet.height);
  const offset=site.yaw??((iteration%2===0?Math.PI/4:0));
  const poses=[];
  const feet = subject.clone().set(x,viewY-1.55,z);
  const playerCam = {height:g.player.height,lookX:0,lookY:0,speed:0,grounded:true,mounted:false,sprint:0,under:underground};
  for(let k=0;k<count;k++){
    const aerial=!dense && k===4;
    const cx=aerial&&site.cx!==undefined?site.cx:x, cz=aerial&&site.cz!==undefined?site.cz:z;
    const y=aerial?Math.min(surface(cx,cz)+28,roof-.35):viewY;
    const yaw=offset+(k%headings)*2*Math.PI/headings;
    const pitch=dense ? [-20,0,10][Math.floor(k/headings)%3]*Math.PI/180 : -Math.atan(0.1);
    const follow=dense && k>=36;
    cam.up.set(0,aerial?0:1,aerial?-1:0);
    if (lock) {
      const p=lock.poses[k];
      cam.position.fromArray(p.position); cam.quaternion.fromArray(p.quaternion); cam.fov=p.fov;
    } else if (follow) {
      g.cam.face(yaw,pitch);
      g.cam.first=true;
      g.cam.update(1/60,feet,playerCam);
      // Settle the ordinary camera's damping and collision sweep at the fixed pose.
      for(let tick=0;tick<12;tick++) g.cam.update(0.1,feet,playerCam);
    } else {
      cam.position.set(cx,y,cz);
      cam.lookAt(cx+(aerial?0:Math.sin(yaw)),aerial?surface(cx,cz)-1:y+Math.tan(pitch),cz+(aerial?0:Math.cos(yaw)));
      if(dense) e.setFov(56);
      else cam.fov=aerial?62:68;
    }
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    uniforms.uCamPos.value.copy(cam.position);
    if (k===0) w.sky.update(2); // settle the country's air after a discontinuous camera move
    w.update(1/60,cam,subject); w.endLights(); e.render(1/60);
    const column = dense?k%headings:k, row = dense?Math.floor(k/headings):0;
    ctx.drawImage(canvas,column*wide,row*high,wide,high);
    poses.push({position:cam.position.toArray(),quaternion:cam.quaternion.toArray(),fov:cam.fov,heading:yaw,pitch,mode:aerial?'aerial':follow?'boom':'eye'});
  }
  cam.up.set(0,1,0);
  // Keep the current terrain result alongside the exact old viewpoint used to
  // compare the artwork. A tree or flooded floor can invalidate old footing.
  const footing=lock?window.__surveySupport(lock.x,lock.z,underground):support;
  return {image:sheet.toDataURL('image/webp',.82).split(',')[1],x:subject.x,z:subject.z,floor:subject.y,eye:lock?.eye??viewY,
    origin:footing.kind==='walkable'?'clearance-checked':'inaccessible diagnostic',currentOrigin,
    anchor:lock?.anchor??[ox,oz],groundKind:footing.kind,footingDelta:footing.floor-subject.y,
    moved:lock?.moved??Math.hypot(x-ox,z-oz),offsetFromCentre:Math.hypot(subject.x-site.x,subject.z-site.z),poses};
}

const sessionBase='mossgate-zone-survey-'+process.pid;
let generation=0, session=sessionBase;
const mode = process.env.SURVEY_MODE || 'overview';
if (!['overview','dense-desktop','dense-portrait','boundary-desktop','boundary-portrait'].includes(mode)) throw Error('Unknown survey mode');
const viewport = mode.endsWith('-portrait')?[100,218]:mode.endsWith('-desktop')?[180,112]:[300,180];
const seed = Number.parseInt(createHash('sha256').update('whole-zone-v1:' + iteration + ':' + mode).digest('hex').slice(0,8),16);
const url=new URL(base);url.searchParams.set('title','0');
let page;
async function startBrowser() {
  page=await connect(await browserUrlAsync(session));
  await page.viewport(...viewport,1);
  await page.initScript('('+seedBoot+')('+seed+','+startupTicks+')');
  await page.open(url.href);
  await page.eval('new Promise((ok,fail)=>{let i=0;const t=setInterval(()=>{if(window.__spatialBoot?.().ticks==='+startupTicks+'){clearInterval(t);ok()}else if(++i>600){clearInterval(t);fail(Error("boot timed out"))}},100)})');
  const environment=await page.eval('('+prepare+')()');
  if(environment.startup.seed!==seed || environment.startup.ticks!==startupTicks) throw Error('Unmatched game startup');
  const asset=new URL(environment.bundle,base);
  const response=await fetch(asset);
  if(!response.ok) throw Error('Bundle unavailable: '+asset);
  environment.bundleSha256=createHash('sha256').update(Buffer.from(await response.arrayBuffer())).digest('hex');
  await page.eval('window.__surveySupport=('+supportAt+');true');
  return environment;
}
try {
  const environment=await startBrowser();
  const hour=Number(process.env.SURVEY_HOUR??8);
  const lattice=await page.eval('('+probeLattice+')()');
  writeFileSync(join(out,'lattice.json'),JSON.stringify(lattice));
  const anchors={};
  for(const [x,z,,kind] of lattice) {
    if(kind!=='walkable') continue;
    const cx=Math.floor((x+250)/25), cz=Math.floor((z+250)/25);
    if(x%25===0||z%25===0||cx>=20||cz>=20) continue;
    const id='cell-'+String(cz).padStart(2,'0')+'-'+String(cx).padStart(2,'0');
    (anchors[id]??=[]).push([x,z]);
  }
  await page.eval('window.__surveyAnchors='+JSON.stringify(anchors)+';true');
  const shard=Number(process.env.SURVEY_SHARD??0), shards=Number(process.env.SURVEY_SHARDS??1);
  if(!Number.isInteger(shards)||shards<1||!Number.isInteger(shard)||shard<0||shard>=shards) throw Error('Invalid shard');
  const records=[];
  const registered=mode==='overview'?sites:mode.startsWith('boundary-')?boundaries:sites.filter(s=>s.id.startsWith('cell-'));
  const lockPath=process.env.SURVEY_POSE_LOCK;
  let lockHash, locked=new Map();
  if(lockPath){
    const bytes=readFileSync(lockPath), lock=JSON.parse(bytes);
    if(lock.mode!==mode || lock.iteration!==iteration || lock.hour!==hour || !lock.complete ||
        lock.records.length!==registered.length || String(lock.environment.viewport)!==String(viewport) ||
        lock.environment.quality!==environment.quality) throw Error('Survey lock has different coverage, state or viewport');
    locked=new Map(lock.records.map(r=>[r.id,r]));
    for(const site of registered) if(locked.get(site.id)?.poses.length!==lock.framesPerOrigin) throw Error('Incomplete pose lock for '+site.id);
    lockHash=createHash('sha256').update(bytes).digest('hex');
  }
  const shardSites=registered.filter((_,i)=>i%shards===shard);
  const seen=process.env.SURVEY_LIMIT?shardSites.slice(0,Number(process.env.SURVEY_LIMIT)):shardSites;
  const checkpoints=join(out,'receipts');
  mkdirSync(checkpoints,{recursive:true});
  const digest=data=>createHash('sha256').update(data).digest('hex');
  const runId=digest(JSON.stringify([environment.bundleSha256,environment.startup,mode,viewport,iteration,hour,shard,shards,lockHash,lattice]));
  let rendered=0;
  for(const site of seen) {
    const receipt=join(checkpoints,site.id+'.json'), frame=join(out,site.id+'.webp');
    if(existsSync(receipt)) {
      const saved=JSON.parse(readFileSync(receipt,'utf8'));
      if(saved.runId!==runId || saved.record.id!==site.id || digest(readFileSync(frame))!==saved.imageSha256) {
        throw Error('Survey checkpoint no longer matches its frozen image and run: '+site.id);
      }
      records.push(saved.record); continue;
    }
    // A dense survey renders 28,800 GPU frames. Renew the browser in bounded
    // batches and verify that every batch still loads the same game and tier.
    if (mode!=='overview' && rendered===120) {
      page.close(); await closeSession(session);
      session=sessionBase+'-'+(++generation);
      const resumed=await startBrowser();
      if (JSON.stringify(resumed)!==JSON.stringify(environment)) throw Error('Survey environment changed after browser restart');
      await page.eval('window.__surveyAnchors='+JSON.stringify(anchors)+';true');
      rendered=0;
    }
    const args=[site,hour,iteration,mode,locked.get(site.id)??null];
    const result=await page.eval('('+record+')(...'+JSON.stringify(args)+')');
    const {image,...state}=result;
    const bytes=Buffer.from(image,'base64'), completed={...site,...state};
    writeFileSync(frame,bytes);
    writeFileSync(receipt+'.tmp',JSON.stringify({runId,imageSha256:digest(bytes),record:completed}));
    renameSync(receipt+'.tmp',receipt);
    records.push(completed);
    rendered++;
    if(records.length%50===0) console.log(records.length+' / '+seen.length+' origins');
  }
  writeFileSync(join(out,'index.json'),JSON.stringify({iteration,hour,environment,mode,shard,shards,poseLockSha256:lockHash,registered:registered.length,expected:shardSites.length,complete:records.length===shardSites.length,framesPerOrigin:mode==='overview'?5:72,records}));
  console.log('Captured '+records.length+' origins and '+records.length*(mode==='overview'?5:72)+' views; awaiting inspection.');
} finally { page?.close(); await closeSession(session); }
