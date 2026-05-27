import { describe, expect, it } from 'vitest'
import reducer, {
  UsersCollection,
  addUser,
  removeUser,
  setUsers,
  setUsersError,
  setUsersLoading,
  updateUser,
} from './usersSlice'
import { AdminUser } from '../api/admin'

const makeUser = (id: number, username = `user-${id}`): AdminUser =>
  new AdminUser(id, username, 'USER', true, false, true)

describe('UsersCollection', () => {
  it('appends, upserts and removes users', () => {
    const first = makeUser(1, 'alice')
    const second = makeUser(2, 'bob')
    const updatedSecond = new AdminUser(2, 'bob-new', 'ADMIN', false, true, false)

    const collection = new UsersCollection()
      .append(first)
      .append(second)
      .upsert(updatedSecond)
      .removeById(1)

    const list = collection.toArray()
    expect(list).toHaveLength(1)
    expect(list[0].id).toBe(2)
    expect(list[0].username).toBe('bob-new')
    expect(list[0].role).toBe('ADMIN')
  })
})

describe('usersSlice reducer', () => {
  it('handles loading and error state', () => {
    const loadingState = reducer(undefined, setUsersLoading(true))
    expect(loadingState.loading).toBe(true)

    const errorState = reducer(loadingState, setUsersError('boom'))
    expect(errorState.loading).toBe(false)
    expect(errorState.error).toBe('boom')
  })

  it('handles set/add/update/remove user actions', () => {
    const u1 = makeUser(1, 'alice')
    const u2 = makeUser(2, 'bob')
    const u2Updated = new AdminUser(2, 'bob2', 'ADMIN', true, false, true)

    let state = reducer(undefined, setUsers([u1]))
    expect(state.list).toHaveLength(1)
    expect(state.error).toBeNull()

    state = reducer(state, addUser(u2))
    expect(state.list).toHaveLength(2)

    state = reducer(state, updateUser(u2Updated))
    expect(state.list.find((u) => u.id === 2)?.username).toBe('bob2')

    state = reducer(state, removeUser(1))
    expect(state.list.map((u) => u.id)).toEqual([2])
  })
})
