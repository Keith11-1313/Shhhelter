import * as THREE from 'three';
import { world, isWallCell } from '../data/world.js';
import { cameraSettings } from '../data/camera.js';
import { performanceSettings } from '../data/performance.js';
import { stressProfiles, stressPixelRatio } from '../data/stress.js';
import { createStressScene } from './stress-scene.js';

export function createScene(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, performanceSettings.maxPixelRatio));
  container.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x82918b);
  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 150);
  const materials = new Map();
  function material(color) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color }));
    return materials.get(color);
  }
  function box(parent, x, y, z, sx, sy, sz, color, id = null) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), material(color));
    mesh.position.set(x, y, z);
    if (id) mesh.userData.interaction = id;
    parent.add(mesh);
    return mesh;
  }
  scene.add(new THREE.HemisphereLight(0xfff3dc, 0x728897, 2));
  const sun = new THREE.DirectionalLight(0xffebcf, 2);
  sun.position.set(8, 18, 10);
  scene.add(sun);

  box(scene, 8.5, -0.18, 5.5, 18, 0.3, 12, 0x81927d);
  box(scene, 8.5, -0.015, 9.5, 18, 0.04, 3, 0x657077);
  const gridPoints = [];
  for (let x = -0.5; x <= 17.5; x++) gridPoints.push(x, 0.025, -0.5, x, 0.025, 11.5);
  for (let z = -0.5; z <= 11.5; z++) gridPoints.push(-0.5, 0.025, z, 17.5, 0.025, z);
  const gridGeometry = new THREE.BufferGeometry();
  gridGeometry.setAttribute('position', new THREE.Float32BufferAttribute(gridPoints, 3));
  scene.add(new THREE.LineSegments(gridGeometry, new THREE.LineBasicMaterial({
    color: 0x738087, transparent: true, opacity: 0.24
  })));
  const house = new THREE.Group();
  scene.add(house);
  const houseFloor = box(house, 4.5, 0.015, 4.5, 6, 0.04, 6, 0xa6a39a, 'house');
  const walls = [];
  for (let x = 2; x <= 7; x++) {
    for (let z = 2; z <= 7; z++) {
      if (!isWallCell(x, z)) continue;
      const horizontal = z === 2 || z === 7 || (z === 5 && x === 5);
      const wall = box(house, x, 1.15, z, horizontal ? 1.05 : 0.2, 2.3,
        horizontal ? 0.2 : 1.05, 0xbab8ad, 'house');
      walls.push({ mesh: wall, x, z, horizontal });
    }
  }
  const roof = box(house, 4.5, 2.45, 4.5, 6.3, 0.2, 6.3, 0x777f86, 'house');
  const door = box(scene, 5.38, 1, 6.85, 0.12, 2, 0.9, 0x856c53, 'door');
  const vehicle = new THREE.Group();
  scene.add(vehicle);
  box(vehicle, 12.5, 0.65, 4.5, 1.9, 1.1, 1.9, 0x687f89, 'vehicle');
  box(vehicle, 12.3, 1.4, 4.5, 1.2, 0.5, 1.7, 0x91a4ac, 'vehicle');

  const survivor = new THREE.Group();
  scene.add(survivor);
  box(survivor, 0, 0.65, 0, 0.48, 1, 0.38, 0xd5b56c);
  box(survivor, 0, 1.3, 0, 0.38, 0.38, 0.38, 0xd6ad87);
  const marker = new THREE.Mesh(new THREE.RingGeometry(0.37, 0.43, 24),
    new THREE.MeshBasicMaterial({ color: 0xf6dc89, side: THREE.DoubleSide }));
  marker.rotation.x = -Math.PI / 2;
  marker.position.y = 0.045;
  survivor.add(marker);

  const outline = new THREE.Box3Helper(new THREE.Box3(), 0xffdf86);
  outline.visible = false;
  scene.add(outline);
  const objects = { house, door, vehicle };
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hitPoint = new THREE.Vector3();
  let width = 1;
  let height = 1;
  let indoors = false;
  let stress = null;
  let stressProfile = null;
  let pixelRatio = Math.min(window.devicePixelRatio || 1, performanceSettings.maxPixelRatio);

  function resize() {
    width = container.clientWidth || 1;
    height = container.clientHeight || 1;
    const half = cameraSettings.viewHeight / 2;
    camera.left = -half * width / height;
    camera.right = half * width / height;
    camera.top = half;
    camera.bottom = -half;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    stress?.resize(width, height);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();

  function setRay(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set((clientX - rect.left) / rect.width * 2 - 1,
      -(clientY - rect.top) / rect.height * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
  }
  function pick(clientX, clientY) {
    setRay(clientX, clientY);
    const candidates = [roof, door, ...(!indoors ? [houseFloor] : []), ...walls.map(wall => wall.mesh), ...vehicle.children]
      .filter(mesh => mesh.visible && mesh.userData.interaction);
    const hit = raycaster.intersectObjects(candidates, false)[0];
    if (hit) return { id: hit.object.userData.interaction };
    if (raycaster.ray.intersectPlane(ground, hitPoint)) {
      return { cell: { x: Math.round(hitPoint.x), z: Math.round(hitPoint.z) } };
    }
    return null;
  }
  function render(movement, view, highlight) {
    camera.position.set(view.x + Math.sin(view.yaw) * 32, 32, view.z + Math.cos(view.yaw) * 32);
    camera.lookAt(view.x, 0, view.z);
    camera.zoom = view.zoom;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    roof.visible = !movement.indoors && view.wallMode !== 'down';
    for (const wall of walls) {
      const facing = wall.horizontal
        ? (wall.z >= 7 && Math.cos(view.yaw) > 0) || (wall.z <= 2 && Math.cos(view.yaw) < 0)
        : (wall.x >= 7 && Math.sin(view.yaw) > 0) || (wall.x <= 2 && Math.sin(view.yaw) < 0);
      const heightScale = view.wallMode === 'down' ? 0.08 :
        view.wallMode === 'cutaway' && (facing || (movement.indoors && wall.x > 2 && wall.x < 7 && wall.z > 2 && wall.z < 7)) ? 0.22 : 1;
      wall.mesh.scale.y = heightScale;
      wall.mesh.position.y = 1.15 * heightScale;
    }
    indoors = movement.indoors;
    door.scale.y = view.wallMode === 'down' ? 0.08 : 1;
    door.position.y = door.scale.y;
    survivor.position.set(movement.position.x, 0.04, movement.position.z);
    survivor.visible = !movement.inVehicle;
    outline.visible = Boolean(highlight && objects[highlight]);
    if (outline.visible) {
      outline.box.setFromObject(objects[highlight]);
      outline.updateMatrixWorld();
    }
    renderer.render(scene, camera);
    return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
  }
  return {
    canvas: renderer.domElement, pick, render,
    setStress(profile, scale = 1) {
      if (profile && !stressProfiles[profile]) throw new RangeError('Unknown stress profile');
      if (stressProfile !== profile) {
        stress?.dispose();
        stress = profile ? createStressScene(profile) : null;
        stressProfile = profile;
        stress?.resize(width, height);
      }
      const ratio = profile
        ? stressPixelRatio(stressProfiles[profile], window.devicePixelRatio, scale)
        : Math.min(window.devicePixelRatio || 1, performanceSettings.maxPixelRatio);
      if (ratio !== pixelRatio) {
        pixelRatio = ratio;
        renderer.setPixelRatio(ratio);
        renderer.setSize(width, height, false);
      }
    },
    renderStress(seconds) { return stress.render(renderer, seconds); },
    get pixelRatio() { return pixelRatio; },
    worldPerPixel(view) { return cameraSettings.viewHeight / height / view.zoom / Math.SQRT1_2; },
    dispose() {
      observer.disconnect();
      stress?.dispose();
      scene.traverse(object => { if (object.geometry) object.geometry.dispose(); });
      for (const mat of materials.values()) mat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    }
  };
}



