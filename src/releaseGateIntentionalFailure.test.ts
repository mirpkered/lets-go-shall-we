import { describe, expect, it } from 'vitest';

describe('required-check failure-gate proof', () => {
  it('deliberately fails validation and must block main merge', () => {
    expect(true).toBe(false);
  });
});
