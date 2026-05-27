import { useCallback, useEffect, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { v4 as uuidv4 } from 'uuid'
import { ThemeProvider, CssBaseline } from '@mui/material'
import theme from './theme'
import Header from './components/Header'
import ChatWindow from './components/ChatWindow'
import InputBar from './components/InputBar'
import WelcomeScreen from './components/WelcomeScreen'
import GraphView from './components/GraphView'
import AustriaMap from './components/AustriaMap'
import LoginScreen from './components/LoginScreen'
import ChangePasswordScreen from './components/ChangePasswordScreen'
import UserManagement from './components/UserManagement'
import LogsTab from './components/LogsTab'
import { Box, Tabs, Tab, Typography } from '@mui/material'
import LockIcon from '@mui/icons-material/Lock'
import ChatIcon from '@mui/icons-material/Chat'
import MapIcon from '@mui/icons-material/Map'
import HubIcon from '@mui/icons-material/Hub'
import GroupIcon from '@mui/icons-material/Group'
import { sendMessage, checkHealth } from './api/chat'
import {
  addMessage, setLoading, setLastCitations, clearCitations,
  selectMessages, selectIsLoading, selectLastCitations,
} from './store/chatSlice'
import {
  setActiveTab, setBackendOnline,
  selectActiveTab, selectBackendOnline,
} from './store/uiSlice'
import {
  logout, selectIsLoggedIn, selectToken, selectUsername, selectMustChangePassword, selectRole, selectChatEnabled,
} from './store/authSlice'

export default function App() {
  const dispatch = useDispatch()
  const messages      = useSelector(selectMessages)
  const isLoading     = useSelector(selectIsLoading)
  const lastCitations = useSelector(selectLastCitations)
  const activeTab     = useSelector(selectActiveTab)
  const backendOnline = useSelector(selectBackendOnline)
  const isLoggedIn    = useSelector(selectIsLoggedIn)
  const token         = useSelector(selectToken)
  const username      = useSelector(selectUsername)
  const mustChangePw  = useSelector(selectMustChangePassword)
  const role          = useSelector(selectRole)
  const chatEnabled   = useSelector(selectChatEnabled)
  const canUseChat    = role === 'ADMIN' || chatEnabled

  // Stable conversation identifier for this session
  const conversationId = useRef(uuidv4()).current

  // Ping the backend on mount
  useEffect(() => {
    checkHealth().then((online) => dispatch(setBackendOnline(online)))
  }, [dispatch])

  const handleSend = useCallback(
    async (text) => {
      const userMsg = {
        id: uuidv4(),
        role: 'user',
        content: text,
        timestamp: Date.now(),
      }
      dispatch(addMessage(userMsg))
      dispatch(setLoading(true))

      try {
        const { reply, citations = [] } = await sendMessage(text, conversationId, token)
        const aiMsg = {
          id: uuidv4(),
          role: 'assistant',
          content: reply,
          citations,
          timestamp: Date.now(),
        }
        dispatch(addMessage(aiMsg))
        if (citations.length > 0) dispatch(setLastCitations(citations))
      } catch (err) {
        const errorMsg = {
          id: uuidv4(),
          role: 'assistant',
          content: `**Fehler:** ${err.message}\n\nBitte versuchen Sie es erneut oder prüfen Sie die Backend-Verbindung.`,
          citations: [],
          timestamp: Date.now(),
        }
        dispatch(addMessage(errorMsg))
      } finally {
        dispatch(setLoading(false))
      }
    },
    [conversationId, dispatch, token]
  )

  // Show login screen when not authenticated
  if (!isLoggedIn) return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <LoginScreen />
    </ThemeProvider>
  )

  // Force password change before accessing the app
  if (mustChangePw) return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <ChangePasswordScreen />
    </ThemeProvider>
  )

  const tabValue = activeTab === 'chat' ? 0 : activeTab === 'map' ? 1 : activeTab === 'graph' ? 2 : activeTab === 'admin' ? 3 : 4

  const renderTabs = () => (
    <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
      <Tabs
        value={tabValue}
        textColor="primary"
        indicatorColor="primary"
        variant="scrollable"
        scrollButtons="auto"
        sx={{ minHeight: { xs: 48, sm: 44 }, px: { xs: 0.5, sm: 2 } }}
      >
        <Tab
          icon={<ChatIcon fontSize="small" />}
          iconPosition="start"
          label={<Box sx={{ display: { xs: 'none', sm: 'block' } }}>Chat</Box>}
          disabled={!canUseChat}
          onClick={() => canUseChat && dispatch(setActiveTab('chat'))}
          sx={{ minHeight: { xs: 48, sm: 44 }, fontSize: 13, minWidth: { xs: 60, sm: 90 } }}
        />
        <Tab
          icon={<MapIcon fontSize="small" />}
          iconPosition="start"
          label={<Box sx={{ display: { xs: 'none', sm: 'block' } }}>Geltungsbereiche</Box>}
          onClick={() => dispatch(setActiveTab('map'))}
          sx={{ minHeight: { xs: 48, sm: 44 }, fontSize: 13, minWidth: { xs: 60, sm: 90 } }}
        />
        <Tab
          icon={<HubIcon fontSize="small" />}
          iconPosition="start"
          label={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              <Box sx={{ display: { xs: 'none', sm: 'block' } }}>Paragraph-Graph</Box>
              {lastCitations.length > 0 && (
                <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: 'secondary.main' }} />
              )}
            </Box>
          }
          onClick={() => dispatch(setActiveTab('graph'))}
          sx={{ minHeight: { xs: 48, sm: 44 }, fontSize: 13, minWidth: { xs: 60, sm: 90 } }}
        />
        {role === 'ADMIN' && (
          <>
            <Tab
              icon={<GroupIcon fontSize="small" />}
              iconPosition="start"
              label={<Box sx={{ display: { xs: 'none', sm: 'block' } }}>Benutzerverwaltung</Box>}
              onClick={() => dispatch(setActiveTab('admin'))}
              sx={{ minHeight: { xs: 48, sm: 44 }, fontSize: 13, minWidth: { xs: 60, sm: 90 } }}
            />
            <Tab
              label="Logs"
              onClick={() => dispatch(setActiveTab('logs'))}
              sx={{ minHeight: { xs: 48, sm: 44 }, fontSize: 13, minWidth: { xs: 60, sm: 90 } }}
            />
          </>
        )}
      </Tabs>
    </Box>
  )

  const renderChatNoAccess = () => (
    <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Box sx={{ textAlign: 'center' }}>
        <LockIcon sx={{ fontSize: 56, color: 'text.secondary', mb: 2 }} />
        <Typography variant="h6" gutterBottom>Kein Chat-Zugang</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 280 }}>
          Ihr Konto hat keinen Zugang zum Chat.<br />
          Bitte wenden Sie sich an einen Administrator.
        </Typography>
      </Box>
    </Box>
  )

  const renderChatTab = () => {
    if (activeTab !== 'chat') return null
    if (!canUseChat) return renderChatNoAccess()
    return (
      <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden', maxWidth: 896, width: '100%', mx: 'auto' }}>
        {messages.length === 0 ? (
          <WelcomeScreen onSelectQuestion={handleSend} />
        ) : (
          <ChatWindow messages={messages} isLoading={isLoading} />
        )}
        <InputBar onSend={handleSend} disabled={isLoading} />
      </Box>
    )
  }

  const renderMapTab = () => {
    if (activeTab !== 'map') return null
    return (
      <Box sx={{ flex: 1, overflow: 'hidden' }}>
        <AustriaMap />
      </Box>
    )
  }

  const renderGraphTab = () => {
    if (activeTab !== 'graph') return null
    return (
      <Box sx={{ flex: 1, overflow: 'hidden' }}>
        <GraphView
          answerCitations={lastCitations}
          onClearAnswer={() => dispatch(clearCitations())}
        />
      </Box>
    )
  }

  const renderAdminTab = () => {
    if (activeTab !== 'admin' || role !== 'ADMIN') return null
    return (
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <UserManagement />
      </Box>
    )
  }

  const renderLogsTab = () => {
    if (activeTab !== 'logs' || role !== 'ADMIN') return null
    return (
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <LogsTab token={token} />
      </Box>
    )
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
        <Header backendOnline={backendOnline} username={username} onLogout={() => dispatch(logout())} />
        {renderTabs()}
        {renderChatTab()}
        {renderMapTab()}
        {renderGraphTab()}
        {renderAdminTab()}
        {renderLogsTab()}
      </Box>
    </ThemeProvider>
  )
}
