import Icon, { Crack } from './Icon'

const ITEMS = [
  { key: 'today', icon: 'today', label: 'Aujourd’hui' },
  { key: 'habits', icon: 'habits', label: 'Habitudes' },
  { key: 'progress', icon: 'progress', label: 'Progrès' },
  { key: 'group', icon: 'group', label: 'Groupe' },
  { key: 'profile', icon: 'profile', label: 'Profil' },
]

// Mobile : barre en bas (zone du pouce). PC : barre latérale.
export default function Nav({ current, onChange }) {
  return (
    <nav className="nav" aria-label="Navigation">
      <div className="nav-brand"><Crack size={26} />Fissure</div>
      {ITEMS.map(item => (
        <button key={item.key} type="button" className="nav-item" aria-current={current === item.key ? 'page' : undefined} onClick={() => onChange(item.key)}>
          <span className="nav-ico"><Icon name={item.icon} size={22} /></span>
          <span>{item.label}</span>
        </button>
      ))}
      <div className="nav-foot">Projet compétition</div>
    </nav>
  )
}
