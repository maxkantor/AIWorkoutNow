import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getExerciseImages, type ExerciseImage } from '../utils/exerciseImages';
import './ExerciseImageGallery.css';

interface ExerciseImageGalleryProps {
  exerciseName: string;
  equipment?: string;
}

/**
 * One or two verified demonstration photos. Broken images are removed.
 * Nothing is shown when the library has no verified match.
 */
export default function ExerciseImageGallery({ exerciseName, equipment }: ExerciseImageGalleryProps) {
  const { t } = useTranslation();
  const [images, setImages] = useState<ExerciseImage[]>(() => getExerciseImages(exerciseName, equipment));

  if (images.length === 0) return null;

  const handleError = (failedUrl: string) => {
    setImages((prev) => prev.filter((img) => img.url !== failedUrl));
  };

  return (
    <div className="exercise-image-gallery" role="group" aria-label={t('workoutDisplay.galleryAria', { name: exerciseName })}>
      {images.map((img) => {
        const roleLabel = t(
          img.role === 'start'
            ? 'workoutDisplay.imageStart'
            : img.role === 'finish'
              ? 'workoutDisplay.imageFinish'
              : 'workoutDisplay.imageDemo'
        );
        return (
          <figure key={img.url} className="exercise-image-gallery__figure">
            <img
              src={img.url}
              alt={t('workoutDisplay.imageAlt', { name: exerciseName, role: roleLabel })}
              loading="lazy"
              decoding="async"
              className="exercise-image-gallery__img"
              onError={() => handleError(img.url)}
            />
            {images.length === 2 && (
              <figcaption className="exercise-image-gallery__caption">{roleLabel}</figcaption>
            )}
          </figure>
        );
      })}
    </div>
  );
}
