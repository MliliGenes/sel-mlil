import { profile } from '../data/profile';

type BioLink = (typeof profile.bioLinks)[number];

/** Renders `text`, turning the first occurrence of `link.label` into an anchor. Copy is untouched. */
function withLink(text: string, link?: BioLink) {
  if (!link) return text;
  const at = text.indexOf(link.label);
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <a className="text-link" href={link.url} target="_blank" rel="noopener noreferrer">{link.label}</a>
      {text.slice(at + link.label.length)}
    </>
  );
}

export default function Statement() {
  const bioLinks = new Map(profile.bioLinks.map(link => [link.paragraph, link]));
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
            {withLink(paragraph, bioLinks.get(index))}
          </p>
        ))}
      </div>
    </section>
  );
}
