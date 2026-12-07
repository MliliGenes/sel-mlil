import { profile } from '../data/profile';

export default function Footer() {
  return (
    <footer className="closing section-pad" aria-labelledby="closing-heading">
      <p className="label">{profile.name} / {profile.roles[0]}</p>
      <h2 id="closing-heading" className="display closing-title" data-reveal>Nothing less.<br />Nothing more.</h2>
      <nav className="closing-links label" aria-label="Social links">
        {profile.links.map(link => <a className="text-link" href={link.url} key={link.label} target="_blank" rel="noopener noreferrer">{link.label} ↗</a>)}
        <a className="back-top" href="#top">Back to top ↑</a>
      </nav>
      <p className="credits">Designed in <a href="https://www.figma.com/">Figma</a>, built in <a href="https://zed.dev/">Zed</a>. Powered by <a href="https://react.dev/">React</a>, <a href="https://vitejs.dev/">Vite</a>, <a href="https://tailwindcss.com/">Tailwind</a> and <a href="https://gsap.com/">GSAP</a>. Shipped on <a href="https://vercel.com/">Vercel</a>. Type set in Archivo, Inter and JetBrains Mono.</p>
    </footer>
  );
}
