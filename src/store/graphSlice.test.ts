import { describe, expect, it } from 'vitest'
import reducer, {
  loadGraph,
  loadGraphForAnswer,
  resetGraph,
  setLawFilter,
  setLimit,
} from './graphSlice'
import { GraphData, GraphAnswerData, GraphNode, GraphEdge, GraphStats } from '../api/graph'

const makeNode = (id: number, law = 'ABGB', paragraph = `${id}`): GraphNode =>
  new GraphNode(id, law, paragraph)

const makeEdge = (fromId: number, toId: number): GraphEdge =>
  new GraphEdge(fromId, toId)

describe('graphSlice reducer', () => {
  it('handles filter and limit updates', () => {
    let state = reducer(undefined, setLawFilter('ABGB'))
    expect(state.lawFilter).toBe('ABGB')

    state = reducer(state, setLimit(250))
    expect(state.limit).toBe(250)
  })

  it('handles loadGraph fulfilled state', () => {
    const payload = new GraphData(
      [makeNode(1)],
      [makeEdge(1, 2)],
      new GraphStats(1, 1),
    )

    const pendingState = reducer(undefined, loadGraph.pending('', { law: '', limit: 80, token: '' }))
    expect(pendingState.loading).toBe(true)

    const state = reducer(
      pendingState,
      loadGraph.fulfilled(payload, '', { law: '', limit: 80, token: '' }),
    )

    expect(state.loading).toBe(false)
    expect(state.nodes).toHaveLength(1)
    expect(state.edges).toHaveLength(1)
    expect(state.stats?.nodes).toBe(1)
    expect(state.anchorIds).toEqual([])
  })

  it('handles loadGraphForAnswer fulfilled state', () => {
    const payload = new GraphAnswerData(
      [makeNode(3, 'PStG', '10')],
      [makeEdge(3, 4)],
      new GraphStats(1, 1),
      [3],
    )

    const state = reducer(
      undefined,
      loadGraphForAnswer.fulfilled(payload, '', {
        citations: [{ law: 'PStG', paragraph: '10' }],
        token: '',
      }),
    )

    expect(state.nodes[0].law_acronym).toBe('PStG')
    expect(state.anchorIds).toEqual([3])
  })

  it('resets to initial state', () => {
    const changed = reducer(undefined, setLawFilter('EheG'))
    const reset = reducer(changed, resetGraph())

    expect(reset.lawFilter).toBe('')
    expect(reset.limit).toBe(100)
    expect(reset.nodes).toEqual([])
    expect(reset.error).toBeNull()
  })
})
