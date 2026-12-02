import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  Button,
  Card,
  Chips,
  Field,
  colors,
  Icon,
  IconButton,
  IconCircle,
  ListItem,
  Muted,
  Screen,
  SectionTitle,
} from '../../components/ui';
import { isDefaultPin } from '../../services/pin';
import { demoData } from '../../domain/demo';
import { formatNumber, parseAmount } from '../../domain/money';
import type { Direction, ForeignCurrency } from '../../domain/types';
import { sendCurrency, useStore } from '../../store/useStore';
import { LANGUAGES } from '../onboarding';

const FOREIGN: ForeignCurrency[] = ['USD', 'RUB', 'KRW', 'EUR', 'KZT', 'TRY', 'AED'];

export default function Settings() {
  const { t } = useTranslation();
  const state = useStore();
  const [armed, setArmed] = useState(false);
  const [salary, setSalary] = useState<string | null>(null);
  const [armedDemo, setArmedDemo] = useState(false);
  const [defaultPin, setDefaultPin] = useState(false);
  useFocusEffect(
    useCallback(() => {
      isDefaultPin().then(setDefaultPin);
    }, []),
  );

  return (
    <Screen>
      <SectionTitle title={t('pinSection')} />
      <Card>
        <ListItem
          title={t('pinSettings')}
          left={<IconCircle name="keypad" color={defaultPin ? colors.warn : colors.primary} />}
          right={<Icon name="chevron-forward" size={20} color={colors.muted} />}
          onPress={() => router.push('/pin')}
        />
        {defaultPin ? <Muted>{t('pinDefaultWarn')}</Muted> : null}
      </Card>

      <SectionTitle title={t('language')} />
      <Card>
        <Chips options={LANGUAGES} value={state.language} onChange={state.setLanguage} />
      </Card>

      <SectionTitle title={t('direction')} />
      <Card>
        <Chips<Direction>
          options={[
            { value: 'toUZ', label: t('toUZ') },
            { value: 'fromUZ', label: t('fromUZ') },
          ]}
          value={state.direction}
          onChange={(direction) => state.setRoute(direction, state.foreign)}
        />
        <Muted>{t('foreign')}</Muted>
        <Chips<ForeignCurrency>
          options={FOREIGN.map((c) => ({ value: c, label: c }))}
          value={state.foreign}
          onChange={(foreign) => state.setRoute(state.direction, foreign)}
        />
      </Card>

      <SectionTitle title={t('salaryLabel')} />
      <Card>
        <Field
          label={`${t('salaryLabel')} (${sendCurrency(state)})`}
          value={salary ?? (state.salary ? formatNumber(state.salary) : '')}
          keyboardType="decimal-pad"
          onChangeText={(text) => {
            setSalary(text);
            const value = text.trim() === '' ? 0 : parseAmount(text);
            if (value !== null) state.setSalary(value);
          }}
          onBlur={() => setSalary(null)}
        />
        <Muted>{t('salaryHint')}</Muted>
      </Card>

      <SectionTitle title={t('payday')} />
      <Card>
        <ListItem
          title={t('paydayValue', { day: state.payday })}
          left={
            <IconButton
              name="remove"
              label="-1"
              disabled={state.payday <= 1}
              onPress={() => state.setPayday(state.payday - 1)}
            />
          }
          right={
            <IconButton
              name="add"
              label="+1"
              disabled={state.payday >= 31}
              onPress={() => state.setPayday(state.payday + 1)}
            />
          }
        />
      </Card>

      <Button
        icon="sparkles"
        title={armedDemo ? t('demoConfirm') : t('loadDemo')}
        kind="secondary"
        onPress={() => {
          if (!armedDemo) return setArmedDemo(true);
          state.loadDemo(demoData(new Date(), t));
          setSalary(null);
          setArmedDemo(false);
        }}
      />
      <Button
        icon="trash-outline"
        title={armed ? t('resetConfirm') : t('reset')}
        kind="danger"
        onPress={() => {
          if (!armed) return setArmed(true);
          state.reset();
          setSalary(null);
          setArmed(false);
        }}
      />
      <Muted center>{t('demo')}</Muted>
    </Screen>
  );
}
