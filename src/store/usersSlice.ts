import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import type { RootState } from './store'
import type { AdminUserRecord } from '../api/admin'

export class UsersCollection {
  private readonly items: AdminUserRecord[]

  constructor(items: AdminUserRecord[] = []) {
    this.items = items
  }

  toArray(): AdminUserRecord[] {
    return [...this.items]
  }

  replace(next: AdminUserRecord[]): UsersCollection {
    return new UsersCollection(next)
  }

  append(user: AdminUserRecord): UsersCollection {
    return new UsersCollection([...this.items, user])
  }

  upsert(user: AdminUserRecord): UsersCollection {
    const idx = this.items.findIndex((u) => u.id === user.id)
    if (idx === -1) {
      return this.append(user)
    }
    const next = [...this.items]
    next[idx] = user
    return new UsersCollection(next)
  }

  removeById(id: number): UsersCollection {
    return new UsersCollection(this.items.filter((u) => u.id !== id))
  }
}

export interface UsersState {
  list: AdminUserRecord[]
  loading: boolean
  error: string | null
}

const initialState: UsersState = {
  list: [],
  loading: false,
  error: null,
}

/**
 * usersSlice — Admin: User-Verwaltung
 *
 * State shape:
 *   list    : UserDto[]
 *   loading : boolean
 *   error   : string | null
 */
const usersSlice = createSlice({
  name: 'users',
  initialState,
  reducers: {
    setUsers(state, action: PayloadAction<AdminUserRecord[]>) {
      state.list    = new UsersCollection(state.list).replace(action.payload).toArray()
      state.loading = false
      state.error   = null
    },
    setUsersLoading(state, action: PayloadAction<boolean>) {
      state.loading = action.payload
    },
    setUsersError(state, action: PayloadAction<string | null>) {
      state.error   = action.payload
      state.loading = false
    },
    addUser(state, action: PayloadAction<AdminUserRecord>) {
      state.list = new UsersCollection(state.list).append(action.payload).toArray()
    },
    updateUser(state, action: PayloadAction<AdminUserRecord>) {
      state.list = new UsersCollection(state.list).upsert(action.payload).toArray()
    },
    removeUser(state, action: PayloadAction<number>) {
      state.list = new UsersCollection(state.list).removeById(action.payload).toArray()
    },
  },
})

export const {
  setUsers, setUsersLoading, setUsersError,
  addUser, updateUser, removeUser,
} = usersSlice.actions

export const selectUsers        = (s: RootState) => s.users.list
export const selectUsersLoading = (s: RootState) => s.users.loading
export const selectUsersError   = (s: RootState) => s.users.error

export default usersSlice.reducer
