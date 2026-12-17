export function check(ok,msg='Format data tidak sah'){if(!ok)throw Error(msg)}
export function exact(obj,keys){
 check(obj && Object.getPrototypeOf(obj)===Object.prototype &&
 Object.keys(obj).length===keys.length && keys.every(k=>Object.hasOwn(obj,k)),'Medan tidak dikenali atau tidak lengkap.')
}
export const fields=['name','store','bio','tiktok','shopee']
export const links=['shop','mall','video']
export function validLink(k,v,account){
 check(typeof v==='string' && v.length<=2048)
 if(!v)return
 const msg=k==='video'?'Gunakan URL video TikTok awam milik nama pengguna di profil.':k==='shop'?'Gunakan pautan produk HTTPS Shopee Malaysia.':'Gunakan pautan produk HTTPS TikTok Shop.'
 check(/^https:\/\/[a-z0-9.-]+\//i.test(v)&&!/[\s\\\u0000-\u001f\u007f]/u.test(v),msg)
 const {hostname:h,pathname:p}=new URL(v)
 if(k==='shop')check((h==='s.shopee.com.my'&&/^\/[\w-]+\/?$/.test(p))||
 (['shopee.com.my','www.shopee.com.my'].includes(h)&&/^\/(product\/\d+\/\d+|[^/]+-i\.\d+\.\d+)\/?$/.test(p)),msg)
 else if(k==='mall')check((['vt.tiktok.com','vm.tiktok.com'].includes(h)&&/^\/[\w-]+\/?$/.test(p))||
 (['www.tiktok.com','shop.tiktok.com','www.tiktokshop.com'].includes(h)&&/^\/(?:view\/product|shop\/(?:my\/)?(?:pdp|product))\/(?:[^/]+\/)?\d+\/?$/.test(p)),msg)
 else {
 const m=p.match(/^\/@([a-z0-9._]+)\/video\/(\d{15,22})\/?$/i)
 check(k==='video'&&['www.tiktok.com','tiktok.com'].includes(h)&&m&&m[1].toLowerCase()===account.toLowerCase(),msg)
 }
}
export function validate(d,local=false){
 exact(d,['profile','items'])
 const a=d.profile
 exact(a,[...fields,'photo'])
 const str=(x,n)=>check(typeof x==='string'&&x.length<=n&&!/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/.test(x),'Semak panjang atau aksara teks.')
 const photo=x=>check(x===''||(local&&typeof x==='string'&&x.length<330000&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/u.test(x)),'Gambar tidak sah.')
 fields.forEach((k,i)=>str(a[k],[36,35,95,24,30][i]))
 check(a.name.trim()&&a.store.trim(),'Isi nama dan nama kedai.')
 for(const k of ['tiktok','shopee'])check(/^[a-zA-Z0-9_.]*$/.test(a[k]),'Masukkan nama pengguna tanpa @.')
 photo(a.photo)
 check(Array.isArray(d.items)&&d.items.length<=24)
 for(const i of d.items){
 exact(i,['title','photo','art',...links])
 str(i.title,42);check(i.title.trim(),'Isi tajuk produk.')
 photo(i.photo);check(Number.isInteger(i.art)&&i.art>=-1&&i.art<6&&(local||i.art===-1))
 for(const k of links)validLink(k,i[k],a.tiktok)
 }
 return d
}
