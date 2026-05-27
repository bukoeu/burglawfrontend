import { createSlice } from '@reduxjs/toolkit'

// Persist token in sessionStorage so a page refresh keeps the session alive
// but closing the tab logs the user out.
const stored = sessionStorage.getItem('auth')
const initial = stored
  ? JSON.parse(stored)
  : { token: null, username: null, role: null, mustChangePassword: false, chatEnabled: true }

const authSlice = createSlice({
  name: 'auth',
  initialState: initial,
  reducers: {
    loginSuccess(state, action) {
      state.token              = action.payload.token
      state.username           = action.payload.username
      state.role               = action.payload.role
      state.mustChangePassword = action.payload.must_change_password ?? false
      state.chatEnabled        = action.payload.chat_enabled ?? true
      sessionStorage.setItem('auth', JSON.stringify(state))
    },
    passwordChanged(state) {
      state.mustChangePassword = false
      sessionStorage.setItem('auth', JSON.stringify(state))
    },
    logout(state) {
      state.token              = null
      state.username           = null
      state.role               = null
      state.mustChangePassword = false
      state.chatEnabled        = true
      sessionStorage.removeItem('auth')
    },
  },
})

export const { loginSuccess, passwordChanged, logout } = authSlice.actions

export const selectToken              = (s) => s.auth.token
export const selectUsername           = (s) => s.auth.username
export const selectRole               = (s) => s.auth.role
export const selectIsLoggedIn         = (s) => !!s.auth.token
export const selectMustChangePassword = (s) => s.auth.mustChangePassword
export const selectChatEnabled        = (s) => s.auth.chatEnabled ?? true

export default authSlice.reducer
