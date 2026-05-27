import { resolveApiBase } from './apiBase'

const API_BASE = resolveApiBase()

/**
 * POST /api/auth/login
 * @param {string} username
 * @param {string} password
 * @returns {Promise<{ token: string, username: string, role: string, mustChangePassword: boolean }>}
 */
export async function login(username, password) {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })

  if (res.status === 401) {
    throw new Error('Benutzername oder Passwort falsch.')
  }
  if (!res.ok) {
    throw new Error(`Anmeldefehler (${res.status})`)
  }
  return res.json()
}

/**
 * POST /api/auth/change-password
 * @param {string} currentPassword
 * @param {string} newPassword
 * @param {string} token  - JWT Bearer token
 */
export async function changePassword(currentPassword, newPassword, token) {
  const res = await fetch(`${API_BASE}/api/auth/change-password`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
  })

  if (res.status === 400) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message ?? 'Aktuelles Passwort ist falsch')
  }
  if (!res.ok) {
    throw new Error(`Fehler beim Ändern des Passworts (${res.status})`)
  }
  return res.json()
}
