export function zoneHabitat(entry, zoneAt) {
  if (entry.layer === 'surface') return zoneAt(entry.x, entry.z);
  if (/drowned|mill|sinkhole|steps_hall|hall_mill/.test(entry.origin)) return 'cave-mill';
  if (/glow|updraft|swing/.test(entry.origin)) return 'cave-glowworms';
  if (/stair|hearth|landing/.test(entry.origin)) return 'cave-hearth';
  if (/market|root_lift/.test(entry.origin)) return 'cave-market';
  if (/barrow|crypt|king/.test(entry.origin)) return 'transition';
  return 'cave-roots';
}

export function visualCondition(hour, overcast = 0) {
  if (overcast > 0.3) return 'rain';
  if (hour >= 5.5 && hour < 7) return 'dawn';
  if (hour >= 17.5 && hour < 20) return 'dusk';
  return 'clear';
}
