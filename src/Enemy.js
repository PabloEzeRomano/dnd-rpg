import * as THREE from 'three/webgpu';
import { statModifier, roll20, rollDamage } from './Dice.js';
import { createGoblinSprite } from './Sprites.js';
import { gridToWorld } from './Map.js';

let _enemyId = 0;

export class Enemy {
  constructor(scene, gx, gy, name = 'Goblin') {
    this.id = ++_enemyId;
    this.name = name;
    this.type = 'goblin';

    this.STR = 8;
    this.DEX = 14;
    this.CON = 10;

    this.STRmod = statModifier(this.STR);
    this.DEXmod = statModifier(this.DEX);
    this.CONmod = statModifier(this.CON);

    this.maxHP = 7;
    this.hp = this.maxHP;
    this.AC = 13;
    this.attackBonus = this.DEXmod + 2;
    this.damageBonus = this.DEXmod;

    this.gridX = gx;
    this.gridY = gy;
    this.isAlive = true;

    this.mesh = null;
    this._scene = scene;
  }

  build() {
    const tex = createGoblinSprite();
    const geo = new THREE.PlaneGeometry(1, 1);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.05 });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.renderOrder = 2;
    this._syncMeshPos();
    this._scene.add(this.mesh);
  }

  _syncMeshPos() {
    if (!this.mesh) return;
    const { x, y } = gridToWorld(this.gridX, this.gridY);
    this.mesh.position.set(x, y, 0.1);
  }

  getAttackRoll() {
    return roll20(this.attackBonus);
  }

  getDamageRoll() {
    return rollDamage(1, 6, this.damageBonus);
  }

  takeDamage(amount) {
    this.hp = Math.max(0, this.hp - amount);
    if (this.hp <= 0) this.die();
    return this.hp <= 0;
  }

  die() {
    this.isAlive = false;
    if (this.mesh) {
      // Tint red and fade
      this.mesh.material.color.set(0x880000);
      this.mesh.material.opacity = 0.4;
      this.mesh.position.z = -0.05;
    }
  }

  hpPercent() {
    return this.hp / this.maxHP;
  }
}
