import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {serve} from './service.mjs'
import {validate} from './web/schema.mjs'
import {build} from 'esbuild'
const read=f=>readFileSync(f,'utf8')
const profile={name:'A',bio:'',store:'S',tiktok:'test',shopee:'',photo:''}
const item={title:'Test',photo:'',art:-1,shop:'https://shopee.com.my/product/0/0?sample=1%2F2&b=3',mall:'https://vt.tiktok.com/ExampleOnly/?sample=a+b',video:'https://www.tiktok.com/@test/video/1234567890123456789'}
const draft={profile,items:[item]},body={draft,version:'0'}
function fixture(inviteOnly=async()=>true){
 let row=null
 const store={getWithMetadata:async()=>structuredClone(row),setJSON:async(k,data,opts)=>{
 if(row?opts.onlyIfMatch!==row.etag:!opts.onlyIfNew)return {modified:false}
 row={data,etag:data.version}
 return {modified:true}
 }}
 return async(path,data,id='a',owner='a',origin='https://pilot.invalid')=>serve(new Request('https://pilot.invalid/api/'+path,{method:data?'POST':'GET',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(data)}),{user:async()=>id,owner,store,inviteOnly})
}
test('official identity, logo, BM/EN, footer and canonical onboarding',()=>{
 const credit='Powered by ASK Environment, an initiative by Alumacare.'
 for(const f of ['web/index.html','docs/index.html','web/app.mjs'])assert.ok(read(f).includes(credit)&&read(f).includes('ASK Creator'))
 const app=read('web/app.mjs')
 for(const value of ['Bina kedai anda sendiri','Build your own storefront','Hanya jika','Only if','href="__HUB__"','id="bm"','id="en"','<img src="/192.png"'])assert.ok(app.includes(value),value)
 assert.deepEqual(readFileSync('docs/192.png'),readFileSync('web/192.png'))
 const m=JSON.parse(read('web/app.webmanifest'))
 assert.equal(m.name,'ASK Creator');assert.equal(m.display,'standalone')
 for(const i of m.icons)assert.equal(readFileSync('web'+i.src).readUInt32BE(16),parseInt(i.sizes))
 assert.ok(m.icons.some(i=>i.purpose==='maskable'))
 assert.ok(read('netlify.toml').includes('node --test && node build.mjs'))
})
test('production auth browser and server bundle',async()=>{
 for(const [file,platform] of [['identity.mjs','browser'],['netlify/functions/store.mjs','node']]){
 const result=await build({entryPoints:[file],platform,format:'esm',bundle:true,write:false})
 assert.ok(result.outputFiles[0].contents.length>100)
 }
})
test('fail closed for missing owner, invalid session, cross-origin and foreign tenant',async()=>{
 const api=fixture()
 for(const [user,owner] of [[null,'a'],['b','a'],['a','']]){
 for(const [path,payload] of [['draft'],['save',body],['publish',{version:'0',confirm:true}],['unpublish',{version:'0',confirm:true}]])
 assert.equal((await api(path,payload,user,owner)).status,401)
 }
 assert.equal((await api('save',body,'a','a','https://other.invalid')).status,403)
 assert.equal((await api('other',body)).status,404)
})
test('strict import, URL, image and credit rules',async()=>{
 const api=fixture()
 const bad=[{...draft,footer:'x'},{...draft,profile:{...profile,id:'x'}},
 ...[{cta:'x'},{logo:'x'},{photo:'data:image/svg+xml,abc'},{shop:'javascript:alert(1)'},{mall:'https://vt.tiktok.com.evil.test/abc'},{shop:'https://s.shopee.com.my@evil.test/a'},{video:'https://www.tiktok.com/@other/video/1234567890123456789'},{video:'https://www.tiktok.com/@test'},{video:item.mall}].map(x=>({profile,items:[{...item,...x}]}))]
 for(const d of bad){
 assert.throws(()=>validate(d))
 assert.equal((await api('save',{...body,draft:d})).status,422)
 }
 assert.equal((await api('save',{...body,credit:'x'})).status,422)
 assert.equal((await api('save',{...body,owner:'b'})).status,422)
 assert.equal((await api('save',{...body,draft:{profile,items:[{...item,photo:'data:image/jpeg;base64,/9j/AA=='}]}})).status,422)
})
test('two concurrent saves, explicit confirmation, replay resistance and published isolation',async()=>{
 const api=fixture()
 const writes=await Promise.all([api('save',body),api('save',body)])
 assert.deepEqual(writes.map(x=>x.status).sort(),[200,409])
 const version=(await (await api('draft')).json()).version
 assert.deepEqual(await (await api('catalog')).json(),{published:null})
 for(const payload of [{version,confirm:false},{version,confirm:true,footer:'x'}])assert.equal((await api('publish',payload)).status,422)
 const next=await (await api('publish',{version,confirm:true})).json()
 assert.equal((await api('publish',{version,confirm:true})).status,409)
 assert.equal((await api('save',{version:next.version,draft:{profile,items:[]}})).status,200)
 assert.deepEqual(await (await api('catalog',undefined,null)).json(),{published:draft})
})
test('invite-only required and withdrawal keeps private draft',async()=>{
 for(const policy of [async()=>false,async()=>undefined,null]){
 const blocked=fixture(policy)
 for(const [key,data] of [['save',body],['draft'],['publish',{confirm:true}],['unpublish',{confirm:true}]])assert.equal((await blocked(key,data)).status,403)
 }
 const api=fixture()
 const {version}=await (await api('save',body)).json()
 const published=await (await api('publish',{version,confirm:true})).json()
 assert.equal((await api('unpublish',{...published,confirm:false})).status,422)
 assert.equal((await api('unpublish',{...published,confirm:true})).status,200)
 assert.equal((await (await api('catalog')).json()).published,null)
 assert.deepEqual((await (await api('draft')).json()).draft,draft)
})
