import type { MouseEvent } from 'react';
import { profile } from '../data/profile';
import { useLenis } from '../lib/lenis-context';
import { scrollToLocalAnchor } from '../lib/scroll-links';
import CircularBadge from './widgets/CircularBadge';

export default function Hero() {
  const [firstName, ...familyName] = profile.name.split(' ');
  const lenis = useLenis();
  const scrollAbout = (event: MouseEvent<HTMLAnchorElement>) => { scrollToLocalAnchor(event, lenis, 'about'); };
  return (
    <header className="hero section-pad" id="top">
      <nav className="hero-nav label" aria-label="Main navigation">
        <a href="#about" onClick={scrollAbout} aria-label="About" data-scramble="About"><span aria-hidden="true">About</span></a>
        <a href="#webserv" aria-label="Projects" data-scramble="Projects"><span aria-hidden="true">Projects</span></a>
        <a href="#checkpoints" aria-label="Checkpoints" data-scramble="Checkpoints"><span aria-hidden="true">Checkpoints</span></a>
      </nav>
      <div className="hero-heading">
        <p className="label hero-role">{profile.roles.join(' / ')}</p>
        <h1 className="display hero-title" aria-label={profile.name}>
          <span className="word-mask" aria-hidden="true"><span className="hero-line"><span className="hero-reveal">{firstName}</span></span></span>
          <span className="word-mask" aria-hidden="true"><span className="hero-line"><span className="hero-reveal">{familyName.join(' ')}</span></span></span>
        </h1>
      </div>
      <div className="hero-bottom">
        <p className="hero-intro">{profile.statement}</p>
        <CircularBadge className="scroll-badge" text="SCROLL / ABOUT / " label="Scroll to about" target="about">↓</CircularBadge>
      </div>
    </header>
  );
}
