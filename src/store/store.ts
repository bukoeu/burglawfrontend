import { configureStore } from '@reduxjs/toolkit'
import chatReducer  from './chatSlice'
import uiReducer    from './uiSlice'
import graphReducer from './graphSlice'
import authReducer  from './authSlice'
import usersReducer from './usersSlice'

export const store = configureStore({
  reducer: {
    chat:  chatReducer,
    ui:    uiReducer,
    graph: graphReducer,
    auth:  authReducer,
    users: usersReducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch

export default store
