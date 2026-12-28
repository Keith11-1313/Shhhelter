import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// The shelter viewer is independent of game time and action points.
export function createShelterViewer(loadAsset) {
  const element = document.createElement('section');
  element.className = 'world-panel shelter-view';
  element.innerHTML = `
    <div class="shelter-stage">
      <div class="shelter-view-label">Shelter / cutaway</div>
      <button type="button" class="shelter-reset">Reset view</button>
      <p class="shelter-status" role="status">Loading shelter…</p>
    </div>
    <div class="shelter-controls">
      <p class="shelter-hint">W A S D to move · Up / Down to change height · Drag to look</p>
      <div class="shelter-pad" aria-label="Move camera">
        <button type="button" data-move="forward" aria-label="Move forward">↑</button>
        <button type="button" data-move="left" aria-label="Move left">←</button>
        <button type="button" data-move="back" aria-label="Move backward">↓</button>
        <button type="button" data-move="right" aria-label="Move right">→</button>
      </div>
      <div class="shelter-height" aria-label="Camera height">
        <button type="button" data-move="up" aria-label="Raise camera">Height +</button>
        <button type="button" data-move="down" aria-label="Lower camera">Height −</button>
      </div>
    </div>`;
  const stage = element.querySelector('.shelter-stage');
  const status = element.querySelector('.shelter-status');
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
      scene.add(gltf.scene);
      gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse(obj=>{
        if (!obj.isMesh) return;
        obj.castShadow = true; obj.receiveShadow = true;
      });
      gltf.scene.traverse(obj=>{
        if (obj.userData.wall_side) walls.push(obj);
        if (obj.userData.collider && !obj.userData.wall_side) obstacles.push(new THREE.Box3().setFromObject(obj));
      });
      ready = true;
      status.hidden = true;
      resize(); request();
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
    drag = {id:event.pointerId,x:event.clientX,y:event.clientY};
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove', event=>{
    if (!drag || drag.id!==event.pointerId || blockedUI()) return;
    if (event.clientX !== drag.x || event.clientY !== drag.y) enterFreeView();
    yaw -= (event.clientX-drag.x)*.005;
    pitch = clamp(pitch-(event.clientY-drag.y)*.005,-1.35,1.35);
    drag.x=event.clientX; drag.y=event.clientY; request();
  });
  const endDrag = ()=>{drag=null;};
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
    activate() { if (!active) {active=true; last=0; init(); resize(); request();} },
    deactivate() {
      active=false; clearInput();
      if (frame) cancelAnimationFrame(frame);
      frame=0; last=0;
    }
  };
}
