import { Game } from './game/game';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const ui = document.getElementById('ui') as HTMLElement;
document.body.style.cssText = 'margin:0;overflow:hidden;background:#0d1512;';

Game.create(canvas, ui).then((game) => {
  game.start();
  // debug handle for automated looks and play-tests
  (window as unknown as Record<string, unknown>).__mg = game;
});
