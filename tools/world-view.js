import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createShelterViewer } from './shelter-view.js';
import { createTownViewer } from './town-view.js';

const regionFiles = {desolated_town:'town',industrial_zone:'industrial',rural_outskirts:'rural',military_checkpoint:'checkpoint'};
const models = new Map();
const requests=new Map();
function fetchWorld(file){
  if(window.ResurgenceWorldAssets?.[file])return Promise.resolve(window.ResurgenceWorldAssets[file]);
  if(!requests.has(file))requests.set(file,new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src='js/world-'+file+'.js';
    script.onload=()=>resolve(window.ResurgenceWorldAssets[file]);
    script.onerror=()=>{requests.delete(file);reject(new Error('Scene could not be loaded'));};
    document.head.append(script);
  }));
  return requests.get(file);
}
let renderer, scene, camera, root, sun, ambient, particles, observer, frame = 0;
let shelterViewer, townViewer;
let dirty=true;
function invalidate(){dirty=true;if(visible&&!frame)frame=requestAnimationFrame(tick);}
const haze=[];
let host, region, visible = false, yaw = -0.22, pitch = 0.20, distance = 10, drag = null, view = 'dashboard';
let quality = 'auto', last = 0, elapsed = 0, reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let weatherTexture;
function weatherMaterial(material){
  if(!material?.isMeshStandardMaterial || material.userData.weathered)return;
  material.userData.weathered=true;
  if(!weatherTexture){
    const size=256,data=new Uint8Array(size*size*4);
    let seed=5721;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
    const layers=[4,12,32,80].map(n=>({n,values:Float32Array.from({length:n*n},rand)}));
    function noise(layer,x,y){
      const {n,values}=layer;let u=x*n,v=y*n;const a=Math.floor(u),b=Math.floor(v);
      u-=a;v-=b;u=u*u*(3-2*u);v=v*v*(3-2*v);
      const at=(i,j)=>values[((j+n)%n)*n+(i+n)%n];
      return (at(a,b)*(1-u)+at(a+1,b)*u)*(1-v)+(at(a,b+1)*(1-u)+at(a+1,b+1)*u)*v;
    }
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const f=layers.reduce((sum,l,i)=>sum+noise(l,x/size,y/size)*[.40,.30,.19,.11][i],0);
      const value=Math.max(0,Math.min(255,Math.round(255*(f*.87+rand()*.13))));
      const i=(y*size+x)*4;data[i]=data[i+1]=data[i+2]=value;data[i+3]=255;
    }
    weatherTexture=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
    weatherTexture.wrapS=weatherTexture.wrapT=THREE.RepeatWrapping;
    weatherTexture.magFilter=THREE.LinearFilter;weatherTexture.minFilter=THREE.LinearMipMapLinearFilter;
    weatherTexture.generateMipmaps=true;weatherTexture.needsUpdate=true;
  }
  material.onBeforeCompile=shader=>{
    shader.uniforms.ruinWeather={value:weatherTexture};
    shader.vertexShader='varying vec2 vWeatherUv;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec3 wp=(modelMatrix*vec4(position,1.0)).xyz;
      vec3 wn=abs(mat3(modelMatrix)*normal);
      vWeatherUv=wn.y>wn.x && wn.y>wn.z ? wp.xz : (wn.x>wn.z ? wp.zy : wp.xy);`);
    shader.fragmentShader='uniform sampler2D ruinWeather; varying vec2 vWeatherUv;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float stains=texture2D(ruinWeather,vWeatherUv*0.19).r;
      float grit=texture2D(ruinWeather,vWeatherUv*1.7).r;
      diffuseColor.rgb *= mix(0.52,1.32,stains)*mix(0.84,1.14,grit);`);
  };
  material.needsUpdate=true;
}
const mobile = () => matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency <= 4;
try { quality = localStorage.getItem('resurgence-visual-quality') || 'auto'; } catch {}
const low = () => quality === 'low' || (quality === 'auto' && mobile());
function cycleQuality(){
  quality=({auto:'low',low:'high',high:'auto'})[quality]||'auto';
  try{localStorage.setItem('resurgence-visual-quality',quality);}catch{}
}

function cameraPlace() {
  if (!camera) return;
  const fit = Math.max(1, 1.45 / camera.aspect);
  const d = distance * fit;
  const focus=({shelter:[-6,1.4,-2],inventory:[6,1.3,-2],character:[0,1.4,-2],log:[-2,1.4,-2]})[view]||[0,1.7,-1.8];
  // Keep the observer in front of the rooms while looking around.
  camera.position.set(focus[0]-.218*d,focus[1]+.199*d,focus[2]+.955*d);
  camera.lookAt(focus[0]+Math.sin(yaw+.22)*d*.85,focus[1]+(pitch-.20)*d,focus[2]);
  invalidate();
}
function resize() {
  if (!renderer || !host || !host.clientWidth || !host.clientHeight) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, low() ? 1 : 1.5));
  renderer.setSize(host.clientWidth, host.clientHeight, false);
  camera.aspect = host.clientWidth / host.clientHeight;
  cameraPlace();
  camera.updateProjectionMatrix();
}
function init() {
  if (renderer) return true;
  try {
    renderer = new THREE.WebGLRenderer({antialias: !low(), alpha: true, powerPreference:'low-power'});
  } catch { return false; }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  host.prepend(renderer.domElement);
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x9c9c82, 0.018);
  camera = new THREE.PerspectiveCamera(48,1,0.1,100);
  ambient = new THREE.HemisphereLight(0xe4e3c9,0x514837,2.0); scene.add(ambient);
  sun = new THREE.DirectionalLight(0xffdf9d,2.4); sun.position.set(-12,18,9); scene.add(sun);
  renderer.shadowMap.enabled=!low();renderer.shadowMap.type=THREE.PCFShadowMap;
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:1,far:60});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.0004;sun.shadow.normalBias=.035;
  sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;
  root = new THREE.Group(); scene.add(root);
  // Continuous terrain surrounds the ruins so the scene reads as a place.
  const land=new THREE.PlaneGeometry(110,110,44,44);
  land.rotateX(-Math.PI/2);
  const landPos=land.attributes.position,colors=[];
  let terrainSeed=811;
  const terrainRand=()=>{terrainSeed=(terrainSeed*1664525+1013904223)>>>0;return terrainSeed/4294967296;};
  for(let i=0;i<landPos.count;i++){
    const x=landPos.getX(i),z=landPos.getZ(i),edge=Math.max(0,Math.min(1,(Math.hypot(x*.85,z)-13)/12));
    landPos.setY(i,.015+edge*(terrainRand()*.9-.2));
    const col=new THREE.Color(0x777953).multiplyScalar(.84+terrainRand()*.27);colors.push(col.r,col.g,col.b);
  }
  land.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));land.computeVertexNormals();
  const ground=new THREE.Mesh(land,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1}));
  ground.receiveShadow=true;scene.add(ground);
  const crowns=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1,0),new THREE.MeshStandardMaterial({color:0x536644,flatShading:true,roughness:1}),36);
  const trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.13,.2,1,5),new THREE.MeshStandardMaterial({color:0x62513a,flatShading:true}),36);
  const dummy=new THREE.Object3D();
  for(let i=0;i<36;i++){
    const a=terrainRand()*Math.PI*2,r=17+terrainRand()*16,x=Math.cos(a)*r,z=Math.sin(a)*r,h=2+terrainRand()*2;
    dummy.position.set(x,h*.5-.15,z);dummy.scale.set(1,h,1);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);
    dummy.position.set(x,h,z);dummy.scale.set(1.5+terrainRand(),.9+terrainRand(),1.5+terrainRand());dummy.rotation.y=a;dummy.updateMatrix();crowns.setMatrixAt(i,dummy.matrix);
  }
  scene.add(crowns,trunks);
  const points = new Float32Array(120*3);
  let seed=42; const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<120;i++){points[i*3]=(random()-.5)*25;points[i*3+1]=random()*6;points[i*3+2]=(random()-.5)*20;}
  const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(points,3));
  particles=new THREE.Points(geo,new THREE.PointsMaterial({color:0xe6ce97,size:0.035,transparent:true,opacity:0.55,depthWrite:false}));
  scene.add(particles);
  const mistCanvas=document.createElement('canvas');mistCanvas.width=mistCanvas.height=64;
  const ctx=mistCanvas.getContext('2d');
  if(ctx){
    const gradient=ctx.createRadialGradient(32,32,0,32,32,32);
    gradient.addColorStop(0,'rgba(215,195,150,0.22)');gradient.addColorStop(1,'rgba(215,195,150,0)');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
    const texture=new THREE.CanvasTexture(mistCanvas);
    for(let i=0;i<5;i++){
      const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false,opacity:.35}));
      sprite.scale.set(8,1.8,1);sprite.position.set(-9+i*4,1.1,-5+i*2);scene.add(sprite);haze.push(sprite);
    }
  }
  observer=new ResizeObserver(resize); observer.observe(host);
  const canvas=renderer.domElement;
  canvas.setAttribute('aria-label','Interactive low-poly regional diorama');
  canvas.tabIndex=0;
  canvas.addEventListener('keydown',e=>{
    const keys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'];if(!keys.includes(e.key))return;
    e.preventDefault();if(e.key==='ArrowLeft')yaw=Math.max(-1.15,yaw-.15);if(e.key==='ArrowRight')yaw=Math.min(.75,yaw+.15);
    if(e.key==='ArrowUp')pitch=Math.min(.85,pitch+.1);if(e.key==='ArrowDown')pitch=Math.max(-.55,pitch-.1);
    if(e.key==='+')distance=Math.max(6,distance-2);if(e.key==='-')distance=Math.min(35,distance+2);cameraPlace();
  });
  canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(!drag)return;yaw=Math.max(-1.15,Math.min(.75,yaw+(e.clientX-drag.x)*.006));pitch=Math.max(-.55,Math.min(.85,pitch-(e.clientY-drag.y)*.005));drag={x:e.clientX,y:e.clientY};cameraPlace();});
  const release=()=>{drag=null;}; canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();host.classList.add('world-fallback');stop();});
  canvas.addEventListener('webglcontextrestored',()=>{host.classList.remove('world-fallback');resize();start();});
  cameraPlace(); return true;
}
function stop(){visible=false;if(frame)cancelAnimationFrame(frame);frame=0;last=0;}
function start(){visible=true;invalidate();}
function tick(t){
  frame=0;if(!visible || document.hidden)return;
  if((low()||reduced)&&!dirty)return;
  const interval=low()?1000/24:1000/40;
  if(dirty || !last || t-last>=interval){
    const dt=last?Math.min(.1,(t-last)/1000):0;last=t;elapsed+=dt;
    particles.visible=!low()&&!reduced;
    if(particles.visible){particles.position.x=Math.sin(elapsed*.22)*.6;particles.position.y=Math.sin(elapsed*.35)*.15;}
    haze.forEach((sprite,i)=>{sprite.visible=!low()&&!reduced;sprite.position.x=-9+i*4+Math.sin(elapsed*.13+i)*1.6;});
    renderer.render(scene,camera);
    dirty=false;
  }
  if(!low()&&!reduced)frame=requestAnimationFrame(tick);
}
function updateLight(){
  if(!scene)return;
  const night=GameEngine.state?.timeOfDay==='night';
  sun.color.set(night?0x91b4db:0xffdf9d); sun.intensity=night?1.1:2.4;
  ambient.intensity=night?1.0:2.0;
  scene.fog.color.set(night?0x394858:0x9c9c82);
  host.classList.toggle('world-night',night);
  invalidate();
}
async function loadRegion(id){
  const file=regionFiles[id] || 'town'; if(region===file)return;
  region=file;root.clear();
  if(models.has(file)){root.add(models.get(file));host.classList.remove('world-fallback','world-loading');sun.shadow.needsUpdate=true;invalidate();return;}
  host.classList.add('world-loading');
  try{
  const encoded=await fetchWorld(file);
  if(region!==file)return;
  const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
  new GLTFLoader().parse(bytes.buffer,'',gltf=>{
    gltf.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;
      (Array.isArray(o.material)?o.material:[o.material]).forEach(weatherMaterial);}});
    models.set(file,gltf.scene); if(region===file){root.clear();root.add(gltf.scene);host.classList.remove('world-fallback','world-loading');}
    sun.shadow.needsUpdate=true;
    invalidate();
  },()=>{if(region===file){host.classList.remove('world-loading');host.classList.add('world-fallback');region=null;}});
  }catch{if(region===file){host.classList.remove('world-loading');host.classList.add('world-fallback');region=null;}}
}
function sync(){
  const screen=UI.currentScreen;
  if(screen!=='shelter')shelterViewer?.deactivate();
  document.querySelectorAll('.regional-panel').forEach(panel=>panel.hidden=true);
  const title=document.querySelector(`#screen-${screen} .screen-title`);
  const town=['dashboard','scavenge','inventory','character','log'].includes(screen) &&
    !!GameEngine.state?.currentRegion && !UI.encounterState && !UI.tradeState;
  if(town && townViewer && title){
    if(townViewer.element.nextElementSibling!==title)title.before(townViewer.element);
    stop();shelterViewer?.deactivate();townViewer.activate();return;
  }
  townViewer?.deactivate();
  if(screen!=='shelter'){stop();return;}
  if(screen==='shelter' && shelterViewer){
    stop(); shelterViewer.activate(); return;
  }
  shelterViewer?.deactivate();
  const target=document.querySelector(`#screen-${screen} .world-panel:not(.town-view)`);
  if(!target || document.hidden){stop();return;}
  host=target.querySelector('.world-stage');
  if(view!==screen){view=screen;yaw=-.22;pitch=.20;distance=['dashboard','scavenge'].includes(screen)?10:7;}
  host.dataset.region=regionFiles[GameEngine.state?.currentRegion]||'town';
  host.classList.toggle('world-loading',!models.has(host.dataset.region));
  if(!init()){host.classList.add('world-fallback');return;}
  if(renderer.domElement.parentElement!==host){observer.disconnect();host.prepend(renderer.domElement);observer.observe(host);}
  resize();loadRegion(GameEngine.state?.currentRegion);updateLight();start();
}
function panel(){
  const el=document.createElement('section');el.className='world-panel';
  el.innerHTML=`<div class="world-stage"><div class="world-backdrop"></div><div class="world-grain"></div><div class="world-caption"><span class="world-kicker">Regional view</span><strong class="world-name"></strong><small class="world-time"></small></div><details class="world-settings"><summary>Settings</summary><div class="world-tools"><button type="button" data-world="out" aria-label="Zoom out">−</button><button type="button" data-world="in" aria-label="Zoom in">+</button><button type="button" data-world="reset" title="Reset view">Reset view</button><button type="button" data-world="sound" aria-pressed="false">Sound off</button><button type="button" data-world="quality">Quality: ${quality}</button></div></details></div><div class="world-foot"><span>Drag to rotate the view</span><span>Regional terrain</span></div>`;
  el.addEventListener('click',e=>{
    const action=e.target.closest('[data-world]')?.dataset.world;if(!action)return;
    if(action==='reset'){yaw=-.22;pitch=.20;distance=['dashboard','scavenge'].includes(view)?10:7;cameraPlace();}
    if(action==='in'||action==='out'){distance=Math.max(6,Math.min(35,distance+(action==='in'?-2:2)));cameraPlace();}
    if(action==='sound'){audio.toggle();document.querySelectorAll('[data-world="sound"]').forEach(b=>{b.textContent=audio.on?'Sound on':'Sound off';b.setAttribute('aria-pressed',String(audio.on));});}
    if(action==='quality'){quality=({auto:'low',low:'high',high:'auto'})[quality]||'auto';try{localStorage.setItem('resurgence-visual-quality',quality);}catch{}document.querySelectorAll('[data-world="quality"]').forEach(b=>b.textContent=`Quality: ${quality}`);if(renderer){renderer.shadowMap.enabled=!low();sun.shadow.needsUpdate=true;}resize();}
  });return el;
}
const audio={on:false,ctx:null,source:null,gain:null,timer:null,
  sceneEffect(entering){
    if(!this.on||!this.ctx||document.hidden)return;
    const t=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();
    o.type='triangle';o.frequency.setValueAtTime(entering?135:185,t);
    o.frequency.exponentialRampToValueAtTime(entering?78:115,t+.25);
    g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.025,t+.04);
    g.gain.exponentialRampToValueAtTime(.001,t+.3);
    o.connect(g);g.connect(this.ctx.destination);o.start(t);o.stop(t+.31);
  },
  toggle(){
    try{
      if(!this.ctx){this.ctx=new (window.AudioContext||window.webkitAudioContext)();
        const n=this.ctx.sampleRate*3,buf=this.ctx.createBuffer(1,n,this.ctx.sampleRate),data=buf.getChannelData(0);
        let prev=0;for(let i=0;i<n;i++){prev=(prev+.025*(Math.random()*2-1))/1.025;data[i]=prev*3;}
        this.source=this.ctx.createBufferSource();this.source.buffer=buf;this.source.loop=true;
        const filter=this.ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=420;
        this.gain=this.ctx.createGain();this.gain.gain.value=0;this.source.connect(filter);filter.connect(this.gain);this.gain.connect(this.ctx.destination);this.source.start();}
      this.on=!this.on;this.ctx.resume();this.gain.gain.setTargetAtTime(this.on ? .22 : 0,this.ctx.currentTime,.15);
      clearTimeout(this.timer);if(this.on)this.schedule();
    }catch{this.on=false;}
  },
  schedule(){
    this.timer=setTimeout(()=>{
      if(!this.on||document.hidden||!this.ctx)return;
      const t=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();
      const night=GameEngine.state?.timeOfDay==='night';
      o.type='sine';o.frequency.setValueAtTime(night?280:1250,t);
      o.frequency.exponentialRampToValueAtTime(night?190:1700,t+.18);
      o.frequency.exponentialRampToValueAtTime(night?240:1100,t+.42);
      g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.018,t+.09);g.gain.exponentialRampToValueAtTime(.001,t+.48);
      o.connect(g);g.connect(this.ctx.destination);o.start(t);o.stop(t+.5);this.schedule();
    },7000+Math.random()*11000);
  },
  feedback(type){
    if(!this.on||!this.ctx||document.hidden)return;
    const t=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();
    o.type='triangle';o.frequency.setValueAtTime(type==='error'?180:340,t);
    o.frequency.exponentialRampToValueAtTime(type==='error'?95:510,t+.14);
    g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.035,t+.025);g.gain.exponentialRampToValueAtTime(.001,t+.22);
    o.connect(g);g.connect(this.ctx.destination);o.start(t);o.stop(t+.23);
  },
  click(){if(!this.on||!this.ctx||document.hidden)return;const t=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type='sine';o.frequency.setValueAtTime(420,t);o.frequency.exponentialRampToValueAtTime(250,t+.07);g.gain.setValueAtTime(.035,t);g.gain.exponentialRampToValueAtTime(.001,t+.09);o.connect(g);g.connect(this.ctx.destination);o.start(t);o.stop(t+.1);}
};
document.addEventListener('DOMContentLoaded',()=>{
  document.addEventListener('click',event=>{
    document.querySelectorAll('.world-settings[open]').forEach(settings=>{
      if(!settings.contains(event.target))settings.open=false;
    });
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape')document.querySelectorAll('.world-settings[open]').forEach(settings=>{
      settings.open=false;settings.querySelector('summary').focus();
    });
  });
  shelterViewer=createShelterViewer(async file=>{
    const encoded=await fetchWorld(file);
    return Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)).buffer;
  });
  townViewer=createTownViewer(async file=>{
    const encoded=await fetchWorld(file);
    return Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)).buffer;
  },()=>{audio.toggle();return audio.on;},entering=>audio.sceneEffect(entering==='enter'),
    {low,get:()=>quality,cycle:cycleQuality});
  for(const id of ['dashboard','shelter','scavenge','inventory','character','log']){
    const screen=document.getElementById(`screen-${id}`);
    if(screen){
      const view=id==='shelter'?shelterViewer.element:panel();
      if(id==='scavenge'){
        view.classList.add('regional-panel');
        screen.querySelector('.screen-title').before(townViewer.element);
      }
      screen.querySelector('.screen-title').before(view);
    }
  }
  document.querySelectorAll('.nav-item').forEach(item=>{item.tabIndex=0;item.setAttribute('role','button');item.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();item.click();}});});
  const original=UI.showScreen;
  UI.showScreen=function(...args){const result=original.apply(this,args);refresh();return result;};
  function refresh(){
    shelterViewer?.syncTestControls();
    const s=GameEngine.state;if(!s)return;
    const regionName=DATA.regions[s.currentRegion]?.name||'Desolate Town';
    document.querySelectorAll('.world-name').forEach(e=>e.textContent=regionName);
    document.querySelectorAll('.world-kicker').forEach(e=>e.textContent='Explore the area');
    document.querySelectorAll('.world-time').forEach(e=>e.textContent=`DAY ${s.day} / ${s.timeOfDay==='night'?'NIGHT':'DAYLIGHT'}`);
    sync();
  }
  const top=UI.updateTopBar;UI.updateTopBar=function(...args){const r=top.apply(this,args);refresh();return r;};
  const dismissTrade=UI.dismissTrade;
  UI.dismissTrade=function(...args){const r=dismissTrade.apply(this,args);refresh();return r;};
  const toast=UI.showToast;UI.showToast=function(message,type){audio.feedback(type);return toast.call(this,message,type);};
  document.addEventListener('click',e=>{if(e.target.closest('button,.nav-item'))audio.click();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();clearTimeout(audio.timer);if(audio.ctx)audio.ctx.suspend();}else{if(audio.on&&audio.ctx){audio.ctx.resume();audio.schedule();}refresh();}});
});
