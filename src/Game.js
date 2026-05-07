import * as THREE from 'three/webgpu';
import { Renderer } from './Renderer.js';
import { GameMap, isTileWalkable, gridToWorld, MAP_W, MAP_H } from './Map.js';
import { Player } from './Player.js';
import { Enemy } from './Enemy.js';
import { NPC } from './NPC.js';
import { CombatManager, CombatState } from './Combat.js';
import { Input } from './Input.js';
import { HUD } from './HUD.js';
import { Audio } from './Audio.js';
import { roll20 } from './Dice.js';

export const GameState = {
  LOADING: 'LOADING',
  EXPLORING: 'EXPLORING',
  COMBAT: 'COMBAT',
  DIALOGUE: 'DIALOGUE',
  GAME_OVER: 'GAME_OVER',
  VICTORY: 'VICTORY',
};

export class Game {
  constructor() {
    this.state = GameState.LOADING;
    this.renderer = new Renderer();
    this.input = new Input();
    this.hud = new HUD();
    this.audio = new Audio();
    this.map = null;
    this.player = null;
    this.enemies = [];
    this.npcs = [];
    this.combat = null;
    this._moveTimer = 0;
    this._moveDelay = 0.16;
    this._animFrame = null;
    this._selectionMesh = null;
  }

  async init() {
    this.hud.setLoading('Initializing WebGPU renderer...');
    await this.renderer.init();
    this.audio.init();

    const scene = this.renderer.scene;

    // Map
    this.map = new GameMap(scene);
    this.map.build();

    // Player
    this.player = new Player(scene);
    this.player.build();

    // Enemies
    const enemyPositions = [[16, 4], [15, 11], [3, 7]];
    const names = ['Grix', 'Snag', 'Bork'];
    for (let i = 0; i < enemyPositions.length; i++) {
      const [gx, gy] = enemyPositions[i];
      const e = new Enemy(scene, gx, gy, names[i]);
      e.build();
      this.enemies.push(e);
    }

    // NPC
    const npc = new NPC(scene, 9, 8);
    npc.build();
    this.npcs.push(npc);

    // Enemy HP bars
    this._buildEnemyHPBars(scene);

    // Combat manager
    this.combat = new CombatManager(this.hud, this.audio);
    this.combat.onVictory = (enemy) => this._onEnemyDefeated(enemy);
    this.combat.onDefeat = () => this._onPlayerDefeated();
    this.combat.onFlee = () => {
      this.state = GameState.EXPLORING;
      this.hud.notify('Escaped!');
    };

    // Wire combat buttons
    document.getElementById('btn-attack').addEventListener('click', () => this.combat.playerAttack());
    document.getElementById('btn-spell').addEventListener('click', () => this.combat.playerSpell());
    document.getElementById('btn-flee').addEventListener('click', () => this.combat.playerFlee());
    document.getElementById('btn-potion').addEventListener('click', () => this.combat.playerPotion());

    // Initial HUD
    this.hud.updateHP(this.player.hp, this.player.maxHP);
    this.hud.updateStats(this.player.statsForHUD);
    this.hud.updatePotions(this.player.potions);
    this.hud.log('Welcome to the realm, Hero!', 'system');
    this.hud.log('Use WASD/arrows to move. Approach goblins to fight!', 'system');
    this.hud.log('Press E near Elara (purple robe) to talk.', 'system');

    this.hud.setLoading(null);
    this.state = GameState.EXPLORING;
  }

  _buildEnemyHPBars(scene) {
    for (const enemy of this.enemies) {
      const barGeo = new THREE.PlaneGeometry(0.8, 0.08);
      const barBgMat = new THREE.MeshBasicMaterial({ color: 0x330000 });
      const bg = new THREE.Mesh(barGeo, barBgMat);

      const fillGeo = new THREE.PlaneGeometry(0.8, 0.08);
      const fillMat = new THREE.MeshBasicMaterial({ color: 0x00cc44 });
      const fill = new THREE.Mesh(fillGeo, fillMat);
      fill.renderOrder = 3;
      bg.renderOrder = 3;

      const { x, y } = gridToWorld(enemy.gridX, enemy.gridY);
      bg.position.set(x, y + 0.58, 0.2);
      fill.position.set(x - 0.0, y + 0.58, 0.21);
      scene.add(bg);
      scene.add(fill);

      enemy._hpFill = fill;
      enemy._hpBg = bg;
    }
  }

  _updateEnemyHPBars() {
    for (const enemy of this.enemies) {
      if (!enemy._hpFill) continue;
      const pct = enemy.isAlive ? Math.max(0, enemy.hp / enemy.maxHP) : 0;
      enemy._hpFill.scale.x = pct;
      const { x, y } = gridToWorld(enemy.gridX, enemy.gridY);
      const offsetX = -0.4 * (1 - pct);
      enemy._hpFill.position.set(x + offsetX, y + 0.58, 0.21);
      enemy._hpBg.position.set(x, y + 0.58, 0.2);
      if (!enemy.isAlive) {
        enemy._hpFill.visible = false;
        enemy._hpBg.visible = false;
      }
    }
  }

  start() {
    let last = 0;
    const loop = (time) => {
      const dt = Math.min((time - last) / 1000, 0.1);
      last = time;
      this.update(dt);
      this.renderer.render();
      this._animFrame = requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  update(dt) {
    if (this.state === GameState.EXPLORING) {
      this._updateExploring(dt);
      this.npcs.forEach(n => n.update(dt));
    }
    this._updateCameraFollow();
    this._updateEnemyHPBars();
  }

  _updateExploring(dt) {
    this._moveTimer -= dt;

    if (this._moveTimer > 0) return;

    let dx = 0, dy = 0;

    if (this.input.isDown('up'))         dy = -1;
    else if (this.input.isDown('down'))  dy = 1;
    else if (this.input.isDown('left'))  dx = -1;
    else if (this.input.isDown('right')) dx = 1;

    if (this.input.wasPressed('interact')) {
      this._tryInteract();
      return;
    }

    if (dx === 0 && dy === 0) return;

    const nx = this.player.gridX + dx;
    const ny = this.player.gridY + dy;

    // Enemy collision → combat
    const enemy = this.enemies.find(e => e.isAlive && e.gridX === nx && e.gridY === ny);
    if (enemy) {
      this._startCombat(enemy);
      return;
    }

    // NPC collision → dialogue
    const npc = this.npcs.find(n => n.gridX === nx && n.gridY === ny);
    if (npc) {
      this._openDialogue(npc);
      return;
    }

    // Walkable check
    if (isTileWalkable(nx, ny)) {
      this.player.moveTo(nx, ny);
      this.audio.playWalk();
      this._moveTimer = this._moveDelay;
    }

    // Check adjacent NPCs
    this._checkAdjacentNPC();
  }

  _tryInteract() {
    const px = this.player.gridX, py = this.player.gridY;
    const adjacent = this.npcs.find(n =>
      Math.abs(n.gridX - px) + Math.abs(n.gridY - py) <= 1
    );
    if (adjacent) this._openDialogue(adjacent);
  }

  _checkAdjacentNPC() {
    // hint visual - not needed for MVP
  }

  _startCombat(enemy) {
    this.state = GameState.COMBAT;
    this.combat.start(this.player, enemy);
  }

  _openDialogue(npc) {
    this.state = GameState.DIALOGUE;
    this.hud.showDialogue(
      `${npc.name} the ${npc.title}`,
      `"Greetings, traveler! Goblins have overrun the eastern woods. I can help, but trust must be earned..."`,
      [
        {
          label: 'Trade (get potion)',
          action: () => {
            this.player.potions++;
            this.hud.updatePotions(this.player.potions);
            this.hud.log('Elara gives you a Healing Potion.', 'system');
            this.hud.showDialogue(npc.name, '"Here, take this. Be careful out there!"',
              [{ label: 'Thanks, farewell!', action: () => this._closeDialogue() }]
            );
          }
        },
        {
          label: `Persuade (CHA DC 12)`,
          action: () => this._doPersuasion(npc),
        },
        {
          label: 'Farewell',
          action: () => this._closeDialogue(),
        }
      ]
    );
  }

  _doPersuasion(npc) {
    const check = roll20(this.player.CHAmod);
    this.audio.playDiceRoll();
    this.hud.showDice(20, check.roll, check.modifier, check.total, '🗣️ Persuasion');
    const dc = 12;

    setTimeout(() => {
      if (check.total >= dc) {
        this.hud.log(`Persuasion success! ${check.total} vs DC ${dc}`, 'system');
        this.player.potions += 2;
        this.hud.updatePotions(this.player.potions);
        this.hud.showDialogue(npc.name,
          `"Impressive! Fine words, ${this.player.name}. Here — take TWO potions. May luck favor you!"`,
          [{ label: 'Thank you!', action: () => this._closeDialogue() }]
        );
      } else {
        this.hud.log(`Persuasion failed! ${check.total} vs DC ${dc}`, 'miss');
        this.hud.showDialogue(npc.name,
          `"Ha! Nice try, traveler. Nothing's free. Come back when you have coin."`,
          [{ label: 'Hmph...', action: () => this._closeDialogue() }]
        );
      }
    }, 800);
  }

  _closeDialogue() {
    this.hud.hideDialogue();
    this.state = GameState.EXPLORING;
    this.input.flushPressed();
  }

  _onEnemyDefeated(enemy) {
    const alive = this.enemies.filter(e => e.isAlive).length;
    this.hud.log(`${alive} goblins remain.`, 'system');

    if (alive === 0) {
      this.state = GameState.VICTORY;
      setTimeout(() => {
        this.hud.notify('🏆 VICTORY! All goblins defeated!\n\nYou are the hero of the realm!', 5000);
        this.hud.log('=== VICTORY! All enemies defeated! ===', 'system');
      }, 500);
    } else {
      this.state = GameState.EXPLORING;
    }
  }

  _onPlayerDefeated() {
    this.state = GameState.GAME_OVER;
    this.hud.log('=== GAME OVER ===', 'hit');
    setTimeout(() => {
      this.hud.notify('💀 GAME OVER\n\nPress F5 to restart', 0);
    }, 500);
  }

  _updateCameraFollow() {
    if (!this.player) return;
    const { x, y } = gridToWorld(this.player.gridX, this.player.gridY);
    this.renderer.cameraFollow(x, y, MAP_W, MAP_H);
  }
}
