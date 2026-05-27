import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import { fetchGraph, fetchGraphForAnswer } from '../api/graph'
import type { AnswerCitation, GraphAnswerData, GraphData, GraphEdge, GraphNode, GraphStats } from '../api/graph'
import type { RootState } from './store'

/**
 * graphSlice — graph-wide settings shared with the rest of the app.
 *
 * Note: heavy viewport state (zoom, pan, positions, dragging) lives inside
 * GraphView as local refs/state because nothing outside the component needs
 * it and rebuilding on every pan event would be expensive.
 *
 * State shape:
 *   lawFilter     : string   — active law filter ('', 'ABGB', …)
 *   limit         : number   — max nodes to load
 *   nodes/edges   : Array    — graph payload from backend
 *   anchorIds     : Array    — cited node IDs in answer mode
 *   loading/error : UI fetch state
 */
export const loadGraph = createAsyncThunk(
  'graph/loadGraph',
  async (
    { law = '', limit = 80, token = '' }: { law?: string; limit?: number; token?: string },
    { rejectWithValue },
  ) => {
    try {
      return await fetchGraph(law, limit, token)
    } catch (err: unknown) {
      return rejectWithValue(err instanceof Error ? err.message : 'Fehler beim Laden des Graphen')
    }
  },
)

export const loadGraphForAnswer = createAsyncThunk(
  'graph/loadGraphForAnswer',
  async (
    { citations = [], token = '' }: { citations?: AnswerCitation[]; token?: string },
    { rejectWithValue },
  ) => {
    try {
      return await fetchGraphForAnswer(citations, token)
    } catch (err: unknown) {
      return rejectWithValue(err instanceof Error ? err.message : 'Fehler beim Laden der Antwort-Zitate')
    }
  },
)

export interface GraphState {
  lawFilter: string
  limit: number
  nodes: GraphNode[]
  edges: GraphEdge[]
  stats: GraphStats | null
  anchorIds: number[]
  loading: boolean
  error: string | null
}

const initialState: GraphState = {
  lawFilter: '',
  limit: 100,
  nodes: [],
  edges: [],
  stats: null,
  anchorIds: [],
  loading: false,
  error: null,
}

const graphSlice = createSlice({
  name: 'graph',
  initialState,
  reducers: {
    setLawFilter(state, action: PayloadAction<string>) {
      state.lawFilter = action.payload
    },
    setLimit(state, action: PayloadAction<number>) {
      state.limit = action.payload
    },
    resetGraph(state) {
      Object.assign(state, initialState)
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadGraph.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(loadGraph.fulfilled, (state, action: PayloadAction<GraphData>) => {
        state.loading = false
        state.nodes = action.payload.nodes ?? []
        state.edges = action.payload.edges ?? []
        state.stats = action.payload.stats ?? null
        state.anchorIds = []
      })
      .addCase(loadGraph.rejected, (state, action) => {
        state.loading = false
        state.error = (action.payload as string | undefined) ?? action.error.message ?? 'Unbekannter Fehler'
      })
      .addCase(loadGraphForAnswer.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(loadGraphForAnswer.fulfilled, (state, action: PayloadAction<GraphAnswerData>) => {
        state.loading = false
        state.nodes = action.payload.nodes ?? []
        state.edges = action.payload.edges ?? []
        state.stats = action.payload.stats ?? null
        state.anchorIds = action.payload.anchor_ids ?? []
      })
      .addCase(loadGraphForAnswer.rejected, (state, action) => {
        state.loading = false
        state.error = (action.payload as string | undefined) ?? action.error.message ?? 'Unbekannter Fehler'
      })
  },
})

export const { setLawFilter, setLimit, resetGraph } = graphSlice.actions

// ── Selectors ─────────────────────────────────────────────────────────────────
export const selectLawFilter = (s: RootState) => s.graph.lawFilter
export const selectLimit     = (s: RootState) => s.graph.limit
export const selectGraphNodes = (s: RootState) => s.graph.nodes
export const selectGraphEdges = (s: RootState) => s.graph.edges
export const selectGraphStats = (s: RootState) => s.graph.stats
export const selectGraphAnchorIds = (s: RootState) => s.graph.anchorIds
export const selectGraphLoading = (s: RootState) => s.graph.loading
export const selectGraphError = (s: RootState) => s.graph.error

export default graphSlice.reducer
