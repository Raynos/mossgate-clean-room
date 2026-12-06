import type { PropSet } from '../art/kit';
import type { Heights } from './heights';
import { leafShelf } from './crown';

type Knot = [number, number, number, number];

/** A wind-bent willow on the low grassy shore below the Tarn Brazier. */
export function tarnWillow(ps: PropSet, h: Heights): void {
  const x = -107.65, z = -134.65, y = h.h(x, z);
  const bark = { color: 0x55493c, colorTop: 0x928574 };
  const tip = { color: 0x785b43, colorTop: 0xa18a61 };
  // The trunk lies along the contour. Each toe beds separately into the slope.
  const yaw = -0.68;
  const root = (dx: number, dz: number, r: number): Knot => {
    const tx = x + dx * Math.cos(yaw) + dz * Math.sin(yaw);
    const tz = z - dx * Math.sin(yaw) + dz * Math.cos(yaw);
    return [dx, h.h(tx, tz) - y - 0.16, dz, r];
  };
  ps.at(x, y, z, yaw, 1, () => {
    for (const [dx, dz, r] of [[1.16,-0.38,0.23],[0.52,0.94,0.15],[-0.47,-0.9,0.15]]) {
      ps.wood.sweep([root(dx,dz,r*0.63),[dx*0.43,0.09,dz*0.46,r],[-0.11,0.42,0.04,0.26]],
        6,bark,0.81);
    }
    ps.wood.sweep([[0.2,-0.18,0,0.38],[-0.17,0.48,0.04,0.33],[-0.91,0.69,0.29,0.26],
      [-1.73,1.23,0.51,0.18],[-2.27,1.62,0.74,0.12],[-2.73,1.82,0.78,0.046]],
      8,bark,0.84);
    // A weathered fork shows through the lee side of the crown.
    ps.wood.sweep([[-0.67,0.64,0.23,0.16],[-0.82,1.07,-0.20,0.12],[-0.66,1.42,-0.33,0.065],
      [-0.72,1.64,-0.40,0.026]],5,{color:0x817b71,colorTop:0xb0a794});
    for (const [ax,ay,az,bx,by,bz,spread,seed] of [
      [-0.72,0.65,0.22,-1.38,1.53,-0.57,0.80,17],[-1.25,0.96,0.36,-2.09,1.84,-0.34,0.92,29],
      [-1.54,1.11,0.44,-2.54,1.46,1.21,0.87,34],[-2.13,1.54,0.68,-3.14,1.84,0.69,0.98,41],
      [-0.25,0.52,0.03,-0.02,1.10,0.72,0.54,53],
    ]) {
      ps.wood.sweep([[ax,ay,az,0.105],[(ax+bx)*.5,(ay+by)*.5+.07,(az+bz)*.5,0.073],
        [bx,by,bz,0.028]],5,tip);
      leafShelf(ps.leaf,bx,by,bz,spread*0.86,0.48,seed,seed,0x4c6445,seed%2?0x94a672:0xa1a268,false);
      // Loose blades extend beyond the compact silvery-green foliage masses.
      for (const side of [-1,1]) {
        const xx = bx - spread * (side > 0 ? 0.95 : 0.68), zz = bz + side * spread * 0.59;
        ps.wood.sweep([[bx,by,bz,0.036], [xx,by-0.09,zz,0.025],
          [xx-0.26,by-0.66,zz+side*0.08,0.012]], 4, tip);
        for (let i = 0; i < 5; i++) {
          const t = (i + 0.35) / 5, fan = i % 2 ? -1 : 1;
          ps.leaf.ico(1,0,[xx-0.26*t-0.11,by-0.14-t*0.53,zz+side*0.08*t+fan*0.07,
            0.20,fan*0.63,0.70,0.31-t*0.10,0.048,0.085],
            {color:0x697e58,colorTop:i%2?0xb9c28e:0x98ab74,sway:[.28,.45]});
        }
        if (seed % 2 && side === -1)
          ps.leaf.ico(1,0,[xx-0.27,by-0.67,zz-0.08,0.17,0,-0.22,0.060,0.13,0.065],
            {color:0x8b7348,colorTop:0xc9af7a,sway:[.22,.40]});
      }
    }
  });
}
