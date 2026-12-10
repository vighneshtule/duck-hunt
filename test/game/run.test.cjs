const assert = require('node:assert/strict');
const test = require('node:test');
const ts = require('typescript');

require.extensions['.ts'] = (module, filename) => {
  const source = require('node:fs').readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    fileName: filename,
  }).outputText;
  module._compile(output, filename);
};

const {
  advanceAfterReaction,
  beginIntroduction,
  beginNextRound,
  beginPresentation,
  createRun,
  escapeTarget,
  fireShot,
  finishIntroduction,
  pauseRun,
  resolvePresentation,
  resumeRun,
  updateTargetPositions,
} = require('../../src/game/run.ts');
const {
  advanceEscapeMotion,
  advanceFlight,
  clayCollisionRadiusAtScale,
  clayScaleAtAge,
  duckFallStep,
  flightPattern,
  roundSpeedMultiplier,
} = require('../../src/game/flight.ts');
const { escapeSkyColor } = require('../../src/game/sky.ts');
const { clientToReferencePoint, toReferencePoint } = require('../../src/game/screen.ts');

function liveRun(mode = 'A_ONE_DUCK', list = [target('a')]) {
  return beginPresentation(createRun(mode), list);
}

function target(id, x = 20, y = 20, palette = 'STANDARD', kind = 'DUCK') {
  return { id, kind, x, y, hitRadius: 8, resolved: false, palette };
}

test('a target hit once is immediately resolved and its single-target group closes', () => {
  let run = liveRun();
  run = fireShot(run, 20, 20).run;
  const moved = updateTargetPositions(run, [{ id: 'a', x: 28, y: 20 }]);
  assert.equal(moved.currentGroup.targets[0].resolved, true);
  const second = fireShot(moved, 28, 20);
  assert.equal(second.accepted, false);
  assert.equal(second.hitTargetId, null);
  assert.equal(second.run.score, 500);
  assert.equal(second.run.currentGroup.shotsRemaining, 2);
  assert.equal(second.run.phase, 'RESOLVING');
});

test('hitting separate targets resolves and scores each target once', () => {
  let run = liveRun('B_TWO_DUCKS', [target('a', 20), target('b', 50)]);
  let shot = fireShot(run, 20, 20); run = shot.run;
  assert.equal(shot.hitTargetId, 'a');
  shot = fireShot(run, 50, 20); run = shot.run;
  assert.equal(shot.hitTargetId, 'b');
  assert.equal(run.score, 1_000);
  assert.equal(run.currentGroup.hits, 2);
});

test('shooting outside targets consumes one shot but awards no score', () => {
  const result = fireShot(liveRun(), 200, 200);
  assert.equal(result.accepted, true);
  assert.equal(result.hitTargetId, null);
  assert.equal(result.run.score, 0);
  assert.equal(result.run.currentGroup.shotsRemaining, 2);
});

test('ammunition exhaustion rejects subsequent shots', () => {
  let run = liveRun();
  for (let i = 0; i < 3; i += 1) run = fireShot(run, 200, 200).run;
  const result = fireShot(run, 200, 200);
  assert.equal(result.accepted, false);
  assert.equal(result.reason, 'NOT_PLAYING');
  assert.equal(result.run.currentGroup.shotsRemaining, 0);
});

test('shooting during pause is rejected and resume returns to the live presentation', () => {
  const paused = pauseRun(liveRun());
  assert.equal(paused.phase, 'PAUSED');
  const shot = fireShot(paused, 20, 20);
  assert.equal(shot.accepted, false);
  assert.equal(shot.reason, 'NOT_PLAYING');
  assert.equal(resumeRun(paused).phase, 'PLAYING');
});

test('escaped targets cannot be hit and count as a round miss', () => {
  let run = liveRun('B_TWO_DUCKS', [target('a', 20), target('b', 50)]);
  run = escapeTarget(run, 'a');
  const hit = fireShot(run, 20, 20);
  assert.equal(hit.accepted, true);
  assert.equal(hit.hitTargetId, null);
  assert.equal(hit.run.score, 0);
  const other = fireShot(hit.run, 50, 20);
  run = resolvePresentation(other.run);
  assert.equal(run.missesThisRound, 1);
});

test('timer and final target hit resolving in the same turn only finish one presentation', () => {
  const result = fireShot(liveRun(), 20, 20);
  const targetResolved = resolvePresentation(result.run);
  const timeoutResolved = resolvePresentation(targetResolved);
  assert.equal(timeoutResolved, targetResolved);
  assert.equal(timeoutResolved.presentationsCompleted, 1);
  assert.equal(timeoutResolved.hitsThisRound, 1);
});

test('round progression uses the current pass line and resets per-round state', () => {
  let run = createRun('A_ONE_DUCK');
  for (let i = 0; i < 10; i += 1) {
    run = beginPresentation(run, [target(`r1-${i}`)]);
    run = fireShot(run, 20, 20).run;
    run = resolvePresentation(run);
    if (i < 9) run = advanceAfterReaction(run).run;
  }
  const result = advanceAfterReaction(run);
  assert.equal(result.roundComplete, true);
  assert.equal(result.passed, true);
  assert.equal(result.run.phase, 'ROUND_RESULT');
  const next = beginNextRound(result.run);
  assert.equal(next.round, 2);
  assert.equal(next.presentationsCompleted, 0);
  assert.equal(next.hitsThisRound, 0);
});

test('a clean ten-target round awards the perfect bonus once', () => {
  let run = createRun('A_ONE_DUCK');
  for (let i = 0; i < 10; i += 1) {
    run = beginPresentation(run, [target(`perfect-${i}`)]);
    run = fireShot(run, 20, 20).run;
    run = resolvePresentation(run);
    if (i < 9) run = advanceAfterReaction(run).run;
  }
  const result = advanceAfterReaction(run);
  assert.equal(result.perfect, true);
  assert.equal(result.bonusAwarded, 10_000);
  assert.equal(result.run.score, 15_000);
  assert.equal(result.run.perfectBonus, 10_000);
});

test('a round below its pass line ends the game', () => {
  let run = createRun('A_ONE_DUCK');
  for (let i = 0; i < 10; i += 1) {
    run = beginPresentation(run, [target(`miss-${i}`)]);
    if (i < 5) run = fireShot(run, 20, 20).run;
    else run = fireShot(run, 200, 200).run;
    run = resolvePresentation(run);
    if (i < 9) run = advanceAfterReaction(run).run;
  }
  const result = advanceAfterReaction(run);
  assert.equal(result.passed, false);
  assert.equal(result.run.phase, 'GAME_OVER');
});

test('five two-target presentations make a ten-target Game B round', () => {
  let run = createRun('B_TWO_DUCKS');
  for (let i = 0; i < 5; i += 1) {
    run = beginPresentation(run, [target(`b-${i}-a`), target(`b-${i}-b`, 50)]);
    run = fireShot(run, 20, 20).run;
    run = fireShot(run, 50, 20).run;
    run = resolvePresentation(run);
    if (i < 4) run = advanceAfterReaction(run).run;
  }
  const result = advanceAfterReaction(run);
  assert.equal(result.run.hitsThisRound, 10);
  assert.equal(result.passed, true);
  assert.equal(result.perfect, true);
});

test('introduction transitions through its explicit state before play', () => {
  const run = createRun('A_ONE_DUCK');
  assert.equal(beginIntroduction(run).phase, 'INTRO');
  assert.equal(finishIntroduction(beginIntroduction(run)).phase, 'READY');
});

test('flight stepping is deterministic, bounded, and expires on schedule', () => {
  const live = { ...target('flight-a', 590, 100), vx: 120, vy: -70, ageMs: 500 };
  const bounds = { minX: 40, maxX: 600, minY: 70, maxY: 360 };
  const a = advanceFlight(live, 16, bounds, 1_000);
  const b = advanceFlight(live, 16, bounds, 1_000);
  assert.deepEqual(a, b);
  assert.ok(a.x <= bounds.maxX);
  assert.ok(a.x >= bounds.minX);
  assert.equal(a.escaped, false);
  assert.equal(advanceFlight({ ...live, ageMs: 990 }, 16, bounds, 1_000).escaped, true);
});

test('flight expiry resolves at the deadline without an extra wall bounce', () => {
  const live = { ...target('expiry', 240, 200), vx: 140, vy: -90, ageMs: 4_990 };
  const bounds = { minX: 40, maxX: 600, minY: 70, maxY: 360 };
  const expired = advanceFlight(live, 16, bounds, 5_000);
  assert.equal(expired.escaped, true);
  assert.ok(Math.abs(expired.x - 240) < 10);
  assert.ok(expired.y < 200);
});

test('score bands change by round for ducks and clay independently', () => {
  const duckAtSixRun = { ...liveRun('A_ONE_DUCK', [target('duck-r6')]), round: 6 };
  const blueAtSixRun = { ...liveRun('A_ONE_DUCK', [target('blue-r6', 20, 20, 'BLUE')]), round: 6 };
  const clayAtSixRun = { ...liveRun('C_CLAY', [target('clay-r6', 20, 20, 'STANDARD', 'CLAY'), target('clay-r6-b', 70, 20, 'STANDARD', 'CLAY')]), round: 6 };
  const duck = fireShot(duckAtSixRun, 20, 20);
  const blue = fireShot(blueAtSixRun, 20, 20);
  const clay = fireShot(clayAtSixRun, 20, 20);
  assert.equal(duck.run.score, 800);
  assert.equal(blue.run.score, 1_600);
  assert.equal(clay.run.score, 1_500);
});

test('duck palette speeds order standard, blue, red and rise gradually by round', () => {
  const standard = flightPattern(0, 1, 'STANDARD');
  const blue = flightPattern(0, 1, 'BLUE');
  const red = flightPattern(0, 1, 'RED');
  assert.ok(Math.abs(standard.vx) < Math.abs(blue.vx));
  assert.ok(Math.abs(blue.vx) < Math.abs(red.vx));
  assert.ok(Math.abs(flightPattern(0, 6, 'STANDARD').vx) > Math.abs(standard.vx));
  assert.ok(roundSpeedMultiplier(21) < 1.4);
});

test('escape motion starts continuously and carries targets outside the visible field', () => {
  const bounds = { minX: 40, maxX: 600, minY: 70, maxY: 360 };
  let motion = { x: 320, y: 320, vx: 175, vy: -175, elapsedMs: 0 };
  const first = advanceEscapeMotion(motion, 16, bounds, 1_400);
  assert.ok(Math.abs(first.x - motion.x) < 5);
  assert.ok(Math.abs(first.y - motion.y) < 5);
  for (let i = 0; i < 30 && !motion.complete; i += 1) motion = advanceEscapeMotion(motion, 50, bounds, 1_400);
  assert.equal(motion.complete, true);
  assert.ok(motion.x > bounds.maxX + 24 || motion.x < bounds.minX - 24 || motion.y < bounds.minY - 24);
});

test('Game A alone uses the miss sky; hits and Game B keep the normal sky', () => {
  assert.notEqual(escapeSkyColor('A_ONE_DUCK'), null);
  assert.equal(escapeSkyColor('A_ONE_DUCK', 'hit'), null);
  assert.equal(escapeSkyColor('B_TWO_DUCKS'), null);
  assert.equal(escapeSkyColor('C_CLAY'), null);
  const hit = fireShot(liveRun('A_ONE_DUCK'), 20, 20);
  assert.equal(hit.hitTargetId, 'a');
  assert.equal(escapeSkyColor('A_ONE_DUCK', 'hit'), null);
});

test('a hit duck stays visible through a complete fall sequence', () => {
  const start = 176;
  const initial = duckFallStep(start, 0, 393, 850);
  const middle = duckFallStep(start, 425, 393, 850);
  const end = duckFallStep(start, 850, 393, 850);
  assert.equal(initial.y, start);
  assert.ok(middle.y > start && middle.y < 393);
  assert.equal(end.y, 393);
  assert.equal(end.complete, true);
});

test('clay recedes smoothly and its collision radius shrinks with the sprite', () => {
  const launch = clayScaleAtAge(0, 5_200);
  const near = clayScaleAtAge(1_200, 5_200);
  const far = clayScaleAtAge(4_800, 5_200);
  assert.ok(launch < near && near < 0.84);
  assert.ok(near > far);
  assert.ok(clayCollisionRadiusAtScale(near) > clayCollisionRadiusAtScale(far));
  const hit = fireShot(liveRun('C_CLAY', [target('clay', 20, 20, 'STANDARD', 'CLAY'), target('clay-b', 80, 20, 'STANDARD', 'CLAY')]), 20, 20);
  assert.equal(hit.run.score, 1_000);
  assert.equal(hit.run.currentGroup.targets[0].resolved, true);
  const escapedPair = escapeTarget(hit.run, 'clay-b');
  assert.equal(escapedPair.phase, 'RESOLVING');
  assert.equal(escapedPair.currentGroup.targets.filter((entry) => entry.resolved).length, 2);
  assert.equal(resolvePresentation(escapedPair).missesThisRound, 1);
});

test('pause during an escape restores resolving phase and preserves domain state', () => {
  const escaping = escapeTarget(liveRun(), 'a');
  assert.equal(escaping.phase, 'RESOLVING');
  const paused = pauseRun(escaping);
  assert.equal(paused.phase, 'PAUSED');
  assert.equal(paused.pausedFrom, 'RESOLVING');
  assert.equal(resumeRun(paused).phase, 'RESOLVING');
  assert.equal(resumeRun(paused).currentGroup.targets[0].resolved, true);
});

test('pause during a dog reaction returns to reaction instead of requiring an active group', () => {
  const reaction = resolvePresentation(fireShot(liveRun(), 20, 20).run);
  assert.equal(reaction.phase, 'REACTION');
  const paused = pauseRun(reaction);
  assert.equal(resumeRun(paused).phase, 'REACTION');
  assert.equal(resumeRun(paused).currentGroup, null);
});

test('pointer conversion maps corners, centre, resized viewports and letterboxed canvas bounds', () => {
  assert.deepEqual(toReferencePoint(0, 0), { x: 0, y: 0 });
  assert.deepEqual(toReferencePoint(128, 120), { x: 320, y: 250 });
  assert.deepEqual(toReferencePoint(256, 240), { x: 640, y: 500 });
  const resized = { left: 22, top: 51, width: 320, height: 250 };
  assert.deepEqual(clientToReferencePoint(22, 51, resized), { x: 0, y: 0 });
  assert.deepEqual(clientToReferencePoint(182, 176, resized), { x: 320, y: 250 });
  assert.deepEqual(clientToReferencePoint(342, 301, resized), { x: 640, y: 500 });
  const letterboxed = { left: 90, top: 40, width: 640, height: 500 };
  assert.deepEqual(clientToReferencePoint(250, 165, letterboxed), { x: 160, y: 125 });
  const targetRun = liveRun('A_ONE_DUCK', [target('aimed-duck', 200, 150)]);
  const aim = clientToReferencePoint(122, 126, resized);
  const shot = fireShot(targetRun, aim.x, aim.y);
  assert.equal(shot.hitTargetId, 'aimed-duck');
});

test('round-based pass lines rise at the verified round breakpoints', () => {
  const { passLineForRound } = require('../../src/game/rules.ts');
  assert.equal(passLineForRound('A_ONE_DUCK', 10), 6);
  assert.equal(passLineForRound('A_ONE_DUCK', 11), 7);
  assert.equal(passLineForRound('A_ONE_DUCK', 13), 8);
  assert.equal(passLineForRound('A_ONE_DUCK', 15), 9);
  assert.equal(passLineForRound('A_ONE_DUCK', 20), 10);
});

test('duck palette bonuses and clay scoring use separate mode tables', () => {
  const standard = fireShot(liveRun('A_ONE_DUCK', [target('standard')]), 20, 20).run;
  const blue = fireShot(liveRun('A_ONE_DUCK', [target('blue', 20, 20, 'BLUE')]), 20, 20).run;
  const red = fireShot(liveRun('A_ONE_DUCK', [target('red', 20, 20, 'RED')]), 20, 20).run;
  const clay = fireShot(liveRun('C_CLAY', [target('clay-a', 20, 20, 'STANDARD', 'CLAY'), target('clay-b', 50, 20, 'STANDARD', 'CLAY')]), 20, 20).run;
  assert.equal(standard.score, 500);
  assert.equal(blue.score, 1_000);
  assert.equal(red.score, 1_500);
  assert.equal(clay.score, 1_000);
});
