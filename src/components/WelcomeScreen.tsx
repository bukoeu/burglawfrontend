import { EXAMPLE_QUESTIONS } from '../constants'
import { Box, Typography, Button } from '@mui/material'

export default function WelcomeScreen({ onSelectQuestion }) {
  return (
    <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', px: 3, py: 5, textAlign: 'center' }}>
      {/* Logo */}
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 4 }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '4px', width: 40 }}>
          <Box sx={{ height: 8, borderRadius: 1, bgcolor: 'primary.main' }} />
          <Box sx={{ height: 8, borderRadius: 1, bgcolor: 'white' }} />
          <Box sx={{ height: 8, borderRadius: 1, bgcolor: 'primary.main' }} />
        </Box>
        <Typography variant="h5" fontWeight={700} sx={{ mt: 2 }}>LawBurg</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 300, mt: 0.5 }}>
          KI-gestützte Auskunft zum österreichischen Zivilrecht —{' '}
          <Box component="span" sx={{ color: 'secondary.main' }}>ABGB · PStG · EheG</Box>
        </Typography>
      </Box>

      {/* Example questions */}
      <Box sx={{ width: '100%', maxWidth: 560 }}>
        <Typography variant="caption" color="text.disabled" sx={{ display: 'block', textTransform: 'uppercase', letterSpacing: 1, mb: 1.5 }}>
          Beispielfragen
        </Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {EXAMPLE_QUESTIONS.map((q) => (
            <Button key={q} variant="outlined" color="inherit" onClick={() => onSelectQuestion(q)}
              sx={{
                justifyContent: 'flex-start', textAlign: 'left', textTransform: 'none',
                fontSize: 13, py: 1, px: 2, borderColor: 'divider', color: 'text.secondary',
                '&:hover': { borderColor: 'primary.light', color: 'text.primary', bgcolor: 'rgba(204,0,0,0.06)' },
              }}>
              <Box component="span" sx={{ color: 'primary.main', mr: 1, flexShrink: 0 }}>§</Box>
              {q}
            </Button>
          ))}
        </Box>
      </Box>

      <Typography variant="caption" color="text.disabled" sx={{ mt: 4 }}>
        Datenquellen: RIS.bka.gv.at · Powered by Azure OpenAI
      </Typography>
    </Box>
  )
}
