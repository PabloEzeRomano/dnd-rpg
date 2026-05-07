import * as THREE from 'three/webgpu';
import { createNPCSprite } from './Sprites.js';
import { gridToWorld } from './Map.js';

export class NPC {
  constructor(scene, gx, gy) {
    this.name = 'Elara';
    this.title = 'Merchant';
    this.gridX = gx;
    this.gridY = gy;
    this.mesh = null;
    this._scene = scene;
    this._bobTime = 0;
    this._baseY = 0;
  }

  build() {
    const tex = createNPCSprite();
    const geo = new THREE.PlaneGeometry(1, 1);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.05 });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.renderOrder = 2;
    const { x, y } = gridToWorld(this.gridX, this.gridY);
    this._baseY = y;
    this.mesh.position.set(x, y, 0.1);
    this._scene.add(this.mesh);
  }

  update(dt) {
    if (!this.mesh) return;
    this._bobTime += dt;
    const { x } = gridToWorld(this.gridX, this.gridY);
    this.mesh.position.set(x, this._baseY + Math.sin(this._bobTime * 2) * 0.04, 0.1);
  }
}
