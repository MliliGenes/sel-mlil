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
    <section className="section-pad section-space about-section" id="about" aria-labelledby="about-heading">
      <h2 id="about-heading" className="label section-label">01 / About</h2>
      <p className="display statement" aria-label={profile.statement} data-side-reveal="none" data-side-scale="0.88" data-side-opacity="1">
        {profile.statement.split(' ').map((word, index) => (
          <span className="word-mask" key={`${word}-${index}`} aria-hidden="true"><span className="statement-word">{word}</span>{' '}</span>
        ))}
      </p>
      <div className="bio-grid">
        {[profile.bio.slice(0, 3), profile.bio.slice(3)].map((column, columnIndex) => (
          <div className="bio-column" key={columnIndex} data-side-reveal={columnIndex === 0 ? 'left' : 'right'} data-side-targets="p" data-side-stagger="0.08" data-side-hide-until-enter>
            {column.map(paragraph => {
              const index = profile.bio.indexOf(paragraph);
              return <p className="bio-copy" key={paragraph}>{withLink(paragraph, bioLinks.get(index))}</p>;
            })}
          </div>
        ))}
      </div>
    </section>
  );
}
