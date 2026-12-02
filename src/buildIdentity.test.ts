import { describe, expect, it } from 'vitest';
import { DEVELOPMENT_BUILD_IDENTITY, formatBuildIdentity, publicBuildIdentity, resolveBuildIdentity } from './buildIdentity';
import { newCharacter } from './engine';
import { renderQaPanel } from './qaPanel';
import { COLD_STORAGE } from './scenarios/coldStorage';

describe('generated release identity', () => {
  it('reports the exact production source and the runtime registry count in QA', () => {
    const identity = { channel: 'production' as const, sourceSha: 'a'.repeat(40), sourceTree: 'b'.repeat(40), dirty: false, registryCount: 123, workflowRunId: '456' };
    const resolved = resolveBuildIdentity(identity);
    expect(formatBuildIdentity(resolved, 123)).toBe(`production · ${'a'.repeat(12)} · 123 Adventures`);
    const state = { version: 1 as const, bank: [], character: newCharacter(), run: null };
    const html = renderQaPanel(true, state, [COLD_STORAGE], {}, null, undefined, resolved);
    expect(html).toContain('Source commit: <code>' + 'a'.repeat(40) + '</code>');
    expect(html).toContain('registered Adventures: 1');
    expect(html).toContain('&quot;sourceTree&quot;: &quot;' + 'b'.repeat(40) + '&quot;');
    expect(html).not.toContain('C:\\Users');
    expect(html).not.toContain('GITHUB_TOKEN');
  });

  it('uses a clearly labeled development fallback when metadata is unavailable or malformed', () => {
    expect(resolveBuildIdentity(undefined)).toEqual(DEVELOPMENT_BUILD_IDENTITY);
    expect(resolveBuildIdentity({ channel: 'production', sourceSha: 'not-a-sha', sourceTree: null, dirty: false, registryCount: 19, workflowRunId: null })).toEqual(DEVELOPMENT_BUILD_IDENTITY);
    expect(formatBuildIdentity(resolveBuildIdentity(undefined), 4)).toBe('development · source unavailable · 4 Adventures');
  });

  it('allowlists only public build identity fields', () => {
    const candidate = { channel: 'validation' as const, sourceSha: 'c'.repeat(40), sourceTree: 'd'.repeat(40), dirty: false, registryCount: 2, workflowRunId: '789', secret: 'should not escape' };
    expect(publicBuildIdentity(candidate)).toEqual({ channel: candidate.channel, sourceSha: candidate.sourceSha, sourceTree: candidate.sourceTree, dirty: false, registryCount: 2, workflowRunId: '789' });
    expect(JSON.stringify(publicBuildIdentity(candidate))).not.toContain('should not escape');
  });
});
