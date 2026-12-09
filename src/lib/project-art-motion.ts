import { gsap } from './motion';

// One-shot entrance for the inline project artwork. Only transform and opacity
// are animated; the artwork's groups opt in with data-anim and data-delay.
export function createArtTimeline(art: HTMLElement) {
  const timeline = gsap.timeline();
  const nodes = art.querySelectorAll<SVGElement>('[data-anim]');
  nodes.forEach((node, index) => {
    const delay = Number(node.dataset.delay ?? index * 0.04);
    const base = { duration: 0.9, delay, ease: 'power3.out' };
    switch (node.dataset.anim) {
      case 'drift-x':
        timeline.fromTo(node, { x: -42, opacity: 0 }, { x: 0, opacity: 1, ...base }, 0);
        break;
      case 'drift-in':
        timeline.fromTo(node, { x: 42, opacity: 0 }, { x: 0, opacity: 1, ...base }, 0);
        break;
      case 'drift-y':
        timeline.fromTo(node, { y: -42, opacity: 0 }, { y: 0, opacity: 1, ...base }, 0);
        break;
      case 'drift-y-back':
        timeline.fromTo(node, { y: 42, opacity: 0 }, { y: 0, opacity: 1, ...base }, 0);
        break;
      case 'rise':
        timeline.fromTo(node, { y: 30, opacity: 0 }, { y: 0, opacity: 1, ...base }, 0);
        break;
      case 'settle':
        timeline.fromTo(node, { scale: 0.92, opacity: 0, transformOrigin: '50% 50%' }, { scale: 1, opacity: 1, transformOrigin: '50% 50%', ...base }, 0);
        break;
      case 'release':
        timeline.fromTo(node, { y: -12, opacity: 1 }, { y: 16, opacity: 0.3, ...base }, 0);
        break;
      default:
        timeline.fromTo(node, { opacity: 0 }, { opacity: 1, ...base }, 0);
        break;
    }
  });
  return timeline;
}
