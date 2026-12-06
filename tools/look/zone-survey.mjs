// Walkable-origin and aerial coverage independent of the handpicked media cameras.
// node tools/look/zone-survey.mjs <frozen local URL> <new output directory> [iteration]
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { createServer } from 'vite';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const [base, destination, number = '1'] = process.argv.slice(2);
if (!base || !destination || !/^\d+$/.test(number)) throw new Error('Expected <URL> <new output directory> [iteration]');
const iteration = Number(number);
const out = resolve(destination);
if (existsSync(join(out,'index.json'))) throw new Error('Choose a fresh directory for the next survey');
mkdirSync(out, {recursive:true});
const sites = [];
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
  return {bundle:new URL(document.querySelector('script[type="module"][src]').src).pathname,quality:g.engine.quality.name,
    viewport:[innerWidth,innerHeight],renderer:r.getContext().getParameter(r.getContext().VERSION)};
}

// Keep the physical lattice independent of which cells a render worker owns.
function probeLattice() {
  const g = window.__mg, H = g.world.H, ph = g.physics, records = [];
  for (let z = -250; z <= 250; z += 5) for (let x = -250; x <= 250; x += 5) {
    const terrain = H.h(x,z);
    const drop = ph.raycast(x,terrain+3,z,0,-1,0,6);
    const feet = terrain+3-drop;
    const water = g.world.waterAt(x,z,feet+1);
    const kind = H.isHole(x,z) ? 'opening' : drop>=6 ? 'no contact' : Number.isFinite(water) && water>feet+0.5 ? 'water' :
      Math.hypot(H.h(x+0.4,z)-terrain,H.h(x,z+0.4)-terrain)>0.38 ? 'steep' :
      ph.fitsPlayer(x,feet,z) ? 'walkable' : 'occupied';
    records.push([x,z,Number(feet.toFixed(3)),kind]);
  }
  return records;
}

function record(site, hour, iteration, mode) {
  const g=window.__mg, e=g.engine, w=g.world, H=w.H, cam=e.camera;
  const underground=site.layer==='under';
  w.sky.tod=hour/24;
  w.sky.cave=underground?1:0;
  let x=site.x, z=site.z;
  const surface=(x,z)=>underground?H.floorAt(x,z):H.h(x,z);
  const candidate=(px,pz)=>{
    if (site.id.startsWith('cell-') && (Math.abs(px-site.cx)>12.45||Math.abs(pz-site.cz)>12.45)) return false;
    if (underground ? !H.caveOpen(px,pz)||H.ceilAt(px,pz)-H.floorAt(px,pz)<2.1 : H.isHole(px,pz)) return false;
    const floor=surface(px,pz);
    if (Math.hypot(surface(px+.4,pz)-floor,surface(px,pz+.4)-floor)>.38) return false;
    return g.physics.fitsPlayer(px,floor,pz) && [[1,0],[-1,0],[0,1],[0,-1]].every(([dx,dz])=>g.physics.raycast(px,floor+1.35,pz,dx,0,dz,0.42)>.40);
  };
  let found=candidate(x,z);
  for (const radius of [0.5,1,1.5,2,2.5,3]) {
    if(found)break;
    for(let k=0;k<12;k++) {
      const a=k*Math.PI/6, px=site.x+Math.cos(a)*radius,pz=site.z+Math.sin(a)*radius;
      if(candidate(px,pz)){x=px;z=pz;found=true;break;}
    }
  }
  const floor=surface(x,z), water=w.waterAt(x,z,floor+1);
  const eye=Math.max(floor+1.55,Number.isFinite(water)?water+.68:-Infinity);
  const roof=underground?H.ceilAt(x,z):Infinity;
  const viewY=Math.min(eye,roof-.25);
  const uniforms=w.grass.uniforms;
  const subject=e.shadowFocus;
  subject.set(x,floor,z);
  uniforms.uPlayer.value.set(x,floor,z,1);
  const canvas=e.renderer.domElement, sheet=document.createElement('canvas');
  const dense = mode !== 'overview';
  const wide = innerWidth, high = innerHeight;
  const headings = dense ? 12 : 4;
  const count = dense ? 72 : 5;
  sheet.width = wide * (dense ? headings : count);
  sheet.height = high * (dense ? 6 : 1);
  const ctx=sheet.getContext('2d');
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
    if (follow) {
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
    w.update(1/60,cam,subject); w.endLights(); e.render(1/60);
    const column = dense?k%headings:k, row = dense?Math.floor(k/headings):0;
    ctx.drawImage(canvas,column*wide,row*high,wide,high);
    poses.push({position:cam.position.toArray(),quaternion:cam.quaternion.toArray(),fov:cam.fov,heading:yaw,pitch,mode:aerial?'aerial':follow?'boom':'eye'});
  }
  cam.up.set(0,1,0);
  return {image:sheet.toDataURL('image/webp',.82).split(',')[1],x,z,floor,eye:viewY,origin:found?'clearance-checked':'inaccessible diagnostic',
    moved:Math.hypot(x-site.x,z-site.z),poses};
}

const session='mossgate-zone-survey-'+process.pid;
const mode = process.env.SURVEY_MODE || 'overview';
if (!['overview','dense-desktop','dense-portrait'].includes(mode)) throw Error('Unknown survey mode');
const viewport = mode==='dense-portrait'?[100,218]:mode==='dense-desktop'?[180,112]:[300,180];
const url=new URL(base);url.searchParams.set('title','0');
let page;
try {
  page=await connect(await browserUrlAsync(session));
  await page.viewport(...viewport,1);
  await page.open(url.href);
  await page.eval('new Promise((ok,fail)=>{let i=0;const t=setInterval(()=>{if(window.__mg?.time>.3){clearInterval(t);ok()}else if(++i>600){clearInterval(t);fail(Error("boot timed out"))}},100)})');
  const environment=await page.eval('('+prepare+')()');
  const hour=Number(process.env.SURVEY_HOUR??8);
  const asset=new URL(environment.bundle,base);
  const response=await fetch(asset);
  if(!response.ok) throw Error('Bundle unavailable: '+asset);
  environment.bundleSha256=createHash('sha256').update(Buffer.from(await response.arrayBuffer())).digest('hex');
  const lattice=await page.eval('('+probeLattice+')()');
  writeFileSync(join(out,'lattice.json'),JSON.stringify(lattice));
  const shard=Number(process.env.SURVEY_SHARD??0), shards=Number(process.env.SURVEY_SHARDS??1);
  if(!Number.isInteger(shards)||shards<1||!Number.isInteger(shard)||shard<0||shard>=shards) throw Error('Invalid shard');
  const records=[];
  const registered=mode==='overview'?sites:sites.filter(s=>s.id.startsWith('cell-'));
  const shardSites=registered.filter((_,i)=>i%shards===shard);
  const seen=process.env.SURVEY_LIMIT?shardSites.slice(0,Number(process.env.SURVEY_LIMIT)):shardSites;
  for(const site of seen) {
    const result=await page.eval('('+record+')('+JSON.stringify(site)+','+hour+','+iteration+','+JSON.stringify(mode)+')');
    const {image,...state}=result;
    writeFileSync(join(out,site.id+'.webp'),Buffer.from(image,'base64'));
    records.push({...site,...state});
    if(records.length%50===0) console.log(records.length+' / '+seen.length+' origins');
  }
  writeFileSync(join(out,'index.json'),JSON.stringify({iteration,hour,environment,mode,shard,shards,registered:registered.length,expected:shardSites.length,complete:records.length===shardSites.length,framesPerOrigin:mode==='overview'?5:72,records}));
  console.log('Captured '+records.length+' origins and '+records.length*(mode==='overview'?5:72)+' views; awaiting inspection.');
} finally { page?.close(); await closeSession(session); }
