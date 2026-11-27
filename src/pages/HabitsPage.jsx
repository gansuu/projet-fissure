import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { targetLabel } from '../lib/scoring'
import { SectionTitle, ErrorBanner, Heading } from '../components/Ui'
import Icon from '../components/Icon'
import HabitForm from '../components/HabitForm'

function Row({ h, onEdit, onToggleVisibility }) {
  const shared = h.visibility === 'group'
  return (
    <div className="row" style={{ opacity: h.archived ? .6 : 1 }}>
      <div className="tile" aria-hidden="true">{h.emoji || '🎯'}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: 16, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.name}</div>
        <div className="muted small">{targetLabel(h)}</div>
      </div>
      <button type="button" className={`pill${shared ? ' accent' : ''}`} style={{ minHeight: 38, padding: '0 12px' }}
        aria-label={shared ? 'Visible par le groupe. Passer en privée' : 'Privée. Partager avec le groupe'}
        onClick={() => onToggleVisibility(h)}>
        <Icon name={shared ? 'users' : 'lock'} size={15} />{shared ? 'Groupe' : 'Privée'}
      </button>
      <button type="button" className="icon-btn" aria-label={`Modifier ${h.name}`} onClick={() => onEdit(h)}><Icon name="sliders" size={18} /></button>
    </div>
  )
}

export default function HabitsPage() {
  const { profile } = useAuth()
  const { habits, loading, error, setError, saveHabit, removeHabit } = useData()
  const [form, setForm] = useState(null) // null | { habit }
  const [showArchived, setShowArchived] = useState(false)

  const active = habits.filter(h => !h.archived)
  const archived = habits.filter(h => h.archived)
  const toggle = h => saveHabit({ id: h.id, visibility: h.visibility === 'group' ? 'private' : 'group' })

  return (
    <div className="page">
      <Heading help={<>Touche <b>Groupe</b> ou <b>Privée</b> pour choisir qui voit une habitude. Touche le bouton à droite pour la modifier, l’archiver (l’historique reste) ou la supprimer.</>}>Mes habitudes</Heading>
      <ErrorBanner message={error} onClose={() => setError('')} />

      <div className="card tight">
        {loading && <div className="empty">Chargement…</div>}
        {!loading && active.length === 0 && <div className="empty">Aucune habitude. Touche « Nouvelle » pour commencer.</div>}
        {active.map(h => <Row key={h.id} h={h} onEdit={h => setForm({ habit: h })} onToggleVisibility={toggle} />)}
      </div>

      {archived.length > 0 && (
        <>
          <SectionTitle right={
            <button type="button" className="link-btn" onClick={() => setShowArchived(s => !s)}>{showArchived ? 'Masquer' : 'Afficher'}</button>
          }>Archivées ({archived.length})</SectionTitle>
          {showArchived && (
            <div className="card tight">
              {archived.map(h => <Row key={h.id} h={h} onEdit={h => setForm({ habit: h })} onToggleVisibility={toggle} />)}
            </div>
          )}
        </>
      )}

      <button type="button" className="fab" onClick={() => setForm({ habit: null })}><Icon name="plus" size={22} strokeWidth={2.5} />Nouvelle</button>
      <div style={{ height: 70 }} />

      {form && (
        <HabitForm
          habit={form.habit}
          defaultVisibility={profile?.default_visibility || 'private'}
          onSave={saveHabit}
          onClose={() => setForm(null)}
          onArchive={h => saveHabit({ id: h.id, archived: !h.archived })}
          onDelete={h => removeHabit(h.id)}
        />
      )}
    </div>
  )
}
