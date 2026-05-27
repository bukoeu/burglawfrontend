export interface GraphLayoutParams {
  nw: number
  nh: number
  cg: number
  rg: number
}

export interface GraphPosition {
  x: number
  y: number
}

export type GraphPositions = Record<number, GraphPosition>

export const LAW_COLORS = {
  ABGB:    { bg: '#312e81', border: '#6366f1', badge: '#4338ca', text: '#e0e7ff' },
  EheG:    { bg: '#7f1d1d', border: '#f87171', badge: '#b91c1c', text: '#fee2e2' },
  IPRG:    { bg: '#064e3b', border: '#34d399', badge: '#047857', text: '#d1fae5' },
  PStG:    { bg: '#78350f', border: '#fbbf24', badge: '#b45309', text: '#fef3c7' },
  PStG_DV: { bg: '#4c1d95', border: '#a78bfa', badge: '#6d28d9', text: '#ede9fe' },
} as const

export const LAW_FALLBACK = { bg: '#1f2937', border: '#6b7280', badge: '#374151', text: '#f3f4f6' }
export const LAWS_ORDER = ['ABGB', 'EheG', 'IPRG', 'PStG', 'PStG_DV'] as const

export const GRAPH_LAYOUT_ORIGIN_X = 60
export const GRAPH_LAYOUT_ORIGIN_Y = 80

export const DEFAULT_LAYOUT_PARAMS: GraphLayoutParams = {
  nw: 188,
  nh: 64,
  cg: 60,
  rg: 10,
}

export const COMPACT_LAYOUT_PARAMS_MOBILE: GraphLayoutParams = {
  nw: 140,
  nh: 38,
  cg: 30,
  rg: 2,
}

export const COMPACT_LAYOUT_PARAMS_DESKTOP: GraphLayoutParams = {
  nw: 155,
  nh: 36,
  cg: 36,
  rg: 2,
}

export type GraphLayoutNode = {
  id: number
  law_acronym: string
}

export const buildLayoutParams = (nodeCount: number, isMobile: boolean): GraphLayoutParams => {
  const compact = nodeCount > 200 || isMobile
  if (!compact) return DEFAULT_LAYOUT_PARAMS
  return isMobile ? COMPACT_LAYOUT_PARAMS_MOBILE : COMPACT_LAYOUT_PARAMS_DESKTOP
}

export function computeGraphLayout(
  nodes: GraphLayoutNode[],
  params: GraphLayoutParams = DEFAULT_LAYOUT_PARAMS,
): GraphPositions {
  const byLaw: Record<string, GraphLayoutNode[]> = {}
  LAWS_ORDER.forEach((law) => {
    byLaw[law] = []
  })

  nodes.forEach((node) => {
    if (!byLaw[node.law_acronym]) {
      byLaw[node.law_acronym] = []
    }
    byLaw[node.law_acronym].push(node)
  })

  const positions: GraphPositions = {}
  LAWS_ORDER.forEach((law, columnIndex) => {
    ;(byLaw[law] || []).forEach((node, rowIndex) => {
      positions[node.id] = {
        x: GRAPH_LAYOUT_ORIGIN_X + columnIndex * (params.nw + params.cg),
        y: GRAPH_LAYOUT_ORIGIN_Y + rowIndex * (params.nh + params.rg),
      }
    })
  })

  return positions
}
