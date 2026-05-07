export class HUD {
  constructor() {
    this.logEl = document.getElementById('combat-log');
    this.diceEl = document.getElementById('dice-display');
    this.actionsEl = document.getElementById('combat-actions');
    this.dialogueEl = document.getElementById('dialogue');
    this.notifEl = document.getElementById('notification');
    this._notifTimeout = null;
    this._diceTimeout = null;
  }

  updateHP(current, max) {
    document.getElementById('hp-current').textContent = current;
    document.getElementById('hp-max').textContent = max;
    const pct = Math.max(0, (current / max) * 100);
    const fill = document.getElementById('hp-fill');
    fill.style.width = pct + '%';
    fill.style.background = pct > 50
      ? 'linear-gradient(90deg,#27ae60,#2ecc71)'
      : pct > 25
      ? 'linear-gradient(90deg,#e67e22,#f39c12)'
      : 'linear-gradient(90deg,#c0392b,#e74c3c)';
  }

  updateStats(stats) {
    document.getElementById('stat-str').textContent = `${stats.STR} (${fmt(stats.STRmod)})`;
    document.getElementById('stat-dex').textContent = `${stats.DEX} (${fmt(stats.DEXmod)})`;
    document.getElementById('stat-con').textContent = `${stats.CON} (${fmt(stats.CONmod)})`;
    document.getElementById('stat-int').textContent = `${stats.INT} (${fmt(stats.INTmod)})`;
    document.getElementById('stat-ac').textContent = stats.AC;
    document.getElementById('stat-level').textContent = stats.level;
  }

  updatePotions(count) {
    const btn = document.getElementById('btn-potion');
    if (btn) btn.textContent = `🧪 Potion (${count})`;
    const span = document.getElementById('hud-potions');
    if (span) span.textContent = count;
  }

  showDice(dieType, roll, modifier, total, label = '') {
    if (this._diceTimeout) clearTimeout(this._diceTimeout);
    document.getElementById('dice-type').textContent = `${label || ''} d${dieType}`;
    document.getElementById('dice-result').textContent = roll;
    document.getElementById('dice-modifier').textContent = modifier >= 0 ? `+${modifier}` : `${modifier}`;
    document.getElementById('dice-total').textContent = `= ${total}`;
    this.diceEl.classList.add('active');
    this._diceTimeout = setTimeout(() => this.diceEl.classList.remove('active'), 3000);
  }

  hideDice() {
    this.diceEl.classList.remove('active');
  }

  log(msg, type = '') {
    const el = document.createElement('div');
    el.className = 'log-entry' + (type ? ' log-' + type : '');
    el.textContent = msg;
    this.logEl.appendChild(el);
    this.logEl.scrollTop = this.logEl.scrollHeight;
    while (this.logEl.children.length > 30) {
      this.logEl.removeChild(this.logEl.firstChild);
    }
  }

  showCombat(show) {
    this.actionsEl.classList.toggle('active', show);
  }

  enableCombatButtons(enabled) {
    this.actionsEl.querySelectorAll('button').forEach(b => {
      b.disabled = !enabled;
    });
  }

  showDialogue(speaker, text, options) {
    document.getElementById('dialogue-speaker').textContent = speaker;
    document.getElementById('dialogue-text').textContent = text;
    const optsEl = document.getElementById('dialogue-options');
    optsEl.innerHTML = '';
    options.forEach(opt => {
      const btn = document.createElement('button');
      btn.className = 'dialogue-btn';
      btn.textContent = opt.label;
      btn.addEventListener('click', opt.action);
      optsEl.appendChild(btn);
    });
    this.dialogueEl.classList.add('active');
  }

  hideDialogue() {
    this.dialogueEl.classList.remove('active');
  }

  notify(msg, duration = 2500) {
    if (this._notifTimeout) clearTimeout(this._notifTimeout);
    this.notifEl.textContent = msg;
    this.notifEl.classList.add('active');
    this._notifTimeout = setTimeout(() => this.notifEl.classList.remove('active'), duration);
  }

  setLoading(text) {
    const el = document.getElementById('loading');
    if (el) el.textContent = text || '';
    if (!text && el) el.style.display = 'none';
  }
}

function fmt(n) {
  return n >= 0 ? `+${n}` : `${n}`;
}
