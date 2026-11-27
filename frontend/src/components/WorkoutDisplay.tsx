import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { saveWorkout, getDeviceId } from '../utils/storage';
import AffiliateRecommendations from './AffiliateRecommendations';
import ExerciseImageGallery from './ExerciseImageGallery';
import { isHoldExercise } from '../utils/exerciseImages';
import type { WorkoutPreferences } from '../services/api';
import './WorkoutDisplay.css';

interface WorkoutDisplayProps {
  workout: any;
  preferences?: WorkoutPreferences;
}

type TipGroup = 'warmup' | 'training' | 'recovery' | 'cooldown';

function classifyTip(tip: string): TipGroup {
  const text = tip.toLowerCase();
  if (/warm[-\s]?up|before you (start|begin)|dynamic prep/.test(text)) return 'warmup';
  if (/cool[-\s]?down|after (the workout|you finish)|stretch (after|at the end)/.test(text)) return 'cooldown';
  if (/recover|rest day|day off|soreness|between workouts/.test(text)) return 'recovery';
  return 'training';
}

function looksLikeTime(value: string): boolean {
  return /sec|min|hold|second|minute|\d\s*s\b/i.test(value);
}

function WorkoutDisplay({ workout, preferences }: WorkoutDisplayProps) {
  const { t, i18n } = useTranslation();
  const rootRef = useRef<HTMLElement>(null);
  const exercises: any[] = Array.isArray(workout?.exercises) ? workout.exercises : [];
  const tips: string[] = Array.isArray(workout?.tips) ? workout.tips.filter((tip: unknown) => typeof tip === 'string' && tip.trim()) : [];

  useEffect(() => {
    const deviceId = getDeviceId();
    saveWorkout(deviceId, workout);
  }, [workout]);

  useEffect(() => {
    rootRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [workout?.workoutId, workout?.title]);

  const optionLabel = (group: 'fitnessLevel' | 'workoutType' | 'equipment', value?: string) => {
    if (!value) return '';
    const key = `generator.options.${group}.${value}`;
    const label = t(key);
    return label === key ? value : label;
  };

  const muscleSource = Array.isArray(workout?.muscleGroups)
    ? workout.muscleGroups
    : Array.isArray(workout?.targetMuscles)
      ? workout.targetMuscles
      : [];
  const muscles = muscleSource.filter((item: unknown) => typeof item === 'string' && item.trim()) as string[];

  const setNumbers = exercises
    .map((exercise) => Number(exercise?.sets))
    .filter((value) => Number.isFinite(value) && value > 0);
  const totalSets = setNumbers.reduce((sum, value) => sum + value, 0);

  const summary: { key: string; label: string; value: string; note?: string }[] = [];
  const fitnessLevel = optionLabel('fitnessLevel', preferences?.fitnessLevel);
  const workoutType = optionLabel('workoutType', preferences?.workoutType || workout?.type);
  const equipment = optionLabel('equipment', preferences?.equipment);
  if (fitnessLevel) summary.push({ key: 'level', label: t('workoutDisplay.fitnessLevel'), value: fitnessLevel });
  if (workoutType) summary.push({ key: 'type', label: t('workoutDisplay.workoutType'), value: workoutType });
  if (muscles.length) summary.push({ key: 'muscles', label: t('workoutDisplay.targetMuscles'), value: muscles.join(', ') });
  if (preferences?.duration) {
    summary.push({
      key: 'duration',
      label: t('workoutDisplay.targetDuration'),
      value: t('workoutDisplay.targetDurationValue', { minutes: preferences.duration }),
      note: t('workoutDisplay.targetDurationNote'),
    });
  }
  if (exercises.length) {
    summary.push({ key: 'count', label: t('workoutDisplay.exerciseCount'), value: String(exercises.length) });
  }
  if (setNumbers.length) {
    summary.push({ key: 'sets', label: t('workoutDisplay.totalSets'), value: String(totalSets) });
  }
  if (equipment) summary.push({ key: 'equipment', label: t('workoutDisplay.equipment'), value: equipment });

  const tipGroups: Record<TipGroup, string[]> = { warmup: [], training: [], recovery: [], cooldown: [] };
  tips.forEach((tip) => tipGroups[classifyTip(tip)].push(tip));
  const tipSections: { id: TipGroup; title: string }[] = [
    { id: 'warmup', title: t('workoutDisplay.tipsWarmup') },
    { id: 'training', title: t('workoutDisplay.tipsTraining') },
    { id: 'recovery', title: t('workoutDisplay.tipsRecovery') },
    { id: 'cooldown', title: t('workoutDisplay.tipsCooldown') },
  ];

  const holdLabel = (exercise: any): string | null => {
    const name = String(exercise?.name || '');
    const duration = typeof exercise?.duration === 'string' ? exercise.duration.trim() : '';
    const repsText = exercise?.reps == null ? '' : String(exercise.reps).trim();
    const equipmentHint = [preferences?.equipment, exercise?.equipment].filter(Boolean).join(' ');
    const timed = isHoldExercise(name, equipmentHint);
    const repsTimed = looksLikeTime(repsText);
    if (duration && (timed || !repsText || repsTimed)) return duration;
    if (repsTimed) return repsText;
    if (timed && /^\d+(\.\d+)?$/.test(repsText)) {
      return t('workoutDisplay.holdSeconds', { count: Number(repsText) });
    }
    return null;
  };

  return (
    <article ref={rootRef} id="generated-workout" className="workout-display" aria-labelledby="workout-title">
      <header className="workout-header">
        <div className="workout-header-top">
          <h2 id="workout-title">{workout.title || t('workoutDisplay.titleFallback')}</h2>
          <button
            type="button"
            className="workout-print-button"
            onClick={() => {
              document.body.classList.add('printing-workout');
              const cleanup = () => {
                document.body.classList.remove('printing-workout');
                window.removeEventListener('afterprint', cleanup);
              };
              window.addEventListener('afterprint', cleanup);
              window.print();
            }}
          >
            {t('workoutDisplay.print')}
          </button>
        </div>
        {summary.length > 0 && (
          <dl className="workout-summary" aria-label={t('workoutDisplay.summaryAria')}>
            {summary.map((item) => (
              <div key={item.key} className="workout-summary-tile">
                <dt>{item.label}</dt>
                <dd>
                  {item.value}
                  {item.note && <span className="workout-summary-note">{item.note}</span>}
                </dd>
              </div>
            ))}
          </dl>
        )}
        {workout.description && <p className="workout-description">{workout.description}</p>}
      </header>

      {exercises.length > 0 && (
        <section className="exercises" aria-labelledby="exercises-heading">
          <h3 id="exercises-heading">{t('workoutDisplay.exercises')}</h3>
          <ol className="exercise-grid">
            {exercises.map((exercise, index) => {
              const name = String(exercise?.name || t('workoutDisplay.exercises'));
              const hold = holdLabel(exercise);
              const reps = exercise?.reps;
              const showReps = !hold && reps != null && String(reps).trim() !== '';
              const exerciseEquipment = typeof exercise?.equipment === 'string' ? exercise.equipment.trim() : '';
              const equipmentHint = [preferences?.equipment, exerciseEquipment].filter(Boolean).join(' ');
              return (
                <li key={`${name}-${index}`} className="exercise-card">
                  <div className="exercise-title-row">
                    <span className="exercise-number" aria-hidden="true">{index + 1}</span>
                    <h4 className="exercise-name">{name}</h4>
                  </div>
                  <p className="visually-hidden">{t('workoutDisplay.exerciseNumber', { number: index + 1 })}</p>
                  <ExerciseImageGallery exerciseName={name} equipment={equipmentHint} />
                  <div className="exercise-metrics">
                    {exercise?.sets != null && String(exercise.sets).trim() !== '' && (
                      <div className="exercise-metric">
                        <span>{t('workoutDisplay.sets')}</span>
                        <strong>{exercise.sets}</strong>
                      </div>
                    )}
                    {hold && (
                      <div className="exercise-metric">
                        <span>{t('workoutDisplay.hold')}</span>
                        <strong>{hold}</strong>
                      </div>
                    )}
                    {showReps && (
                      <div className="exercise-metric">
                        <span>{t('workoutDisplay.reps')}</span>
                        <strong>{reps}</strong>
                      </div>
                    )}
                    {exercise?.rest && (
                      <div className="exercise-metric">
                        <span>{t('workoutDisplay.restLabel')}</span>
                        <strong>{exercise.rest}</strong>
                      </div>
                    )}
                  </div>
                  {exerciseEquipment && (
                    <p className="exercise-equipment">
                      <span>{t('workoutDisplay.equipment')}</span> {exerciseEquipment}
                    </p>
                  )}
                  {exercise?.instructions && (
                    <p className="exercise-instructions">{exercise.instructions}</p>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {tips.length > 0 && (
        <section className="workout-tips" aria-labelledby="tips-heading">
          <h3 id="tips-heading">{t('workoutDisplay.tips')}</h3>
          {tipSections.map((section) =>
            tipGroups[section.id].length > 0 ? (
              <div key={section.id} className="workout-tip-group">
                <h4>{section.title}</h4>
                <ul>
                  {tipGroups[section.id].map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              </div>
            ) : null
          )}
        </section>
      )}

      {preferences && (workout.workoutId || workout.workout_id) && (
        <AffiliateRecommendations
          preferences={preferences}
          exerciseNames={exercises.flatMap((exercise) =>
            [exercise?.name, exercise?.equipment].filter((value) => typeof value === 'string' && value.trim())
          )}
          workoutId={workout.workoutId || workout.workout_id || `workout-${Date.now()}`}
        />
      )}

      <footer className="workout-footer">
        <p className="workout-meta">
          {t('workoutDisplay.generatedOn', {
            date: new Date(workout.createdAt || Date.now()).toLocaleDateString(i18n.resolvedLanguage || i18n.language),
          })}
        </p>
      </footer>
    </article>
  );
}

export default WorkoutDisplay;
