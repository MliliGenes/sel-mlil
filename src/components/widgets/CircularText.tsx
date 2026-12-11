import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { motion, useAnimationFrame, useMotionValue, useReducedMotion } from 'motion/react';

type CircularTextProps = {
  text: string;
  spinDuration?: number;
  onHover?: 'slowDown' | 'speedUp' | 'pause' | 'goBonkers';
  direction?: 'clockwise' | 'counterclockwise';
  size?: number;
  fontSize?: number;
  fontWeight?: number;
  repeat?: number;
  ring?: boolean;
  ringColor?: string;
  draggable?: boolean;
  hoverTilt?: number;
  children?: ReactNode;
};

function RotatingLetters({ letters, spinDuration, direction, speed }: {
  letters: string[];
  spinDuration: number;
  direction: 'clockwise' | 'counterclockwise';
  speed: number;
}) {
  const rotation = useMotionValue(0);
  const speedValue = useMotionValue(speed);
  useEffect(() => { speedValue.set(speed); }, [speed, speedValue]);
  useAnimationFrame((_, delta) => {
    const sign = direction === 'clockwise' ? 1 : -1;
    rotation.set(rotation.get() + sign * (360 / spinDuration) * (Math.min(delta, 100) / 1000) * speedValue.get());
  });

  return <motion.div className="circular-text-letters" style={{ rotate: rotation }} aria-hidden="true">
    {letters.map((letter, index) => <span className="circular-text-position" key={`${index}-${letter}`} style={{ transform: `rotate(${360 * index / letters.length}deg)` }}><span className="circular-text-glyph">{letter}</span></span>)}
  </motion.div>;
}

function StaticLetters({ letters }: { letters: string[] }) {
  return <div className="circular-text-letters" aria-hidden="true">
    {letters.map((letter, index) => <span className="circular-text-position" key={`${index}-${letter}`} style={{ transform: `rotate(${360 * index / letters.length}deg)` }}><span className="circular-text-glyph">{letter}</span></span>)}
  </div>;
}

export default function CircularText({
  text,
  spinDuration = 20,
  onHover = 'speedUp',
  direction = 'clockwise',
  size = 200,
  fontSize = 24,
  fontWeight = 900,
  repeat = 1,
  ring = false,
  ringColor,
  draggable = false,
  hoverTilt = 0,
  children,
}: CircularTextProps) {
  const root = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const [inView, setInView] = useState(false);
  const [hovering, setHovering] = useState(false);
  const glyphs = Array.from(text);
  const copies = Math.max(1, Math.round(repeat));
  const letters = Array.from({ length: copies }, () => glyphs).flat();
  const speed = hovering ? ({ slowDown: 0.5, speedUp: 4, pause: 0, goBonkers: 20 }[onHover ?? 'speedUp']) : 1;
  const style = {
    width: size,
    height: size,
    fontSize,
    fontWeight,
    '--circular-ring-color': ringColor ?? 'currentColor',
    cursor: draggable ? 'grab' : 'pointer',
    ...(hoverTilt ? { '--circular-tilt': `${hoverTilt}deg` } : {}),
  } as CSSProperties;

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: '40px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const onPointerEnter = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') setHovering(true);
  };
  const onPointerLeave = () => setHovering(false);
  const onFocus = () => setHovering(true);
  const onBlur = () => setHovering(false);

  return <div ref={root} className="circular-text" style={style} onPointerEnter={onPointerEnter} onPointerLeave={onPointerLeave} onFocus={onFocus} onBlur={onBlur}>
    {ring && <span className="circular-text-ring" aria-hidden="true" />}
    {inView && !reduceMotion
      ? <RotatingLetters letters={letters} spinDuration={Math.max(spinDuration, 0.1)} direction={direction} speed={speed} />
      : <StaticLetters letters={letters} />}
    {children && <span className="circular-text-child" aria-hidden="true">{children}</span>}
  </div>;
}
