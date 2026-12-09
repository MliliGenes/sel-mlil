import { ScrollTrigger } from './motion';

let refreshFrame = 0;

/** Collapse same-frame layout changes into one ScrollTrigger measurement pass. */
export function scheduleScrollTriggerRefresh() {
  if (refreshFrame) return;
  refreshFrame = window.requestAnimationFrame(() => {
    refreshFrame = 0;
    ScrollTrigger.refresh();
  });
}
