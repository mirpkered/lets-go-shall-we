export type BuildChannel = 'development' | 'validation' | 'production';

export interface BuildIdentity {
  channel: BuildChannel;
  sourceSha: string | null;
  sourceTree: string | null;
  dirty: boolean;
  registryCount: number | null;
  workflowRunId: string | null;
}

export const DEVELOPMENT_BUILD_IDENTITY: BuildIdentity = {
  channel: 'development', sourceSha: null, sourceTree: null, dirty: false, registryCount: null, workflowRunId: null,
};

declare const __LGSW_BUILD_IDENTITY__: BuildIdentity | undefined;

export function resolveBuildIdentity(value: unknown): BuildIdentity {
  if (!value || typeof value !== 'object') return DEVELOPMENT_BUILD_IDENTITY;
  const candidate = value as Partial<BuildIdentity>;
  const validChannel = candidate.channel === 'development' || candidate.channel === 'validation' || candidate.channel === 'production';
  const validSha = candidate.sourceSha === null || (typeof candidate.sourceSha === 'string' && /^[a-f0-9]{40}$/i.test(candidate.sourceSha));
  const validTree = candidate.sourceTree === null || (typeof candidate.sourceTree === 'string' && /^[a-f0-9]{40}$/i.test(candidate.sourceTree));
  if (!validChannel || !validSha || !validTree || typeof candidate.dirty !== 'boolean'
      || !(candidate.registryCount === null || (typeof candidate.registryCount === 'number' && Number.isSafeInteger(candidate.registryCount) && candidate.registryCount > 0))
      || !(candidate.workflowRunId === null || typeof candidate.workflowRunId === 'string')) return DEVELOPMENT_BUILD_IDENTITY;
  return {
    channel: candidate.channel!, sourceSha: candidate.sourceSha!, sourceTree: candidate.sourceTree!, dirty: candidate.dirty,
    registryCount: candidate.registryCount!, workflowRunId: candidate.workflowRunId!,
  };
}

export const BUILD_IDENTITY: BuildIdentity = resolveBuildIdentity(
  typeof __LGSW_BUILD_IDENTITY__ === 'undefined' ? undefined : __LGSW_BUILD_IDENTITY__,
);

export function publicBuildIdentity(identity: BuildIdentity): BuildIdentity {
  return {
    channel: identity.channel,
    sourceSha: identity.sourceSha,
    sourceTree: identity.sourceTree,
    dirty: identity.dirty,
    registryCount: identity.registryCount,
    workflowRunId: identity.workflowRunId,
  };
}

export function formatBuildIdentity(identity: BuildIdentity, registryCount: number): string {
  const source = identity.sourceSha ? identity.sourceSha.slice(0, 12) : 'source unavailable';
  const working = identity.dirty ? ' · modified source' : '';
  return `${identity.channel} · ${source}${working} · ${registryCount} Adventures`;
}
