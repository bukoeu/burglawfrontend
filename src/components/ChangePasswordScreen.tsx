import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { changePassword } from '../api/auth'
import { passwordChanged, logout, selectToken, selectUsername } from '../store/authSlice'
import { Box, Paper, TextField, Button, Alert, CircularProgress, Typography } from '@mui/material'

export default function ChangePasswordScreen() {
  const dispatch  = useDispatch()
  const token     = useSelector(selectToken)
  const username  = useSelector(selectUsername)

  const [current, setCurrent]   = useState('')
  const [next, setNext]         = useState('')
  const [confirm, setConfirm]   = useState('')
  const [error, setError]       = useState('')
  const [loading, setLoading]   = useState(false)
  const [success, setSuccess]   = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (next !== confirm) {
      setError('Die neuen Passwörter stimmen nicht überein.')
      return
    }
    if (next.length < 8) {
      setError('Das neue Passwort muss mindestens 8 Zeichen lang sein.')
      return
    }
    setLoading(true)
    try {
      await changePassword(current, next, token)
      setSuccess(true)
      setTimeout(() => dispatch(passwordChanged()), 1200)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      bgcolor: 'background.default', px: 2 }}>
      <Box sx={{ width: '100%', maxWidth: 380 }}>
        {/* Logo */}
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 4 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: '4px', width: 40, mb: 2 }}>
            <Box sx={{ height: 8, borderRadius: 1, bgcolor: 'primary.main' }} />
            <Box sx={{ height: 8, borderRadius: 1, bgcolor: 'white' }} />
            <Box sx={{ height: 8, borderRadius: 1, bgcolor: 'primary.main' }} />
          </Box>
          <Typography variant="h4" fontWeight={700}>LawBurg</Typography>
          <Typography variant="body2" color="secondary.main" fontWeight={500} sx={{ mt: 0.5 }}>
            Passwortänderung erforderlich
          </Typography>
        </Box>

        {/* Card */}
        <Paper component="form" onSubmit={handleSubmit} elevation={6}
          sx={{ p: 4, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          <Typography variant="h6" fontWeight={600}>Neues Passwort festlegen</Typography>
          <Typography variant="body2" color="text.secondary">
            Hallo <Box component="span" sx={{ color: 'text.primary', fontWeight: 500 }}>{username}</Box>,
            Ihr Konto erfordert eine Passwortänderung.
          </Typography>

          {error && <Alert severity="error">{error}</Alert>}
          {success && <Alert severity="success">Passwort erfolgreich geändert. Sie werden weitergeleitet…</Alert>}

          <TextField label="Aktuelles Passwort" type="password" autoComplete="current-password"
            required size="small" value={current} onChange={(e) => setCurrent(e.target.value)} />
          <TextField label="Neues Passwort" type="password" autoComplete="new-password"
            required size="small" value={next} onChange={(e) => setNext(e.target.value)}
            helperText="Mindestens 8 Zeichen" />
          <TextField label="Passwort bestätigen" type="password" autoComplete="new-password"
            required size="small" value={confirm} onChange={(e) => setConfirm(e.target.value)} />

          <Button type="submit" variant="contained" color="primary" fullWidth size="large"
            disabled={loading || success}>
            {loading ? <CircularProgress size={20} color="inherit" /> : 'Passwort ändern'}
          </Button>
          <Button type="button" variant="text" color="inherit" fullWidth
            onClick={() => dispatch(logout())} sx={{ color: 'text.disabled' }}>
            Abmelden
          </Button>
        </Paper>
      </Box>
    </Box>
  )
}
