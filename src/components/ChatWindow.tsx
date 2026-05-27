import { useEffect, useRef } from 'react'
import MessageBubble from './MessageBubble'
import { Box, Avatar, Typography } from '@mui/material'

function TypingIndicator() {
  return (
    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
      <Avatar sx={{ width: 32, height: 32, fontSize: 12, fontWeight: 700,
        bgcolor: 'background.paper', color: 'secondary.main',
        border: 1, borderColor: 'secondary.dark' }}>AI</Avatar>
      <Box sx={{ bgcolor: 'background.paper', border: 1, borderColor: 'divider',
        borderRadius: '16px 16px 16px 4px', px: 2, py: 1.5 }}>
        <Box sx={{ display: 'flex', gap: 0.5, alignItems: 'center', height: 16 }}>
          {[0, 1, 2].map((i) => (
            <Box key={i} sx={{
              width: 6, height: 6, borderRadius: '50%', bgcolor: 'text.disabled',
              animation: 'bounce 1s infinite',
              animationDelay: `${i * 150}ms`,
              '@keyframes bounce': {
                '0%, 80%, 100%': { transform: 'translateY(0)' },
                '40%': { transform: 'translateY(-6px)' },
              },
            }} />
          ))}
        </Box>
      </Box>
    </Box>
  )
}

export default function ChatWindow({ messages, isLoading }) {
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  return (
    <Box sx={{ flex: 1, overflowY: 'auto', px: 2, py: 3, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
      {messages.map((msg) => (
        <MessageBubble key={msg.id} message={msg} />
      ))}
      {isLoading && <TypingIndicator />}
      <div ref={bottomRef} />
    </Box>
  )
}
