// Whole-cube rotations for axis diversification: solve the cube with a different
// face as "up" (different two-phase coordinates), map the solution back.
// A facelet is identified by (3D corner/edge point, face normal); a rotation maps both.

const FACES = 'URFDLB';
// 3D point of facelet (face index, row, col), axes x=R, y=U, z=F.
function point(face, r, c) {
  switch (face) {
    case 0: return [c - 1, 1, r - 1];       // U
    case 1: return [1, 1 - r, 1 - c];       // R
    case 2: return [c - 1, 1 - r, 1];       // F
    case 3: return [c - 1, -1, 1 - r];      // D
    case 4: return [-1, 1 - r, c - 1];      // L
    case 5: return [1 - c, 1 - r, -1];      // B
  }
  throw new Error('bad face');
}
const NORMALS = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
const keyOf = (p, n) => p.join(',') + '|' + n.join(',');
const faceletAt = new Map();
for (let f = 0; f < 6; f++) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
  faceletAt.set(keyOf(point(f, r, c), NORMALS[f]), f * 9 + r * 3 + c);
}
// Rotation R1: (x,y,z)->(x,z,-y); new U = old F.  R2: (x,y,z)->(-y,x,z); new U = old R.
// Yaws about the U axis: Yk rotates by k*90 deg. 12 orientations = {id,R1,R2} x {Y0..Y3}.
const comp = (A, B) => ({ fwd: (v) => A.fwd(B.fwd(v)), inv: (v) => B.inv(A.inv(v)) });
const YAW = [
  { fwd: ([x, y, z]) => [x, y, z], inv: ([x, y, z]) => [x, y, z] },
  { fwd: ([x, y, z]) => [z, y, -x], inv: ([x, y, z]) => [-z, y, x] },
  { fwd: ([x, y, z]) => [-x, y, -z], inv: ([x, y, z]) => [-x, y, -z] },
  { fwd: ([x, y, z]) => [-z, y, x], inv: ([x, y, z]) => [z, y, -x] },
];
const AXIS = {
  id: { fwd: ([x, y, z]) => [x, y, z], inv: ([x, y, z]) => [x, y, z] },
  R1: { fwd: ([x, y, z]) => [x, z, -y], inv: ([x, y, z]) => [x, -z, y] },
  R2: { fwd: ([x, y, z]) => [-y, x, z], inv: ([x, y, z]) => [y, -x, z] },
};
export const ROTS = { id: AXIS.id, R1: AXIS.R1, R2: AXIS.R2 };
export const ROTS12 = {};
for (const [an, a] of Object.entries(AXIS)) for (let k = 0; k < 4; k++) ROTS12[`${an}Y${k}`] = comp(a, YAW[k]);
function faceOfNormal([x, y, z]) {
  return NORMALS.findIndex((n) => n[0] === x && n[1] === y && n[2] === z);
}

/** Rotate a facelet string by R: returns the rotated facelet string. */
export function rotateFacelets(s, rot) {
  const out = new Array(54);
  for (let j = 0; j < 54; j++) {
    const f = (j / 9) | 0, r = ((j % 9) / 3) | 0, c = j % 3;
    const q = point(f, r, c);
    const src = faceletAt.get(keyOf(rot.inv(q), rot.inv(NORMALS[f])));
    const oldColor = s[src];
    const newColor = FACES[faceOfNormal(rot.fwd(NORMALS[FACES.indexOf(oldColor)]))];
    out[j] = newColor;
  }
  return out.join('');
}

/** Map a move number from the rotated frame back to the original frame (face only; power same). */
export function unrotateMove(m, rot) {
  const face = (m / 3) | 0;
  const back = faceOfNormal(rot.inv(NORMALS[face]));
  return back * 3 + (m % 3);
}
export function unrotateMoves(moves, rot) { return moves.map((m) => unrotateMove(m, rot)); }
