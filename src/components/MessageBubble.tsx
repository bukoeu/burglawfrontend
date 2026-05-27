import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { LAWS } from '../constants'
import { Box, Avatar, Chip, Typography, Paper } from '@mui/material'

function CitationBadge({ citation }) {
  const lawName = LAWS[citation.law] ?? citation.law
  return (
    <Chip
      label={`§ ${citation.paragraph} ${citation.law}`}
      title={lawName}
      size="small"
      sx={{
        fontSize: 11, fontFamily: 'monospace', height: 22,
        bgcolor: 'rgba(245,158,11,0.15)', color: 'secondary.main',
        border: 1, borderColor: 'rgba(245,158,11,0.4)',
      }}
    />
  )
}

export default function MessageBubble({ message }) {
  const isUser = message.role === 'user'

  return (
    <Box sx={{ display: 'flex', gap: 1.5, flexDirection: isUser ? 'row-reverse' : 'row' }}>
      <Avatar sx={{
        flexShrink: 0, width: 32, height: 32, fontSize: 11, fontWeight: 700,
        bgcolor: isUser ? 'primary.main' : 'background.paper',
        color: isUser ? 'white' : 'secondary.main',
        border: isUser ? 'none' : '1px solid',
        borderColor: 'secondary.dark',
      }}>
        {isUser ? 'Du' : 'AI'}
      </Avatar>

      <Paper elevation={0} sx={{
        maxWidth: '78%', px: 2, py: 1.5,
        bgcolor: isUser ? 'rgba(204,0,0,0.15)' : 'background.paper',
        border: 1,
        borderColor: isUser ? 'rgba(204,0,0,0.3)' : 'divider',
        borderRadius: isUser ? '16px 4px 16px 16px' : '4px 16px 16px 16px',
      }}>
        {isUser ? (
          <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
            {message.content}
          </Typography>
        ) : (
          <Box className="prose-legal" sx={{ fontSize: 14, '& p': { my: 0.5 }, '& ul,ol': { pl: 2.5, my: 0.5 } }}>
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
          </Box>
        )}

        {message.citations && message.citations.length > 0 && (
          <Box sx={{ mt: 1.5, pt: 1, borderTop: 1, borderColor: 'divider' }}>
            <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mb: 0.5 }}>Quellen:</Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
              {message.citations.map((c, i) => (
                <CitationBadge key={i} citation={c} />
              ))}
            </Box>
          </Box>
        )}

        <Typography variant="caption" color="text.disabled" sx={{ display: 'block', textAlign: 'right', mt: 0.5, fontSize: 10 }}>
          {new Date(message.timestamp).toLocaleTimeString('de-AT', { hour: '2-digit', minute: '2-digit' })}
        </Typography>
      </Paper>
    </Box>
  )
}
