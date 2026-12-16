import PrivatePhoto from './PrivatePhoto.jsx'
import { useTranslation } from '../hooks/useTranslation.js'
import { flaggedObjects, objectKey } from '../utils/screening.js'

// The photo a resident sent, with what the AI recognised drawn on it.
export default function ReportPhoto({ report, load }) {
  const { t } = useTranslation()
  return (
    <PrivatePhoto photoId={report.key} load={() => load(report)} alt={t('staff.photoAlt', { id: report.id })}>
      {/* Where the model saw something. The same objects are listed as text below the photo. */}
      {report.screening?.flagged &&
        flaggedObjects(report.screening).map(({ object, box: [left, top, right, bottom] }, i) => (
          <span
            key={i}
            aria-hidden="true"
            className="absolute rounded-sm border-2 border-amber-400 shadow-[0_0_0_1px_rgb(0_0_0/0.5)]"
            style={{ left: `${left * 100}%`, top: `${top * 100}%`, width: `${(right - left) * 100}%`, height: `${(bottom - top) * 100}%` }}
          >
            <span className="absolute left-0 top-0 whitespace-nowrap bg-amber-400 px-1 text-[11px] font-semibold leading-4 text-navy-950">
              {t(objectKey(object))}
            </span>
          </span>
        ))}
    </PrivatePhoto>
  )
}
