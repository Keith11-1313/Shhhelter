import { cameraSettings } from '../data/camera.js';

export function createCameraState(start) {
  const state = {
    x: start.x, z: start.z, yaw: Math.PI / 4, zoom: 1,
    following: true, wallMode: 'cutaway',
    rotate(radians) { this.yaw += radians; },
    zoomBy(factor) {
      if (Number.isFinite(factor) && factor > 0) {
        this.zoom = Math.min(cameraSettings.maxZoom, Math.max(cameraSettings.minZoom, this.zoom * factor));
      }
    },
    pan(dx, dy, worldPerPixel) {
      this.following = false;
      this.x += (-dx * Math.SQRT1_2 * Math.cos(this.yaw) - dy * Math.sin(this.yaw)) * worldPerPixel;
      this.z += (dx * Math.SQRT1_2 * Math.sin(this.yaw) - dy * Math.cos(this.yaw)) * worldPerPixel;
    },
    follow(position) {
      if (this.following) { this.x = position.x; this.z = position.z; }
    },
    recenter(position) {
      this.following = true;
      this.follow(position);
    },
    cycleWalls() {
      const index = cameraSettings.wallModes.indexOf(this.wallMode);
      this.wallMode = cameraSettings.wallModes[(index + 1) % cameraSettings.wallModes.length];
      return this.wallMode;
    }
  };
  return state;
}


