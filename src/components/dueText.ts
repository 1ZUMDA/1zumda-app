import { useTranslation } from 'react-i18next';

import { daysUntil, dueStatus, type DueStatus } from '../domain/home';
import type { Dues } from '../domain/types';
import { formatDate } from './format';

/** To'lov muddati va holati matni. */
export function useDueText() {
  const { t, i18n } = useTranslation();
  return (item: Dues, now = new Date()): { status: DueStatus; text: string; date: string } => {
    const status = dueStatus(item, now);
    const days = daysUntil(item.dueDate, now);
    const text =
      status === 'paid'
        ? t('paidUp')
        : days < 0
          ? t('daysOverdue', { n: -days })
          : days === 0
            ? t('dueToday')
            : t('dueIn', { n: days });
    return { status, text, date: formatDate(item.dueDate, i18n.language) };
  };
}
