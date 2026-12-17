import {cpSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {build} from 'esbuild'
const {onboarding,repository}=JSON.parse(readFileSync('release.json'))
if(!onboarding||!repository)throw Error('Distribution paused: official onboarding and repository are not verified.')
const url=new URL(onboarding)
if(!/^https:\/\/[a-z0-9.-]+\/[a-zA-Z0-9/_-]*$/.test(onboarding)||url.href!==onboarding||url.hostname.endsWith('.github.io'))throw Error('Invalid onboarding URL')
if(!/^[a-zA-Z0-9-]+\/[a-zA-Z0-9_-]+$/.test(repository))throw Error('Invalid repository')
if(!readFileSync('docs/index.html','utf8').includes('href="https://app.netlify.com/start/deploy?repository=https://github.com/'+repository+'"'))throw Error('Onboarding destination mismatch')
const out='dist'
mkdirSync(out,{recursive:true})
cpSync('web',out,{recursive:true})
await build({entryPoints:['identity.mjs'],bundle:true,format:'esm',platform:'browser',outfile:out+'/auth.mjs'})
writeFileSync(out+'/app.mjs',readFileSync('web/app.mjs','utf8').replaceAll('__HUB__',onboarding).replaceAll('__LOCAL__','false'))
const files=JSON.parse(readFileSync('web/sw.js','utf8').split('\n')[0].slice(12,-1))
const hash=createHash('sha256')
for(const f of [...files,'sw.js'])hash.update(readFileSync(out+'/'+f))
writeFileSync(out+'/sw.js',readFileSync('web/sw.js','utf8').replace('VERSION',hash.digest('hex').slice(0,12)))
