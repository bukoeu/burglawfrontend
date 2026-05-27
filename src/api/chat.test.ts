import { describe, expect, it } from 'vitest'
import { ChatCitation, ChatReply, parseChatReply } from './chat'

describe('chat api models', () => {
  it('parses chat reply payload', () => {
    const reply = parseChatReply({
      reply: 'Hallo',
      citations: [{ paragraph: '1', law: 'ABGB' }],
    })

    expect(reply).toBeInstanceOf(ChatReply)
    expect(reply.reply).toBe('Hallo')
    expect(reply.citations[0]).toBeInstanceOf(ChatCitation)
    expect(reply.citations[0].law).toBe('ABGB')
  })

  it('defaults citations to empty array', () => {
    const reply = parseChatReply({ reply: 'Nur Text' })
    expect(reply.citations).toEqual([])
  })

  it('throws on invalid reply payload', () => {
    expect(() => parseChatReply({ citations: [] })).toThrow("'reply'")
  })

  it('creates citation from input', () => {
    const citation = ChatCitation.fromInput({ paragraph: '12', law: 'PStG' })
    expect(citation.paragraph).toBe('12')
    expect(citation.law).toBe('PStG')
  })
})
