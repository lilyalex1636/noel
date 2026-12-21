import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('./', import.meta.url)));
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {build} from 'esbuild';
const mp='node_modules/@mediapipe/tasks-vision/';
const inline=f=>read(f).toString('base64');
const binary=f=>gzipSync(read(f),{level:6}).toString('base64');
const js=await build({absWorkingDir:process.cwd(),entryPoints:['src/main.js'],bundle:true,minify:true,write:false,legalComments:'inline'});
const worker='var exports={};\n'+read(mp+'vision_bundle.cjs','utf8')+'\n'+read('src/worker.js','utf8');
let data={wasm:binary(mp+'wasm/vision_wasm_internal.wasm'),loader:inline(mp+'wasm/vision_wasm_internal.js'),model:inline('assets/hand.task'),worker:Buffer.from(worker).toString('base64'),atlas:inline('assets/decor.png'),sample:inline('assets/tree.png')};
data.photos=inline('assets/winter-photos.png');
data.winter=inline('assets/frost.png');
const layout=read('src/page.html','utf8')
 .replace('/*MUSIC*/',()=>read('src/music.css','utf8'))
 .replace('<!--MUSIC-->',()=>read('src/music.html','utf8')).replace('/*WISHES*/',()=>read('src/wishes.css','utf8'));
data.layout=Buffer.from(layout).toString('base64');
const license=['<!--',read('LICENSE'),read('node_modules/three/LICENSE'),'MediaPipe Tasks Vision · Google',read('licenses/Apache-2.0.txt'),'-->'].join('\n');
data.license=Buffer.from(license).toString('base64');
data.musicData=inline('assets/o-christmas-tree.mp3');
const payload=Object.entries(data).map(([k,v])=>'<script type="application/octet-stream" id="'+k+'">'+v+'</script>').join('\n');
const html=layout.replace('<!--ASSETS-->',()=>payload+'<script id="personal" type="application/json">{}</script>').replace('<!--APP-->',()=>'<script id="app">'+js.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>').replace('<!--LICENSE-->',()=>license);
write('noel.html',html);
