import React from 'react';
import { NEURO_OPTIONS } from 'constants/neuroOptions';
import { useChildProgressStore } from 'features/child/store/childProgressStore';
import { useChildProgressReadAccess } from 'features/child/store/childProgressReadAccess';

interface ProfileActivitySummaryProps {
  neuroTypes: string[];
}

const ProfileActivitySummary: React.FC<ProfileActivitySummaryProps> = ({ neuroTypes }) => {
  const completions = useChildProgressStore((state) => state.completions);
  const { isReady } = useChildProgressReadAccess();
  const profiles = NEURO_OPTIONS.filter(({ id }) => neuroTypes.includes(id));

  if (!isReady || profiles.length === 0) return null;

  const today = new Date().toISOString().slice(0, 10);
  const todaysCompletions = completions.filter((entry) => entry.completedAt.startsWith(today));

  return (
    <section aria-label="Activities completed today" className="rounded-3xl border border-slate-100 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 sm:p-6">
      <h2 className="text-lg font-bold text-adapt-navy dark:text-gray-100">Activities completed today</h2>
      <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {profiles.map(({ id, name, icon: Icon }) => {
          const completed = new Set(todaysCompletions
            .filter((entry) => entry.neuroId === id)
            .map((entry) => entry.activityId)).size;

          return (
            <li key={id} className="flex items-center gap-2 rounded-2xl border border-slate-100 px-3 py-2 dark:border-gray-800">
              {Icon && <Icon className="h-5 w-5 shrink-0 text-adapt-indigo dark:text-adapt-cyan" aria-hidden />}
              <span className="text-sm font-semibold text-adapt-navy dark:text-gray-100">{name}</span>
              <span className="ml-auto text-lg font-bold tabular-nums text-adapt-navy dark:text-gray-100">{completed}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default ProfileActivitySummary;
