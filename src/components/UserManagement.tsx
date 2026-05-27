import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  setUsers, setUsersLoading, setUsersError,
  addUser, updateUser, removeUser,
  selectUsers, selectUsersLoading, selectUsersError,
} from '../store/usersSlice'
import type { AppDispatch } from '../store/store'
import { selectToken, logout } from '../store/authSlice'
import {
  fetchUsers, createUser, patchUser, deleteUser, AuthExpiredError, AdminUser,
  toAdminUserRecord,
} from '../api/admin'
import {
  Box, Typography, Button, Paper, TextField, Select, MenuItem, FormControl,
  Switch, Table, TableHead, TableBody, TableRow, TableCell, Alert, CircularProgress,
  IconButton, Collapse,
} from '@mui/material'
import PersonAddIcon from '@mui/icons-material/PersonAdd'
import DeleteIcon from '@mui/icons-material/Delete'
import CloseIcon from '@mui/icons-material/Close'

const ROLES = ['ADMIN', 'USER']

export default function UserManagement() {
  const dispatch = useDispatch<AppDispatch>()
  const token    = useSelector(selectToken)
  const users    = useSelector(selectUsers)
  const loading  = useSelector(selectUsersLoading)
  const error    = useSelector(selectUsersError)

  const [showForm, setShowForm]   = useState(false)
  const [newUser, setNewUser]     = useState({ username: '', password: '', role: 'USER' })
  const [formError, setFormError] = useState('')
  const [formBusy, setFormBusy]   = useState(false)
  const [busy, setBusy]           = useState<Record<number, boolean>>({})

  const handleAuthError = (e: unknown) => {
    if (e instanceof AuthExpiredError) { dispatch(logout()); return }
    dispatch(setUsersError(e instanceof Error ? e.message : 'Unbekannter Fehler'))
  }

  useEffect(() => {
    dispatch(setUsersLoading(true))
    fetchUsers(token)
      .then((list) => dispatch(setUsers(list.map(toAdminUserRecord))))
      .catch(handleAuthError)
  }, [dispatch, token])

  const setRowBusy = (id: number, val: boolean) => setBusy((b) => ({ ...b, [id]: val }))

  const handleToggle = async (
    user: AdminUser,
    field: 'enabled' | 'force_password_change' | 'chat_enabled',
    value: boolean,
  ) => {
    setRowBusy(user.id, true)
    try {
      const updated = await patchUser(user.id, { [field]: value }, token)
      dispatch(updateUser(toAdminUserRecord(updated)))
    } catch (e) { handleAuthError(e) }
    finally { setRowBusy(user.id, false) }
  }

  const handleDelete = async (user: AdminUser) => {
    if (!window.confirm(`Benutzer �${user.username}" wirklich l�schen?`)) return
    setRowBusy(user.id, true)
    try {
      await deleteUser(user.id, token)
      dispatch(removeUser(user.id))
    } catch (e) {
      handleAuthError(e)
      setRowBusy(user.id, false)
    }
  }

  const handleRoleChange = async (user: AdminUser, role: string) => {
    setRowBusy(user.id, true)
    try {
      const updated = await patchUser(user.id, { role }, token)
      dispatch(updateUser(toAdminUserRecord(updated)))
    } catch (e) { handleAuthError(e) }
    finally { setRowBusy(user.id, false) }
  }

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault()
    setFormError('')
    if (newUser.password.length < 8) {
      setFormError('Passwort muss mindestens 8 Zeichen lang sein.')
      return
    }
    setFormBusy(true)
    try {
      const created = await createUser(newUser, token)
      dispatch(addUser(toAdminUserRecord(created)))
      setNewUser({ username: '', password: '', role: 'USER' })
      setShowForm(false)
    } catch (e: unknown) {
      if (e instanceof AuthExpiredError) { dispatch(logout()); return }
      setFormError(e instanceof Error ? e.message : 'Unbekannter Fehler')
    }
    finally { setFormBusy(false) }
  }

  const renderHeader = () => (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
      <Typography variant="h6" fontWeight={600}>Benutzerverwaltung</Typography>
      <Button
        variant={showForm ? 'outlined' : 'contained'}
        color={showForm ? 'inherit' : 'primary'}
        startIcon={showForm ? <CloseIcon /> : <PersonAddIcon />}
        onClick={() => { setShowForm((v) => !v); setFormError('') }}
        size="small"
      >
        {showForm ? 'Abbrechen' : 'Neuer Benutzer'}
      </Button>
    </Box>
  )

  const renderCreateForm = () => (
    <Collapse in={showForm}>
      <Paper elevation={2} component="form" onSubmit={handleCreate}
        sx={{ p: 3, mb: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Typography variant="subtitle2">Neuen Benutzer anlegen</Typography>
        {formError && <Alert severity="error">{formError}</Alert>}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' }, gap: 2 }}>
          <TextField label="Benutzername" required size="small" value={newUser.username}
            onChange={(e) => setNewUser((u) => ({ ...u, username: e.target.value }))} />
          <TextField label="Passwort (Einmalig)" required size="small" value={newUser.password}
            onChange={(e) => setNewUser((u) => ({ ...u, password: e.target.value }))} />
          <FormControl size="small">
            <Select value={newUser.role} onChange={(e) => setNewUser((u) => ({ ...u, role: e.target.value }))}>
              {ROLES.map((r) => <MenuItem key={r} value={r}>{r}</MenuItem>)}
            </Select>
          </FormControl>
        </Box>
        <Typography variant="caption" color="text.secondary">
          Neuer Benutzer muss das Passwort beim ersten Login �ndern.
        </Typography>
        <Box>
          <Button type="submit" variant="contained" disabled={formBusy} size="small">
            {formBusy ? <CircularProgress size={16} color="inherit" /> : 'Benutzer anlegen'}
          </Button>
        </Box>
      </Paper>
    </Collapse>
  )

  const renderStatus = () => (
    <>
      {loading && <Typography color="text.secondary" variant="body2">Benutzer werden geladen�</Typography>}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
    </>
  )

  const renderUserRow = (user: AdminUser) => (
    <TableRow key={user.id} sx={{ opacity: busy[user.id] ? 0.5 : 1, '&:last-child td': { borderBottom: 0 } }}>
      <TableCell>
        <Typography variant="body2" fontWeight={500}>{user.username}</Typography>
      </TableCell>
      <TableCell>
        <Select size="small" value={user.role} disabled={busy[user.id]}
          onChange={(e) => handleRoleChange(user, e.target.value)}
          sx={{ fontSize: 12, minWidth: 90 }}>
          {ROLES.map((r) => <MenuItem key={r} value={r} sx={{ fontSize: 12 }}>{r}</MenuItem>)}
        </Select>
      </TableCell>
      <TableCell align="center">
        <Switch size="small" checked={!!user.enabled} disabled={busy[user.id]}
          onChange={(e) => handleToggle(user, 'enabled', e.target.checked)} color="primary" />
      </TableCell>
      <TableCell align="center">
        <Switch size="small" checked={!!user.force_password_change} disabled={busy[user.id]}
          onChange={(e) => handleToggle(user, 'force_password_change', e.target.checked)} color="warning" />
      </TableCell>
      <TableCell align="center">
        <Switch size="small" checked={!!user.chat_enabled} disabled={busy[user.id]}
          onChange={(e) => handleToggle(user, 'chat_enabled', e.target.checked)} color="primary" />
      </TableCell>
      <TableCell align="right">
        <IconButton size="small" color="error" disabled={busy[user.id]}
          onClick={() => handleDelete(user)}>
          <DeleteIcon fontSize="small" />
        </IconButton>
      </TableCell>
    </TableRow>
  )

  const renderUsersTable = () => {
    if (loading || error) return null
    return (
      <Paper elevation={1} sx={{ overflow: 'hidden' }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: 'rgba(0,0,0,0.2)' }}>
              <TableCell sx={{ fontWeight: 600, fontSize: 12 }}>Benutzer</TableCell>
              <TableCell sx={{ fontWeight: 600, fontSize: 12 }}>Rolle</TableCell>
              <TableCell align="center" sx={{ fontWeight: 600, fontSize: 12 }}>Aktiv</TableCell>
              <TableCell align="center" sx={{ fontWeight: 600, fontSize: 12 }}>PW-�nderung</TableCell>
              <TableCell align="center" sx={{ fontWeight: 600, fontSize: 12 }}>Chat</TableCell>
              <TableCell align="right" sx={{ fontWeight: 600, fontSize: 12 }}>Aktionen</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {users.map(renderUserRow)}
            {users.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.disabled' }}>
                  Keine Benutzer gefunden.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Paper>
    )
  }

  return (
    <Box sx={{ flex: 1, overflowY: 'auto', p: 3, maxWidth: 900, mx: 'auto', width: '100%' }}>
      {renderHeader()}
      {renderCreateForm()}
      {renderStatus()}
      {renderUsersTable()}
    </Box>
  )
}
