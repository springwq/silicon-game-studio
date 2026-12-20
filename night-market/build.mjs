/** Build a zero-dependency HTML edition or copy the source entry and its assets. */
import {readFile, mkdir, writeFile} from "node:fs/promises";
import {resolve, dirname} from "node:path";
import {fileURLToPath} from "node:url";
const src=dirname(fileURLToPath(import.meta.url));
const args=process.argv.slice(2), single=args.includes("--single");
const out=resolve(args.find(x=>x!=="--single")??resolve(src,"dist"));
const names=["index.html","style.css","echo.css","scene.js","behavior.js","game.js","levels.js","sky.js","echo.js"];
if(out===src)throw new Error("Choose an output directory distinct from source.");
const source=Object.fromEntries(await Promise.all(names.map(async name=>[name,await readFile(resolve(src,name),"utf8")])));
await mkdir(out,{recursive:true});
if(!single){
 for(const name of names)await writeFile(resolve(out,name),source[name]);
 console.log("Built offline files: "+out);
}else{
 const policy='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data:; connect-src \'none\'; object-src \'none\'; base-uri \'none\'; form-action \'none\'">';
 const scripts=names.filter(name=>name.endsWith(".js")).map(name=>{
   if(/<\/script/i.test(source[name]))throw new Error("Inline script contains an HTML terminator.");
   return "<script>\n"+source[name]+"\n</script>";
 });
 if(/<\/style/i.test(source["style.css"]+source["echo.css"]))throw new Error("Inline stylesheet contains an HTML terminator.");
 const html=source["index.html"]
   .replace("<head>","<head>\n"+policy)
   .replace(/<link\b[^>]*href=["']style\.css["'][^>]*>/i,()=>"<style>\n"+source["style.css"]+"\n</style>")
   .replace(/<link\b[^>]*href=["']echo\.css["'][^>]*>/i,()=>"<style>\n"+source["echo.css"]+"\n</style>")
   .replace(/<script\b[^>]*src=["'](?:behavior|scene|game|levels|sky|echo)\.js["'][^>]*><\/script>/gi,"")
   .replace("</body>",()=>scripts.join("\n")+"\n</body>");
 if(!html.includes(policy)||/<script\s+[^>]*src=|<link\b[^>]*rel=["']stylesheet/i.test(html))throw new Error("Standalone entry acquired an external dependency.");
 await writeFile(resolve(out,"index.html"),html);
 console.log("Built one offline HTML file with blocked connections: "+out);
}
