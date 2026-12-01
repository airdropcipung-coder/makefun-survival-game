// The vale: generation of trees, rocks, berry bushes, grass and the lake,
// plus the morning regrowth that makes each day worth gathering again.
import { WORLD_W, WORLD_H } from './config.js';

export const KIND_TREE = 'tree';
export const KIND_ROCK = 'rock';
export const KIND_BUSH = 'bush';
export const KIND_GRASS = 'grass';

function scatter(random, count, margin) {
  const points = [];
  for (let i = 0; i < count; i += 1) {
    points.push({
      x: margin + random.next() * (WORLD_W - margin * 2),
      y: margin + random.next() * (WORLD_H - margin * 2),
    });
  }
  return points;
}

function farEnough(p, placed, minDist) {
  for (const q of placed) {
    const dx = p.x - q.x;
    const dy = p.y - q.y;
    if (dx * dx + dy * dy < minDist * minDist) return false;
  }
  return true;
}

/** Build a fresh vale. The lake sits in the north-west; the clearing in the
 *  centre is where a first campfire belongs. */
export function generateWorld(random) {
  const lake = { x: 480, y: 420, rx: 260, ry: 170 };
  const placed = [];
  const nodes = [];

  function add(kind, x, y, radius) {
    const node = { kind, x, y, radius, amount: kind === KIND_TREE ? 3 : kind === KIND_ROCK ? 2 : 1, alive: true, sway: random.next() * 6.28 };
    nodes.push(node);
    placed.push({ x, y });
    return node;
  }

  for (const p of scatter(random, 90, 90)) {
    if (!farEnough(p, placed, 95)) continue;
    const dx = (p.x - lake.x) / lake.rx;
    const dy = (p.y - lake.y) / lake.ry;
    if (dx * dx + dy * dy < 1.25) continue; // keep the lake shore clear
    add(KIND_TREE, p.x, p.y, 22);
  }
  for (const p of scatter(random, 42, 80)) {
    if (!farEnough(p, placed, 110)) continue;
    const dx = (p.x - lake.x) / lake.rx;
    const dy = (p.y - lake.y) / lake.ry;
    if (dx * dx + dy * dy < 1.2) continue;
    add(KIND_ROCK, p.x, p.y, 20);
  }
  for (const p of scatter(random, 36, 80)) {
    if (!farEnough(p, placed, 120)) continue;
    add(KIND_BUSH, p.x, p.y, 18);
  }
  for (const p of scatter(random, 70, 60)) {
    if (!farEnough(p, placed, 70)) continue;
    add(KIND_GRASS, p.x, p.y, 12);
  }
  // A few guaranteed starters near the centre clearing, so day one is never empty.
  add(KIND_TREE, 1180, 820, 22);
  add(KIND_TREE, 1300, 980, 22);
  add(KIND_ROCK, 1120, 1010, 20);
  add(KIND_BUSH, 1330, 860, 18);
  add(KIND_GRASS, 1240, 900, 12);

  // Speckles and flowers for the ground texture, drawn under everything.
  const speckles = [];
  for (let i = 0; i < 900; i += 1) {
    speckles.push({ x: random.next() * WORLD_W, y: random.next() * WORLD_H, r: 1 + random.next() * 2.5, shade: random.next() });
  }
  const flowers = [];
  for (let i = 0; i < 90; i += 1) {
    flowers.push({ x: random.next() * WORLD_W, y: random.next() * WORLD_H, color: random.pick(['#e86a8a', '#f2d06b', '#c9a7f5', '#ffffff']) });
  }
  return { nodes, lake, speckles, flowers };
}

/** Each morning: bushes fruit again, stumps sprout, grass returns. */
export function regrowMorning(world) {
  for (const node of world.nodes) {
    if (!node.alive) {
      node.alive = true;
      node.amount = node.kind === KIND_TREE ? 3 : node.kind === KIND_ROCK ? 2 : 1;
    } else if (node.kind === KIND_BUSH) node.amount = 1;
    else if (node.kind === KIND_GRASS) node.amount = 1;
  }
}

/** Nearest living node of a kind (or any kind) within radius, or null. */
export function nearestNode(world, x, y, radius, kind) {
  let best = null;
  let bestDist = radius * radius;
  for (const node of world.nodes) {
    if (!node.alive || node.amount <= 0) continue;
    if (kind && node.kind !== kind) continue;
    const dx = node.x - x;
    const dy = node.y - y;
    const d = dx * dx + dy * dy;
    if (d < bestDist) {
      bestDist = d;
      best = node;
    }
  }
  return best;
}

/** True when the point is in the lake (the player wades slower there). */
export function inLake(world, x, y) {
  const dx = (x - world.lake.x) / world.lake.rx;
  const dy = (y - world.lake.y) / world.lake.ry;
  return dx * dx + dy * dy < 1;
}
