const {spawn}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),url=require('node:url');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'resurgence-preview-'));
const out=path.resolve('design/shelter-review'); fs.mkdirSync(out,{recursive:true});
const edge=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',[
  '--headless=new','--disable-gpu-sandbox','--enable-unsafe-swiftshader','--no-first-run',
  '--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'
],{windowsHide:true,stdio:'ignore'});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 try {
  let port;
  for(let i=0;i<100;i++){try{port=Number(fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0]);break;}catch{await delay(150);}}
  if(!port)throw Error('Browser did not start');
  const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  const ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
  let id=0;const pending=new Map();
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const [r,j]=pending.get(m.id);pending.delete(m.id);m.error?j(Error(m.error.message)):r(m.result);}};
  const send=(method,params={})=>new Promise((r,j)=>{const n=++id;pending.set(n,[r,j]);ws.send(JSON.stringify({id:n,method,params}));});
  const ev=async expression=>{const v=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(v.exceptionDetails)throw Error(JSON.stringify(v.exceptionDetails));return v.result.value;};
  await send('Page.enable'); await send('Runtime.enable');
  for(const [width,height] of [[1366,900],[360,800]]){
   await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
   await send('Page.navigate',{url:url.pathToFileURL(path.resolve('game.html')).href});
   for(let i=0;i<100;i++){if(await ev("document.readyState==='complete' && typeof GameEngine!=='undefined' && typeof UI!=='undefined'"))break;await delay(100);}
   await ev("GameEngine.newGame(); document.getElementById('title-screen').classList.add('hidden'); document.getElementById('game-container').classList.remove('hidden'); UI.showScreen('shelter'); true");
   let ready=false;
   for(let i=0;i<100;i++){ready=await ev("!!document.querySelector('.shelter-stage canvas') && !!document.querySelector('.shelter-status[hidden]')");if(ready)break;await delay(100);}
   if(!ready)throw Error('Shelter did not load at '+width);
   await delay(1200);
   const info=await ev("JSON.stringify({width:innerWidth,canvas:document.querySelector('.shelter-stage canvas').getBoundingClientRect().toJSON()})");
   console.log(info);
   const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
   fs.writeFileSync(path.join(out,'shelter-'+width+'.png'),Buffer.from(shot.data,'base64'));
   if(width===1366){
    const rect=await ev("document.querySelector('.shelter-stage canvas').getBoundingClientRect().toJSON()");
    const render=await send('Page.captureScreenshot',{format:'png',clip:{
      x:Math.round(rect.x),y:Math.round(rect.y),width:Math.round(rect.width),
      height:Math.round(rect.height),scale:2}});
    fs.writeFileSync(path.join(out,'shelter-render.png'),Buffer.from(render.data,'base64'));
   }
  }
  ws.close();
 } finally {edge.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
