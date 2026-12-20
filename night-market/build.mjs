/** Build an offline static copy and an optional dependency-free single-file edition. */
import {readFile, mkdir, writeFile} from "node:fs/promises";
import {resolve, dirname} from "node:path";
import {fileURLToPath} from "node:url";

const src = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2), single = args.includes("--single");
const dest = args.find(arg => arg !== "--single");
const out = resolve(dest ?? resolve(src,"dist"));
const names = ["index.html","style.css","blind.js","scene.js","game.js"];
if (out===src) throw new Error("Choose an output directory distinct from source.");
const source = Object.fromEntries(await Promise.all(names.map(async name => [name, await readFile(resolve(src,name),"utf8")])));
await mkdir(out,{recursive:true});
if(single){
  const scripts = names.slice(2).map(name => {
    if (/<\/script/i.test(source[name])) throw new Error("Inline script contains an HTML terminator.");
    return "<script>\n"+source[name]+"\n</script>";
  });
  if(/<\/style/i.test(source["style.css"])) throw new Error("Inline stylesheet contains an HTML terminator.");
  const standalone = source["index.html"]
    .replace(/<link rel="stylesheet" href="style\.css">/,()=>"<style>\n"+source["style.css"]+"\n</style>")
    .replace(/<script defer src="(?:blind|scene|game)\.js"><\/script>/g,"")
    .replace("</body>",()=>scripts.join("\n")+"\n</body>");
  if (/<script\s+[^>]*src=/i.test(standalone)) throw new Error("Unexpected external script.");
  await writeFile(resolve(out,"index.html"),standalone);
  console.log("Built one offline HTML file in "+out);
}else{
  for(const name of names) await writeFile(resolve(out,name),source[name]);
  console.log("Built "+names.length+" offline files in "+out);
}
