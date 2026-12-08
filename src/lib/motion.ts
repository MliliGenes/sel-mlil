import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

export { gsap, ScrollTrigger, SplitText };
export const motion = {
  heroEase: 'expo.out', revealEase: 'power3.out', revealDuration: 1,
  stagger: 0.08, hoverDuration: 0.35, progressScrub: 0.2, cursorLag: 0.5,
};
