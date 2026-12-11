import { useEffect, useRef, type ReactNode } from 'react';
import type { Project } from '../data/projects';
import { projectArt } from '../data/project-art';
import { createArtTimeline } from '../lib/project-art-motion';

export default function ProjectArt({ project, fallback }: { project: Project; fallback: ReactNode }) {
  const artRef = useRef<HTMLDivElement>(null);
  const art = projectArt[project.slug];

  useEffect(() => {
    const node = artRef.current;
    if (!node || !art) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let played = false;
    let timeline: ReturnType<typeof createArtTimeline> | undefined;
    const observer = new IntersectionObserver(entries => {
      if (played || !entries.some(entry => entry.isIntersecting)) return;
      played = true;
      timeline = createArtTimeline(node).play();
      observer.disconnect();
    }, { threshold: 0.2 });
    observer.observe(node);
    return () => {
      observer.disconnect();
      timeline?.kill();
    };
  }, [art]);

  if (!art) return fallback;
  return <div ref={artRef} className="project-thumb-art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: art }} />;
}
