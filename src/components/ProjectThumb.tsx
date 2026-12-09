import { lazy, Suspense } from 'react';
import type { Project } from '../data/projects';

const ProjectArt = lazy(() => import('./ProjectArt'));

type Props = { project: Project; index: number };

export default function ProjectThumb({ project, index }: Props) {
  const placeholder = (
    <div className="project-thumb-placeholder" aria-hidden="true"><span className="label">THUMBNAIL / {String(index + 1).padStart(2, '0')}</span></div>
  );
  return (
    <figure className="project-thumb" aria-label={`${project.title} thumbnail`}>
      <div className="project-thumb-media">
        {project.thumb ? (
          <img className="project-thumb-image" src={project.thumb} alt={`${project.title} project`} width="1254" height="1254" loading="eager" decoding="async" />
        ) : (
          <Suspense fallback={placeholder}><ProjectArt project={project} fallback={placeholder} /></Suspense>
        )}
      </div>
    </figure>
  );
}
