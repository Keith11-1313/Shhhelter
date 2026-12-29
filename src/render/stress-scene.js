import * as THREE from 'three';
import { createTownBoxes, createDummyPositions } from '../rules/stress-town.js';

export function createStressScene(profileName) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x82918b);
  scene.add(new THREE.HemisphereLight(0xfff3dc, 0x728897, 2));
  const sun = new THREE.DirectionalLight(0xffebcf, 2);
  sun.position.set(8, 18, 10);
  scene.add(sun);
  const camera = new THREE.OrthographicCamera(-36, 36, 26, -26, 0.1, 300);
  camera.position.set(72, 60, 72);
  camera.lookAt(24, 0, 24);
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const material = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const matrix = new THREE.Matrix4();
  const color = new THREE.Color();
  for (const chunk of createTownBoxes(profileName)) {
    for (const boxes of chunk) {
      const mesh = new THREE.InstancedMesh(geometry, material, boxes.length);
      mesh.frustumCulled = false;
      boxes.forEach((box, index) => {
        matrix.makeScale(box.sx, box.sy, box.sz);
        matrix.setPosition(box.x, box.y, box.z);
        mesh.setMatrixAt(index, matrix);
        mesh.setColorAt(index, color.setHex(box.color));
      });
      scene.add(mesh);
    }
  }
  const dummies = new THREE.InstancedMesh(geometry, material, 6);
  dummies.frustumCulled = false;
  scene.add(dummies);
  for (let i = 0; i < 6; i++) dummies.setColorAt(i, color.setHex(0xd5b56c));

  function resize(width, height) {
    const aspect = width / height;
    // Fit the entire block in both orientations so all runs use the same load.
    const half = Math.max(26, 36 / aspect);
    camera.left = -half * aspect;
    camera.right = half * aspect;
    camera.top = half;
    camera.bottom = -half;
    camera.updateProjectionMatrix();
  }
  return {
    resize,
    render(renderer, seconds) {
      createDummyPositions(seconds).forEach((p, index) => {
        matrix.makeScale(0.45, 1.3, 0.4);
        matrix.setPosition(p.x, p.y, p.z);
        dummies.setMatrixAt(index, matrix);
      });
      dummies.instanceMatrix.needsUpdate = true;
      renderer.render(scene, camera);
      return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
    },
    dispose() {
      scene.traverse(object => { if (object.isInstancedMesh) object.dispose(); });
      geometry.dispose();
      material.dispose();
    }
  };
}
