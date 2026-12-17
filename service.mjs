import {validate,exact,check} from './web/schema.mjs'
import {randomUUID} from 'node:crypto'
const reply=(status,data={})=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
// A single ETag protects both snapshots from lost updates. Only published is projected publicly.
export async function serve(req,{user,owner,store,inviteOnly}){
 const path=new URL(req.url).pathname
 const pub=path==='/api/catalog'
 const write=['/api/save','/api/publish','/api/unpublish'].includes(path)
 if(!pub&&!write&&path!=='/api/draft')return reply(404)
 if(req.method!==(write?'POST':'GET'))return reply(405)
 if(write&&(req.headers.get('origin')!==new URL(req.url).origin||req.headers.get('content-type')!=='application/json'))return reply(403)
 if(!pub&&(!owner||await user()!==owner))return reply(401)
 if(!pub&&(!inviteOnly||await inviteOnly()!==true))return reply(403)
 const row=await store.getWithMetadata('catalog-v1',{type:'json'})
 const state=row?.data??{draft:null,published:null,version:'0'}
 if(pub)return reply(200,{published:state.published})
 if(!write)return reply(200,{draft:state.draft,version:state.version})
 let body
 try{
 const raw=await req.text()
 if(Buffer.byteLength(raw)>2100000)return reply(413)
 body=JSON.parse(raw)
 if(path==='/api/save'){
 exact(body,['version','draft'])
 validate(body.draft,true)
 for(const record of [body.draft.profile,...body.draft.items]){
 if(record.photo){
 const bytes=Buffer.from(record.photo.split(',')[1],'base64')
 check(bytes.length>40 && bytes[0]===255&&bytes[1]===216&&bytes.at(-2)===255&&bytes.at(-1)===217)
 }
 }
 }else{
 exact(body,['version','confirm'])
 check(body.confirm===true&&state.draft)
 }
 }catch{return reply(422)}
 if(body.version!==state.version)return reply(409)
 const next={...state,version:randomUUID()}
 if(path==='/api/save')next.draft=body.draft
 else next.published=path==='/api/unpublish'?null:state.draft
 const result=await store.setJSON('catalog-v1',next,row?{onlyIfMatch:row.etag}:{onlyIfNew:true})
 return result.modified?reply(200,{version:next.version}):reply(409)
}
