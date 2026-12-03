import { useTranslation } from '../hooks/useTranslation.js'
import { STATUS_COLOURS } from '../utils/constants.js'

// Status is shown as text on a coloured background, never by colour alone.
export default function StatusBadge({ status }) {
  const { t } = useTranslation()
  return (
    <span
      className="inline-flex max-w-full items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold text-white"
      style={{ backgroundColor: STATUS_COLOURS[status] }}
    >
      {t(`status.${status}`)}
    </span>
  )
}
