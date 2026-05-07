import * as THREE from 'three/webgpu';
import { createMapTexture } from './Sprites.js';

export const MAP_W = 20;
export const MAP_H = 15;

// Tile types: 0=grass, 1=path, 2=tree, 3=water, 5=flower
export const MAP_DATA = [
  [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],
  [2,0,0,0,0,5,0,0,0,0,0,0,0,5,0,0,0,0,0,2],
  [2,0,0,2,0,0,0,0,0,0,0,0,0,0,0,2,0,0,0,2],
  [2,0,0,0,0,0,0,3,3,3,3,0,0,0,0,0,0,0,0,2],
  [2,0,2,0,0,0,0,3,0,0,3,0,0,0,0,0,2,0,0,2],
  [2,0,0,0,0,0,0,3,0,0,3,0,0,0,0,0,0,0,0,2],
  [2,0,0,0,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,2],
  [2,0,0,0,1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,2],
  [2,0,0,0,1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,2],
  [2,0,0,0,1,1,1,1,1,1,1,1,1,1,1,0,0,0,0,2],
  [2,0,0,0,0,0,0,3,0,0,3,0,0,0,0,0,0,0,0,2],
  [2,0,0,0,0,0,0,3,3,3,3,0,0,0,0,0,0,0,0,2],
  [2,0,5,0,0,0,0,0,0,0,0,0,0,0,2,0,0,5,0,2],
  [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
  [2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2],
];

export const WALKABLE = new Set([0, 1, 5]);

export function isTileWalkable(x, y) {
  if (x < 0 || x >= MAP_W || y < 0 || y >= MAP_H) return false;
  return WALKABLE.has(MAP_DATA[y][x]);
}

// Grid position → world XY (camera looks along -Z, map in XY plane)
// PlaneGeometry(MAP_W, MAP_H) centered at origin
// Tile (0,0) = top-left → world (-9.5, 7, 0)
export function gridToWorld(gx, gy) {
  return {
    x: gx - MAP_W / 2 + 0.5,
    y: -(gy - MAP_H / 2 + 0.5),
  };
}

export class GameMap {
  constructor(scene) {
    this.scene = scene;
    this.mesh = null;
  }

  build() {
    const texture = createMapTexture(MAP_DATA, MAP_W, MAP_H);
    texture.flipY = true;

    const geo = new THREE.PlaneGeometry(MAP_W, MAP_H);
    const mat = new THREE.MeshBasicMaterial({ map: texture });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.position.set(0, 0, 0);
    this.scene.add(this.mesh);
  }
}
