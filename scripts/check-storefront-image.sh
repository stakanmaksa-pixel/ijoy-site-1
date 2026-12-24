#!/usr/bin/env bash
# One disposable container. No app recreation, published ports, uploads or migration services.
set +x
set -euo pipefail
cd /opt/ijoy
rev=c584224f99897bfcdb3ab8b221daa16c08fc7a0e
saved=f541c1eb5f29
stop() { echo "STOP $*"; exit 1; }
[[ -f .env.docker ]] || stop 'Нет .env.docker'
running=$(docker inspect -f '{{.Id}}' ijoy-app-1) || stop 'Не найден ijoy-app-1'
[[ $(docker inspect -f '{{.State.Running}}' "$running") == true ]] || stop 'Проверьте работающий app'
tags=$(docker image inspect -f '{{range .RepoTags}}{{println .}}{{end}}' "$saved") || stop 'Не найден образ f541c1eb5f29'
probe_image=
while IFS= read -r tag; do
  if [[ $tag == ijoy-app:release-c584224f9989-* ]]; then probe_image=$tag; break; fi
done <<< "$tags"
[[ -n $probe_image ]] || stop 'Нет сохранённого тега release-c584224f9989'
[[ $(docker image inspect -f '{{.Id}}' "$probe_image") == "sha256:$saved"* ]] || stop 'Идентификатор образа не совпал'
[[ $(docker image inspect -f '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$probe_image") == "$rev" ]] ||
  stop 'Метка образа не совпала'
for name in "$running" ijoy-postgres-1; do
  [[ $(docker inspect -f '{{if index .NetworkSettings.Networks "ijoy_default"}}yes{{end}}' "$name") == yes ]] ||
    stop 'Проверьте имя сети ijoy_default'
done
bind=$(docker exec "$running" node -e '
const h=process.env.HOSTNAME;
console.log(!h||h==="0.0.0.0"?"any":h==="127.0.0.1"?"loopback":h===require("node:os").hostname()?"auto":"custom")')
[[ $bind == any || $bind == auto || $bind == loopback ]] || stop 'У app особое значение HOSTNAME'
echo "CHECK c584224 $saved live-bind=$bind"
export IJOY_CHECK_IMAGE="$probe_image"
read -r -d '' check <<'NODE' || :
const os=require("node:os"), fs=require("node:fs"), {spawn}=require("node:child_process");
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const env={...process.env,PORT:"3000",NEXT_TELEMETRY_DISABLED:"1"};
const loop="127.0.0.1", service=os.hostname();
const logo="/brand/logo-macbook.svg", photo="/home/iphone-15-pro.webp";
const readOnly="-c default_transaction_read_only=on -c statement_timeout=12000";
const logCodes=new Set();
let errors=0;
const mark=(good,msg)=>{console.log((good?"OK   ":"FAIL ")+msg); if(!good)errors++};
async function get(host,path,ms=20000){
  try{
    const r=await fetch("http://"+host+":3000"+path,{signal:AbortSignal.timeout(ms),redirect:"manual"});
    return {code:r.status,buf:Buffer.from(await r.arrayBuffer())};
  }catch(e){return {code:e.cause?.code||e.name,buf:Buffer.alloc(0)}}
}
async function database(){
  const u=new URL("postgresql://postgres:5432/"+encodeURIComponent(env.PGDATABASE));
  u.username=env.PGUSER;u.password=env.PGPASSWORD;
  u.searchParams.set("schema","public");u.searchParams.set("options",readOnly);
  const db=new (require("pg").Client)({connectionString:u.href,connectionTimeoutMillis:5000});
  try{
    await db.connect();
    const status=await db.query("SHOW transaction_read_only");
    if(status.rows[0].transaction_read_only!=="on")throw new Error();
    const r=await db.query(`SELECT EXISTS (SELECT 1 FROM "Product" p JOIN "Category" c ON p."categoryId"=c.id WHERE c.slug='telefony' AND p.status='PUBLISHED') AS phones`);
    mark(r.rows[0].phones,"DB read-only, published phones");
    return u.href;
  }finally{await db.end().catch(()=>{})}
}
async function probe(url,retry){
  console.log(retry?"TEST HOSTNAME=0.0.0.0":"TEST image defaults");
  if(retry)env.HOSTNAME="0.0.0.0";
  const child=spawn(process.execPath,["server.js"],{env,stdio:["ignore","pipe","pipe"]});
  const done=new Promise(resolve=>child.once("close",resolve));
  child.on("error",e=>logCodes.add(e.code||"spawn failed"));
  const log=b=>{for(const t of b.toString().match(/\b(?:EACCES|EPERM|EROFS|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|MODULE_NOT_FOUND|P\d{4}|TypeError|RangeError|ReferenceError|PrismaClient\w+Error)\b/g)||[])logCodes.add(t)};
  child.stdout.on("data",log);child.stderr.on("data",log);
  try{
    let a,b;
    for(let i=0;i<35;i++){
      [a,b]=await Promise.all([loop,service].map(h=>get(h,"/api/bot/price-import",1200)));
      if(a.code===405||b.code===405||child.exitCode!==null||child.signalCode)break;
      await delay(350);
    }
    mark(a.code===405,"Docker health 127.0.0.1 "+a.code+" (405 expected)");
    mark(b.code===405,"Docker network "+b.code+" (405 expected)");
    if(child.exitCode!==null||child.signalCode)console.log("server exit",child.exitCode,child.signalCode);
    if(retry)return;
    if(a.code!==405&&b.code!==405)return false;
    const host=a.code===405?loop:service;
    const root=await get(host,"/");
    mark(root.code===200&&root.buf.includes(logo),"home + logo HTTP "+root.code);
    for(const file of [logo,photo]){
      const res=await get(host,file);
      mark(res.code===200&&fs.existsSync("public"+file)&&res.buf.equals(fs.readFileSync("public"+file)),file+" HTTP "+res.code);
    }
    if(url){
      const catalog=await get(host,"/catalog?category=telefony");
      mark(catalog.code===200&&catalog.buf.includes(logo)&&catalog.buf.includes("data-card-photo"),"catalog + cards HTTP "+catalog.code);
      const item=await get(host,"/product/iphone-18-pro");
      mark(item.code===200&&item.buf.includes("iPhone 18 Pro"),"product HTTP "+item.code);
    }
    return a.code!==405||b.code!==405;
  }finally{
    child.kill("SIGTERM");
    const timer=setTimeout(()=>child.kill("SIGKILL"),4000);
    await done;
    clearTimeout(timer);
  }
}
async function main(){
  let url;
  try{url=await database()}catch(e){mark(false,"DB "+(e.code||"read-only check failed"))}
  delete env.PGUSER;delete env.PGPASSWORD;delete env.PGDATABASE;
  env.DATABASE_URL=url||"postgresql://offline@127.0.0.1:1/offline";
  if(await probe(url,false))await probe(url,true);
  if(logCodes.size)console.log("Codes:",[...logCodes].join(" "));
  console.log("CHECK END, failures="+errors);
  process.exitCode=errors?1:0;
}
main().catch(e=>{console.log("CHECK interrupted",e.code||e.name);process.exitCode=1});
NODE

# Independent project and external network. Supply only the database parameters
# already in use for this shop. Do not copy the application secrets or log URLs.
result=0
docker compose --env-file .env.docker -p "ijoycheck$$" -f - run --rm --no-deps --pull never -T --interactive=false probe node -e "$check" <<'YAML' || result=$?
services:
  probe:
    image: ${IJOY_CHECK_IMAGE:?missing image}
    environment:
      PGUSER: ${POSTGRES_USER:-ijoy}
      PGPASSWORD: ${POSTGRES_PASSWORD:?missing db setting}
      PGDATABASE: ${POSTGRES_DB:-ijoy}
      PGOPTIONS: "-c default_transaction_read_only=on -c statement_timeout=12000"
    cap_drop: [ALL]
    security_opt: ["no-new-privileges:true"]
    mem_limit: 480m
    cpus: 0.75
    networks: [check]
networks:
  check:
    external: true
    name: ijoy_default
YAML
[[ $(docker inspect -f '{{.Id}}' ijoy-app-1) == "$running" ]] || stop 'Идентификатор основного app изменился'
echo "LIVE app unchanged, probe exit=$result"
exit "$result"
