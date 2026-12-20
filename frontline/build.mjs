import {build} from 'esbuild'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
const out='desktop/game'
const bundle=await build({entryPoints:['frontline/main.js'],minify:true,bundle:true,write:false,format:'iife',target:'chrome110',legalComments:'inline'})
const text=file=>readFile(file,'utf8')
const html=await text('frontline/index.html')
const style=await text('frontline/style.css')+await text('frontline/armor.css')
const license=await text('node_modules/three/LICENSE')
await mkdir(out,{recursive:true})
await writeFile(out+'/index.html',html.replace('<!--style-->',()=>'<style>'+style+'</style>').replace('<!--game-->',()=> '<!--'+license+'--><script>'+bundle.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')+'</script>'))
console.log('FRONTLINE • '+out+'/index.html')
