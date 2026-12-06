// Measure visible sky and roof glowworms in a frozen, registered game frame.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const [address, destination, shot='golden/14-market', layout='d'] = process.argv.slice(2);
if (!address || !destination) throw Error('Expected <frozen game URL> <output> [shot] [layout]');
const out=resolve(destination), session='mossgate-vault-'+process.pid;
if (existsSync(join(out,'probe.json'))) throw Error('An existing probe already uses this directory');
mkdirSync(out,{recursive:true});
let page;
function probe(receipt) {
  const {engine,world}=window.__mg, camera=engine.camera, renderer=engine.renderer;
  engine.resize();
  camera.position.fromArray(receipt.position); camera.quaternion.fromArray(receipt.orientation);
  camera.fov=receipt.fov;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  const sky=world.sky.mesh, worms=world.glowworms;
  const originalShader=sky.material.fragmentShader, originalSky=sky.visible, originalWorms=worms.visible;
  const cameraMask=camera.layers.mask, skyMask=sky.layers.mask;
  const canvas=document.createElement('canvas'), src=renderer.domElement;
  canvas.width=src.width; canvas.height=src.height;
  if(canvas.width!==receipt.width || canvas.height!==receipt.height) throw Error('Diagnostic framebuffer differs from the registered view');
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const picture=()=>{
    engine.render(0);
    ctx.drawImage(src,0,0);
    return ctx.getImageData(0,0,canvas.width,canvas.height).data;
  };
  const difference=(a,b)=>{
    let changed=0, firstRow=canvas.height, lastRow=-1;
    for(let i=0;i<a.length;i+=4) if(a[i]!==b[i] || a[i+1]!==b[i+1] || a[i+2]!==b[i+2]) {
      const row=Math.floor(i/4/canvas.width);
      firstRow=Math.min(firstRow,row); lastRow=row; changed++;
    }
    return {changed,firstRow:changed?firstRow:null,lastRow:changed?lastRow:null};
  };
  const colour=value=>{
    sky.material.fragmentShader='void main(){gl_FragColor=vec4('+value+',1.0);}';
    sky.material.needsUpdate=true;
    return picture();
  };
  try {
    const ordinary=picture();
    worms.visible=false;
    const glowworms=difference(ordinary,picture());
    sky.visible=true;
    const skyThroughRoof=difference(colour('10.0,0.0,10.0'),colour('0.0,10.0,10.0'));
    camera.layers.set(30); sky.layers.enable(30);
    const skyOnly=difference(colour('10.0,0.0,10.0'),colour('0.0,10.0,10.0'));
    return {width:canvas.width,height:canvas.height,glowworms,skyThroughRoof,skyOnly,
      bundle:document.querySelector('script[type="module"][src]').src};
  } finally {
    camera.layers.mask=cameraMask;sky.layers.mask=skyMask;
    sky.material.fragmentShader=originalShader;sky.material.needsUpdate=true;
    sky.visible=originalSky;worms.visible=originalWorms;
  }
}
try {
  const shooter=fileURLToPath(new URL('../media/shoot.mjs',import.meta.url));
  execFileSync(process.execPath,[shooter,'--workers','1','--view',layout,'--url',address,'--out',out,'--receipts',shot],
    {env:{...process.env,MEDIA_SESSION:session,MEDIA_KEEP:'1'},stdio:'inherit'});
  page=await connect(await browserUrlAsync(session));
  const receipt=readFileSync(join(out,shot+'-'+layout+'.json'));
  const registered=JSON.parse(receipt);
  await page.viewport(registered.width,registered.height,1);
  const data=await page.eval('('+probe+')('+JSON.stringify(registered)+')',90000);
  const bytes=await fetch(data.bundle);
  if(!bytes.ok || data.skyOnly.changed!==data.width*data.height) throw Error('Sky positive control failed or production bundle missing');
  const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
  const report={shot,layout,...data,bundle:new URL(data.bundle).pathname,
    bundleSha256:digest(Buffer.from(await bytes.arrayBuffer())),cameraSha256:digest(receipt),camera:JSON.parse(receipt)};
  writeFileSync(join(out,'probe.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({skyThroughRoof:data.skyThroughRoof,skyOnly:data.skyOnly,glowworms:data.glowworms}));
} finally {page?.close();await closeSession(session);}
