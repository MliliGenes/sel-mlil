import { profile } from '../data/profile';
import CircularBadge from './widgets/CircularBadge';

export default function Footer() {
  return (
    <footer id="closing" className="closing section-pad" aria-labelledby="closing-heading">
      <p className="label">{profile.name} / {profile.roles[0]}</p>
      <h2 id="closing-heading" className="display closing-title" aria-label="Let's build something.">
        <span className="closing-title-line" data-side-reveal="left" data-side-opacity="0" data-side-hide-until-enter>Let&apos;s build</span>
        <span className="closing-title-line" data-side-reveal="right" data-side-opacity="0" data-side-hide-until-enter>Something.</span>
      </h2>
      <nav className="closing-links label" aria-label="Social links" data-side-reveal="none" data-side-y="24" data-side-scale="1" data-side-opacity="0" data-side-hide-until-enter data-side-trigger="#closing-heading" data-side-start="top 40%" data-side-end="top 25%">
        {profile.links.map(link => <a className="text-link" href={link.url} key={link.label} target="_blank" rel="noopener noreferrer">{link.label} ↗</a>)}
      </nav>
      <p className="credits">Designed in <a href="https://www.figma.com/">Figma</a>, built in <a href="https://zed.dev/">Zed</a>. Powered by <a href="https://react.dev/">React</a>, <a href="https://vitejs.dev/">Vite</a>, <a href="https://tailwindcss.com/">Tailwind</a> and <a href="https://gsap.com/">GSAP</a>. Shipped on <a href="https://vercel.com/">Vercel</a>. Type set in Archivo, Inter and JetBrains Mono.</p>
      <CircularBadge className="footer-badge" text="BACK TO TOP / " direction="counterclockwise" label="Back to top" target="top" sideReveal={{ trigger: '#closing-heading', start: 'bottom 45%', end: 'bottom 35%', scale: '0.6', ease: 'back.out(1.4)', hideUntilEnter: true }}>↑</CircularBadge>
    </footer>
  );
}
