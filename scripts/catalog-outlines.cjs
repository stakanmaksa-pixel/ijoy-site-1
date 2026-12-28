// Layout geometry for known, solid, near-white product canvases. No photo is
// rewritten. Use edge-connected whitespace, plus reviewed open spaces in straps.
// From the repo root, run node scripts/catalog-outlines.cjs after changing seed art.
const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");
const { createHash } = require("node:crypto");

// These close-ups touch the top or bottom of their canvas. White glass is
// connected to the background there, but each row has a single solid body.
const closeUps = new Set([
  "iphone-14/restore-b32d2802b5-02.webp",
  "iphone-16-plus/restore-c21a78fbaf-03.webp",
  "iphone-16-pro-max/restore-a6ca59e6ca-02.webp",
  "iphone-16-pro-max/restore-a6ca59e6ca-03.webp",
  "iphone-16-pro/restore-e5f8942331-02.webp",
  "iphone-16-pro/restore-e5f8942331-03.webp",
  "iphone-16/restore-962e0969aa-03.webp",
  "iphone-16e/restore-1e767f579b-02.webp",
  "iphone-17e/restore-87482fbd90-03.webp",
]);

// Fraction of the canvas above the hinge, where each earbud is separate.
const caseTop = new Map([
  ["september-2026/airpods-5.jpg", .338],
  ["audio/airpods-5-usbc.jpg", 0],
  ["audio/airpods-5-wireless.jpg", .31],
  ["audio/airpods-4-anc.jpg", .356],
  ["audio/airpods-4.jpg", 0],
  ["audio/airpods-pro-2.jpg", .35],
  ["audio/airpods-pro-3.jpg", .36],
]);
const lightShells = new Set([
  "audio/earpods-usb-c.jpg",
  "gaming-lifestyle/meta-quest-3-v3.jpg",
  "september-2026/huawei-freeclip-2-feather-sand-white.jpg",
  "watches-tablets/samsung-galaxy-watch-9-cream-40mm.png",
  "watches-tablets/samsung-galaxy-watch8-silver.png",
]);
const openings = new Map([
  ["apple-watches/apple-watch-series-11-silver.png", [[.56,.5]]],
  ["gaming-lifestyle/whoop.jpg", [[.5,.5]]],
  ["gaming-lifestyle/marshall-kilburn-iii.png", [[.48,.33]]],
  ["gaming-lifestyle/marshall-middleton.jpg", [[.88,.35]]],
  ["gaming-lifestyle/meta-quest-3-v3.jpg", [[.18,.37]]],
  ["gaming-lifestyle/meta-quest-3s-v2.jpg", [[.69,.2],[.52,.2]]],
]);

function reduceLine(points, start, end, keep) {
  const [x,y] = points[start], dx = points[end][0]-x, dy = points[end][1]-y;
  const length = dx*dx+dy*dy;
  let max = 0.9, at = -1;
  for (let i=start+1;i<end;i++) {
    const a=points[i][0]-x, b=points[i][1]-y;
    const t=length ? Math.min(1,Math.max(0,(a*dx+b*dy)/length)) : 0;
    const distance=(a-dx*t)**2+(b-dy*t)**2;
    if (distance>max) { max=distance; at=i; }
  }
  if (at!==-1) {
    reduceLine(points,start,at,keep);
    keep.push(points[at]);
    reduceLine(points,at,end,keep);
  }
}

function outline({data,info:{width:w,height:h}}, name) {
  const split = caseTop.get(name);
  const ultra=name.startsWith("apple-watches/apple-watch-ultra-4-") && w===752 && h===720;
  const glasses=/^meta-photo\/rayban-(headliner-gen2|skyler-gen[12]|wayfarer-gen2)\.png$/.test(name) && w===720 && h===386;
  // Keep the white highlights on the shells. The four dark glasses share
  // a grey studio reflection below the rim. It is not part of the frame.
  let white=242;
  if(glasses) white=155;
  else if(ultra) white=235;
  else if(name==="september-2026/airpods-5.jpg" || name==="audio/airpods-5-usbc.jpg" || name==="audio/airpods-5-wireless.jpg") white=247;
  else if(split!==undefined || lightShells.has(name)) white=252;
  const tolerance=glasses || ultra ? 24 : 8;
  const size=w*h, edge=w+1;
  const corners = [0,w-1,size-w,size-1];
  if (!corners.every(i=>data[i*4+3]>230 && Math.min(data[i*4],data[i*4+1],data[i*4+2])>=236)) return;
  const outside=new Uint8Array(size), queue=new Int32Array(size);
  let head=0, tail=0;
  function visit(i) {
    if(outside[i]) return;
    const o=4*i;
    const r=data[o],g=data[o+1],b=data[o+2],min=Math.min(r,g,b);
    // Bright or white highlights inside a device must stay completely opaque.
    if(min<white || Math.max(r,g,b)-min>tolerance) return;
    outside[i]=1;
    queue[tail++]=i;
  }
  for (let x=0;x<w;x++){visit(x);visit(size-w+x);}
  for (let y=0;y<size;y+=w){visit(y);visit(y+w-1);}
  const gaps=ultra ? [[.61,.5]] : glasses ? [[.36,.33]] : openings.get(name);
  for (const [x,y] of gaps ?? []) visit(Math.floor(y*h)*w+Math.floor(x*w));
  while(head<tail) {
    const i=queue[head++];
    if(i>=w) visit(i-w);
    if(i<size-w) visit(i+w);
    if(i%w) visit(i-1);
    if(i%w<w-1) visit(i+1);
  }
  if(tail<size*.012 || tail>size*.975) return;
  if(closeUps.has(name) || split!==undefined) {
    function seal(left,right) {
      while(left<right && outside[left]) left++;
      while(right>left && outside[right]) right--;
      if(left<right) outside.fill(0,left,right+1);
    }
    for(let y=0;y<h;y++) {
      const start=y*w, mid=start+Math.floor(w/2);
      if(split!==undefined && y<h*split) {
        seal(start,mid-1);
        seal(mid,start+w-1);
      } else {
        seal(start,start+w-1);
      }
    }
  }
  // Trace the remaining connected regions clockwise, including side views.
  const next = new Map();
  function line(a,b) { if(!next.has(a)) next.set(a,[]); next.get(a).push(b); }
  for(let i=0;i<size;i++) {
    if(outside[i])continue;
    const y=Math.floor(i/w), x=i%w, k=i+y;
    if(!y||outside[i-w]) line(k,k+1);
    if(x===w-1||outside[i+1]) line(k+1,k+edge+1);
    if(y===h-1||outside[i+w]) line(k+edge+1,k+edge);
    if(!x||outside[i-1]) line(k+edge,k);
  }
  const paths=[];
  while(next.size) {
    const first=next.keys().next().value;
    let cur=first,area=0;
    const points=[];
    do {
      const row=next.get(cur), v=row.pop();
      if(!row.length)next.delete(cur);
      const x=cur%edge, y=Math.floor(cur/edge);
      points.push([x,y]);
      area+=x*Math.floor(v/edge)-y*(v%edge);
      cur=v;
    } while(cur!==first);
    // Counterclockwise inner rings preserve the gaps in straps and handles.
    if(Math.abs(area)<size*.00025)continue;
    points.push(points[0]);
    const keep=[points[0]];
    reduceLine(points,0,points.length-1,keep);
    if(keep.length>2)paths.push('M'+keep.join(' ')+'Z');
  }
  const d=paths.join('');
  if(!d||d.length>18000)return;
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'"><path fill="white" d="'+d+'"/></svg>\n';
}

async function main(){
  const output = "public/catalog/outlines";
  fs.mkdirSync(output,{recursive:true});
  const map={};
  for(const [root,prefix] of [['prisma/seed-photos','/uploads/products/'],['public/catalog/product-photos','/catalog/product-photos/']]){
    for(const rel of fs.readdirSync(root,{recursive:true}).sort()){
      const name=rel.replaceAll('\\','/');
      if(!/\.(jpg|webp|png|jpeg)$/i.test(name))continue;
      if(name.startsWith('iphone-14/') && name.endsWith('-01.webp'))continue;
      const image=sharp(path.join(root,rel));
      const meta=await image.metadata();
      if(meta.hasAlpha && name!=='apple-original/mac-studio-hero-202503.png') {
        const {data}=await image.clone().extract({top:0,left:0,width:1,height:1}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
        if(data[3]<200) continue;
      }
      const result=await image.resize({width:980,height:980,fit:'inside',withoutEnlargement:true}).toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true});
      // This transparent Apple image has two small white wedges under the foot.
      const shape=name==='apple-original/mac-studio-hero-202503.png'
        ? '<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="1440" viewBox="0 0 1440 1440"><path fill="white" d="M302 514H1138V886H1086L1035 919Q1029 923 1005 923H435Q411 923 405 919L354 886H302Z"/></svg>\n'
        : name==='iphone-16e/official-96cd95f451-03.webp' && meta.width===1400 && meta.height===891
          ? '<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="891" viewBox="0 0 1400 891"><path fill="white" d="M132 450L736 108L1267 200L1265 364L700 748L135 625Z"/></svg>\n'
          : outline(result,name);
      if(!shape) continue;
      const key=createHash('sha256').update(shape).digest('hex').slice(0,16);
      fs.writeFileSync(path.join(output,key+'.svg'),shape);
      map[prefix+name]=key;
    }
  }
  fs.writeFileSync('src/lib/catalogOutlines.json',JSON.stringify(map,null,2)+'\n');
  console.log(Object.keys(map).length,'assets,',new Set(Object.values(map)).size,'distinct contours');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
