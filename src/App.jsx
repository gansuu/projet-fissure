import { useState } from 'react'
import { AuthProvider, useAuth } from './context/AuthContext'
import { DataProvider, useData } from './context/DataContext'
import Nav from './components/Nav'
import { Crack } from './components/Icon'
import LoginPage from './pages/LoginPage'
import TodayPage from './pages/TodayPage'
import HabitsPage from './pages/HabitsPage'
import ProgressPage from './pages/ProgressPage'
import GroupPage from './pages/GroupPage'
import ProfilePage from './pages/ProfilePage'
import './styles/globals.css'

function OfflineBanner() {
  const { online, stale } = useData()
  if (online && !stale) return null
  return <div className="offline" role="status">Hors ligne : tu vois tes dernières données, l’enregistrement est désactivé.</div>
}

function AppShell() {
  const { session, loading } = useAuth()
  const [screen, setScreen] = useState('today')

  if (loading) return (
    <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', background: 'var(--bg)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '30px', fontWeight: 800, letterSpacing: '-.03em' }}>
        <Crack size={34} />Fissure
      </div>
    </div>
  )

  if (!session) return <LoginPage />

  const screens = {
    today: <TodayPage go={setScreen} />,
    habits: <HabitsPage />,
    progress: <ProgressPage />,
    group: <GroupPage />,
    profile: <ProfilePage />,
  }

  function change(key) {
    setScreen(key)
    document.getElementById('main')?.scrollTo({ top: 0 })
  }

  return (
    <DataProvider>
      <div className="app" id="fissure-app">
        <OfflineBanner />
        <div className="app-body">
          <Nav current={screen} onChange={change} />
          <main className="main" id="main">{screens[screen]}</main>
        </div>
      </div>
    </DataProvider>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  )
}
