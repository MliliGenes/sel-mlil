import { profile } from '../data/profile';

export default function Statement() {
  return (
    <section className="section-pad section-space" id="about" aria-labelledby="about-heading">
      <h2 id="about-heading" className="label section-label">01 / About</h2>
      <p className="display statement" aria-label={profile.statement}>
        {profile.statement.split(' ').map((word, index) => (
          <span className="word-mask" key={`${word}-${index}`} aria-hidden="true"><span className="statement-word">{word}</span>{' '}</span>
        ))}
      </p>
      <div className="bio-grid">
        {profile.bio.map((paragraph, index) => (
          <p key={paragraph} data-reveal>
            {index === 3 ? <>{paragraph.split('Leet Solutions')[0]}<a className="text-link" href="https://www.leetsolutions.ma" target="_blank" rel="noopener noreferrer">Leet Solutions</a>{paragraph.split('Leet Solutions')[1]}</> : paragraph}
          </p>
        ))}
      </div>
    </section>
  );
}
