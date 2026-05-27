import { describe, expect, it } from 'vitest'
import {
  AdminUser,
  CreateUserRequest,
  PatchUserRequest,
  parseUsersResponse,
  parseUserResponse,
} from './admin'

describe('admin api models', () => {
  it('parses AdminUser from snake_case payload', () => {
    const user = AdminUser.fromJson({
      id: 1,
      username: 'alice',
      role: 'ADMIN',
      enabled: true,
      force_password_change: false,
      chat_enabled: true,
    })


    expect(user.id).toBe(1)
    expect(user.username).toBe('alice')
    expect(user.force_password_change).toBe(false)
    expect(user.chat_enabled).toBe(true)
  })

  it('parses AdminUser from camelCase payload fallback', () => {
    const user = AdminUser.fromJson({
      id: 2,
      username: 'bob',
      role: 'USER',
      enabled: true,
      forcePasswordChange: true,
      chatEnabled: false,
    })

    expect(user.id).toBe(2)
    expect(user.force_password_change).toBe(true)
    expect(user.chat_enabled).toBe(false)
  })

  it('throws on invalid users list payload', () => {
    expect(() => parseUsersResponse({ users: [] })).toThrow('Array erwartet')
  })

  it('parses single user response', () => {
    const user = parseUserResponse({
      id: 7,
      username: 'eva',
      role: 'USER',
      enabled: false,
      force_password_change: true,
      chat_enabled: true,
    })

    expect(user.username).toBe('eva')
  })

  it('validates CreateUserRequest input', () => {
    expect(() => new CreateUserRequest('test', '1234567', 'USER')).toThrow('mindestens 8')
    expect(() => new CreateUserRequest('', '12345678', 'USER')).toThrow('nicht leer')
  })

  it('maps PatchUserRequest camelCase values', () => {
    const patch = PatchUserRequest.fromInput({
      enabled: false,
      forcePasswordChange: true,
      chatEnabled: false,
    })

    expect(patch.enabled).toBe(false)
    expect(patch.force_password_change).toBe(true)
    expect(patch.chat_enabled).toBe(false)
  })
})
