import { roll20, rollDamage, rollInitiative } from './Dice.js';

export const CombatState = {
  INACTIVE: 'INACTIVE',
  ROLL_INITIATIVE: 'ROLL_INITIATIVE',
  PLAYER_TURN: 'PLAYER_TURN',
  ENEMY_TURN: 'ENEMY_TURN',
  VICTORY: 'VICTORY',
  DEFEAT: 'DEFEAT',
};

export class CombatManager {
  constructor(hud, audio) {
    this.hud = hud;
    this.audio = audio;
    this.state = CombatState.INACTIVE;
    this.player = null;
    this.enemy = null;
    this.onVictory = null;
    this.onDefeat = null;
    this._busy = false;
  }

  start(player, enemy) {
    this.player = player;
    this.enemy = enemy;
    this.state = CombatState.ROLL_INITIATIVE;
    this._busy = false;
    player.resetCombat();

    this.audio.playCombatStart();
    this.hud.log(`⚔️ Combat starts! ${player.name} vs ${enemy.name}`, 'system');

    // Roll initiative
    const pInit = rollInitiative(player.DEXmod);
    const eInit = rollInitiative(enemy.DEXmod);
    this.hud.log(`Initiative: ${player.name} rolled ${pInit} | ${enemy.name} rolled ${eInit}`, 'system');

    if (pInit >= eInit) {
      this.hud.log(`${player.name} acts first!`, 'system');
      this._beginPlayerTurn();
    } else {
      this.hud.log(`${enemy.name} acts first!`, 'system');
      this._beginEnemyTurn();
    }
  }

  _beginPlayerTurn() {
    this.state = CombatState.PLAYER_TURN;
    this.hud.showCombat(true);
    this.hud.enableCombatButtons(true);
    this.hud.log(`— Your turn —`, 'system');
    this.hud.updatePotions(this.player.potions);
  }

  _beginEnemyTurn() {
    this.state = CombatState.ENEMY_TURN;
    this.hud.showCombat(true);
    this.hud.enableCombatButtons(false);
    this.hud.log(`— ${this.enemy.name}'s turn —`, 'system');

    setTimeout(() => {
      this._doEnemyAttack();
    }, 900);
  }

  playerAttack() {
    if (this.state !== CombatState.PLAYER_TURN || this._busy) return;
    this._busy = true;
    this.hud.enableCombatButtons(false);

    const atk = this.player.getAttackRoll();
    this.audio.playDiceRoll();
    this.hud.showDice(20, atk.roll, atk.modifier, atk.total, '⚔️ Attack');

    setTimeout(() => {
      if (atk.nat20) {
        this.hud.log(`💥 CRITICAL HIT! Roll: ${atk.roll} (natural 20)`, 'hit');
        const dmg1 = this.player.getDamageRoll();
        const dmg2 = this.player.getDamageRoll();
        const total = dmg1.total + dmg2.total;
        this.hud.log(`Damage: ${dmg1.total} + ${dmg2.total} = ${total} (crit double dice)`, 'dmg');
        this.audio.playAttack();
        const dead = this.enemy.takeDamage(total);
        this._flashEnemy();
        if (dead) { this._victory(); return; }
      } else if (atk.nat1) {
        this.hud.log(`💨 FUMBLE! Roll: 1 — attack fails badly.`, 'miss');
        this.audio.playMiss();
      } else if (atk.total >= this.enemy.AC) {
        this.hud.log(`✅ Hit! Roll: ${atk.roll} + ${atk.modifier} = ${atk.total} vs AC ${this.enemy.AC}`, 'hit');
        const dmg = this.player.getDamageRoll();
        this.hud.log(`Damage: [${dmg.rolls.join(',')}] + ${dmg.modifier} = ${dmg.total}`, 'dmg');
        this.audio.playAttack();
        const dead = this.enemy.takeDamage(dmg.total);
        this._flashEnemy();
        if (dead) { this._victory(); return; }
      } else {
        this.hud.log(`❌ Miss! Roll: ${atk.roll} + ${atk.modifier} = ${atk.total} vs AC ${this.enemy.AC}`, 'miss');
        this.audio.playMiss();
      }

      this._busy = false;
      this._beginEnemyTurn();
    }, 600);
  }

  playerSpell() {
    if (this.state !== CombatState.PLAYER_TURN || this._busy) return;
    if (this.player.spellsLeft <= 0) {
      this.hud.log('No spell slots remaining!', 'miss');
      return;
    }
    this._busy = true;
    this.player.spellsLeft--;
    this.hud.enableCombatButtons(false);

    const dmg = this.player.getSpellDamageRoll();
    this.audio.playDiceRoll();
    this.hud.showDice(4, dmg.rolls[0], dmg.modifier, dmg.total, '✨ Magic Missile');

    setTimeout(() => {
      this.hud.log(`✨ Magic Missile auto-hits! [${dmg.rolls.join(',')}] + ${dmg.modifier} = ${dmg.total} force damage`, 'hit');
      this.audio.playAttack();
      const dead = this.enemy.takeDamage(dmg.total);
      this._flashEnemy();
      if (dead) { this._victory(); return; }
      this._busy = false;
      this._beginEnemyTurn();
    }, 600);
  }

  playerPotion() {
    if (this.state !== CombatState.PLAYER_TURN || this._busy) return;
    if (this.player.potions <= 0) {
      this.hud.log('No potions!', 'miss');
      return;
    }
    this._busy = true;
    this.hud.enableCombatButtons(false);

    const heal = this.player.usePotion();
    this.audio.playHeal();
    this.hud.showDice(4, heal, 2, heal, '🧪 Potion');
    this.hud.log(`🧪 Healing Potion! Restored ${heal} HP.`, 'system');
    this.hud.updateHP(this.player.hp, this.player.maxHP);
    this.hud.updatePotions(this.player.potions);

    setTimeout(() => {
      this._busy = false;
      this._beginEnemyTurn();
    }, 600);
  }

  playerFlee() {
    if (this.state !== CombatState.PLAYER_TURN || this._busy) return;
    this._busy = true;
    this.hud.enableCombatButtons(false);

    const check = roll20(this.player.DEXmod);
    this.audio.playDiceRoll();
    this.hud.showDice(20, check.roll, check.modifier, check.total, '🏃 Flee (DC 10)');

    setTimeout(() => {
      if (check.total >= 10) {
        this.hud.log(`🏃 Escaped! Roll: ${check.total} vs DC 10.`, 'system');
        this._endCombat();
        if (this.onFlee) this.onFlee();
      } else {
        this.hud.log(`❌ Failed to flee (${check.total} vs DC 10). Enemy attacks!`, 'miss');
        this._busy = false;
        this._beginEnemyTurn();
      }
    }, 600);
  }

  _doEnemyAttack() {
    if (!this.enemy.isAlive) { this._victory(); return; }

    const atk = this.enemy.getAttackRoll();
    this.audio.playDiceRoll();
    this.hud.showDice(20, atk.roll, atk.modifier, atk.total, `${this.enemy.name} attacks`);

    setTimeout(() => {
      if (atk.nat20) {
        const dmg1 = this.enemy.getDamageRoll();
        const dmg2 = this.enemy.getDamageRoll();
        const total = dmg1.total + dmg2.total;
        this.hud.log(`💥 ${this.enemy.name} CRITS! ${total} damage!`, 'hit');
        this.audio.playHurt();
        const dead = this.player.takeDamage(total);
        this.hud.updateHP(this.player.hp, this.player.maxHP);
        if (dead) { this._defeat(); return; }
      } else if (atk.total >= this.player.AC) {
        const dmg = this.enemy.getDamageRoll();
        this.hud.log(`💔 ${this.enemy.name} hits! [${dmg.rolls.join(',')}]+${dmg.modifier} = ${dmg.total} damage.`, 'hit');
        this.audio.playHurt();
        const dead = this.player.takeDamage(dmg.total);
        this.hud.updateHP(this.player.hp, this.player.maxHP);
        if (dead) { this._defeat(); return; }
      } else {
        this.hud.log(`🛡️ ${this.enemy.name} misses! (${atk.total} vs AC ${this.player.AC})`, 'miss');
        this.audio.playMiss();
      }

      this._beginPlayerTurn();
    }, 700);
  }

  _flashEnemy() {
    if (!this.enemy.mesh) return;
    const mat = this.enemy.mesh.material;
    const orig = mat.color.clone();
    mat.color.set(0xffffff);
    setTimeout(() => mat.color.copy(orig), 120);
    setTimeout(() => mat.color.set(0xff3333), 240);
    setTimeout(() => mat.color.copy(orig), 360);
  }

  _victory() {
    this.state = CombatState.VICTORY;
    this.hud.showCombat(false);
    this.audio.playVictory();
    this.hud.log(`🏆 ${this.enemy.name} defeated!`, 'system');

    // Loot
    if (Math.random() < 0.5) {
      this.player.potions++;
      this.hud.log(`Found a Healing Potion!`, 'system');
      this.hud.updatePotions(this.player.potions);
    }

    this._endCombat();
    if (this.onVictory) this.onVictory(this.enemy);
  }

  _defeat() {
    this.state = CombatState.DEFEAT;
    this.hud.showCombat(false);
    this.audio.playDefeat();
    this.hud.log(`💀 You have been defeated...`, 'hit');
    this._endCombat();
    if (this.onDefeat) this.onDefeat();
  }

  _endCombat() {
    this.state = CombatState.INACTIVE;
    this._busy = false;
    this.hud.showCombat(false);
  }
}
