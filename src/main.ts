import { Game } from './game/game';
import { bootDone, bootFailed, bootStage } from './ui/loading';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const ui = document.getElementById('ui') as HTMLElement;

// Capture harnesses supply this before loading the module. Ordinary visits use fresh session entropy.
const { __mossgateLifeSeed: lifeSeed } = window as Window & { __mossgateLifeSeed?: number };
Game.create(canvas, ui, bootStage, lifeSeed).then(async (game) => {
  await bootStage('light');
  game.start();
  // debug handle for automated looks and play-tests
  (window as unknown as Record<string, unknown>).__mg = game;
  // the first frames compile every shader; the loading still stays up until they are drawn
  await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => r()))));
  await bootDone();
}, bootFailed);
