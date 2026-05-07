import * as THREE from 'three/webgpu';
import { statModifier, roll20, rollDamage } from './Dice.js';
import { createPlayerSprite } from './Sprites.js';
import { gridToWorld } from './Map.js';

export class Player {
  constructor(scene) {
    this.name = 'Hero';
    this.level = 1;
    this.proficiency = 2;

    this.STR = 14;
    this.DEX = 12;
    this.CON = 13;
    this.INT = 10;
    this.WIS = 11;
    this.CHA = 13;

    this.STRmod = statModifier(this.STR);
    this.DEXmod = statModifier(this.DEX);
    this.CONmod = statModifier(this.CON);
    this.INTmod = statModifier(this.INT);
    this.WISmod = statModifier(this.WIS);
    this.CHAmod = statModifier(this.CHA);

    this.maxHP = 10 + this.CONmod;
    this.hp = this.maxHP;
    this.AC = 10 + this.DEXmod;
    this.attackBonus = this.STRmod + this.proficiency;
    this.damageBonus = this.STRmod;

    this.potions = 1;
    this.spellsLeft = 1;

    this.gridX = 10;
    this.gridY = 13;

    this.mesh = null;
    this._scene = scene;
  }

  get statsForHUD() {
    return {
      STR: this.STR, STRmod: this.STRmod,
      DEX: this.DEX, DEXmod: this.DEXmod,
      CON: this.CON, CONmod: this.CONmod,
      INT: this.INT, INTmod: this.INTmod,
      AC: this.AC, level: this.level,
    };
  }

  build() {
    const tex = createPlayerSprite();
    const geo = new THREE.PlaneGeometry(1, 1);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.05 });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.renderOrder = 2;
    this._syncMeshPos();
    this._scene.add(this.mesh);
  }

  moveTo(gx, gy) {
    this.gridX = gx;
    this.gridY = gy;
    this._syncMeshPos();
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

  getSpellDamageRoll() {
    return rollDamage(2, 4, this.INTmod);
  }

  usePotion() {
    if (this.potions <= 0) return 0;
    this.potions--;
    const heal = rollDamage(2, 4, 2).total;
    this.hp = Math.min(this.maxHP, this.hp + heal);
    return heal;
  }

  takeDamage(amount) {
    this.hp = Math.max(0, this.hp - amount);
    return this.hp <= 0;
  }

  isAlive() {
    return this.hp > 0;
  }

  resetCombat() {
    this.spellsLeft = 1;
  }
}
