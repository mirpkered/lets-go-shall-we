import { describe, expect, it } from 'vitest';
import { NORMAL_SPLASH_TIMING, REDUCED_MOTION_SPLASH_TIMING } from './launchSplash';

describe('Mirpworks launch splash timing', () => {
  it('preserves the branded transition while exposing play controls promptly', () => {
    expect(Object.values(NORMAL_SPLASH_TIMING)).toEqual([250, 250, 550, 600, 700, 1100, 1500]);
  });

  it('keeps the canonical shortened reduced-motion sequence', () => {
    expect(Object.values(REDUCED_MOTION_SPLASH_TIMING)).toEqual([100, 150, 270, 320, 340, 440, 640]);
  });
});
