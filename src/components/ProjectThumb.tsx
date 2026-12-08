import type { Project } from '../data/projects';

type Props = { project: Project; index: number };

export default function ProjectThumb({ project, index }: Props) {
  return (
    <figure className="project-thumb" aria-label={`${project.title} thumbnail`}>
      {project.thumb ? (
        <div className="project-thumb-media"><img className="project-thumb-image" src={project.thumb} alt={`${project.title} project`} width="1600" height="1000" loading="lazy" decoding="async" /></div>
      ) : (
        <div className="project-thumb-placeholder" aria-hidden="true"><span className="label">THUMBNAIL / {String(index + 1).padStart(2, '0')}</span></div>
      )}
    </figure>
  );
}
