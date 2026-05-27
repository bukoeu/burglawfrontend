import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import type { RootState } from './store'
import { ChatCitation } from '../api/chat'

export type ChatRole = 'user' | 'assistant'

export interface ChatMessageInput {
  id: string
  role: ChatRole
  content: string
  timestamp: number
  citations?: Array<ChatCitation | { paragraph: string; law: string }>
}

export class ChatMessage {
  public readonly id: string
  public readonly role: ChatRole
  public readonly content: string
  public readonly timestamp: number
  public readonly citations: ChatCitation[]

  constructor(
    id: string,
    role: ChatRole,
    content: string,
    timestamp: number,
    citations: ChatCitation[] = [],
  ) {
    this.id = id
    this.role = role
    this.content = content
    this.timestamp = timestamp
    this.citations = citations
  }

  static fromInput(input: ChatMessageInput): ChatMessage {
    return new ChatMessage(
      input.id,
      input.role,
      input.content,
      input.timestamp,
      (input.citations ?? []).map((citation) =>
        citation instanceof ChatCitation ? citation : ChatCitation.fromInput(citation),
      ),
    )
  }
}

export interface ChatState {
  messages: ChatMessage[]
  isLoading: boolean
  lastCitations: ChatCitation[]
}

export class ChatStateModel {
  private readonly state: ChatState

  constructor(state: ChatState) {
    this.state = state
  }

  toState(): ChatState {
    return {
      messages: [...this.state.messages],
      isLoading: this.state.isLoading,
      lastCitations: [...this.state.lastCitations],
    }
  }

  addMessage(message: ChatMessage): ChatStateModel {
    return new ChatStateModel({
      ...this.state,
      messages: [...this.state.messages, message],
    })
  }

  setLoading(isLoading: boolean): ChatStateModel {
    return new ChatStateModel({
      ...this.state,
      isLoading,
    })
  }

  setLastCitations(lastCitations: ChatCitation[]): ChatStateModel {
    return new ChatStateModel({
      ...this.state,
      lastCitations,
    })
  }

  clearCitations(): ChatStateModel {
    return this.setLastCitations([])
  }

  clearMessages(): ChatStateModel {
    return new ChatStateModel({
      ...this.state,
      messages: [],
      lastCitations: [],
    })
  }
}

const toCitationArray = (
  citations: Array<ChatCitation | { paragraph: string; law: string }>,
): ChatCitation[] => citations.map((citation) =>
  citation instanceof ChatCitation ? citation : ChatCitation.fromInput(citation),
)

const initialState: ChatState = {
  messages: [],
  isLoading: false,
  lastCitations: [],
}

/**
 * chatSlice — manages all chat conversation state.
 *
 * State shape:
 *   messages      : Message[]   — ordered list of chat messages
 *   isLoading     : bool        — true while waiting for AI reply
 *   lastCitations : Citation[]  — citations from the most recent AI reply
 */
const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    addMessage(state, action: PayloadAction<ChatMessage | ChatMessageInput>) {
      const next = new ChatStateModel(state).addMessage(
        action.payload instanceof ChatMessage
          ? action.payload
          : ChatMessage.fromInput(action.payload),
      )
      Object.assign(state, next.toState())
    },
    setLoading(state, action: PayloadAction<boolean>) {
      const next = new ChatStateModel(state).setLoading(action.payload)
      Object.assign(state, next.toState())
    },
    setLastCitations(
      state,
      action: PayloadAction<Array<ChatCitation | { paragraph: string; law: string }>>,
    ) {
      const next = new ChatStateModel(state).setLastCitations(toCitationArray(action.payload))
      Object.assign(state, next.toState())
    },
    clearCitations(state) {
      const next = new ChatStateModel(state).clearCitations()
      Object.assign(state, next.toState())
    },
    clearMessages(state) {
      const next = new ChatStateModel(state).clearMessages()
      Object.assign(state, next.toState())
    },
  },
})

export const {
  addMessage,
  setLoading,
  setLastCitations,
  clearCitations,
  clearMessages,
} = chatSlice.actions

// ── Selectors ─────────────────────────────────────────────────────────────────
export const selectMessages      = (s: RootState) => s.chat.messages
export const selectIsLoading     = (s: RootState) => s.chat.isLoading
export const selectLastCitations = (s: RootState) => s.chat.lastCitations

export default chatSlice.reducer
