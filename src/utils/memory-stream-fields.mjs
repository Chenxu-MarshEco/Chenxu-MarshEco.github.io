/** Day entries can carry either or both member fields, with the array order first. */
export function memoryDayMemberIds(entry) {
  const ids = Array.isArray(entry?.memberIds) ? [...entry.memberIds, entry.memberId] : [entry?.memberId];
  return [...new Set(ids.filter((id) => typeof id === 'string').map((id) => id.trim()).filter(Boolean))];
}

/** The historical lunch label only changes meaning on the meals stream. */
export function memoryTag(streamId, value) {
  const tag = String(value ?? '').trim();
  return streamId === 'oishiimainichi' && tag === '中餐' ? '午餐' : tag;
}

export function memoryTags(streamId, values) {
  return [...new Set((Array.isArray(values) ? values : []).map((value) => memoryTag(streamId, value)).filter(Boolean))];
}
