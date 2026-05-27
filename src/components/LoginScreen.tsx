import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { login } from '../api/auth'
import { loginSuccess } from '../store/authSlice'
import { Box, Paper, TextField, Button, Alert, CircularProgress, Typography } from '@mui/material'

function AustrianFlag({ size = 40 }) {
  const stripe = size / 5
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, width: size }}>
      <Box sx={{ height: stripe, borderRadius: 1, bgcolor: 'primary.main' }} />
      <Box sx={{ height: stripe, borderRadius: 1, bgcolor: 'white' }} />
      <Box sx={{ height: stripe, borderRadius: 1, bgcolor: 'primary.main' }} />
    </Box>
  )
}

export default function LoginScreen() {
  const dispatch = useDispatch()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError]       = useState('')
  const [loading, setLoading]   = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const data = await login(username, password)
      dispatch(loginSuccess(data))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'background.default', px: 2 }}>
      <Box sx={{ width: '100%', maxWidth: 380 }}>
        {/* Logo */}
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 4 }}>
          <AustrianFlag />
          <Typography variant="h4" fontWeight={700} letterSpacing='-0.5px' sx={{ mt: 2 }}>LawBurg</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            KI-Rechtsauskunft · Österreichisches Zivilrecht
          </Typography>
        </Box>

        {/* Card */}
        <Paper component="form" onSubmit={handleSubmit} elevation={6}
          sx={{ p: 4, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          <Typography variant="h6" fontWeight={600}>Anmelden</Typography>

          {error && <Alert severity="error">{error}</Alert>}

          <TextField
            label="Benutzername"
            autoComplete="username"
            required
            size="small"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <TextField
            label="Passwort"
            type="password"
            autoComplete="current-password"
            required
            size="small"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Button type="submit" variant="contained" color="primary" disabled={loading}
            fullWidth size="large" sx={{ mt: 0.5 }}>
            {loading ? <CircularProgress size={20} color="inherit" /> : 'Anmelden'}
          </Button>
        </Paper>

        {/* Disclaimer */}
        <Typography variant="caption" color="text.disabled" sx={{ display: 'block', textAlign: 'center', mt: 3 }}>
          Keine Rechtsberatung · Datenquellen: RIS.bka.gv.at
        </Typography>
      </Box>
    </Box>
  )
}
