import { profile } from '../data/profile';
import CircularBadge from './widgets/CircularBadge';

export default function Hero() {
  return (
    <header className="hero section-pad" id="top">
      <nav className="hero-nav label" aria-label="Main navigation">
        <a href="#about">About</a><a href="#webserv">Projects</a><a href="#checkpoints">Checkpoints</a>
      </nav>
      <div className="hero-heading">
        <p className="label hero-role">{profile.roles.join(' / ')}</p>
        <h1 className="display hero-title" aria-label={profile.name}>
          <span className="word-mask" aria-hidden="true"><span className="hero-line"><span className="hero-reveal">Saad</span></span></span>
          <span className="word-mask" aria-hidden="true"><span className="hero-line"><span className="hero-reveal">El Mlili</span></span></span>
        </h1>
      </div>
      <div className="hero-bottom">
        <p className="hero-intro">{profile.statement}</p>
        <CircularBadge className="scroll-badge" text="SCROLL / ABOUT / " label="Scroll to about" target="about">↓</CircularBadge>
      </div>
    </header>
  );
}
