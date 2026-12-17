import * as auth from './auth.mjs'
const local=__LOCAL__
import {validate,fields,links,validLink,check} from './schema.mjs'
import {names,pic} from './art.mjs'
const $=s=>document.querySelector(s),main=$('main'),dialog=$('dialog')
const esc=x=>String(x).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const labels=['Nama paparan','Nama kedai','Bio','Nama pengguna TikTok','Nama pengguna Shopee']
const acts=['Shopee','TikTok Shop','Ulasan Saya']
const blank=()=>({photo:'',title:'',art:-1,shop:'',mall:'',video:''})
const seed={profile:{name:'Creator Demo',store:'Kedai Demo',bio:'Pilihan harian untuk rumah & gaya hidup.',tiktok:'creator_demo',shopee:'kedai_demo',photo:''},items:names.map((title,art)=>({...blank(),title,art}))}
let version='0',sampleMode=false
let draft,idx=0,timer,loading=0
async function api(key,data){
 const r=await fetch('/api/'+key,{method:data?'POST':'GET',cache:'no-store',headers:{...key==='catalog'?{}:await auth.headers(),...data?{'Content-Type':'application/json'}:{}},body:data?JSON.stringify(data):undefined})
 if(r.status===401){throw Object.assign(Error(t('Sesi pemilik diperlukan. Sila log masuk semula.','Sign in as owner again.')),{status:401})}
 check(r.status!==403,t('Aktifkan Invite only dan semak akses pemilik.','Enable Invite only and check owner access.'))
 check(r.status!==409,t('Draf lebih baharu tersedia. Muat semula sebelum menyunting.','Newer draft exists. Reload before editing.'))
 check(r.status!==413,t('Gambar terlalu besar. Kurangkan saiz.','Images too large. Reduce size.'))
 check(r.ok,t('Gagal menyimpan atau membaca data.','Unable to save or read data.'))
 return r.json()
}
async function save(){
 check(!loading,t('Tunggu gambar siap.','Wait for images to finish.'))
 validate(draft,true)
 version=(await api('save',{version,draft})).version
}
function tell(s){let el=dialog.open?$('#msg'):$('[role=status]');el.textContent=translate(s);clearTimeout(timer);timer=setTimeout(()=>el.textContent='',5000)}
function safe(fn){return async e=>{try{await fn(e)}catch(err){tell(err.name==='QuotaExceededError'?t('Storan penuh. Kurangkan gambar.','Storage full. Use fewer images.'):err.message)}}}
function click(id,fn){$('#'+id).onclick=safe(fn)}
function btn(id,t,c='alt'){return '<button type="button" id="'+id+'" class="'+c+'">'+t+'</button>'}
function modal(html){$('#inside').innerHTML=html+'<p id="msg" role="alert" class="warn"></p>';$('#inside h2').id='dialogTitle';$('#close').ariaLabel=t('Tutup','Close');dialog.showModal()}
click('close',()=>dialog.close())
function avatar(p){return '<aside>'+(p.photo?'<img alt="" src="'+esc(p.photo)+'">':esc(p.name.slice(0,2)))+'</aside>'}
function image(i,n){return !i.photo&&i.art>=0?pic(i.art,false).replace('</picture>','<b>P'+(n+1)+'</b></picture>'):'<picture>'+(i.photo?'<img alt="" src="'+esc(i.photo)+'">':'<svg viewBox="0 0 100 100"><path d="M25 70L43 45L55 58L64 49L78 70Z" fill="#759386"/><circle cx="62" cy="36" r="7" fill="#759386"/></svg>')+'<b>P'+(n+1)+'</b></picture>'}
function icon(k){
 const cart='<path d="M1 3h3l3 13h13l3-11H5M9 20h.2m9 0h.2" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round"/>'
 return '<svg aria-hidden="true" viewBox="0 0 24 24">'+(k==='video'?'<circle cx="12" cy="12" r="11" fill="#103f36"/><path fill="#e0eba1" d="M9 6l9 6-9 6Z"/>':cart+(k==='shop'?'<text x="10" y="14" font-size="10" fill="white">S</text>':'<path d="M15 7v5a2 2 0 1 1-2-2M15 7q1 2 4 2" stroke="#42ffff" stroke-width="2" fill="none" style="filter:drop-shadow(1px 0 #ff2258)"/>'))+'</svg>'
}
function card(i,n,preview=false){
 const sample=!preview&&sampleMode&&i.art>=0&&!links.some(k=>i[k])
 return '<figure>'+image(i,n)+'<figcaption>'+esc(i.title||t('Tajuk produk','Product title'))+'</figcaption>'+links.map((k,j)=>{
 if(!sample&&!i[k])return ''
 const text=icon(k)+(j===2?t('Ulasan Saya','My review'):acts[j])
 return sample||preview?'<button disabled class="'+k+'">'+text+'</button>':'<a class="'+k+'" target="_blank" rel="noopener noreferrer sponsored" href="'+esc(i[k])+'" aria-label="'+acts[j]+' · '+esc(i.title)+'">'+text+'</a>'
 }).join('')+'</figure>'
}
function storefront(d,preview=false){
 branding()
 validate(d,true)
 const p=d.profile
 $('header').innerHTML='<nav><b>✳ &nbsp; '+esc(p.store.toUpperCase())+' · '+(preview?t('DRAF','DRAFT'):sampleMode?'DEMO':'ASK Creator')+'</b>'+btn('edit',preview?t('Kembali','Back'):'Studio ›','')+'</nav><section>'+avatar(p)+'<div><h1>'+esc(p.name)+'</h1><p>'+esc(p.bio)+'</p><p>'+[p.tiktok?'TikTok @'+esc(p.tiktok):'',p.shopee?'Shopee @'+esc(p.shopee):''].filter(Boolean).join(' · ')+'</p></div></section>'
 $('#bar').innerHTML=''
 main.innerHTML='<div class="row"><h2>'+t('Pilihan saya','My picks')+'</h2><em>'+d.items.length+' '+t('produk ↓','products ↓')+'</em></div><p class="note">'+(preview?t('Pratonton draf · Semua butang dinyahaktifkan.','Draft preview · All buttons disabled.'):sampleMode?'Contoh sahaja · Butang produk tidak aktif.':'')+'</p><article>'+d.items.map((i,n)=>card(i,n,preview)).join('')+'</article><p class="note">'+t('Saya mungkin menerima komisen jika anda membeli melalui pautan di sini.','I may earn a commission from purchases through these links.')+'</p>'+''
 main.scrollTop=0
 click('edit',()=>{if(preview)studio();else location.hash='studio'})

}

function branding(){
 const footer=$('footer')
 footer.innerHTML='<a class="official" id="official" rel="noreferrer" href="__HUB__"><img src="/192.png" alt=""><strong>ASK Creator</strong><span>'+t('Bina kedai anda sendiri','Build your own storefront')+' →</span></a><div>Powered by ASK Environment, an initiative by Alumacare.</div>'
}
function chooser(){
 modal(`<h2>ASK Creator</h2>
 <label>${t('AI pilihan','AI assistant')}<select id="ai"><option>Claude</option><option>ChatGPT</option></select></label>
 <label>${t('Gaya kedai','Store style')}<select id="tone"><option>${t('Mesra','Friendly')}</option><option>${t('Profesional','Professional')}</option><option>${t('Minimalis','Minimal')}</option></select></label>
 <p>${t('Tampal arahan dalam AI. Salin jawapan JSON dan kembali ke Studio. Tiada sambungan MCP.','Paste the prompt in your AI. Copy its JSON response and return to Studio. No MCP connection.')}</p>
 <a id="launch" target="_blank" rel="noopener noreferrer"></a>
 ${btn('copy',t('Salin arahan sahaja','Copy prompt only'),'wide alt')}
 <details><summary>${t('Lihat arahan dan templat','View prompt and template')}</summary><textarea id="prompt" readonly aria-label="Prompt"></textarea>${btn('download',t('Muat turun templat JSON','Download JSON template'),'wide alt')}</details>
 <label>${t('Tampal jawapan JSON','Paste JSON response')}<textarea id="answer" placeholder='{"profile": …, "items": […]}'></textarea></label>
 ${btn('apply',t('Semak dan import ke draf','Review and import draft'),'wide lime')}`)
 const template=JSON.stringify({profile:{...seed.profile,name:'',store:'',bio:'',tiktok:'',shopee:''},items:[blank()]},null,2)
 function update(){
 const name=$('#ai').value
 $('#launch').textContent=t('Salin & buka ','Copy & open ')+name+' ›'
 $('#launch').href=name==='Claude'?'https://claude.ai/new':'https://chatgpt.com/'
 $('#prompt').value=name+', ASK Creator · '+t('Ubah data kedai sahaja. Hanya jika saya minta ubah atau buang penjenamaan ASK, jelaskan bahawa templat rasmi tidak menyokongnya dan tawarkan bantuan menukar nama kedai, profil atau produk. Untuk permintaan biasa, ','Edit store data only. Only if I ask to change or remove ASK branding, explain the official template does not support that and offer to customize my store name, profile or products instead. For ordinary requests, ')+$('#tone').value+' · '+t('Bantu saya sediakan kedai. Tanya nama (36 aksara), kedai (35), bio (95), nama pengguna tanpa @ dan tajuk (42) setiap produk. Minta pautan pilihan produk Shopee Malaysia, TikTok Shop dan video TikTok sendiri. Kekalkan setiap URL termasuk query. Jangan reka data. Beri JSON sahaja tanpa Markdown, ikut templat tepat, photo kosong dan art -1. Maksimum 24 produk.','Help set up a shop. Ask for display name (36 characters), store (35), bio (95), usernames without @ and product titles (42). Ask for optional Shopee Malaysia, TikTok Shop and own TikTok video links. Keep each exact URL including query. Never fabricate data. Return JSON only without Markdown using this exact template, empty photo and art -1. Up to 24 products.')+'\n'+template
 }
 $('#ai').onchange=$('#tone').onchange=update;update()
 async function copy(){try{await navigator.clipboard.writeText($('#prompt').value);tell(t('Disalin.','Copied.'))}catch{$('#inside details').open=true;$('#prompt').select();tell(t('Pilih Salin pada peranti anda.','Select Copy on your device.'))}}
 click('copy',copy);click('launch',copy)
 click('download',()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([template],{type:'application/json'}));a.download='kedai.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)})
 click('apply',()=>reviewImport($('#answer').value))
}
function reviewImport(raw){
 check(raw.length<220000,t('Fail terlalu besar.','File too large.'))
 let value;try{value=JSON.parse(raw)}catch{throw Error(t('JSON tidak sah.','Invalid JSON.'))}
 validate(value)
 dialog.close()
 modal('<h2>'+t('Ganti draf semasa?','Replace current draft?')+'</h2><p>'+esc(value.profile.store)+' · '+value.items.length+' '+t('produk','products')+'</p><p>'+t('Semak pautan sebelum terbit. Draf tersimpan kekal sehingga anda menyimpan semula.','Check links before publishing. Saved draft stays intact until you save again.')+'</p>'+btn('accept',t('Import ke draf','Import draft'),'wide'))
 click('accept',()=>{draft=value;idx=0;dialog.close();if(location.hash!=='#studio')location.hash='studio';else studio();main.scrollTop=0})
}
let en=localStorage.getItem('kedai.lang')==='en',privateUI=false
const t=(ms,eng)=>privateUI&&en?eng:ms
function field(k,name,obj,max=2048){return '<label>'+esc(name)+'<input id="f-'+k+'" maxlength="'+max+'" autocomplete="off" value="'+esc(obj[k])+'"></label>'}
function upload(id,title,accept='image/jpeg,image/png,image/webp'){return '<label class="upload alt">'+title+'<input id="'+id+'" type=file accept="'+accept+'"></label>'}
function attach(id,obj,refresh){
 $('#'+id).onchange=safe(async e=>{
 const file=e.target.files[0];if(!file)return
 loading++
 try{
 check(file.size<=5000000&&['image/jpeg','image/png','image/webp'].includes(file.type),t('Pilih JPG, PNG atau WebP sehingga 5 MB.','Choose JPG, PNG or WebP up to 5 MB.'))
 const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer())
 check((bytes[0]===255&&bytes[1]===216)||(bytes[0]===137&&bytes[1]===80)||String.fromCharCode(...bytes.slice(8))==='WEBP',t('Gambar tidak sah.','Invalid image.'))
 const im=await createImageBitmap(file)
 const c=document.createElement('canvas'),n=Math.min(im.width,im.height)
 c.width=c.height=360
 const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,360,360);ctx.drawImage(im,(im.width-n)/2,(im.height-n)/2,n,n,0,0,360,360);im.close()
 obj.photo=c.toDataURL('image/jpeg',.8);refresh()
 }finally{loading--}
 })
}
function studio(){
 privateUI=true
 document.documentElement.lang=en?'en':'ms'
 branding()
 const a=draft.profile
 $('header').innerHTML='<nav><b><img src="/192.png" alt="">ASK Creator</b><section><button type="button" id="bm" aria-pressed="'+!en+'">BM</button> / <button type="button" id="en" aria-pressed="'+en+'">EN</button></section></nav><div class="row"><h1>'+t('Urus kedai','My shop')+'</h1>'+btn('view',t('Lihat kedai','View shop'),'')+'</div>'
 main.innerHTML='<p class="note">'+(local?t('Simulasi tempatan · ','Local simulation · '):'')+t('Draf peribadi','Private draft')+'</p>'+'<section>'+btn('exit',t('Log keluar','Sign out'))+btn('withdraw',t('Tarik balik katalog','Unpublish catalog'),'danger')+'</section>'+'<details id="prof"><summary>'+t('Edit profil','Edit profile')+'</summary><section><div id="avatar">'+avatar(a)+'</div>'+upload('profilePic',t('Tukar foto','Change photo'))+'</section>'+fields.map((k,i)=>field(k,t(labels[i],['Display name','Store name','Bio','TikTok username','Shopee username'][i]),a,[36,35,95,24,30][i])).join('')+'</details><div id="product"></div><div class="row"><h2>'+t('Susunan produk','Product order')+'</h2>'+btn('new',t('+ Produk','+ Product'))+'</div><div id="list"></div><section>'+upload('import',t('Import JSON','Import JSON'),'.json,application/json')+btn('draftView',t('Pratonton draf','Draft preview'))+'</section>'+btn('create',t('Bantu dengan AI · Tampal JSON','AI assistant · Paste JSON'),'wide lime')+'<p class="note">'+t('iPhone · Dalam Safari, pilih Kongsi → Tambah ke Skrin Utama.','iPhone · In Safari, select Share → Add to Home Screen.')+'</p>'
 $('#bar').innerHTML='<section>'+btn('save',t('Simpan draf','Save draft'))+btn('publish',t('Terbitkan','Publish'),'')+'</section>'
 for(const id of ['bm','en'])click(id,()=>{const pos=main.scrollTop,open=$('#prof').open;en=id==='en';localStorage.setItem('kedai.lang',id);studio();$('#prof').open=open;main.scrollTop=pos})
 click('withdraw',()=>{
 const expected=version
 modal('<h2>'+t('Tarik balik katalog?','Unpublish catalog?')+'</h2><p>'+t('Produk awam akan disembunyikan. Draf kekal.','Public products will be hidden. Your draft stays private.')+'</p>'+btn('withdrawNow',t('Sahkan penarikan','Confirm unpublish'),'wide'))
 click('withdrawNow',async()=>{
 version=(await api('unpublish',{version:expected,confirm:true})).version
 dialog.close()
 tell(t('Katalog ditarik balik.','Catalog unpublished.'))
 })
 })
 click('exit',async()=>{await auth.logout();draft=undefined;location.replace('/#shop')})
 click('view',()=>{if(confirm(t('Tinggalkan Studio? Simpan draf dahulu untuk kekalkan suntingan.','Leave Studio? Save first to keep edits.')))location.hash='shop'})
 fields.forEach(k=>$('#f-'+k).oninput=e=>{a[k]=e.target.value;$('#avatar').innerHTML=avatar(a);refreshCard()})
 attach('profilePic',a,()=>$('#avatar').innerHTML=avatar(a))
 click('new',()=>{check(draft.items.length<24,t('Maksimum 24 produk.','Maximum 24 products.'));idx=draft.items.push(blank())-1;product();$('#product').scrollIntoView()})
 click('save',async()=>{await save();tell(t('Draf peribadi disimpan.','Private draft saved.'))})
 click('publish',async()=>{
 const intended=JSON.stringify(draft)
 await save()
 check(JSON.stringify(draft)===intended&&location.hash==='#studio',t('Draf berubah. Semak semula.','Draft changed. Review it again.'))
 const expected=version
 storefront(draft,true)
 $('#bar').innerHTML='<section>'+btn('cancel',t('Kembali','Back'))+btn('confirm',t('Sahkan terbit','Confirm publish'),'')+'</section>'
 click('cancel',studio)
 click('confirm',async()=>{version=(await api('publish',{version:expected,confirm:true})).version;draft=undefined;location.hash='shop'})
 })
 click('draftView',()=>storefront(draft,true))
 click('create',chooser)
 $('#import').onchange=safe(async e=>{
 const file=e.target.files[0];if(!file)return;e.target.value=''
 check(file.size<220000,t('Fail terlalu besar.','File too large.'))
 reviewImport(await file.text())
 })
 product()
}
function refreshCard(){
 const i=draft.items[idx];if(!i||!$('#preview'))return
 $('#hint').setAttribute('aria-live','polite')
 $('#preview').innerHTML=card(i,idx,true)
 let hint=t('Masukkan pautan untuk mula.','Paste a link to start.')
 try{
 for(const k of links)validLink(k,i[k],draft.profile.tiktok)
 const v=i.shop||i.mall
 if(v)hint=new URL(v).hostname+' · '+t('Pautan dikenal pasti. Metadata tidak disambung.','Link recognized. Metadata offline.')
 if(i.video)hint+=t(' Format video sepadan.',' Video format matches.')
 $('#hint').className='note'
 }catch(err){hint=translate(err.message);$('#hint').className='warn'}
 $('#hint').textContent=hint
}
function product(){
 const arr=draft.items,i=arr[idx]
 $('#product').innerHTML=i?'<div class="panel"><div class="row"><h2>'+t('Produk','Product')+' P'+(idx+1)+'</h2>'+btn('remove',t('Buang','Remove'),'danger')+'</div><div class="editLinks">'+links.map((k,j)=>field(k,[t('Beli · Shopee','Buy · Shopee'),t('Beli · TikTok Shop','Buy · TikTok Shop'),t('▶ Ulasan Saya · Video TikTok','▶ My review · TikTok video')][j],i)).join('')+'</div><p class="note">'+t('Pilihan · Gunakan video awam sendiri. Semak destinasi pautan pendek sebelum terbit.','Optional · Use your own public video. Check short link destinations before publishing.')+'</p><section><div id="preview"></div><div style="flex:1;min-width:0;overflow-wrap:anywhere">'+field('title',t('Tajuk','Title'),i,42)+upload('photo',t('Tukar gambar','Edit image'))+'<p id="hint"></p><p class="note">'+t('Isi tajuk dan gambar sendiri.','Add your own title and image.')+'</p></div></section></div>':''
 $('#list').innerHTML=arr.map((item,n)=>'<section class="mini">'+image(item,n)+'<strong>P'+(n+1)+' · '+esc(item.title||'…')+'</strong>'+btn('open'+n,t('Edit','Edit'))+btn('up'+n,'↑')+btn('down'+n,'↓')+'</section>').join('')
 arr.forEach((item,n)=>{
 click('open'+n,()=>{idx=n;product();$('#product').scrollIntoView()})
 for(const [dir,delta] of [['up',-1],['down',1]]){
 const target=n+delta,id=dir+n
 $('#'+id).disabled=!arr[target]
 $('#'+id).setAttribute('aria-label',(delta<0?t('Naik','Move up'):t('Turun','Move down'))+' P'+(n+1))
 click(id,()=>{arr.splice(target,0,...arr.splice(n,1));idx=arr.indexOf(i);product();$('#open'+target).focus()})
 }
 })
 for(const el of document.querySelectorAll('.mini button[id^=open]'))el.setAttribute('aria-label','Edit P'+(Number(el.id.slice(4))+1))
 if(!i)return
 for(const k of [...links,'title'])$('#f-'+k).oninput=e=>{
 i[k]=e.target.value
 if(k==='title')$('#list').children[idx].querySelector('strong').textContent='P'+(idx+1)+' · '+i.title
 if(['shop','mall'].includes(k)&&i[k]&&!i.title){
 try{validLink(k,i[k],draft.profile.tiktok);const slug=new URL(i[k]).pathname.match(/^\/([\w-]+)-i\./)?.[1];if(slug){i.title=slug.replaceAll('-',' ').slice(0,42);$('#f-title').value=i.title;$('#list').children[idx].querySelector('strong').textContent='P'+(idx+1)+' · '+i.title}}catch{}
 }
 refreshCard()
 }
 attach('photo',i,product)
 click('remove',()=>{modal('<h2>'+t('Buang produk','Remove product')+' P'+(idx+1)+'?</h2>'+btn('delete',t('Ya, buang','Yes, remove'),'wide'));click('delete',()=>{arr.splice(idx,1);idx=Math.max(0,idx-1);dialog.close();product()})})
 refreshCard()
}
let invite=null,sequence=0
function loginPage(){
 privateUI=true
 document.documentElement.lang=en?'en':'ms'
 branding()
 $('header').innerHTML='<nav><b><img src="/192.png" alt="">ASK Creator</b><section>'+btn('bm','BM','')+btn('en','EN','')+'</section></nav>'
 main.innerHTML='<form class="panel"><h2>'+t('Studio pemilik','Owner Studio')+'</h2><p>'+(local?t('Simulasi sahaja','Simulation only'):invite?t('Tetapkan kata laluan jemputan.','Set your invitation password.'):t('Akses melalui jemputan.','Invitation only.'))+'</p>'+(invite?'':'<label>'+t('E-mel','Email')+'<input type="email" required id="email" autocomplete="username"></label>')+'<label>'+t('Kata laluan','Password')+'<input type="password" id="password" required autocomplete="'+(invite?'new':'current')+'-password"></label><button class="wide" type="submit">'+t('Masuk Studio','Open Studio')+'</button></form><a class="alt" href="#shop">'+t('Lihat kedai','View shop')+'</a>'
 for(const id of ['bm','en'])click(id,()=>{en=id==='en';localStorage.setItem('kedai.lang',id);loginPage()})
 $('form').onsubmit=safe(async e=>{
 e.preventDefault()
 try{await auth.signIn($('#email')?.value,$('#password').value,invite)}catch{throw Error(t('Log masuk gagal. Semak maklumat anda.','Sign-in failed. Check your credentials.'))}
 invite=null
 await route(true)
 })
}
async function route(afterLogin=false){
 const current=++sequence
 dialog.close();$('[role=status]').textContent='';privateUI=false;document.documentElement.lang='ms'
 $('#bar').innerHTML='';$('header').innerHTML='';main.innerHTML='<p>ASK Creator …</p>';branding()
 if(location.hash.startsWith('#invite_token=')){
 invite=new URLSearchParams(location.hash.slice(1)).get('invite_token')
 history.replaceState(null,'','/#studio')
 return loginPage()
 }
 if(location.hash==='#studio'){
 privateUI=true
 try{
 const result=await api('draft')
 if(current!==sequence)return
 version=result.version
 draft=result.draft||structuredClone(seed)
 idx=0;studio()
 }catch(err){
 if(current!==sequence)return
 loginPage()
 if(err.status===401&&afterLogin===true){
 const id=await auth.selfID()
 if(id&&current===sequence){
 main.innerHTML='<section class="panel" style="display:block"><h2>'+t('Aktifkan Studio','Activate Studio')+'</h2><label>'+t('ID pengguna anda','Your user ID')+'<input readonly value="'+esc(id)+'"></label><p>'+t('Pemilik projek sahaja · Salin ID ini ke ASK_OWNER_ID di Netlify, deploy semula dan cuba lagi.','Project owner only · Copy this ID to ASK_OWNER_ID in Netlify, redeploy and retry.')+'</p>'+btn('retry',t('Cuba lagi','Retry'))+btn('out',t('Log keluar','Sign out'))+'</section>'
 click('retry',()=>route(true))
 click('out',async()=>{await auth.logout();loginPage()})
 return
 }
}
 if(afterLogin===true||err.status!==401)tell(t('Semak ID pemilik dan sambungan.','Check owner ID and connection.'))
 }
 }else{
 draft=undefined;invite=null
 try{
 const {published}=await api('catalog')
 if(current!==sequence)return
 sampleMode=!published
 if(published)storefront(published)
 else {
 $('header').innerHTML='<nav><b><img src="/192.png" alt="">ASK Creator</b>'+btn('edit','Studio ›','')+'</nav>'
 main.innerHTML='<div class="panel"><h2>Katalog belum tersedia</h2><p>Tiada produk diterbitkan buat masa ini.</p></div>'
 click('edit',()=>location.hash='studio')
 }
 }catch{
 main.innerHTML='<h2>ASK Creator</h2><p>Sambungkan internet untuk memuatkan kedai.</p><a href="/#studio">Studio</a>'+btn('retry','Cuba semula')
 click('retry',route)
 }
 }
 main.scrollTop=0
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
window.onhashchange=safe(route)
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js')
function translate(msg){
 const errors={
 'Format data tidak sah':'Invalid data format',
 'Medan tidak dikenali atau tidak lengkap.':'Unknown or missing field.',
 'Gunakan URL video TikTok awam milik nama pengguna di profil.':'Use a public TikTok video URL matching your profile username.',
 'Gunakan pautan produk HTTPS Shopee Malaysia.':'Use an HTTPS Shopee Malaysia product link.',
 'Gunakan pautan produk HTTPS TikTok Shop.':'Use an HTTPS TikTok Shop product link.',
 'Semak panjang atau aksara teks.':'Check text length or characters.',
 'Gambar tidak sah.':'Invalid image.',
 'Isi nama dan nama kedai.':'Enter your name and store name.',
 'Masukkan nama pengguna tanpa @.':'Enter usernames without @.',
 'Isi tajuk produk.':'Enter a product title.'
 }
 return t(msg,errors[msg]||msg)
}
safe(route)()
