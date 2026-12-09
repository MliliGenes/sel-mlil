export interface StationSource {
  id: number;
  dateRange: string;
  title: string;
}

export type FrameSide = 'left' | 'right';

export type OrderedStation<T extends StationSource> = T & {
  slug: string;
  year: string;
  side: FrameSide;
};

export interface GalleryFrame<T extends StationSource> {
  id: number;
  number: string;
  year: string;
  side: FrameSide;
  station: OrderedStation<T>;
}

export interface CameraPose {
  x: number;
  z: number;
  /** Heading from the hall's +Z direction: negative turns left, positive turns right. */
  yaw: number;
  endProgress: number;
  stationIndex: number;
  inEndRun: boolean;
}

export const galleryLayout = {
  hallWidth: 4,
  stopDistance: 2.4,
  pushInDistance: 0.3,
  stationSpacing: 10,
  firstFrameCenter: 7,
  walkOutDistance: 3,
  endRunUnits: 0.25,
  terminalWallDistance: 6.75,
  endWallClearance: 2,
} as const;

export function stationCenter(index: number) {
  return galleryLayout.firstFrameCenter + index * galleryLayout.stationSpacing;
}

export function stationStartDate(value: string) {
  const match = value.match(/^(?:(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+)?(\d{4})/i);
  if (!match) return Number.MAX_SAFE_INTEGER;
  const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  return Number(match[2]) * 12 + Math.max(0, months.indexOf((match[1] ?? 'Jan').toLowerCase()));
}

function slug(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function buildStations<T extends StationSource>(checkpoints: readonly T[]): OrderedStation<T>[] {
  return checkpoints.map((station, sourceOrder) => ({ station, sourceOrder }))
    .sort((a, b) => stationStartDate(a.station.dateRange) - stationStartDate(b.station.dateRange) || a.sourceOrder - b.sourceOrder)
    .map(({ station }, index) => ({
      ...station,
      slug: `cp-${slug(station.title)}`,
      year: String(Math.floor(stationStartDate(station.dateRange) / 12)),
      side: index % 2 === 0 ? 'left' : 'right',
    }));
}

export function buildFrames<T extends StationSource>(stations: readonly OrderedStation<T>[]): GalleryFrame<T>[] {
  return stations.map((station, index) => ({
    id: index,
    number: String(index + 1).padStart(2, '0'),
    year: station.year,
    side: station.side,
    station,
  }));
}

/** Select the active chronological station from the shared scrubbed progress. */
export function stationIndexAtProgress(progress: number, stationCount: number) {
  if (stationCount <= 1) return 0;
  return Math.max(0, Math.min(stationCount - 1, Math.floor(progress)));
}

/** Treat an uninitialized previous value as a change so the first pose renders. */
export function hasProgressChanged(current: number, previous: number, epsilon = 0.0001) {
  return Number.isFinite(current) && (!Number.isFinite(previous) || Math.abs(current - previous) > epsilon);
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const lerp = (from: number, to: number, progress: number) => from + (to - from) * progress;
const easePower2InOut = (value: number) => value < 0.5 ? 2 * value * value : 1 - Math.pow(-2 * value + 2, 2) / 2;

/** Pure scroll-to-camera mapping, in hall world units (one unit per former grid cell). */
export function cameraPoseAtProgress(progress: number, frames: readonly Pick<GalleryFrame<StationSource>, 'side'>[]): CameraPose {
  const stationCount = frames.length;
  if (stationCount === 0) return { x: galleryLayout.hallWidth / 2, z: 1, yaw: 0, endProgress: 0, stationIndex: 0, inEndRun: false };

  const units = clamp(progress, 0, stationCount + galleryLayout.endRunUnits);
  const stationIndex = stationIndexAtProgress(units, stationCount);
  const local = units - stationIndex;
  const side = frames[stationIndex].side;
  const frameCenter = stationCenter(stationIndex);
  const centerX = galleryLayout.hallWidth / 2;
  const stopX = side === 'left' ? galleryLayout.stopDistance : galleryLayout.hallWidth - galleryLayout.stopDistance;
  const pushedX = stopX + (side === 'left' ? -galleryLayout.pushInDistance : galleryLayout.pushInDistance);
  let x = centerX;
  let z: number;
  let yaw = 0;
  let endProgress = 0;
  const inEndRun = units >= stationCount;

  if (inEndRun) {
    endProgress = clamp((units - stationCount) / galleryLayout.endRunUnits, 0, 1);
    const terminalPoseZ = stationCenter(stationCount - 1) + galleryLayout.terminalWallDistance - galleryLayout.endWallClearance;
    z = lerp(frameCenter + galleryLayout.walkOutDistance, terminalPoseZ, endProgress);
  } else if (local < 0.3) {
    const walkProgress = local / 0.3;
    const startZ = stationIndex === 0 ? 1 : stationCenter(stationIndex - 1) + galleryLayout.walkOutDistance;
    z = lerp(startZ, frameCenter, walkProgress);
    x = lerp(centerX, stopX, walkProgress);
  } else if (local < 0.45) {
    const turnProgress = (local - 0.3) / 0.15;
    z = frameCenter;
    x = stopX;
    yaw = (side === 'left' ? -1 : 1) * (Math.PI / 2) * easePower2InOut(turnProgress);
  } else if (local < 0.7) {
    const pushProgress = (local - 0.45) / 0.25;
    z = frameCenter;
    x = lerp(stopX, pushedX, pushProgress);
    yaw = side === 'left' ? -Math.PI / 2 : Math.PI / 2;
  } else if (local < 0.85) {
    const turnProgress = (local - 0.7) / 0.15;
    z = frameCenter;
    x = pushedX;
    yaw = (side === 'left' ? -1 : 1) * (Math.PI / 2) * (1 - easePower2InOut(turnProgress));
  } else {
    const walkProgress = (local - 0.85) / 0.15;
    z = frameCenter + galleryLayout.walkOutDistance * walkProgress;
    x = lerp(pushedX, centerX, walkProgress);
  }

  return { x, z, yaw, endProgress, stationIndex, inEndRun };
}
