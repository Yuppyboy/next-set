import {readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync} from 'node:fs'
const assets={}
const web = ['index.html','privacy.html','icon.svg','style.css','actions.js','app.js','data.js','model.js']
for(const name of web){
 const type={html:'text/html',svg:'image/svg+xml',css:'text/css',js:'text/javascript'}[name.split('.').at(-1)]
 assets['/'+name]=[type+'; charset=utf-8',readFileSync('public/'+name,'utf8')]
}
// A separate immutable calculator for the original competition entry.
// Only serve the allowlisted static files. Both versions use the same session.
if(existsSync('archive/v1/index.html')){
 for(const name of web){
  assets['/submitted/'+name]=[assets['/'+name][0],readFileSync('archive/v1/'+name,'utf8')]
 }
 assets['/submitted/']=assets['/submitted/index.html']
 assets['/index.html'][1]=assets['/index.html'][1].replace('<button id="about">','<a href="/submitted/">Labs entry (v1)</a><button id="about">')
}
for (const name of ['Next-Set.bundle','Next-Set.zip']) {
 if(existsSync('downloads/'+name)){
  const type=name.endsWith('.zip')?'application/zip':'application/octet-stream'
  assets['/'+name]=[type,readFileSync('downloads/'+name,'base64'),name]
 }
}
if(assets['/Next-Set.bundle']&&assets['/Next-Set.zip']){
 assets['/index.html'][1]=assets['/index.html'][1].replace('<button id="about">','<a href="/source">Source</a><button id="about">')
 assets['/source']=['text/html; charset=utf-8',readFileSync('cloud/source.html','utf8')]
}
const code=readFileSync('cloud/worker.mjs','utf8')
mkdirSync('dist/server',{recursive:true})
writeFileSync('dist/server/index.js',code+'\nconst files='+JSON.stringify(assets)+';\nexport default {fetch(request,env){return route(request,env,files)}};\n')
if(existsSync('.openai/hosting.json')){
 mkdirSync('dist/.openai',{recursive:true})
 copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
}
