// Fetches the cross-reference graph from the Spring Boot backend.
import { resolveApiBase } from './apiBase'

const API_BASE = resolveApiBase()

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const readString = (value: unknown, field: string): string => {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`Ungueltiges Feld '${field}': String erwartet`)
  }
  return value
}

const readNumber = (value: unknown, field: string): number => {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    throw new Error(`Ungueltiges Feld '${field}': Number erwartet`)
  }
  return value
}

const readOptionalNumber = (value: unknown): number | undefined => {
  if (value === undefined || value === null) {
    return undefined
  }
  if (typeof value !== 'number' || Number.isNaN(value)) {
    throw new Error('Ungueltiger optionaler Number-Wert')
  }
  return value
}

export class GraphNode {
  public readonly id: number
  public readonly law_acronym: string
  public readonly paragraph_nr: string
  public readonly title?: string
  public readonly heading?: string
  public readonly preview?: string
  public readonly degree?: number

  constructor(
    id: number,
    lawAcronym: string,
    paragraphNr: string,
    title?: string,
    heading?: string,
    preview?: string,
    degree?: number,
  ) {
    this.id = id
    this.law_acronym = lawAcronym
    this.paragraph_nr = paragraphNr
    this.title = title
    this.heading = heading
    this.preview = preview
    this.degree = degree
  }

  static fromJson(value: unknown): GraphNode {
    if (!isRecord(value)) {
      throw new Error('Ungueltiger GraphNode: Objekt erwartet')
    }

    return new GraphNode(
      readNumber(value.id, 'id'),
      readString(value.law_acronym ?? value.lawAcronym, 'law_acronym'),
      readString(value.paragraph_nr ?? value.paragraphNr, 'paragraph_nr'),
      typeof value.title === 'string' ? value.title : undefined,
      typeof value.heading === 'string' ? value.heading : undefined,
      typeof value.preview === 'string' ? value.preview : undefined,
      typeof value.degree === 'number' ? value.degree : undefined,
    )
  }
}

export class GraphEdge {
  public readonly from_id: number
  public readonly to_id: number
  public readonly from_law?: string
  public readonly to_law?: string

  constructor(fromId: number, toId: number, fromLaw?: string, toLaw?: string) {
    this.from_id = fromId
    this.to_id = toId
    this.from_law = fromLaw
    this.to_law = toLaw
  }

  static fromJson(value: unknown): GraphEdge {
    if (!isRecord(value)) {
      throw new Error('Ungueltiger GraphEdge: Objekt erwartet')
    }

    return new GraphEdge(
      readNumber(value.from_id ?? value.fromId, 'from_id'),
      readNumber(value.to_id ?? value.toId, 'to_id'),
      typeof value.from_law === 'string' ? value.from_law : undefined,
      typeof value.to_law === 'string' ? value.to_law : undefined,
    )
  }
}

export class GraphStats {
  public readonly nodes: number
  public readonly edges: number

  constructor(nodes: number, edges: number) {
    this.nodes = nodes
    this.edges = edges
  }

  static fromJson(value: unknown): GraphStats {
    if (!isRecord(value)) {
      throw new Error('Ungueltige GraphStats: Objekt erwartet')
    }

    if (typeof value.nodes === 'number' && typeof value.edges === 'number') {
      return new GraphStats(
        readNumber(value.nodes, 'stats.nodes'),
        readNumber(value.edges, 'stats.edges'),
      )
    }

    // Backend can also return per-law counts, e.g. { ABGB: 10, EheG: 4 }.
    const nodeCount = Object.values(value).reduce((sum, entry) => {
      if (typeof entry !== 'number' || Number.isNaN(entry)) {
        throw new Error('Ungueltige GraphStats: Number-Werte erwartet')
      }
      return sum + entry
    }, 0)

    return new GraphStats(nodeCount, 0)
  }

  withEdges(edges: number): GraphStats {
    return new GraphStats(this.nodes, edges)
  }
}

export class GraphData {
  public readonly nodes: GraphNode[]
  public readonly edges: GraphEdge[]
  public readonly stats: GraphStats | null

  constructor(nodes: GraphNode[], edges: GraphEdge[], stats: GraphStats | null) {
    this.nodes = nodes
    this.edges = edges
    this.stats = stats
  }

  static fromJson(value: unknown): GraphData {
    if (!isRecord(value)) {
      throw new Error('Ungueltige Graph-Antwort: Objekt erwartet')
    }

    if (!Array.isArray(value.nodes)) {
      throw new Error('Ungueltige Graph-Antwort: nodes[] erwartet')
    }
    if (!Array.isArray(value.edges)) {
      throw new Error('Ungueltige Graph-Antwort: edges[] erwartet')
    }

    const parsedNodes = value.nodes.map((node) => GraphNode.fromJson(node))
    const parsedEdges = value.edges.map((edge) => GraphEdge.fromJson(edge))
    const parsedStats =
      value.stats == null
        ? null
        : GraphStats.fromJson(value.stats).withEdges(parsedEdges.length)

    return new GraphData(parsedNodes, parsedEdges, parsedStats)
  }
}

export class GraphAnswerData extends GraphData {
  public readonly anchor_ids: number[]

  constructor(nodes: GraphNode[], edges: GraphEdge[], stats: GraphStats | null, anchorIds: number[]) {
    super(nodes, edges, stats)
    this.anchor_ids = anchorIds
  }

  static fromJson(value: unknown): GraphAnswerData {
    const base = GraphData.fromJson(value)
    if (!isRecord(value)) {
      throw new Error('Ungueltige Graph-Antwort: Objekt erwartet')
    }

    const rawAnchors = value.anchor_ids ?? value.anchorIds
    if (!Array.isArray(rawAnchors)) {
      throw new Error('Ungueltige Graph-Antwort: anchor_ids[] erwartet')
    }

    return new GraphAnswerData(
      base.nodes,
      base.edges,
      base.stats,
      rawAnchors.map((id) => readNumber(id, 'anchor_ids[]')),
    )
  }
}

export interface AnswerCitation {
  paragraph: string
  law: string
}

export const parseGraphResponse = (payload: unknown): GraphData =>
  GraphData.fromJson(payload)

export const parseGraphAnswerResponse = (payload: unknown): GraphAnswerData =>
  GraphAnswerData.fromJson(payload)

/**
 * Fetch paragraph nodes + cross-reference edges for the graph view.
 * @param {string} law   Optional law acronym filter (e.g. 'ABGB')
 * @param {number} limit Max number of nodes  (default 80)
 * @param {string} token JWT Bearer token
 * @returns {Promise<GraphData>}
 */
export async function fetchGraph(law = '', limit = 80, token = ''): Promise<GraphData> {
  const params = new URLSearchParams({ limit: String(limit) })
  if (law) params.set('law', law)

  const response = await fetch(`${API_BASE}/api/graph?${params}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!response.ok) throw new Error(`API error ${response.status}`)
  const payload = await response.json()
  return parseGraphResponse(payload)
}

/**
 * Fetch only the paragraphs cited in an AI answer + their 1-hop neighbors.
 * @param {AnswerCitation[]} citations
 * @param {string} token JWT Bearer token
 * @returns {Promise<GraphAnswerData>}
 */
export async function fetchGraphForAnswer(
  citations: AnswerCitation[],
  token = '',
): Promise<GraphAnswerData> {
  if (!citations || citations.length === 0) throw new Error('No citations')
  const citStr = citations.map(c => `${c.law}:${c.paragraph}`).join(',')
  const response = await fetch(
    `${API_BASE}/api/graph/answer?citations=${encodeURIComponent(citStr)}`,
    { headers: token ? { Authorization: `Bearer ${token}` } : {} },
  )
  if (!response.ok) throw new Error(`API error ${response.status}`)
  const payload = await response.json()
  return parseGraphAnswerResponse(payload)
}
