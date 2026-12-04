import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const stylesheet = readFileSync(new URL('./styles.css', import.meta.url), 'utf8');

function ruleColor(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rule = stylesheet.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`));
  const color = rule?.[1]?.match(/(?:^|;)\s*color:\s*(#[\da-f]{6})/i)?.[1];
  if (!color) throw new Error(`Could not find a literal foreground color for ${selector}.`);
  return color;
}

function luminance(color: string): number {
  const channels = color.slice(1).match(/.{2}/g)!.map((channel) => parseInt(channel, 16) / 255);
  const linear = channels.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}

function contrastRatio(foreground: string, background: string): number {
  const values = [luminance(foreground), luminance(background)].sort((left, right) => right - left);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

describe('contrast for small secondary text on dark surfaces', () => {
  it.each([
    ['footer', '#0b0b0a'],
    ['.fine-print', '#171613'],
    ['.traveler-status small', '#161512'],
    ['.home-tools small', '#11110f'],
  ])('%s maintains at least 4.5:1 contrast', (selector, background) => {
    expect(contrastRatio(ruleColor(selector), background)).toBeGreaterThanOrEqual(4.5);
  });
});
