import test from 'node:test';
import assert from 'node:assert/strict';
import { checkpoints } from '../src/data/checkpoints.ts';
import { buildFrames, buildStations, cameraPoseAtProgress, galleryLayout, hasProgressChanged, stationCenter, stationIndexAtProgress } from '../src/lib/gallery-model.ts';

const stations = buildStations(checkpoints);
const frames = buildFrames(stations);

test('each frame id, label, side, camera hold, and ordered DOM station refer to the same checkpoint', () => {
  assert.equal(frames.length, checkpoints.length);

  frames.forEach((frame, index) => {
    assert.equal(frame.id, index);
    assert.equal(frame.station, stations[index]);
    assert.equal(frame.year, stations[index].year);
    assert.equal(frame.number, String(index + 1).padStart(2, '0'));
    assert.equal(frame.side, stations[index].side);
    assert.equal(stationIndexAtProgress(index + 0.575, stations.length), index);
  });
});

test('station sorting is chronological and stable for matching start dates', () => {
  const tied = [
    { id: 1, dateRange: '2022', title: 'First' },
    { id: 2, dateRange: 'Mar 2021', title: 'Earlier' },
    { id: 3, dateRange: '2022', title: 'Second' },
  ];
  assert.deepEqual(buildStations(tied).map(station => station.id), [2, 1, 3]);
});

test('scroll progress requests the initial pose and each meaningful change', () => {
  assert.equal(hasProgressChanged(0, Number.NaN), true);
  assert.equal(hasProgressChanged(0, 0), false);
  assert.equal(hasProgressChanged(0.01, 0), true);
  assert.equal(hasProgressChanged(0.00005, 0), false);
  assert.equal(hasProgressChanged(Number.NaN, 0), false);
});

test('left and right station holds turn 90 degrees toward the matching frame', () => {
  const left = cameraPoseAtProgress(0.575, frames);
  const right = cameraPoseAtProgress(1.575, frames);

  assert.equal(left.stationIndex, 0);
  assert.equal(left.x, 2.25);
  assert.equal(left.z, stationCenter(0));
  assert.equal(left.yaw, -Math.PI / 2);
  assert.equal(right.stationIndex, 1);
  assert.equal(right.x, 1.75);
  assert.equal(right.z, stationCenter(1));
  assert.equal(right.yaw, Math.PI / 2);
});

test('camera walks, pushes in, turns back, and arrives before the terminal wall', () => {
  const start = cameraPoseAtProgress(0, frames);
  const walk = cameraPoseAtProgress(0.15, frames);
  const turn = cameraPoseAtProgress(0.375, frames);
  const hold = cameraPoseAtProgress(0.575, frames);
  const turnBack = cameraPoseAtProgress(0.775, frames);
  const walkOut = cameraPoseAtProgress(0.925, frames);
  const endStart = cameraPoseAtProgress(frames.length, frames);
  const endQuarter = cameraPoseAtProgress(frames.length + galleryLayout.endRunUnits * 0.25, frames);
  const endMiddle = cameraPoseAtProgress(frames.length + galleryLayout.endRunUnits / 2, frames);
  const finalPose = cameraPoseAtProgress(frames.length + galleryLayout.endRunUnits, frames);

  assert.deepEqual([start.x, start.z, start.yaw], [2, 1, 0]);
  assert.ok(walk.z > start.z && walk.x > start.x);
  assert.equal(turn.x, galleryLayout.stopDistance);
  assert.equal(turn.z, stationCenter(0));
  assert.ok(turn.yaw < 0 && turn.yaw > -Math.PI / 2);
  assert.ok(hold.x < turn.x && hold.yaw === -Math.PI / 2);
  assert.equal(turnBack.x, 2.1);
  assert.ok(turnBack.yaw > -Math.PI / 2 && turnBack.yaw < 0);
  assert.equal(walkOut.yaw, 0);
  assert.ok(walkOut.z > stationCenter(0));
  assert.equal(endStart.endProgress, 0);
  assert.equal(endStart.z, stationCenter(frames.length - 1) + galleryLayout.walkOutDistance);
  assert.equal(endQuarter.endProgress, 0.25);
  assert.equal(endMiddle.endProgress, 0.5);
  assert.equal(finalPose.inEndRun, true);
  assert.equal(finalPose.endProgress, 1);
  assert.equal(
    finalPose.z,
    stationCenter(frames.length - 1) + galleryLayout.terminalWallDistance - galleryLayout.endWallClearance,
  );
  assert.equal(
    galleryLayout.terminalWallDistance - (finalPose.z - stationCenter(frames.length - 1)),
    galleryLayout.endWallClearance,
  );
});
