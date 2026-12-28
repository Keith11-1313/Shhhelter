import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import catalog from './scene-catalog.cjs';
import plans from './room-plans.json';

let locations=[];
const furniture={
  convenience_store:[[-.1,3,4.6,.65],[-1.5,-.45,2.2,1.15],[1.1,.4,.6,.6],[2.6,-1.35,.8,.8]],
  hospital_wing:[[-2.3,1.65,1.4,2.3],[2.1,1.65,1.4,2.3],[.2,-1.2,1.3,1],[-2.8,-1.3,.7,1.5]],
  pharmacy:[[-.4,3,4.6,.65],[0,-.1,2.3,1.2],[-1.4,-1.1,.6,.6]],
  residential:[[-2.3,1.7,1.5,2.2],[.5,0,1.3,1],[-.7,-.7,.6,.6],[1.6,-.7,.6,.6],[2.9,2.5,.7,1.5]],
  church:[...[-1.6,-.25,1.1].flatMap(y=>[[-1.9,y,2,.5],[1.9,y,2,.5]]),[0,2.8,2.5,1]],
  warehouse:[[-2.2,3,1.5,.65],[0,3,1.5,.65],[2.2,3,1.5,.65],[-2,-1,1.1,1],[0,-1,1.1,1],[2,0,1.1,1],[0,1.2,1.3,1]],
  parking_garage:[[-2,-1,1.1,1],[0,-1,1.1,1],[2,0,1.1,1],[0,1.2,1.3,1]],
  supply_depot:[[-2,-1,1.1,1],[0,-1,1.1,1],[2,0,1.1,1],[0,1.2,1.3,1]],
  water_tower:[[0,1,2.3,2.3],[-2.8,-1,.7,1.5]],
  barn:[[-2.2,3,1.5,.65],[0,3,1.5,.65],[2.2,3,1.5,.65],[-2,-1,1.1,1],[0,-1,1.1,1],[2,0,1.1,1]],
  roadside_store:[[-.1,3,4.6,.65],[-1.5,-.45,2.2,1.15],[1.1,.4,.6,.6],[2.6,-1.35,.8,.8]],
  farmhouse:[[-2.1,1.9,1.55,2.15],[.8,0,1.3,1],[.1,-.9,.6,.6],[2.6,2.8,.7,1.5]],
  army_tent:[[-2.1,1.9,1.55,2.15],[.8,0,1.3,1],[.1,-.9,.6,.6]],
  factory_floor:[[-2.2,2.6,1.3,1],[1.8,2.6,1.3,1],[-2.9,-.7,.7,1.5],[0,-2,.8,.8],[1.1,-2,.8,.8]],
  fuel_depot:[[-2.2,2.6,1.3,1],[1.8,2.6,1.3,1],[-2.9,-.7,.7,1.5],[0,-2,.8,.8],[1.1,-2,.8,.8]],
  police_station:[[-2,1.8,1.3,1],[1.7,1.8,1.3,1],[-2.7,-1.8,.7,1.5],[1.8,-2.5,2,.55]]
};
// Footprints match the Blender map coordinates.
const footprints={
  desolated_town:[[-8,5.1,4.5,3.5],[0,6,5.1,3.5],[8,5.1,4.3,3.3],[-7,-6.2,4.6,3.5],[6.2,-6.5,5,3.7]],
  industrial_zone:[[-7,5.5,6,4],[5.5,5.5,6,4.5],[-6,-6.4,5,3.6],[6,-6.2,4.7,3.5]],
  rural_outskirts:[[-7,5.4,4.8,3.8],[1,6,5.2,4],[7.5,-6,4.5,3.5],[-6.5,-6.5,3.6,3.6]],
  military_checkpoint:[[-7,5.5,5.3,3.8],[1,5.7,4.7,3.7],[6.5,-6.1,5.4,3.8]]
};

export function createTownViewer(loadAsset,toggleSound,playEffect,qualitySettings) {
  const element=document.createElement('section');
  element.className='world-panel town-view';
  element.hidden=true;
  element.innerHTML=`<div class="town-stage">
    <div class="town-caption"><span>Desolate Town</span><strong>Town map</strong></div>
    <p class="town-loading" role="status">Loading town…</p>
  </div>
  <div class="town-controls">
    <span class="town-hint">Select a building · Drag to look</span>
    <div><button type="button" data-town="back" hidden>Back to map</button>
    <details class="scene-tools"><summary>View options</summary><div>
    <button type="button" data-town="out" aria-label="Zoom out">−</button>
    <button type="button" data-town="in" aria-label="Zoom in">+</button>
    <button type="button" data-town="reset">Reset view</button>
    <button type="button" data-town="sound" aria-pressed="false">Sound off</button>
    <button type="button" data-town="quality">Quality: Auto</button></div></details></div>
  </div>
  <div class="town-selection" hidden><h3></h3><p></p><div></div></div>
  <details class="town-locations"><summary>Choose a location</summary><div></div></details>
  <details class="scene-movement" hidden><summary>Movement controls</summary>
  <div class="town-movement" hidden>
    <span>W A S D to move · Up / Down to change height</span>
    <div class="shelter-pad">
      <button type="button" data-dir="forward" aria-label="Move forward">↑</button>
      <button type="button" data-dir="left" aria-label="Move left">←</button>
      <button type="button" data-dir="back" aria-label="Move backward">↓</button>
      <button type="button" data-dir="right" aria-label="Move right">→</button>
    </div>
    <div><button type="button" data-dir="up">Height +</button>
    <button type="button" data-dir="down">Height −</button></div>
  </div></details>`;
  const stage=element.querySelector('.town-stage'), caption=element.querySelector('.town-caption strong');
  const status=element.querySelector('.town-loading'), selection=element.querySelector('.town-selection');
  const list=element.querySelector('.town-locations'), movement=element.querySelector('.town-movement');
  const back=element.querySelector('[data-town="back"]'), hint=element.querySelector('.town-hint');
  const qualityButton=element.querySelector('[data-town="quality"]');
  function applyQuality(){
    const low=qualitySettings?.low() ?? matchMedia('(pointer: coarse)').matches;
    if(renderer){
      renderer.setPixelRatio(Math.min(devicePixelRatio||1,low?1:1.5));
      renderer.shadowMap.enabled=!low;
      resize();
    }
    const name=qualitySettings?.get() || 'auto';
    qualityButton.textContent='Quality: '+name[0].toUpperCase()+name.slice(1);
    request();
  }
  let renderer,scene,ortho,perspective,camera,model,observer,active=false,room=null,selected=null;
  let token=0,frame=0,last=0,free=false,yaw=0,pitch=0,zoom=1,drag=null,region=null;
  const keys=new Set(),held=new Map(),walls=[],position=new THREE.Vector3();
  const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const blocked=()=>!!document.querySelector('dialog[open], #confirm-modal:not(.hidden), #result-modal:not(.hidden), .world-settings[open]');
  const label=id=>GameEngine.getLocation(id)?.name || id;
  function request(){if(active && !frame && !document.hidden) frame=requestAnimationFrame(tick);}
  function clear(){keys.clear();held.clear();drag=null;last=0;}
  function disposeModel(){
    if(!model)return;
    scene.remove(model);
    model.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});
    model=null;walls.length=0;
  }
  function init(){
    if(renderer)return true;
    try{
      renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
      const low=qualitySettings?.low() ?? (matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency<=4);
      renderer.setPixelRatio(Math.min(devicePixelRatio||1,low?1:1.5));
      renderer.outputColorSpace=THREE.SRGBColorSpace;
      renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;
      renderer.shadowMap.enabled=!low;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
      stage.prepend(renderer.domElement);
      renderer.domElement.setAttribute('aria-label','Town map and interior view');
      scene=new THREE.Scene();
      scene.add(new THREE.HemisphereLight(0xc5d8e5,0x566069,1.8));
      const sun=new THREE.DirectionalLight(0xffe1b3,2.2);
      sun.position.set(-8,22,14);sun.castShadow=true;sun.shadow.mapSize.set(512,512);
      Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20,near:.5,far:65});
      sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.03;scene.add(sun);
      ortho=new THREE.OrthographicCamera(-1,1,1,-1,.05,150);
      perspective=new THREE.PerspectiveCamera(70,1,.05,100);camera=ortho;
      observer=new ResizeObserver(resize);observer.observe(stage);
      return true;
    }catch{status.textContent='WebGL is required to display the town.';status.hidden=false;return false;}
  }
  function resize(){
    if(!renderer || !stage.clientWidth || !stage.clientHeight)return;
    const w=Math.min(stage.clientWidth,Math.round(stage.clientHeight*1.55)),h=stage.clientHeight,aspect=w/h;
    renderer.setSize(w,h,false);renderer.domElement.style.width=w+'px';
    const span=(room?Math.max(10.7,12.0/aspect):Math.max(26,38/aspect))/zoom;
    ortho.left=-span*aspect/2;ortho.right=span*aspect/2;ortho.top=span/2;ortho.bottom=-span/2;
    ortho.updateProjectionMatrix();perspective.aspect=aspect;perspective.updateProjectionMatrix();request();
  }
  function reset(){
    clear();free=false;zoom=1;camera=ortho;yaw=0;pitch=0;
    position.set(1.5,7.5,1.5);
    const dir=new THREE.Vector3(0,.2,0).sub(position).normalize();
    yaw=Math.atan2(-dir.x,-dir.z);pitch=Math.asin(dir.y);
    if(!room){yaw=0;pitch=0;}
    resize();request();
  }
  function enterFree(){
    if(free)return;
    free=true;camera=perspective;zoom=1;
    if(!room){
      position.set(0,12,9.2);
      const dir=new THREE.Vector3(0,.4,0).sub(position).normalize();
      yaw=Math.atan2(-dir.x,-dir.z);pitch=Math.asin(dir.y);
    }
    resize();
  }
  function collides(x,y,z){
    if(!room){
      if(Math.abs(x)>11.6 || Math.abs(z)>9.3)return true;
      return y<5 && (footprints[region]||[]).some(([cx,cy,w,d])=>
        Math.abs(x-cx)<w/2+.25 && Math.abs(-z-cy)<d/2+.25);
    }
    const plan=plans[room];
    if(!plan)return true;
    const py=-z,poly=plan.outline;
    let inside=false;
    const distance=(a,b)=>{
      const dx=b[0]-a[0],dy=b[1]-a[1],len=dx*dx+dy*dy;
      const t=clamp(((x-a[0])*dx+(py-a[1])*dy)/len,0,1);
      return [Math.hypot(x-a[0]-t*dx,py-a[1]-t*dy),t,Math.sqrt(len)];
    };
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const a=poly[i],b=poly[j];
      if((a[1]>py)!==(b[1]>py) && x<(b[0]-a[0])*(py-a[1])/(b[1]-a[1])+a[0])inside=!inside;
      if(distance(a,b)[0]<.34)return true;
    }
    if(!inside)return true;
    for(const [a,b,width] of plan.partitions){
      const [d,t,len]=distance(a,b);
      if(d>.37)continue;
      const offset=Math.abs((t-.5)*len),radius=Math.min(width,len*.57)/2-.20;
      const head=1.5+Math.sqrt(Math.max(0,radius*radius-offset*offset));
      if(offset>=radius || y>head-.20)return true;
    }
    return (furniture[room]||[]).some(([cx,cy,w,d])=>
      y<1.6 && Math.abs(x-cx)<w/2+.2 && Math.abs(-z-cy)<d/2+.2);
  }
  function tick(t){
    frame=0;if(!active||document.hidden||!renderer)return;
    const dt=last?Math.min(.05,(t-last)/1000):0;last=t;
    if(free){
      const down=new Set([...keys,...held.values()]),f=Number(down.has('forward'))-Number(down.has('back'));
      const r=Number(down.has('right'))-Number(down.has('left')),u=Number(down.has('up'))-Number(down.has('down'));
      const speed=2.2*dt/(Math.hypot(f,r)||1);
      const x=position.x+(-Math.sin(yaw)*f+Math.cos(yaw)*r)*speed;
      const z=position.z+(-Math.cos(yaw)*f-Math.sin(yaw)*r)*speed;
      if(!collides(x,position.y,position.z))position.x=x;
      if(!collides(position.x,position.y,z))position.z=z;
      const y=clamp(position.y+u*2.2*dt,.65,room?8.5:16);
      if(!collides(position.x,y,position.z))position.y=y;
      camera.position.copy(position);camera.rotation.set(pitch,yaw,0,'YXZ');
      if(down.size)request();else last=0;
    }else if(room){
      camera.position.set(10,13,10);camera.lookAt(0,1.1,0);last=0;
    }else{
      const a=yaw-.65,p=clamp(.78+pitch,.20,1.38),d=44;
      camera.position.set(Math.sin(a)*Math.cos(p)*d,Math.sin(p)*d,Math.cos(a)*Math.cos(p)*d);
      camera.lookAt(0,.6,0);last=0;
    }
    if(room){
      const dir=camera.getWorldDirection(new THREE.Vector3());
      for(const wall of walls){
        const s=wall.userData.wall_side;
        wall.visible=!((s==='south' && dir.z<-.2) ||
          (s==='north' && dir.z>.2) ||
          (s==='east' && dir.x<-.2) ||
          (s==='west' && dir.x>.2));
      }
    }
    renderer.render(scene,camera);
  }
  async function load(){
    const ticket=++token,file=room?'room-'+room:catalog.maps[region];
    status.hidden=false;status.textContent='Loading '+(room?'interior…':'town…');
    disposeModel();
    try{
      const bytes=await loadAsset(file);
      const gltf=await new Promise((resolve,reject)=>new GLTFLoader().parse(bytes,'',resolve,reject));
      if(ticket!==token){gltf.scene.traverse(o=>{if(o.isMesh)o.geometry.dispose();});return;}
      model=gltf.scene;scene.add(model);
      model.traverse(o=>{
        if(o.isMesh){
          let ground=false;
          for(let p=o;p;p=p.parent)if(/^(Floor|Town_Ground|Region_Ground)/.test(p.name))ground=true;
          o.castShadow=!ground;o.receiveShadow=true;
        }
        if(o.userData.wall_side)walls.push(o);
      });
      status.hidden=true;request();
    }catch{if(ticket===token){status.hidden=false;status.textContent='This scene could not be loaded.';}}
  }
  function select(id){
    selected=id;selection.hidden=!id;
    if(!id)return;
    const loc=GameEngine.getLocation(id);
    selection.querySelector('h3').textContent=loc.name;
    selection.querySelector('p').textContent=loc.description;
    const actions=selection.querySelector('div');actions.replaceChildren();
    const button=(text,fn,disabled=false)=>{
      const b=document.createElement('button');b.type='button';b.textContent=text;b.disabled=disabled;
      b.addEventListener('click',fn);actions.append(b);
    };
    if(!room)button('Enter',()=>openRoom(id));
    button('Search · '+loc.travelAP+' AP',()=>{
      const target=id;
      if(room)openRoom(null);else select(null);
      if(UI.currentScreen!=='scavenge')UI.showScreen('scavenge');
      UI.scavenge(target);
      document.getElementById('scavenge-content')?.scrollIntoView({behavior:'smooth'});
    },GameEngine.state.ap<loc.travelAP);
    button('Leave',()=>room?openRoom(null):select(null));
  }
  function openRoom(id){
    if(id || room)playEffect?.(id?'enter':'leave');
    room=id;select(null);free=false;
    element.querySelector('.scene-movement').open=false;
    element.querySelector('.scene-movement').hidden=!id;
    caption.textContent=id?'Interior':'Region map';
    back.hidden=!id;movement.hidden=false;list.hidden=!!id;
    hint.textContent=id?'Drag to look · Select Search to explore':'Select a building · Drag to rotate';
    reset();if(active)load();
    if(id)select(id);
  }
  function setRegion(next){
    region=next;locations=catalog.locations[region]||[];
    element.querySelector('.town-caption span').textContent=DATA.regions[region]?.name || 'Region';
    list.querySelector('div').replaceChildren();
    for(const id of locations){
      const b=document.createElement('button');b.type='button';b.textContent=label(id);
      b.addEventListener('click',()=>select(id));list.querySelector('div').append(b);
    }
    openRoom(null);
  }
  function pick(e){
    if(room||!model||!renderer)return;
    const rect=renderer.domElement.getBoundingClientRect();
    pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);
    ray.setFromCamera(pointer,camera);
    for(const hit of ray.intersectObject(model,true)){
      for(let p=hit.object;p;p=p.parent){
        if(p.name.startsWith('Place_')){
          const id=p.name.slice(6);
          if(locations.includes(id)){openRoom(id);return;}
        }
      }
    }
  }
  stage.addEventListener('pointerdown',e=>{
    if(e.target!==renderer?.domElement||blocked())return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,moved:false};
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId||blocked())return;
    if(!drag.moved && Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<6)return;
    drag.moved=true;
    if(room)enterFree();
    yaw+= (free?-1:1)*(e.clientX-drag.x)*.005;
    pitch=clamp(pitch-(e.clientY-drag.y)*.005,-1.35,1.35);
    drag.x=e.clientX;drag.y=e.clientY;request();
  });
  stage.addEventListener('pointerup',e=>{if(drag&&!drag.moved)pick(e);drag=null;});
  stage.addEventListener('pointercancel',()=>drag=null);
  element.querySelector('[data-town="back"]').addEventListener('click',()=>openRoom(null));
  element.querySelector('[data-town="reset"]').addEventListener('click',reset);
  element.querySelector('[data-town="sound"]').addEventListener('click',e=>{
    const on=toggleSound?.();
    e.currentTarget.textContent=on?'Sound on':'Sound off';
    e.currentTarget.setAttribute('aria-pressed',String(!!on));
  });
  qualityButton.addEventListener('click',()=>{qualitySettings?.cycle();applyQuality();});
  for(const [action,factor] of [['in',1.2],['out',1/1.2]]){
    element.querySelector('[data-town="'+action+'"]').addEventListener('click',()=>{
      zoom=clamp(zoom*factor,.7,2.4);
      if(free){
        const next=position.clone().addScaledVector(camera.getWorldDirection(new THREE.Vector3()),action==='in'?.5:-.5);
        if(next.y>=.65 && next.y<=(room?8.5:16) && !collides(next.x,next.y,next.z))position.copy(next);
      }
      resize();request();
    });
  }
  const map={KeyW:'forward',KeyA:'left',KeyS:'back',KeyD:'right',ArrowUp:'up',ArrowDown:'down'};
  document.addEventListener('keydown',e=>{
    if(!active||blocked()||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||!map[e.code])return;
    e.preventDefault();enterFree();keys.add(map[e.code]);request();
  });
  document.addEventListener('keyup',e=>{if(map[e.code])keys.delete(map[e.code]);});
  element.querySelectorAll('[data-dir]').forEach(b=>{
    b.addEventListener('pointerdown',e=>{
      if(!active||blocked())return;
      e.preventDefault();enterFree();held.set(e.pointerId,b.dataset.dir);b.setPointerCapture(e.pointerId);request();
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,e=>held.delete(e.pointerId));
    b.addEventListener('click',e=>{
      if(e.detail!==0||!active||blocked())return;
      enterFree();held.set(-1,b.dataset.dir);request();
      setTimeout(()=>held.delete(-1),120);
    });
  });
  window.addEventListener('blur',clear);
  document.addEventListener('visibilitychange',()=>{clear();if(!document.hidden)request();});
  return {element,
    activate(){
      element.hidden=false;
      if(active && region===GameEngine.state?.currentRegion)return;
      applyQuality();
      if(region!==GameEngine.state?.currentRegion){
        active=true;if(!init())return;
        setRegion(GameEngine.state.currentRegion);return;
      }
      if(active)return;
      active=true;if(!init())return;
      reset();load();
    },
    deactivate(){
      element.hidden=true;if(!active)return;
      active=false;clear();if(frame)cancelAnimationFrame(frame);frame=0;
    }
  };
}
