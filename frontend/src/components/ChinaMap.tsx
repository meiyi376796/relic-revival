import { useEffect, useRef, useState } from 'react'
import * as echarts from 'echarts/core'
import type { EChartsCoreOption } from 'echarts/core'
import { GeoComponent, TooltipComponent } from 'echarts/components'
import { EffectScatterChart } from 'echarts/charts'
import { CanvasRenderer } from 'echarts/renderers'
import { Link } from 'react-router-dom'
import type { HeritageOut, RegionOut } from '../lib/api'
import { buildGroups, type RegionGroup } from '../lib/regions'
import Seal from './Seal'

/**
 * 中国地图（ECharts geo）。
 *
 * ⚠️ 合规说明：底图 `public/geo/china.json` 来自 DataV GeoAtlas，仅作开发演示。
 * 上线前必须替换为带审图号的标准地图底图（参考 GS(2019)3443），并对边界
 * 与点位做人工复核。此处为工程占位，不承担合规背书。
 */
echarts.use([GeoComponent, EffectScatterChart, TooltipComponent, CanvasRenderer])

/* 省份名 ↔ 地区名 兼容匹配（如「浙江省」↔「浙江·良渚」） */
function regionMatchesProvince(province: string, regionName?: string | null): boolean {
  if (!regionName) return false
  return regionName.includes(province) || province.includes(regionName)
}

let geoPromise: Promise<unknown> | null = null
function loadChinaGeo(): Promise<unknown> {
  if (!geoPromise) {
    geoPromise = fetch('/geo/china.json').then((r) => {
      if (!r.ok) throw new Error('地图底图加载失败')
      return r.json()
    })
  }
  return geoPromise
}

const INIT_CENTER: [number, number] = [104.5, 36.2]
const INIT_ZOOM = 1.18

/* 省级名称候选（与底图要素名一致，用于高亮） */
const PROVINCES = [
  '北京市', '天津市', '河北省', '山西省', '内蒙古自治区',
  '辽宁省', '吉林省', '黑龙江省', '上海市', '江苏省',
  '浙江省', '安徽省', '福建省', '江西省', '山东省',
  '河南省', '湖北省', '湖南省', '广东省', '广西壮族自治区',
  '海南省', '重庆市', '四川省', '贵州省', '云南省',
  '西藏自治区', '陕西省', '甘肃省', '青海省', '宁夏回族自治区',
  '新疆维吾尔自治区', '台湾省',
]

type ChinaMapProps = {
  heritages: HeritageOut[] // 已被时代/类别过滤
  selectedRegionId?: string | null
  onSelectRegion?: (group: RegionGroup | null) => void
  height?: number
}

export default function ChinaMap({
  heritages,
  selectedRegionId,
  onSelectRegion,
  height = 520,
}: ChinaMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<echarts.ECharts>(null)
  const groupsRef = useRef<RegionGroup[]>([])
  const lastHighlight = useRef<string | null>(null)
  const [mapReady, setMapReady] = useState(false)
  const [popover, setPopover] = useState<{
    region: RegionOut | null
    items: HeritageOut[]
    empty: boolean
    x: number
    y: number
  } | null>(null)

  // 数据 → 分组缓存
  useEffect(() => {
    groupsRef.current = buildGroups(heritages)
  }, [heritages])

  // 初始化图表 + 加载底图
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const chart = echarts.init(el)
    chartRef.current = chart
    const ro = new ResizeObserver(() => chart.resize())
    ro.observe(el)
    loadChinaGeo()
      .then((geo) => {
        echarts.registerMap('china', geo as never)
        setMapReady(true)
      })
      .catch((err: unknown) => console.error('地图底图加载失败', err))
    return () => {
      ro.disconnect()
      chart.dispose()
      chartRef.current = null
    }
  }, [])

  // 组装渲染 option
  useEffect(() => {
    const chart = chartRef.current
    if (!chart || !mapReady) return
    const list = groupsRef.current
    const active = new Set<string>()
    for (const g of list) {
      const p = PROVINCES.find((pn) => regionMatchesProvince(pn, g.region.name))
      if (p) active.add(p)
    }

    // 舆图配色：纸色为地、墨线分界，有收录的省份罩淡墨并施刻线纹，
    // 点位为全图唯一的朱砂——如舆图上钤下的收藏印。
    const option: EChartsCoreOption = {
      tooltip: {
        trigger: 'item',
        backgroundColor: '#F7F4EA',
        borderColor: '#24221B',
        textStyle: { color: '#24221B', fontSize: 12 },
        formatter: (p: any) => {
          if (p.seriesType === 'effectScatter') return `${p.name}<br/>收录非遗 ${p.value[2]} 项`
          const n = list.filter((g) => regionMatchesProvince(p.name, g.region.name)).length
          return `${p.name}<br/>收录 ${n} 个点位${n ? '' : '，暂无内容'}`
        },
      },
      geo: {
        map: 'china',
        roam: true,
        zoom: INIT_ZOOM,
        center: INIT_CENTER,
        itemStyle: { areaColor: '#E5E1D1', borderColor: '#24221B', borderWidth: 1 },
        emphasis: {
          label: { show: true, color: '#24221B', fontSize: 11 },
          itemStyle: {
            areaColor: '#CFC9B0',
            borderColor: '#24221B',
          },
        },
        regions: [...active].map((p) => ({
          name: p,
          itemStyle: {
            areaColor: '#D2CCB4',
            decal: {
              symbol: 'line',
              symbolSize: 1,
              rotation: Math.PI / 4,
              dashArrayX: [1, 0],
              dashArrayY: [2, 6],
              color: 'rgba(36,34,27,0.16)',
            },
          },
        })),
      },
      series: [
        {
          type: 'effectScatter',
          coordinateSystem: 'geo',
          data: list.map((g) => ({
            name: g.region.name || '未命名点位',
            value: [g.coord[0], g.coord[1], g.heritages.length],
            regionId: g.region.id,
          })),
          symbolSize: (val: any) => 7 + Math.min(val[2], 8) * 1.6,
          rippleEffect: { period: 5, scale: 2.6, brushType: 'stroke' },
          itemStyle: { color: '#9E3B2C', borderColor: '#F7F4EA', borderWidth: 1.5 },
          emphasis: {
            label: { show: true, position: 'top', color: '#24221B', fontSize: 11 },
            itemStyle: { color: '#C05A45' },
          },
          zlevel: 2,
        },
      ],
    }
    chart.setOption(option, true)
  }, [mapReady, heritages]) // 数据或底图就绪后重建点位

  const openBiz = (region: RegionOut, items: HeritageOut[], coord: [number, number]) => {
    const chart = chartRef.current
    const pixel = chart?.convertToPixel({ geoIndex: 0 }, coord)
    const w = containerRef.current?.getBoundingClientRect().width ?? 0
    const x = Array.isArray(pixel) ? pixel[0] : 0
    const y = Array.isArray(pixel) ? pixel[1] : 0
    setPopover({
      region,
      items,
      empty: false,
      x: Math.min(Math.max(x, 50), Math.max(w - 50, 50)),
      y: Math.max(y - 44, 12),
    })
    onSelectRegion?.({ region, heritages: items, coord })
  }

  // 事件：省份点击 / 点位点击
  useEffect(() => {
    const chart = chartRef.current
    if (!chart || !mapReady) return

    const onClick = (p: any) => {
      if (p.seriesType === 'effectScatter') {
        const g = groupsRef.current.find((x) => x.region.id === p.data?.regionId)
        if (g) openBiz(g.region, g.heritages, g.coord)
        return
      }
      if (p.componentType !== 'geo') return
      const matches = groupsRef.current.filter((g) => regionMatchesProvince(p.name, g.region.name))
      setPopover({
        region: null,
        items: matches.flatMap((g) => g.heritages),
        empty: matches.length === 0,
        x: p.event?.offsetX ?? 40,
        y: p.event?.offsetY ?? 40,
      })
      onSelectRegion?.(matches[0] ?? null)
    }
    chart.on('click', onClick)
    return () => {
      chart.off('click', onClick)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, heritages])

  // 侧栏联动：高亮省份 + 打开弹卡
  useEffect(() => {
    const chart = chartRef.current
    if (!chart || !mapReady) return
    if (lastHighlight.current) {
      chart.dispatchAction({ type: 'downplay', geoIndex: 0, name: lastHighlight.current })
      lastHighlight.current = null
    }
    const g = groupsRef.current.find((x) => x.region.id === selectedRegionId)
    if (!g) return
    const p = PROVINCES.find((pn) => regionMatchesProvince(pn, g.region.name))
    if (p) {
      chart.dispatchAction({ type: 'highlight', geoIndex: 0, name: p })
      lastHighlight.current = p
    }
    openBiz(g.region, g.heritages, g.coord)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedRegionId, mapReady])

  const resetView = () => {
    chartRef.current?.setOption({ geo: { center: INIT_CENTER, zoom: INIT_ZOOM } } as EChartsCoreOption)
    setPopover(null)
  }

  return (
    <div className="relative" style={{ height }}>
      <div ref={containerRef} className="h-full w-full" role="img" aria-label="中国非遗地图" />
      <button
        onClick={resetView}
        className="btn btn-sm absolute right-3 top-3 z-10 bg-paper hover:bg-ink hover:text-paper"
      >
        复位
      </button>

      {popover && (
        <div
          className="slab absolute z-20 w-60 -translate-x-1/2 border border-ink shadow-[0_10px_30px_-8px_rgba(36,34,27,0.45)]"
          style={{ left: popover.x, top: popover.y }}
        >
          <div className="flex items-center gap-2 border-b border-paper/25 px-3 py-2">
            <Seal text="点" size={22} tone="paper" />
            <span className="truncate font-serif text-sm font-bold text-paper">
              {popover.region ? popover.region.name : '同省多点'}
            </span>
          </div>
          <ul className="max-h-48 overflow-y-auto px-3 py-2">
            {popover.empty && (
              <li className="py-1 font-kai text-xs text-paper/55">该地区暂无收录内容，欢迎补充。</li>
            )}
            {popover.items.map((h) => (
              <li key={h.id} className="py-1">
                <Link to={`/heritage/${h.id}`} className="block text-sm text-paper/85 transition-colors hover:text-paper">
                  {h.name}
                  <span className="text-xs text-paper/50"> · {h.era || '待核验'}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}