import { describe, expect, it } from 'vitest'
import {
  GraphAnswerData,
  GraphData,
  GraphEdge,
  GraphNode,
  GraphStats,
  parseGraphAnswerResponse,
  parseGraphResponse,
} from './graph'

describe('graph api models', () => {
  it('parses GraphNode from snake_case payload', () => {
    const node = GraphNode.fromJson({
      id: 1,
      law_acronym: 'ABGB',
      paragraph_nr: '144',
      title: 'Abstammung',
    })

    expect(node.id).toBe(1)
    expect(node.law_acronym).toBe('ABGB')
    expect(node.paragraph_nr).toBe('144')
  })

  it('parses GraphEdge from camelCase payload fallback', () => {
    const edge = GraphEdge.fromJson({ fromId: 10, toId: 11 })
    expect(edge.from_id).toBe(10)
    expect(edge.to_id).toBe(11)
  })

  it('parses GraphStats', () => {
    const stats = GraphStats.fromJson({ nodes: 2, edges: 1 })
    expect(stats.nodes).toBe(2)
    expect(stats.edges).toBe(1)
  })

  it('parses GraphData response', () => {
    const graph = parseGraphResponse({
      nodes: [{ id: 1, law_acronym: 'ABGB', paragraph_nr: '1' }],
      edges: [{ from_id: 1, to_id: 2 }],
      stats: { nodes: 1, edges: 1 },
    })

    expect(graph).toBeInstanceOf(GraphData)
    expect(graph.nodes[0]).toBeInstanceOf(GraphNode)
    expect(graph.edges[0]).toBeInstanceOf(GraphEdge)
    expect(graph.stats).toBeInstanceOf(GraphStats)
  })

  it('parses GraphData when backend sends law-count stats map', () => {
    const graph = parseGraphResponse({
      nodes: [
        { id: 1, law_acronym: 'ABGB', paragraph_nr: '1' },
        { id: 2, law_acronym: 'EheG', paragraph_nr: '2' },
      ],
      edges: [{ from_id: 1, to_id: 2 }],
      stats: { ABGB: 1, EheG: 1 },
    })

    expect(graph.stats?.nodes).toBe(2)
    expect(graph.stats?.edges).toBe(1)
  })

  it('parses GraphAnswerData response with anchors', () => {
    const answer = parseGraphAnswerResponse({
      nodes: [{ id: 1, law_acronym: 'ABGB', paragraph_nr: '1' }],
      edges: [{ from_id: 1, to_id: 2 }],
      stats: { nodes: 1, edges: 1 },
      anchor_ids: [1],
    })

    expect(answer).toBeInstanceOf(GraphAnswerData)
    expect(answer.anchor_ids).toEqual([1])
  })

  it('throws on invalid graph response shape', () => {
    expect(() => parseGraphResponse({ nodes: {}, edges: [] })).toThrow('nodes[] erwartet')
  })
})
