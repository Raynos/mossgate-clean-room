// Marks at the screen's edge that warn of a blow coming from outside the view:
// a red brush stroke on the side it will come from, swelling as it nears.
import './threat.css';

const MAX = 4;

export class ThreatMarks {
  private root: HTMLElement;
  private marks: HTMLElement[] = [];
  private n = 0;

  constructor(ui: HTMLElement) {
    this.root = document.createElement('div');
    this.root.className = 'threats';
    this.root.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < MAX; i++) {
      const m = document.createElement('i');
      m.innerHTML = '<svg viewBox="0 0 60 120"><path d="M46 6C18 30 10 58 12 62c-2 6 8 30 34 52-12-22-18-36-17-52 0-14 5-30 17-56z"/></svg>';
      m.style.display = 'none';
      this.root.appendChild(m);
      this.marks.push(m);
    }
    ui.appendChild(this.root);
  }

  begin(): void { this.n = 0; }

  /** `angle` round the screen (0 right, pi/2 up), `urgency` 0..1. */
  show(angle: number, urgency: number, big: boolean): void {
    if (this.n >= MAX) return;
    const m = this.marks[this.n++];
    // on an ellipse just inside the screen's edge, the stroke's back to the edge
    const x = 50 + Math.cos(angle) * 44, y = 50 - Math.sin(angle) * 37;
    const s = (big ? 1.25 : 1) * (0.8 + urgency * 0.5);
    m.style.display = '';
    m.style.left = `${x.toFixed(1)}%`;
    m.style.top = `${y.toFixed(1)}%`;
    m.style.opacity = (0.35 + urgency * 0.65).toFixed(2);
    m.style.transform = `translate(-50%,-50%) rotate(${(-angle * 180) / Math.PI}deg) scale(${s.toFixed(2)})`;
  }

  end(): void { for (let i = this.n; i < MAX; i++) this.marks[i].style.display = 'none'; }
}
