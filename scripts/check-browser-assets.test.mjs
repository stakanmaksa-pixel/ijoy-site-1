import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { verify, dependencies } from './check-browser-assets.mjs';

const page = '<img src="/brand/logo-macbook.svg"><script src="/_next/static/chunks/shared.js" async></script><link rel="stylesheet" href="/_next/static/chunks/site.css">';
const payloads = { 'shared.js':'void 0;', 'site.css':'html{}', 'cart.js':'void 1;' };

async function fixture(t) {
  const root = await fs.mkdtemp(join(tmpdir(), 'ijoy-assets-'));
  const names = Object.keys(payloads);
  t.after(async () => {
    for (const n of names) await fs.unlink(join(root,n));
    await fs.rmdir(root);
  });
  for (const name of names) await fs.writeFile(join(root,name),payloads[name],{flag:'wx'});
  const calls = [];
  const request = async (url,opt) => {
    const target = new URL(url);
    assert.equal(target.origin, 'http://127.0.0.1:3000');
    assert.equal(opt.redirect,'error');
    calls.push(target.pathname);
    if(!target.pathname.startsWith('/_next/static/chunks/')){
      const extra = target.pathname==='/cart'?'<script>const text = "Страница не найдена";</script>'+'<script src="/_next/static/chunks/cart.js"></script>':'';
      return new Response(page+extra,{headers:{'content-type':'text/html; charset=utf-8'}});
    }
    const name=target.pathname.split('/').pop();
    assert(Object.hasOwn(payloads,name));
    return new Response(payloads[name],{headers:{'content-type':name.endsWith('.css')?'text/css':'application/javascript; charset=UTF-8'}});
  };
  return {root,request,calls};
}

test('A healthy HTML response cannot override a missing app chunk', async t=>{
  const kit=await fixture(t);
  for(const phase of ['live','isolated']){
    const request=(u,o)=>u.endsWith('cart.js')?new Response('Internal Server Error',{status:500}):kit.request(u,o);
    await assert.rejects(verify(phase,{...kit,request}),/HTTP 500.+cart\.js/);
  }
});
test('Both phases verify identical bytes. Repeated links only need one check', async t=>{
  const kit=await fixture(t);
  const a=await verify('isolated',kit);
  assert(!kit.calls.includes('/product/iphone-17'));assert(kit.calls.includes('/_next/static/chunks/cart.js'));
  kit.calls.length=0;
  const b=await verify('live',kit);
  assert.equal(a,b);
  assert(kit.calls.includes('/cart')&&kit.calls.includes('/product/iphone-17'));
  assert.equal(kit.calls.filter(p=>p.endsWith('shared.js')).length,1);
  assert.equal(b.trim().split('\n').length,3);
  assert(b.trim().split('\n').every(s=>/^[a-z]+\.(js|css)\t[a-f0-9]{64}$/.test(s)));
});
test('Reject empty content, other MIME, stale payloads and unhealthy documents', async t=>{
  const kit=await fixture(t);
  for (const [part,content,type,error] of [
    ['shared.js','','text/javascript',/Пустой/],['shared.js','void 0;','text/html',/тип файла/],
    ['site.css','a{}','text/css',/отличается/], ['/cart','<html>Unexpected</html>','text/html',/страница/],
    ['/cart',page.replace('shared.js','other.js'),'text/html',/ENOENT/]
  ]){
    const request=(u,o)=>u.endsWith(part)?new Response(content,{headers:{'content-type':type}}):kit.request(u,o);
    await assert.rejects(verify('live',{...kit,request}),error);
  }
  await assert.rejects(verify('unknown',kit),/Ожидался этап/);
});
test('Only safe build names can enter a manifest. No fallback to external URLs',()=>{
  assert.deepEqual([...dependencies(page+page)],['shared.js','site.css']);
  assert.throws(()=>dependencies(page.replace('shared.js','../test.js')),/формат/);
  assert.throws(()=>dependencies(page.replace('/_next/static/chunks/shared.js','https://invalid.local/x.js')),/ссылок/);
  assert.throws(()=>dependencies(page.replace('site.css','site.js')),/формат/);
  assert.throws(()=>dependencies('<!-- '+page+' -->'),/ссылок/);
});
