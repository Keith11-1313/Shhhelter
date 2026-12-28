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
   await ev("GameEngine.newGame(); document.getElementById('title-screen').classList.add('hidden'); document.getElementById('game-container').classList.remove('hidden'); UI.showScreen("+JSON.stringify(process.argv.includes('--town')?'scavenge':'shelter')+"); true");
   if(process.argv.includes('--town')){
    const waitTown=async()=>{for(let i=0;i<100;i++){
      if(await ev("!!document.querySelector('.town-stage canvas') && document.querySelector('.town-loading').hidden"))return;
      await delay(100);
    }throw Error('Town failed to load');};
    await waitTown();await delay(600);
    await ev("UI.showScreen('dashboard'); true");
    if(!await ev("!!document.querySelector('#screen-dashboard .home-choices button') && document.querySelector('.town-view').hidden"))throw Error('Home choices missing');
    await ev("document.querySelector('.nav-more details').open=true; document.querySelector('.nav-more [data-screen=character]').click(); true");
    if(!await ev("UI.currentScreen==='character' && !document.querySelector('.nav-more details').open && document.querySelector('.town-view').hidden"))throw Error('More navigation failed');
    await ev("document.querySelector('.nav-more details').open=true; document.querySelector('.nav-more [data-screen=log]').click(); true");
    if(!await ev("UI.currentScreen==='log'"))throw Error('Journal navigation failed');
    await ev("UI.showScreen('scavenge'); true");
    await waitTown();await delay(300);
    const folder=path.resolve('design/town-review');fs.mkdirSync(folder,{recursive:true});
    const capture=async name=>{
      const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
      fs.writeFileSync(path.join(folder,name+'.png'),Buffer.from(shot.data,'base64'));
    };
    await capture('town-'+width);
    if(width===1366){
      for(const type of ['mousePressed','mouseReleased'])
        await send('Input.dispatchMouseEvent',{type,x:470,y:410,button:'left',clickCount:1});
      if(!await ev("!document.querySelector('[data-town=back]').hidden"))throw Error('Map picking failed');
      await ev("document.querySelector('[data-town=back]').click(); true");await waitTown();
    }
    for(const region of ['desolated_town','industrial_zone','rural_outskirts','military_checkpoint']){
      if(region!=='desolated_town'){
        await ev("GameEngine.state.ap=24; UI.travelToRegion("+JSON.stringify(region)+"); true");
        await waitTown();
      }
      const count=await ev("document.querySelectorAll('.town-locations button').length");
      if(!count)throw Error('No locations for '+region);
      for(let index=0;index<count;index++){
        await ev("document.querySelectorAll('.town-locations button')["+index+"].click(); document.querySelector('.town-selection button').click(); true");
        await waitTown();await delay(150);
        if(region==='desolated_town' && index===0)await capture('store-'+width);
          if(region==='desolated_town' && width===1366 && index>0)
            await capture('interior-'+index+'-'+width);
        await ev("document.querySelector('[data-town=back]').click(); true");await waitTown();
      }
    }
    await ev("GameEngine.state.ap=24; document.querySelector('.town-locations button').click(); document.querySelector('.town-selection button').click(); true");
    await waitTown();
    await ev("Array.from(document.querySelectorAll('.town-selection button')).find(b=>b.textContent.startsWith('Search')).click(); true");
    if(!await ev("!!(UI.encounterState || UI.tradeState) && document.querySelector('.town-view').hidden"))
      throw Error('Search did not hand control to the encounter');
    console.log('Town checks passed at '+width);continue;
   }
   let ready=false;
   for(let i=0;i<100;i++){ready=await ev("!!document.querySelector('.shelter-stage canvas') && !!document.querySelector('.shelter-status[hidden]')");if(ready)break;await delay(100);}
   if(!ready)throw Error('Shelter did not load at '+width);
   await delay(1200);
   if(process.argv.includes('--verify')){
    const check=async (expr,label)=>{if(!await ev(expr))throw Error('Failed: '+label);};
    const click=async label=>ev("Array.from(document.querySelectorAll('.shelter-prop-list button')).find(b=>b.textContent==="+JSON.stringify(label)+").click(); true");
    const action=async prefix=>ev("Array.from(document.querySelectorAll('.shelter-interaction-actions button')).find(b=>b.textContent.startsWith("+JSON.stringify(prefix)+")).click(); true");
    await ev("document.querySelector('.shelter-test-start').click(); true");
    await check("!!GameEngine.shelterTestSnapshot && !document.querySelector('.shelter-test-banner').hidden",'test mode started');
    await ev("document.querySelector('.shelter-test-refill').click(); document.querySelector('.shelter-test-banner button').click(); true");
    await check("!GameEngine.shelterTestSnapshot && document.querySelector('.shelter-test-banner').hidden",'test mode restored');
    if(width===1366){
     const rect=await ev("document.querySelector('.shelter-stage canvas').getBoundingClientRect().toJSON()");
     for(const type of ['mousePressed','mouseReleased'])
      await send('Input.dispatchMouseEvent',{type,x:rect.x+352,y:rect.y+187,button:'left',clickCount:1});
     await check("document.querySelector('.shelter-interaction').open && document.querySelector('.shelter-interaction h3').textContent==='Sleeping area'",'3D bed picking');
     await ev("document.querySelector('.shelter-close').click(); true");
    }
    await ev("Character.addItem(GameEngine.state.character,'wood_x2'); Character.addItem(GameEngine.state.character,'scrap_x3'); Character.addItem(GameEngine.state.character,'scrap_x3'); true");
    await click('North window');
    await check("document.querySelector('.shelter-interaction').open",'window dialog');
    await check("(()=>{const r=document.querySelector('.shelter-interaction').getBoundingClientRect();return Math.abs(r.x+r.width/2-innerWidth/2)<3 && Math.abs(r.y+r.height/2-innerHeight/2)<3})()",'centered dialog');
    await action('Board window');
    await check("GameEngine.getPatchedWindows().includes(1) && GameEngine.state.ap===18",'window state and AP');
    await click('Workbench'); await action('Build');
    await check("GameEngine.state.shelter.upgrades.improvised_bench && !!document.getElementById('shelter-crafting')",'bench build');
    if(width===1366 && process.argv.includes('--capture-state')){
     await delay(300);
     const stateShot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
     fs.writeFileSync(path.join(out,'shelter-state.png'),Buffer.from(stateShot.data,'base64'));
    }
    await click('Workbench'); await action('Open crafting');
    await check("!document.querySelector('.shelter-interaction').open",'crafting navigation');
    await click('Sleeping area'); await action('Sleep');
    await check("GameEngine.state.ap===4",'rest AP');
    await click('Supply shelves'); await action('Open inventory');
    await check("UI.currentScreen==='inventory'",'inventory navigation');
    console.log('Interaction checks passed at '+width);
    continue;
   }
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
