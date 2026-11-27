import { useState } from 'react'
import { signIn, signUp } from '../lib/queries'
import { Crack } from '../components/Icon'
import { Segmented } from '../components/Ui'

export default function LoginPage() {
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState('')

  async function handleSubmit(e) {
    e?.preventDefault()
    setError(''); setSuccess(''); setLoading(true)
    if (mode === 'login') {
      const { error } = await signIn(email, password)
      if (error) setError(error.message)
    } else {
      if (!username.trim()) { setError('Choisis un pseudo.'); setLoading(false); return }
      if (!inviteCode.trim()) { setError('Entre le code d’invitation.'); setLoading(false); return }
      const { error } = await signUp(email, password, username, inviteCode.trim())
      if (error) setError(error.message)
      else setSuccess('Compte créé. Tu peux te connecter.')
    }
    setLoading(false)
  }

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)', display: 'grid', placeItems: 'center', padding: 24 }}>
      <form onSubmit={handleSubmit} style={{ width: '100%', maxWidth: 380 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 44, fontWeight: 800, letterSpacing: '-.04em', lineHeight: 1 }}>
          <Crack size={46} />Fissure
        </div>
        <div className="muted" style={{ margin: '8px 0 30px', fontSize: 16 }}>Tes habitudes, en équipe.</div>

        <Segmented options={[['login', 'Connexion'], ['register', 'Inscription']]} value={mode}
          onChange={m => { setMode(m); setError(''); setSuccess('') }} />

        {mode === 'register' && (
          <div className="field">
            <label className="field-label" htmlFor="pseudo">Pseudo</label>
            <input id="pseudo" className="input" value={username} onChange={e => setUsername(e.target.value)} placeholder="ex : Thomas" autoComplete="nickname" />
          </div>
        )}
        {mode === 'register' && (
          <div className="field">
            <label className="field-label" htmlFor="invite">Code d’invitation</label>
            <input id="invite" className="input" value={inviteCode} onChange={e => setInviteCode(e.target.value)} placeholder="FISSURE-XXXXXX" autoCapitalize="characters" />
          </div>
        )}
        <div className="field">
          <label className="field-label" htmlFor="email">E-mail</label>
          <input id="email" className="input" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="ton@email.com" autoComplete="email" />
        </div>
        <div className="field" style={{ marginBottom: 22 }}>
          <label className="field-label" htmlFor="pwd">Mot de passe</label>
          <input id="pwd" className="input" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Au moins 6 caractères"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
        </div>

        {error && <div className="err" role="alert">{error}</div>}
        {success && <div className="ok" role="status">{success}</div>}

        <button type="submit" className="btn" disabled={loading}>
          {loading ? '…' : mode === 'login' ? 'Se connecter' : 'Créer mon compte'}
        </button>
      </form>
    </div>
  )
}
