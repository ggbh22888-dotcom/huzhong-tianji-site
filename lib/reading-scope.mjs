export function unavailableReading(payload, lang) {
  const groups = [payload.charts, ...(payload.persons || []).map(p => p.charts), payload.petCharts, payload.ownerCharts].filter(Boolean);
  if (!["single", "multi", "predict", "naming", "pet"].includes(payload.mode) || !groups.length || !groups.every(c => Array.isArray(c.systems) && c.systems.length === 0)) return null;
  return lang && !lang.startsWith('zh')
    ? 'No usable chart could be generated from these details. Please review the notices above. No AI reading was requested.'
    : '当前资料无法生成所选体系的有效命盘，请查看上方提示并补充资料。本次未请求 AI 解读。';
}
