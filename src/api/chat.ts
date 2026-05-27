// Thin wrapper around the Spring Boot /api/chat endpoint.

import { resolveApiBase } from './apiBase'

const API_BASE = resolveApiBase()

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const readString = (value: unknown, field: string): string => {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`Ungueltiges Feld '${field}': String erwartet`)
  }
  return value
}

export class ChatCitation {
  public readonly paragraph: string
  public readonly law: string

  constructor(paragraph: string, law: string) {
    this.paragraph = paragraph
    this.law = law
  }

  static fromJson(value: unknown): ChatCitation {
    if (!isRecord(value)) {
      throw new Error('Ungueltiges Citation-Objekt')
    }
    return new ChatCitation(
      readString(value.paragraph, 'citation.paragraph'),
      readString(value.law, 'citation.law'),
    )
  }

  static fromInput(input: { paragraph: string; law: string }): ChatCitation {
    return new ChatCitation(input.paragraph, input.law)
  }
}

export class ChatReply {
  public readonly reply: string
  public readonly citations: ChatCitation[]

  constructor(reply: string, citations: ChatCitation[]) {
    this.reply = reply
    this.citations = citations
  }

  static fromJson(value: unknown): ChatReply {
    if (!isRecord(value)) {
      throw new Error('Ungueltige Chat-Antwort: Objekt erwartet')
    }

    const rawCitations = value.citations ?? []
    if (!Array.isArray(rawCitations)) {
      throw new Error('Ungueltige Chat-Antwort: citations[] erwartet')
    }

    return new ChatReply(
      readString(value.reply, 'reply'),
      rawCitations.map((citation) => ChatCitation.fromJson(citation)),
    )
  }
}

export const parseChatReply = (payload: unknown): ChatReply =>
  ChatReply.fromJson(payload)

/**
 * Send a user message and get back the full AI reply plus citations.
 * @param {string} message
 * @param {string} conversationId
 * @param {string} token  - JWT Bearer token
 * @returns {Promise<ChatReply>}
 */
export async function sendMessage(
  message: string,
  conversationId: string,
  token: string,
): Promise<ChatReply> {
  const response = await fetch(`${API_BASE}/api/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ message, conversation_id: conversationId }),
  })

  if (!response.ok) {
    const text = await response.text()
    throw new Error(`API error ${response.status}: ${text}`)
  }

  const payload = await response.json()
  return parseChatReply(payload)
}

/**
 * Health-check the backend (public endpoint, no token needed).
 * @returns {Promise<boolean>}
 */
export async function checkHealth() {
  try {
    const response = await fetch(`${API_BASE}/api/health`, { method: 'GET' })
    return response.ok
  } catch {
    return false
  }
}
