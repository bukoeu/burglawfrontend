import { useState } from 'react'
import { Box, TextField, IconButton, Typography, Paper } from '@mui/material'
import SendIcon from '@mui/icons-material/Send'

export default function InputBar({ onSend, disabled }) {
  const [text, setText] = useState('')

  function handleSubmit(e) {
    e?.preventDefault()
    const trimmed = text.trim()
    if (!trimmed || disabled) return
    onSend(trimmed)
    setText('')
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  return (
    <Paper elevation={0} component="form" onSubmit={handleSubmit}
      sx={{ borderTop: 1, borderColor: 'divider', bgcolor: 'background.paper', px: 2, py: 1.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 1 }}>
        <TextField
          multiline
          maxRows={5}
          fullWidth
          size="small"
          placeholder="Ihre Rechtsfrage stellen… (z.B. 'Was regelt § 90 ABGB?')"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          sx={{ '& .MuiOutlinedInput-root': { borderRadius: 3 } }}
        />
        <IconButton
          type="submit"
          disabled={disabled || !text.trim()}
          color="primary"
          sx={{ bgcolor: 'primary.main', color: 'white', borderRadius: 2, mb: 0.25,
            '&:hover': { bgcolor: 'primary.dark' },
            '&.Mui-disabled': { bgcolor: 'action.disabledBackground' } }}
        >
          <SendIcon fontSize="small" />
        </IconButton>
      </Box>
      <Typography variant="caption" color="text.disabled" sx={{ display: 'block', textAlign: 'center', mt: 0.75 }}>
        KI-generierte Information · Keine Rechtsberatung
      </Typography>
    </Paper>
  )
}
