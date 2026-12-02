import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { GoalCard } from '../components/GoalCard';
import { Button, Card, Empty, Screen } from '../components/ui';
import { useStore } from '../store/useStore';

export default function Goals() {
  const { t } = useTranslation();
  const goals = useStore((s) => s.goals);

  return (
    <Screen footer={<Button icon="add" title={t('addGoal')} onPress={() => router.push('/add-goal')} />}>
      {goals.length === 0 ? (
        <Card>
          <Empty icon="trending-up" text={t('noGoals')} />
        </Card>
      ) : (
        goals.map((goal) => <GoalCard key={goal.id} goal={goal} />)
      )}
    </Screen>
  );
}
