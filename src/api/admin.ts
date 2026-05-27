import { resolveApiBase } from './apiBase'

const API_BASE = resolveApiBase()

const headers = (token: string) => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${token}`,
})

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const readString = (value: unknown, field: string): string => {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Ungueltiges Feld '${field}': String erwartet`)
  }
  return value
}

const readBoolean = (value: unknown, field: string): boolean => {
  if (typeof value !== 'boolean') {
    throw new Error(`Ungueltiges Feld '${field}': Boolean erwartet`)
  }
  return value
}

const readNumber = (value: unknown, field: string): number => {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    throw new Error(`Ungueltiges Feld '${field}': Number erwartet`)
  }
  return value
}

export class AdminUser {
  public readonly id: number
  public readonly username: string
  public readonly role: string
  public readonly enabled: boolean
  public readonly force_password_change: boolean
  public readonly chat_enabled: boolean

  constructor(
    id: number,
    username: string,
    role: string,
    enabled: boolean,
    force_password_change: boolean,
    chat_enabled: boolean,
  ) {
    this.id = id
    this.username = username
    this.role = role
    this.enabled = enabled
    this.force_password_change = force_password_change
    this.chat_enabled = chat_enabled
  }

  toRecord(): AdminUserRecord {
    return {
      id: this.id,
      username: this.username,
      role: this.role,
      enabled: this.enabled,
      force_password_change: this.force_password_change,
      chat_enabled: this.chat_enabled,
    }
  }

  static fromJson(value: unknown): AdminUser {
    if (!isRecord(value)) {
      throw new Error('Ungueltiger User: Objekt erwartet')
    }

    // Support snake_case and camelCase to keep migration robust.
    const forcePassword =
      value.force_password_change ?? value.forcePasswordChange
    const chatEnabled = value.chat_enabled ?? value.chatEnabled

    return new AdminUser(
      readNumber(value.id, 'id'),
      readString(value.username, 'username'),
      readString(value.role, 'role'),
      readBoolean(value.enabled, 'enabled'),
      readBoolean(forcePassword, 'force_password_change'),
      readBoolean(chatEnabled, 'chat_enabled'),
    )
  }
}

export interface AdminUserRecord {
  id: number
  username: string
  role: string
  enabled: boolean
  force_password_change: boolean
  chat_enabled: boolean
}

export const toAdminUserRecord = (user: AdminUser): AdminUserRecord => user.toRecord()

export class CreateUserRequest {
  public readonly username: string
  public readonly password: string
  public readonly role: string

  constructor(
    username: string,
    password: string,
    role: string,
  ) {
    this.username = username
    this.password = password
    this.role = role

    if (username.trim().length === 0) {
      throw new Error('username darf nicht leer sein')
    }
    if (password.length < 8) {
      throw new Error('password muss mindestens 8 Zeichen lang sein')
    }
    if (role.trim().length === 0) {
      throw new Error('role darf nicht leer sein')
    }
  }

  static fromInput(input: {
    username: string
    password: string
    role: string
  }): CreateUserRequest {
    return new CreateUserRequest(input.username, input.password, input.role)
  }
}

export class PatchUserRequest {
  public readonly enabled?: boolean
  public readonly role?: string
  public readonly force_password_change?: boolean
  public readonly chat_enabled?: boolean

  constructor(
    enabled?: boolean,
    role?: string,
    force_password_change?: boolean,
    chat_enabled?: boolean,
  ) {
    this.enabled = enabled
    this.role = role
    this.force_password_change = force_password_change
    this.chat_enabled = chat_enabled
  }

  static fromInput(input: {
    enabled?: boolean
    role?: string
    force_password_change?: boolean
    forcePasswordChange?: boolean
    chat_enabled?: boolean
    chatEnabled?: boolean
  }): PatchUserRequest {
    return new PatchUserRequest(
      input.enabled,
      input.role,
      input.force_password_change ?? input.forcePasswordChange,
      input.chat_enabled ?? input.chatEnabled,
    )
  }
}

export class AuthExpiredError extends Error {
  constructor() {
    super('Sitzung abgelaufen. Bitte neu anmelden.')
  }
}

export const parseUsersResponse = (payload: unknown): AdminUser[] => {
  if (!Array.isArray(payload)) {
    throw new Error('Ungueltige Benutzerliste: Array erwartet')
  }
  return payload.map((item) => AdminUser.fromJson(item))
}

export const parseUserResponse = (payload: unknown): AdminUser =>
  AdminUser.fromJson(payload)

async function handleResponse<T>(
  res: Response,
  parser?: (payload: unknown) => T,
): Promise<T | null> {
  if (res.status === 401 || res.status === 403) {
    throw new AuthExpiredError()
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error((err as { message?: string }).message ?? `Fehler ${res.status}`)
  }
  if (res.status === 204) {
    return null
  }
  const payload = await res.json()
  return parser ? parser(payload) : (payload as T)
}

export async function fetchUsers(token: string): Promise<AdminUser[]> {
  const res = await fetch(`${API_BASE}/api/admin/users`, { headers: headers(token) })
  const parsed = await handleResponse<AdminUser[]>(res, parseUsersResponse)
  return parsed ?? []
}

export async function createUser(
  data: { username: string; password: string; role: string } | CreateUserRequest,
  token: string,
): Promise<AdminUser> {
  const req = data instanceof CreateUserRequest ? data : CreateUserRequest.fromInput(data)
  const res = await fetch(`${API_BASE}/api/admin/users`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify(req),
  })
  const parsed = await handleResponse<AdminUser>(res, parseUserResponse)
  if (!parsed) {
    throw new Error('Leere Antwort bei createUser')
  }
  return parsed
}

export async function patchUser(
  id: number,
  changes:
    | {
        enabled?: boolean
        role?: string
        force_password_change?: boolean
        forcePasswordChange?: boolean
        chat_enabled?: boolean
        chatEnabled?: boolean
      }
    | PatchUserRequest,
  token: string,
): Promise<AdminUser> {
  const req = changes instanceof PatchUserRequest ? changes : PatchUserRequest.fromInput(changes)
  const res = await fetch(`${API_BASE}/api/admin/users/${id}`, {
    method: 'PATCH',
    headers: headers(token),
    body: JSON.stringify(req),
  })
  const parsed = await handleResponse<AdminUser>(res, parseUserResponse)
  if (!parsed) {
    throw new Error('Leere Antwort bei patchUser')
  }
  return parsed
}

export async function deleteUser(id: number, token: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/admin/users/${id}`, {
    method: 'DELETE',
    headers: headers(token),
  })
  await handleResponse<void>(res)
}
