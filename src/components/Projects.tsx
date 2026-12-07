import { projects } from '../data/projects';

export default function Projects() {
  return (
    <section id="projects" className="section-pad section-space" aria-labelledby="projects-heading">
      <h2 id="projects-heading" className="label section-label">02 / Projects</h2>
      <div>
        {projects.map((project, index) => (
          <article key={project.id} className="project-row" data-reveal>
            <span className="label project-index">{String(index + 1).padStart(2, '0')}</span>
            <div className="project-content">
              <h3 className="display row-title"><a href={project.repo} target="_blank" rel="noopener noreferrer" aria-label={`${project.name} source on GitHub`}>{project.name}<span className="project-arrow" aria-hidden="true">↗</span></a></h3>
              <div className="project-info">
                <p>{project.description}</p>
                <div className="project-meta">
                  <ul className="label tags" aria-label={`${project.name} technologies`}>{project.tags.map(tag => <li key={tag}>{tag}</li>)}</ul>
                  <div className="project-links label">
                    <a className="text-link" href={project.repo} target="_blank" rel="noopener noreferrer" aria-label={`${project.name} source on GitHub`}>GitHub ↗</a>
                    {project.url && <a className="text-link" href={project.url} target="_blank" rel="noopener noreferrer">{project.name} online ↗</a>}
                  </div>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
