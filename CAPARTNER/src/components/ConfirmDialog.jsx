import { useEffect } from 'react';
import { Icon } from '@iconify/react';
import { confirmDialogStyles as s } from './ConfirmDialog.style';

// "ARE YOU SURE?" POP-UP (Delete / Add / Clear / Export / Log out).
// Escape or a click outside counts as No.
export default function ConfirmDialog({
  title,
  text,
  yesLabel,
  noLabel = 'Cancel',
  danger = false,
  icon,
  onYes,
  onNo,
}) {
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onNo();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onNo]);

  const resolvedIcon = icon || (danger ? 'lucide:alert-triangle' : 'lucide:circle-help');

  return (
    <div className={s.backdrop} onClick={onNo}>
      <div
        className={s.dialog}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="cd-title"
        aria-describedby="cd-text"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={s.header}>
          <span className={danger ? s.iconWrapDanger : s.iconWrapNormal}>
            <Icon icon={resolvedIcon} width="20" height="20" />
          </span>
          <h2 id="cd-title" className={s.title}>
            {title}
          </h2>
        </div>

        <p id="cd-text" className={s.text}>
          {text}
        </p>

        <div className={s.buttons}>
          <button type="button" className={s.cancelBtn} onClick={onNo}>
            {noLabel}
          </button>
          <button
            type="button"
            className={danger ? s.yesBtnDanger : s.yesBtnNormal}
            onClick={onYes}
            autoFocus
          >
            {yesLabel}
          </button>
        </div>
      </div>
    </div>
  );
}