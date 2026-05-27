import { describe, expect, it } from 'vitest'
import reducer, {
  ChatMessage,
  ChatStateModel,
  addMessage,
  clearCitations,
  clearMessages,
  setLastCitations,
  setLoading,
} from './chatSlice'
import { ChatCitation } from '../api/chat'

const makeMessage = (overrides?: Partial<ChatMessage>): ChatMessage =>
  new ChatMessage(
    overrides?.id ?? 'm1',
    overrides?.role ?? 'assistant',
    overrides?.content ?? 'Hallo',
    overrides?.timestamp ?? 1,
    overrides?.citations ?? [],
  )

describe('ChatStateModel', () => {
  it('updates state immutably', () => {
    const initial = { messages: [], isLoading: false, lastCitations: [] }
    const next = new ChatStateModel(initial)
      .addMessage(makeMessage())
      .setLoading(true)
      .setLastCitations([new ChatCitation('1', 'ABGB')])
      .toState()

    expect(next.messages).toHaveLength(1)
    expect(next.isLoading).toBe(true)
    expect(next.lastCitations[0].law).toBe('ABGB')
  })
})

describe('chatSlice reducer', () => {
  it('adds message from plain input', () => {
    const state = reducer(
      undefined,
      addMessage({ id: 'm2', role: 'user', content: 'Hi', timestamp: 2 }),
    )

    expect(state.messages).toHaveLength(1)
    expect(state.messages[0]).toBeInstanceOf(ChatMessage)
    expect(state.messages[0].role).toBe('user')
  })

  it('handles loading and citations', () => {
    let state = reducer(undefined, setLoading(true))
    expect(state.isLoading).toBe(true)

    state = reducer(state, setLastCitations([{ paragraph: '2', law: 'EheG' }]))
    expect(state.lastCitations[0]).toBeInstanceOf(ChatCitation)
    expect(state.lastCitations[0].law).toBe('EheG')

    state = reducer(state, clearCitations())
    expect(state.lastCitations).toEqual([])
  })

  it('clears messages and citations', () => {
    let state = reducer(undefined, addMessage(makeMessage({ id: 'm3' })))
    state = reducer(state, setLastCitations([{ paragraph: '3', law: 'PStG' }]))
    state = reducer(state, clearMessages())

    expect(state.messages).toEqual([])
    expect(state.lastCitations).toEqual([])
  })
})
