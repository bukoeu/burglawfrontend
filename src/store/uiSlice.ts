import { createSlice } from '@reduxjs/toolkit'

/**
 * uiSlice — manages top-level UI state shared across the app.
 *
 * State shape:
 *   activeTab     : 'chat' | 'graph'
 *   backendOnline : bool
 */
const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    activeTab: 'chat',
    backendOnline: false,
  },
  reducers: {
    setActiveTab(state, action) {
      state.activeTab = action.payload
    },
    setBackendOnline(state, action) {
      state.backendOnline = action.payload
    },
  },
})

export const { setActiveTab, setBackendOnline } = uiSlice.actions

// ── Selectors ─────────────────────────────────────────────────────────────────
export const selectActiveTab     = (s) => s.ui.activeTab
export const selectBackendOnline = (s) => s.ui.backendOnline

export default uiSlice.reducer
