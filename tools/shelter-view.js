import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// The shelter viewer is independent of game time and action points.
export function createShelterViewer(loadAsset) {
  const element = document.createElement('section');
  element.className = 'world-panel shelter-view';
  element.innerHTML = `
    <details class="shelter-testing"><summary>Test mode</summary><div class="shelter-test-tools">
      <p>Try shelter upgrades with temporary materials. Your normal save stays unchanged.</p>
      <button type="button" class="shelter-test-start">Start shelter test</button>
      <button type="button" class="shelter-test-refill" hidden>Refill test supplies &amp; AP</button>
    </div></details>
    <div class="shelter-stage">
      <div class="shelter-view-label">Shelter / cutaway</div>
      <button type="button" class="shelter-reset">Reset view</button>
      <p class="shelter-status" role="status">Loading shelter…</p>
    </div>
    <div class="shelter-controls">
      <p class="shelter-hint">W A S D to move · Up / Down to change height · Drag to look</p>
      <details class="scene-movement"><summary>Movement controls</summary>
      <div class="shelter-pad" aria-label="Move camera">
        <button type="button" data-move="forward" aria-label="Move forward">↑</button>
        <button type="button" data-move="left" aria-label="Move left">←</button>
        <button type="button" data-move="back" aria-label="Move backward">↓</button>
        <button type="button" data-move="right" aria-label="Move right">→</button>
      </div>
      <div class="shelter-height" aria-label="Camera height">
        <button type="button" data-move="up" aria-label="Raise camera">Height +</button>
        <button type="button" data-move="down" aria-label="Lower camera">Height −</button>
      </div></details>
    </div>`;
  const stage = element.querySelector('.shelter-stage');
  const status = element.querySelector('.shelter-status');
  const banner=document.createElement('div');
  banner.className='shelter-test-banner';
  banner.hidden=true;
  banner.innerHTML='<span>Shelter test active · Changes will be discarded</span><button type="button">Exit test and restore save</button>';
  document.querySelector('.main-content')?.prepend(banner);
  function syncTestControls() {
    const active=!!GameEngine.shelterTestSnapshot;
    banner.hidden=!active;
    element.querySelector('.shelter-test-start').hidden=active;
    element.querySelector('.shelter-test-refill').hidden=!active;
  }
  function refreshTest() {
    syncTestControls();
    UI.showScreen('shelter');
    syncState();
  }
  element.querySelector('.shelter-test-start').addEventListener('click',()=>{
    if (GameEngine.startShelterTest()) refreshTest();
  });
  element.querySelector('.shelter-test-refill').addEventListener('click',()=>{
    if (GameEngine.refillShelterTest()) { UI.updateTopBar(); UI.renderShelter(); }
  });
  banner.querySelector('button').addEventListener('click',()=>{
    if (GameEngine.endShelterTest()) refreshTest();
  });
  const dialog = document.createElement('dialog');
  dialog.className = 'shelter-interaction';
  dialog.innerHTML = `<div class="shelter-interaction-head"><h3></h3>
    <button type="button" class="shelter-close" aria-label="Close interaction">Close</button></div>
    <p class="shelter-interaction-description"></p><div class="shelter-interaction-actions"></div>`;
  element.append(dialog);
  dialog.querySelector('.shelter-close').addEventListener('click', ()=>dialog.close());
  const props = {
    Bed:['Sleeping area','bed'], Workbench:['Workbench','bench'],
    Shelves:['Supply shelves','inventory'], Cooking_Counter:['Cooking corner','stove'],
    Water_Drum:['Water drum','water'], Table:['Table lamp','table'],
    Fallen_Masonry:['Fallen masonry','clean'],
    Window_Boards_1:['North window','window1'], Window_Boards_2:['West window','window2'],
    Window_Boards_3:['East window','window3']
  };
  for (const [id, label] of Object.entries({
    improvised_bench:'Improvised Bench', alcohol_stove:'Alcohol Stove',
    rain_collector:'Rain Collector', barricade:'Barricade', bed_roll:'Bed Roll',
    water_filter:'Water Filter', herb_garden:'Herb Garden', lookout_post:'Lookout Post'
  })) props['Upgrade_'+id] = [label, 'upgrade:'+id];
  const named = new Map(), windowTargets = [];
  const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();
  let model;
  const access = document.createElement('details');
  access.className = 'shelter-prop-list';
  access.innerHTML = '<summary>Explore shelter props</summary><div></div>';
  element.append(access);
  const list = access.querySelector('div');
  const addListItem = (label,action) => {
    const button=document.createElement('button'); button.type='button'; button.textContent=label;
    button.addEventListener('click',()=>openInteraction(label,action));
    list.append(button);
  };
  for (const [label,action] of [
    ['Sleeping area','bed'],['Workbench','bench'],['Supply shelves','inventory'],
    ['Cooking corner','stove'],['Water drum','water'],['Table lamp','table'],
    ['Fallen masonry','clean'],['North window','window1'],['West window','window2'],['East window','window3']
  ]) addListItem(label,action);
  for (const [name,[label,action]] of Object.entries(props)) {
    if (name.startsWith('Upgrade_')) addListItem(label,action);
  }
  function syncState() {
    const shelter=GameEngine.state?.shelter;
    if (!shelter) return;
    const patched=GameEngine.getPatchedWindows();
    for (const [name,obj] of named) {
      if (name.startsWith('Upgrade_')) obj.visible=!!shelter.upgrades[name.slice(8)];
      if (name.startsWith('Window_Boards_')) obj.visible=patched.includes(Number(name.slice(14)));
      if (name==='Fallen_Masonry') obj.visible=!shelter.debrisCleaned;
    }
    request();
  }
  function openInteraction(label,action) {
    if (!GameEngine.state || blockedUI()) return;
    clearInput();
    const s=GameEngine.state, shelter=s.shelter;
    dialog.querySelector('h3').textContent=label;
    const description=dialog.querySelector('.shelter-interaction-description');
    const actions=dialog.querySelector('.shelter-interaction-actions');
    actions.replaceChildren();
    const add=(text,fn,disabled=false)=>{
      const button=document.createElement('button');button.type='button';button.textContent=text;
      button.disabled=disabled;
      button.addEventListener('click',()=>{dialog.close();fn();syncState();});
      actions.append(button);
    };
    const use=(text,kind,cost,index)=>add(text+' · '+cost+' AP',()=>UI.shelterAction(kind,index),s.ap<cost);
    const upgrade=id=>{
      const data=DATA.shelterUpgrades[id];
      description.textContent=shelter.upgrades[id]?'Built. '+data.description:data.description;
      if (!shelter.upgrades[id]) {
        const locked=data.requires && !shelter.upgrades[data.requires];
        const affordable=Character.canAfford(s.character,data.cost) && s.ap>=data.apCost && !locked;
        const cost=Object.entries(data.cost).map(([r,n])=>n+' '+r).join(', ');
        add('Build · '+data.apCost+' AP / '+cost,()=>UI.buildUpgrade(id),!affordable);
        if (locked) description.textContent+=' Requires '+DATA.shelterUpgrades[data.requires].name+'.';
      }
    };
    if (action==='bed') { description.textContent='Rest to recover health and sanity.'; use('Sleep','rest',8); }
    else if (action==='inventory') {
      description.textContent='Open your inventory to review supplies.';
      add('Open inventory',()=>UI.showScreen('inventory'));
    } else if (action==='bench') {
      if (!shelter.upgrades.improvised_bench) upgrade('improvised_bench');
      else {
        description.textContent='Your crafting bench is ready.';
        add('Open crafting',()=>document.getElementById('shelter-crafting')?.scrollIntoView({behavior:'smooth'}));
      }
    } else if (action==='stove') {
      if (!shelter.upgrades.alcohol_stove) upgrade('alcohol_stove');
      else { description.textContent='The cooking station is ready.'; use('Boil water','boil',2); }
    } else if (action==='water') {
      description.textContent='Review stored water or manage your water upgrades.';
      add('Open inventory',()=>UI.showScreen('inventory'));
      if (!shelter.upgrades.water_filter) add('Water filter',()=>openInteraction('Water Filter','upgrade:water_filter'));
    } else if (action==='table') {
      description.textContent='A warm lamp lights the shelter table.';
    } else if (action==='clean') {
      description.textContent='Clear the fallen masonry for a chance to recover supplies.';
      use('Clear debris','clean',4);
    } else if (action.startsWith('window')) {
      const index=Number(action.slice(6)), patched=GameEngine.getPatchedWindows().includes(index);
      description.textContent=patched?'This window is boarded up.':'Board this window to reduce exposure. Requires 2 wood.';
      if (!patched) add('Board window · 6 AP / 2 wood',()=>UI.shelterAction('patch',index),
        s.ap<6 || Character.getResourceCount(s.character,'wood')<2);
    } else if (action.startsWith('upgrade:')) {
      const id=action.slice(8); upgrade(id);
      if (id==='improvised_bench' && shelter.upgrades[id])
        add('Open crafting',()=>document.getElementById('shelter-crafting')?.scrollIntoView({behavior:'smooth'}));
      if (id==='bed_roll' && shelter.upgrades[id]) use('Sleep','rest',8);
      if (id==='alcohol_stove' && shelter.upgrades[id]) use('Boil water','boil',2);
    }
    dialog.showModal();
  }
  function pick(event) {
    if (!model || !camera) return;
    const rect=renderer.domElement.getBoundingClientRect();
    pointer.set((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);
    raycaster.setFromCamera(pointer,camera);
    const hits=raycaster.intersectObjects([model,...windowTargets],true);
    for (const hit of hits) {
      let obj=hit.object, visible=true, prop;
      for (let p=obj;p;p=p.parent) {
        if (!p.visible) {visible=false;break;}
        if (!prop && props[p.name]) prop=props[p.name];
        if (!prop && p.userData.windowAction) prop=p.userData.windowAction;
      }
      if (!visible) continue;
      if (prop) openInteraction(...prop);
      break;
    }
  }
  let renderer, scene, camera, perspective, ortho, observer, frame = 0, last = 0;
  let cutaway = true;
  let active = false, ready = false, loading = false, yaw = 0, pitch = 0, drag = null;
  const keys = new Set(), held = new Map(), obstacles = [], walls = [];
  const position = new THREE.Vector3();
  const keyMap = {KeyW:'forward', KeyA:'left', KeyS:'back', KeyD:'right', ArrowUp:'up', ArrowDown:'down'};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const blockedUI = () => !!document.querySelector(
    '#confirm-modal:not(.hidden), #result-modal:not(.hidden), .world-settings[open], dialog[open]'
  );
  function request() {
    if (active && !frame && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function reset() {
    cutaway = true;
    if (ortho) { camera = ortho; resize(); }
    position.set(3.5, 7.5, 3.5);
    const dir = new THREE.Vector3(0, .2, 0).sub(position).normalize();
    yaw = Math.atan2(-dir.x, -dir.z);
    pitch = Math.asin(dir.y);
    keys.clear(); held.clear(); last = 0;
    request();
  }
  function enterFreeView() {
    if (!cutaway || !perspective) return;
    cutaway = false; camera = perspective; resize();
  }
  function clearInput() {
    keys.clear(); held.clear(); drag = null; last = 0;
  }
  function overlaps(x, y, z) {
    const r = .22;
    if (Math.abs(x)+Math.abs(z)>7.0) return true;
    return obstacles.some(b => x+r>b.min.x && x-r<b.max.x &&
      z+r>b.min.z && z-r<b.max.z && y+r>b.min.y && y-r<b.max.y);
  }
  function move(forward, right, up, dt) {
    const length = Math.hypot(forward, right) || 1;
    const speed = 2.2 * dt;
    const dx = (-Math.sin(yaw)*forward + Math.cos(yaw)*right) / length * speed;
    const dz = (-Math.cos(yaw)*forward - Math.sin(yaw)*right) / length * speed;
    const x = clamp(position.x+dx, -3.74, 3.74);
    const z = clamp(position.z+dz, -3.74, 3.74);
    if (!overlaps(x, position.y, position.z)) position.x = x;
    if (!overlaps(position.x, position.y, z)) position.z = z;
    const y = clamp(position.y + up * speed, .65, 8.5);
    if (!overlaps(position.x, y, position.z)) position.y = y;
  }
  function tick(time) {
    frame = 0;
    if (!active || document.hidden || !renderer) { last = 0; return; }
    const dt = last ? Math.min(.05, (time-last)/1000) : 0;
    last = time;
    if (blockedUI()) clearInput();
    const down = new Set([...keys, ...held.values()]);
    if (ready) {
      move(Number(down.has('forward'))-Number(down.has('back')),
        Number(down.has('right'))-Number(down.has('left')),
        Number(down.has('up'))-Number(down.has('down')), dt);
      if (cutaway) {
        camera.position.set(10,13,10);
        camera.lookAt(0,1.1,0);
      } else {
        camera.position.copy(position);
        camera.rotation.set(pitch, yaw, 0, 'YXZ');
      }
      const direction = camera.getWorldDirection(new THREE.Vector3());
      for (const wall of walls) {
        const side = wall.userData.wall_side;
        wall.visible = !(
          (side==='south' && position.z>2.3 && direction.z<-.2) ||
          (side==='north' && position.z<-2.3 && direction.z>.2) ||
          (side==='east' && position.x>2.3 && direction.x<-.2) ||
          (side==='west' && position.x<-2.3 && direction.x>.2)
        );
      }
      const sideVisible = side=>walls.find(w=>w.userData.wall_side===side)?.visible;
      const patched=GameEngine.state ? GameEngine.getPatchedWindows() : [];
      for (const [index,side] of [[1,'north'],[2,'west'],[3,'east']]) {
        const boards=named.get('Window_Boards_'+index);
        if (boards) boards.visible=patched.includes(index) && !!sideVisible(side);
      }
      for (const id of ['barricade','lookout_post']) {
        const obj=named.get('Upgrade_'+id);
        if (obj) obj.visible=!!GameEngine.state?.shelter.upgrades[id] && !!sideVisible('south');
      }
      for (const target of windowTargets) {
        const wall=walls.find(w=>w.userData.wall_side===target.userData.side);
        target.visible=!!wall?.visible;
      }
      renderer.render(scene, camera);
    }
    if (down.size) request();
    else last = 0;
  }
  function resize() {
    if (!renderer || !stage.clientWidth || !stage.clientHeight) return;
    const width = Math.min(stage.clientWidth, Math.round(stage.clientHeight*1.3));
    renderer.setSize(width, stage.clientHeight, false);
    renderer.domElement.style.width = width+'px';
    const aspect = width / stage.clientHeight;
    perspective.aspect = aspect;
    // Keep the entire starting cutaway visible on narrow screens.
    perspective.fov = THREE.MathUtils.radToDeg(2*Math.atan(
      Math.tan(THREE.MathUtils.degToRad(82/2))*Math.max(1, 1.35/aspect)
    ));
    perspective.updateProjectionMatrix();
    const h = Math.max(11.5, 13.2/aspect);
    ortho.left = -h*aspect/2; ortho.right = h*aspect/2;
    ortho.top = h/2; ortho.bottom = -h/2;
    ortho.updateProjectionMatrix();
    request();
  }
  async function init() {
    if (loading || ready) return;
    loading = true;
    try {
      renderer = new THREE.WebGLRenderer({antialias:true, alpha:true, powerPreference:'low-power'});
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.35;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      stage.prepend(renderer.domElement);
      renderer.domElement.setAttribute('aria-label', 'Shelter movement view');
      scene = new THREE.Scene();
      perspective = new THREE.PerspectiveCamera(70, 1, .05, 80);
      ortho = new THREE.OrthographicCamera(-7,7,5.25,-5.25,.05,80);
      camera = cutaway ? ortho : perspective;
      scene.add(new THREE.HemisphereLight(0xc5d8e5, 0x566069, 1.8));
      const sun = new THREE.DirectionalLight(0xffe1b3, 2.2);
      sun.position.set(-4, 10, 5);
      sun.castShadow = true;
      sun.shadow.mapSize.set(512,512);
      Object.assign(sun.shadow.camera, {left:-7,right:7,top:7,bottom:-7,near:.5,far:25});
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.normalBias = .03;
      scene.add(sun);
      const lamp = new THREE.PointLight(0xffb65c, 3, 3.6, 2);
      lamp.position.set(.03, 1.38, .35);
      scene.add(lamp);
      observer = new ResizeObserver(resize); observer.observe(stage);
      resize();
      const bytes = await loadAsset('shelter');
      const gltf = await new Promise((resolve,reject)=>new GLTFLoader().parse(bytes,'',resolve,reject));
      model=gltf.scene; scene.add(model);
      gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse(obj=>{
        if (!obj.isMesh) return;
        obj.castShadow = true; obj.receiveShadow = true;
      });
      gltf.scene.traverse(obj=>{
        if (props[obj.name]) named.set(obj.name,obj);
        if (obj.userData.wall_side) walls.push(obj);
        if (obj.userData.collider && !obj.userData.wall_side) obstacles.push(new THREE.Box3().setFromObject(obj));
      });
      for (const [index,side,xyz,size] of [
        [1,'north',[-.35,1.7,-4.1],[1.6,1.1,.45]],
        [2,'west',[-4.1,1.65,1.85],[.45,1.1,1.5]],
        [3,'east',[4.1,1.65,-1.05],[.45,1.1,1.5]]
      ]) {
        const target=new THREE.Mesh(new THREE.BoxGeometry(...size),
          new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));
        target.position.set(...xyz);
        target.userData.side=side;
        target.userData.windowAction=props['Window_Boards_'+index];
        scene.add(target);windowTargets.push(target);
      }
      ready = true;
      status.hidden = true;
      syncState(); resize(); request();
    } catch (error) {
      console.error('Shelter view could not load', error);
      status.textContent = 'Shelter view unavailable. WebGL is required for the movement test.';
    } finally { loading = false; }
  }
  document.addEventListener('keydown', event=>{
    if (!active || !ready || blockedUI() || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
    const moveKey = keyMap[event.code];
    if (moveKey) { event.preventDefault(); enterFreeView(); keys.add(moveKey); request(); }
  });
  document.addEventListener('keyup', event=>{ if (keyMap[event.code]) keys.delete(keyMap[event.code]); });
  window.addEventListener('blur', clearInput);
  document.addEventListener('visibilitychange', ()=>{ clearInput(); if (!document.hidden) request(); });
  element.querySelector('.shelter-reset').addEventListener('click', reset);
  stage.addEventListener('pointerdown', event=>{
    if (event.target !== renderer?.domElement || blockedUI()) return;
    drag = {id:event.pointerId,x:event.clientX,y:event.clientY,
      startX:event.clientX,startY:event.clientY,moved:false};
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove', event=>{
    if (!drag || drag.id!==event.pointerId || blockedUI()) return;
    if (!drag.moved && Math.hypot(event.clientX-drag.startX,event.clientY-drag.startY)<6) return;
    drag.moved=true;
    if (event.clientX !== drag.x || event.clientY !== drag.y) enterFreeView();
    yaw -= (event.clientX-drag.x)*.005;
    pitch = clamp(pitch-(event.clientY-drag.y)*.005,-1.35,1.35);
    drag.x=event.clientX; drag.y=event.clientY; request();
  });
  const endDrag = event=>{
    if (drag && event.type==='pointerup' && !drag.moved && !blockedUI()) pick(event);
    drag=null;
  };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  element.querySelectorAll('[data-move]').forEach(button=>{
    const action=button.dataset.move;
    button.addEventListener('pointerdown', event=>{
      if (!active || blockedUI()) return;
      enterFreeView();
      event.preventDefault(); held.set(event.pointerId,action);
      if (ready) move(Number(action==='forward')-Number(action==='back'),
        Number(action==='right')-Number(action==='left'),
        Number(action==='up')-Number(action==='down'), .08);
      button.setPointerCapture(event.pointerId); request();
    });
    const release = event=>{held.delete(event.pointerId);};
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', release);
    button.addEventListener('click', event=>{
      if (event.detail!==0 || !active || !ready || blockedUI()) return;
      enterFreeView();
      move(Number(action==='forward')-Number(action==='back'),
        Number(action==='right')-Number(action==='left'),
        Number(action==='up')-Number(action==='down'), .12);
      request();
    });
  });
  reset();
  return {
    element,
    syncTestControls,
    activate() {
      syncTestControls();
      if (!active) {active=true; last=0; init(); resize(); request();}
      if (ready) syncState();
    },
    deactivate() {
      active=false; clearInput();
      if (frame) cancelAnimationFrame(frame);
      frame=0; last=0;
    }
  };
}
