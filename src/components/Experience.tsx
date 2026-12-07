import { checkpoints } from '../data/checkpoints';

export default function Experience() {
  return (
    <section className="section-pad section-space" id="checkpoints" aria-labelledby="checkpoints-heading">
      <h2 id="checkpoints-heading" className="label section-label">03 / Checkpoints</h2>
      {checkpoints.map(checkpoint => (
        <article key={checkpoint.id} className="checkpoint-row" data-reveal>
          <div className="label checkpoint-date"><span>{checkpoint.dateRange}</span><span>{checkpoint.type}</span></div>
          <div className="checkpoint-content">
            <h3>{checkpoint.title}</h3>
            <p className="label checkpoint-org">{checkpoint.organization}</p>
            <p>{checkpoint.summary}</p>
            <ul className="checkpoint-details">{checkpoint.details.map(detail => <li key={detail}>{detail}</li>)}</ul>
            {checkpoint.techSkills.length > 0 && <ul className="label tags" aria-label="Skills">{checkpoint.techSkills.map(skill => <li key={skill}>{skill}</li>)}</ul>}
            {checkpoint.link && <a className="text-link checkpoint-link" href={checkpoint.link} target="_blank" rel="noopener noreferrer">{checkpoint.organization} ↗</a>}
          </div>
        </article>
      ))}
    </section>
  );
}
