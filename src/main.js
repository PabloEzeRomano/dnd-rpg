import { Game } from './Game.js';

async function main() {
  const game = new Game();
  try {
    await game.init();
    game.start();
  } catch (err) {
    console.error('Game init error:', err);
    const el = document.getElementById('loading');
    if (el) {
      el.style.color = '#e74c3c';
      el.textContent = `Error: ${err.message}. Check console for details.`;
    }
  }
}

main();
