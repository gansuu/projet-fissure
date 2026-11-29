import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { getProfile, updateProfile } from '../lib/queries'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [theme, setThemeState] = useState('dark') // 'dark' (défaut) | 'light' | 'auto'

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) fetchProfile(session.user.id)
      else setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session) fetchProfile(session.user.id)
      else { setProfile(null); setLoading(false) }
    })

    return () => subscription.unsubscribe()
  }, [])

  // Le thème suit le profil et s'applique à toute la page
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: light)')
    const apply = () => {
      const resolved = theme === 'auto' ? (mq?.matches ? 'light' : 'dark') : theme
      document.documentElement.setAttribute('data-theme', resolved)
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', resolved === 'light' ? '#f1f2f7' : '#0b0e12')
    }
    apply()
    if (theme !== 'auto' || !mq) return
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [theme])

  async function fetchProfile(userId) {
    const cacheKey = `fissure:profile:${userId}`
    let { data } = await getProfile(userId)
    try {
      if (data) localStorage.setItem(cacheKey, JSON.stringify(data))
      else data = JSON.parse(localStorage.getItem(cacheKey)) // hors-ligne : dernier profil connu
    } catch { /* stockage indisponible */ }
    setProfile(data)
    if (['light', 'dark', 'auto'].includes(data?.theme)) setThemeState(data.theme)
    setLoading(false)
  }

  async function setTheme(t) {
    setThemeState(t)
    if (session) await updateProfile(session.user.id, { theme: t })
  }

  async function saveProfile(updates) {
    if (!session) return
    setProfile(p => ({ ...p, ...updates }))
    await updateProfile(session.user.id, updates)
  }

  return (
    <AuthContext.Provider value={{
      session, profile, loading, theme, setTheme, saveProfile,
      refreshProfile: () => fetchProfile(session?.user?.id),
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
