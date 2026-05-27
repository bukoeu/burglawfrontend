import { AppBar, Toolbar, Typography, Box, Chip, Button } from '@mui/material'
import CircleIcon from '@mui/icons-material/Circle'
import PersonIcon from '@mui/icons-material/Person'

export default function Header({ backendOnline, username, onLogout }) {
  return (
    <AppBar position="static" color="default"
      sx={{ bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider', boxShadow: 'none' }}>
      <Toolbar variant="dense" sx={{ justifyContent: 'space-between', minHeight: 52 }}>
        {/* Left: flag + title */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: '2px', width: 18 }}>
            <Box sx={{ height: 4, borderRadius: 0.5, bgcolor: 'primary.main' }} />
            <Box sx={{ height: 4, borderRadius: 0.5, bgcolor: 'white' }} />
            <Box sx={{ height: 4, borderRadius: 0.5, bgcolor: 'primary.main' }} />
          </Box>
          <Box>
            <Typography variant="subtitle1" fontWeight={700} sx={{ lineHeight: 1 }}>LawBurg</Typography>
            <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1 }}>
              Österreichisches Zivilrecht · AI Assistant
            </Typography>
          </Box>
        </Box>

        {/* Right: status + user */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Chip
            icon={<CircleIcon sx={{ fontSize: '10px !important', color: backendOnline ? 'success.main' : 'error.main' }} />}
            label={backendOnline ? 'Backend verbunden' : 'Backend offline'}
            size="small"
            variant="outlined"
            sx={{ fontSize: 11 }}
          />
          {username && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, borderLeft: 1, borderColor: 'divider', pl: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <PersonIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                <Typography variant="body2" color="text.secondary">{username}</Typography>
              </Box>
              <Button size="small" variant="outlined" color="inherit" onClick={onLogout}
                sx={{ fontSize: 12, py: 0.25, color: 'text.secondary', borderColor: 'divider',
                      '&:hover': { borderColor: 'primary.main', color: 'primary.main' } }}>
                Abmelden
              </Button>
            </Box>
          )}
        </Box>
      </Toolbar>
    </AppBar>
  )
}

