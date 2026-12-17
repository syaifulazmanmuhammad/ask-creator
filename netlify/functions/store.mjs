import {getStore} from '@netlify/blobs'
import {getUser,getSettings} from '@netlify/identity'
import {serve} from '../../service.mjs'
export const config={path:'/api/*'}
export default async function handler(request){
 try{
 return await serve(request,{
  owner:Netlify.env.get('ASK_OWNER_ID')?.trim(),
  inviteOnly:async()=> (await getSettings()).disableSignup,
  user:async()=> (await getUser())?.id,
  store:getStore({name:'ask-creator-v1',consistency:'strong'})
 })
 }catch{return new Response(null,{status:503,headers:{'Cache-Control':'no-store'}})}
}
