import { useEffect, useState } from 'react';
import { profile } from '../data/profile';
import { projects } from '../data/projects';
import { useLenis } from '../lib/lenis-context';

const thumbnailCount = projects.filter(project => project.thumb).length;

function waitForImage(image: HTMLImageElement) {
  return new Promise<void>(resolve => {
    const finish = async (decode: boolean) => {
      image.removeEventListener('load', onLoad);
      image.removeEventListener('error', onError);
      if (decode && image.naturalWidth > 0) {
        try {
          await image.decode();
        } catch {
          // A failed decode should not keep the portfolio behind the loader.
        }
      }
      resolve();
    };
    const onLoad = () => { void finish(true); };
    const onError = () => { void finish(false); };
    image.addEventListener('load', onLoad, { once: true });
    image.addEventListener('error', onError, { once: true });
    if (image.complete) void finish(image.naturalWidth > 0);
  });
}

export default function PortfolioLoader({ onAssetsReady, onComplete }: { onAssetsReady: () => void; onComplete: () => void }) {
  const lenis = useLenis();
  const [firstName, ...familyName] = profile.name.split(' ');
  const [loadedImages, setLoadedImages] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let fadeTimer = 0;
    let firstFrame = 0;
    let secondFrame = 0;

    const thumbnailImages = Array.from(document.querySelectorAll<HTMLImageElement>('.project-thumb-image'));
    const fontsReady = Promise.allSettled([
      document.fonts.ready,
      document.fonts.load('800 10rem "Archivo"'),
      document.fonts.load('300 1rem "Inter"'),
      document.fonts.load('400 1rem "JetBrains Mono"'),
    ]);
    const imagesReady = Promise.all(thumbnailImages.map(async image => {
      await waitForImage(image);
      if (!cancelled) setLoadedImages(count => count + 1);
    }));

    void Promise.all([fontsReady, imagesReady]).then(() => {
      if (cancelled) return;
      onAssetsReady();
      firstFrame = window.requestAnimationFrame(() => {
        secondFrame = window.requestAnimationFrame(() => {
          if (cancelled) return;
          if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            onComplete();
            return;
          }
          setLeaving(true);
          fadeTimer = window.setTimeout(onComplete, 350);
        });
      });
    });

    return () => {
      cancelled = true;
      window.clearTimeout(fadeTimer);
      window.cancelAnimationFrame(firstFrame);
      window.cancelAnimationFrame(secondFrame);
    };
  }, [onAssetsReady, onComplete]);

  useEffect(() => {
    const previousOverflow = document.documentElement.style.overflow;
    if (lenis) lenis.stop();
    else document.documentElement.style.overflow = 'hidden';
    return () => {
      if (lenis) lenis.start();
      document.documentElement.style.overflow = previousOverflow;
    };
  }, [lenis]);

  return (
    <div className={`site-loader${leaving ? ' is-leaving' : ''}`} aria-busy="true">
      <div className="site-loader-header label">
        <span>{profile.roles.join(' / ')}</span>
        <span>PORTFOLIO</span>
      </div>
      <div className="site-loader-heading">
        <h1 className="display hero-title site-loader-title" aria-label={profile.name}>
          <span className="word-mask" aria-hidden="true"><span className="hero-line"><span>{firstName}</span></span></span>
          <span className="word-mask" aria-hidden="true"><span className="hero-line"><span>{familyName.join(' ')}</span></span></span>
        </h1>
      </div>
      <div className="site-loader-footer">
        <p className="hero-intro site-loader-intro">{profile.statement}</p>
        <p className="site-loader-status label" role="status" aria-live="polite">
          LOADING ASSETS / {String(loadedImages).padStart(2, '0')} — {String(thumbnailCount).padStart(2, '0')}
        </p>
      </div>
    </div>
  );
}
