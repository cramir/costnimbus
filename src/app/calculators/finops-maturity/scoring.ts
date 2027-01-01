export function getMaturityLevel(score: number): { tier: 1 | 2 | 3 | 4; label: string; emoji: string; color: string; desc: string } {
  if (score < 1.75) return { tier: 1, label: 'Crawl', emoji: '🐣', color: '#ef4444', desc: 'You\'re in the early stages of FinOps — big wins are ahead once foundational visibility is in place.' };
  if (score < 2.5) return { tier: 2, label: 'Walk', emoji: '🚶', color: '#f59e0b', desc: 'You have the basics in place. Now it\'s time to systematize and scale your practices.' };
  if (score < 3.25) return { tier: 3, label: 'Run', emoji: '🏃', color: '#4ade80', desc: 'Solid FinOps foundations. You\'re managing costs proactively — focus on automation and culture.' };
  return { tier: 4, label: 'Fly', emoji: '🚀', color: '#00d4ff', desc: 'World-class FinOps. You\'re operating at the highest level of cloud financial management.' };
}

export function priority<T extends { score: number }>(dimensions: T[]): T | undefined {
  return dimensions.filter(d => d.score < 4).sort((a, b) => a.score - b.score)[0];
}
