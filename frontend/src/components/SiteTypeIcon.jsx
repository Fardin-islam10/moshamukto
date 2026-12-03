import { CircleDot, CircleHelp, Construction, CupSoda, House, Waves } from 'lucide-react'

const ICONS = {
  container: CupSoda,
  tyre: CircleDot,
  construction: Construction,
  drain: Waves,
  rooftop: House,
  other: CircleHelp,
}

export default function SiteTypeIcon({ type, className = 'h-5 w-5' }) {
  const Icon = ICONS[type] ?? CircleHelp
  return <Icon className={className} aria-hidden="true" />
}
