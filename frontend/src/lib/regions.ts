import type { HeritageOut, RegionOut } from './api'

export type RegionGroup = { region: RegionOut; heritages: HeritageOut[]; coord: [number, number] }

/**
 * 把非遗列表按地区聚合为地图点位分组；sorted 为 true 时按收录数降序。
 * 独立成模块而非放在 ChinaMap，避免首页为用它而提前拉入 ECharts 代码块。
 */
export function buildGroups(list: HeritageOut[], sorted = false): RegionGroup[] {
  const map = new Map<string, RegionGroup>()
  for (const h of list) {
    const r = h.region
    if (!r || r.longitude == null || r.latitude == null) continue
    const cur = map.get(r.id)
    if (cur) cur.heritages.push(h)
    else map.set(r.id, { region: r, heritages: [h], coord: [r.longitude, r.latitude] })
  }
  const groups = [...map.values()]
  return sorted ? groups.sort((a, b) => b.heritages.length - a.heritages.length) : groups
}
