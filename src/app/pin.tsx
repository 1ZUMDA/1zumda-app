import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text } from 'react-native';

import { PinFrame } from '../components/LockScreen';
import { PinPad } from '../components/PinPad';
import { colors } from '../components/ui';
import { setPin, verifyPin } from '../services/pin';

type Step = 'old' | 'new' | 'confirm';

/** PIN o'zgartirish: eskisi, yangisi, yangisini takrorlash. */
export default function ChangePin() {
  const { t } = useTranslation();
  const [step, setStep] = useState<Step>('old');
  const [fresh, setFresh] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const title = { old: t('pinOld'), new: t('pinNew'), confirm: t('pinConfirm') }[step];

  return (
    <PinFrame
      title={title}
      hint={message ?? t('pinChangeHint')}
      footer={
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={{ color: colors.accent, fontSize: 16, fontWeight: '700' }}>{t('cancel')}</Text>
        </Pressable>
      }
    >
      <PinPad
        key={step}
        onComplete={async (pin) => {
          if (step === 'old') {
            if (!(await verifyPin(pin))) return setMessage(t('pinWrong')), false;
            setMessage(null);
            setStep('new');
            return true;
          }
          if (step === 'new') {
            if (pin === '0000') return setMessage(t('pinNotDefault')), false;
            setFresh(pin);
            setMessage(null);
            setStep('confirm');
            return true;
          }
          if (pin !== fresh) {
            setMessage(t('pinMismatch'));
            setStep('new');
            return false;
          }
          await setPin(pin);
          router.back();
          return true;
        }}
      />
    </PinFrame>
  );
}
