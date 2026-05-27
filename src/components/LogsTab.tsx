import React, { useEffect, useState, useCallback } from 'react'
import {
  Box, Typography, Button, Paper, MenuItem, Select, TextField,
  Table, TableHead, TableBody, TableRow, TableCell, CircularProgress, Alert,
} from '@mui/material'
import RefreshIcon from '@mui/icons-material/Refresh'
import FilterAltOffIcon from '@mui/icons-material/FilterAltOff'

const PAGE_LABELS = {
  '/api/chat':           'Chat',
  '/api/graph':          'Graph',
  '/api/bundeslaender':  'Geltungsbereiche',
  '/api/admin/users':    'Benutzerverwaltung',
}
const friendlyPage = (p) => PAGE_LABELS[p] ?? p

const EMPTY_FILTER = { page: '', username: '', dateFrom: '', dateTo: '' }

export default function LogsTab({ token }) {
  const [logs,    setLogs]    = useState([])
  const [filter,  setFilter]  = useState(EMPTY_FILTER)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState(null)

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()
      if (filter.page)     params.set('page',     filter.page)
      if (filter.username) params.set('username',  filter.username)
      if (filter.dateFrom) params.set('dateFrom',  filter.dateFrom)
      if (filter.dateTo)   params.set('dateTo',    filter.dateTo)
      const qs = params.toString() ? `?${params.toString()}` : ''
      const res = await fetch(`/api/admin/logs${qs}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      setLogs(await res.json())
    } catch (e) {
      setError(e.message)
      setLogs([])
    }
    setLoading(false)
  }, [filter, token])

  useEffect(() => { fetchLogs() }, [fetchLogs])

  const set = (key) => (e) => setFilter((f) => ({ ...f, [key]: e.target.value }))

  return (
    <Box sx={{ p: 3, flex: 1, overflowY: 'auto', minHeight: 0 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant="h6" fontWeight="bold">Logs</Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            size="small"
            variant="outlined"
            startIcon={<FilterAltOffIcon />}
            onClick={() => setFilter(EMPTY_FILTER)}
          >
            Zurücksetzen
          </Button>
          <Button
            size="small"
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={fetchLogs}
          >
            Aktualisieren
          </Button>
        </Box>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper variant="outlined">
        <Table size="small">
          <TableHead>
            {/* Labels */}
            <TableRow sx={{ backgroundColor: 'rgba(255,255,255,0.07)' }}>
              <TableCell sx={{ width: 60, fontWeight: 'bold' }}>ID</TableCell>
              <TableCell sx={{ fontWeight: 'bold' }}>Seite</TableCell>
              <TableCell sx={{ fontWeight: 'bold' }}>Benutzer</TableCell>
              <TableCell sx={{ fontWeight: 'bold', whiteSpace: 'nowrap' }}>Zeitpunkt</TableCell>
            </TableRow>
            {/* Filter row */}
            <TableRow sx={{ backgroundColor: 'rgba(255,255,255,0.03)' }}>
              <TableCell />
              <TableCell>
                <Select
                  size="small"
                  fullWidth
                  displayEmpty
                  value={filter.page}
                  onChange={set('page')}
                  sx={{ fontSize: 13 }}
                >
                  <MenuItem value=""><em>— Alle —</em></MenuItem>
                  {Object.entries(PAGE_LABELS).map(([api, label]) => (
                    <MenuItem key={api} value={api}>{label}</MenuItem>
                  ))}
                </Select>
              </TableCell>
              <TableCell>
                <TextField
                  size="small"
                  fullWidth
                  placeholder="filtern…"
                  value={filter.username}
                  onChange={set('username')}
                  inputProps={{ sx: { fontSize: 13 } }}
                />
              </TableCell>
              <TableCell>
                <Box sx={{ display: 'flex', gap: 0.5 }}>
                  <TextField
                    size="small"
                    type="date"
                    title="Von"
                    value={filter.dateFrom}
                    onChange={set('dateFrom')}
                    inputProps={{ sx: { fontSize: 12 } }}
                  />
                  <TextField
                    size="small"
                    type="date"
                    title="Bis"
                    value={filter.dateTo}
                    onChange={set('dateTo')}
                    inputProps={{ sx: { fontSize: 12 } }}
                  />
                </Box>
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={4} align="center" sx={{ py: 4 }}>
                  <CircularProgress size={24} />
                </TableCell>
              </TableRow>
            ) : logs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                  Keine Einträge
                </TableCell>
              </TableRow>
            ) : logs.map((log) => (
              <TableRow key={log.id} hover>
                <TableCell sx={{ color: 'text.secondary' }}>{log.id}</TableCell>
                <TableCell sx={{ fontWeight: 500 }}>{friendlyPage(log.page)}</TableCell>
                <TableCell>{log.username || '–'}</TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap', color: 'text.secondary' }}>
                  {String(log.accessed_at ?? '').replace('T', ' ').replace(/\..*/, '')}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
    </Box>
  )
}

