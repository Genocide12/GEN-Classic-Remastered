// R&D only. All numeric defaults are synthetic, not iCCup balance data.
export const TICK_HZ = 30;
const DT = 1 / TICK_HZ;
export function createWorld(units) {
  const ids = new Set();
  const copy = units.map(u => {
    if (!u.id || ids.has(u.id) || !Number.isFinite(u.x) || !Number.isFinite(u.y)) throw new Error('Invalid unit');
    ids.add(u.id);
    return { hp: 100, maxHp: 100, speed: 90, damage: 10, range: 40, cooldownTicks: 30, readyTick: 0, order: null, ...u };
  });
  return { tick: 0, units: copy };
}
export function command(world, id, order) {
  const unit = world.units.find(u => u.id === id && u.hp > 0);
  if (!unit || !order) return false;
  if (order.type === 'move' && Number.isFinite(order.x) && Number.isFinite(order.y)) unit.order = { type: 'move', x: order.x, y: order.y };
  else if (order.type === 'attack' && world.units.some(u => u.id === order.target && u.team !== unit.team && u.hp > 0)) unit.order = { type: 'attack', target: order.target };
  else if (order.type === 'stop') unit.order = null;
  else return false;
  return true;
}
function move(unit, x, y, stopDistance = 0) {
  const dx = x-unit.x, dy = y-unit.y, distance = Math.hypot(dx,dy);
  const step = Math.min(unit.speed*DT, Math.max(0,distance-stopDistance));
  if (distance > 0) { unit.x += dx/distance*step; unit.y += dy/distance*step; }
  return distance <= step + stopDistance;
}
export function tick(world) {
  world.tick++;
  const hits = [];
  for (const unit of world.units) {
    if (unit.hp <= 0 || !unit.order) continue;
    if (unit.order.type === 'move') {
      if (move(unit,unit.order.x,unit.order.y)) unit.order = null;
    } else if (unit.order.type === 'attack') {
      const target = world.units.find(u => u.id === unit.order.target && u.hp > 0);
      if (!target) { unit.order = null; continue; }
      if (Math.hypot(target.x-unit.x,target.y-unit.y) > unit.range) move(unit,target.x,target.y,unit.range);
      else if (world.tick >= unit.readyTick) {
        hits.push({target,damage:unit.damage}); unit.readyTick = world.tick + unit.cooldownTicks;
      }
    }
  }
  for (const hit of hits) hit.target.hp = Math.max(0,hit.target.hp-hit.damage);
  return world;
}
export function advance(world, ticks) {
  if (!Number.isSafeInteger(ticks) || ticks < 0) throw new RangeError('Invalid tick count');
  for (let i=0;i<ticks;i++) tick(world);
  return world;
}
