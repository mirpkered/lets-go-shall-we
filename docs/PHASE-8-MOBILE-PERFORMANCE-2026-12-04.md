# Phase 8 — Mobile Performance, Accessibility and Scalability

Date: December 4, 2026

## A. Executive summary

The implementation moves the 907 full Adventure graphs out of the initial JavaScript entry. A generated, exact selector/save-identity index remains eager; one integrity-checked story group loads after selection or for a saved active Adventure. QA-only story enumeration starts only in QA mode, and its picker renders at most 50 rows at a time while keeping all IDs searchable. A one-group in-memory content cache bounds story retention during a long journey.

Five-run isolated Chromium measurements show materially faster title usability, first play and active-run resume across fast, typical-mobile and constrained-mobile emulation. On the final build, initial compressed JavaScript transfer fell from 1,222,102 bytes to 131,823 bytes (89.2%). Same-origin compressed transfer through first play was 399–413 KB. The source library, selector weights and seeded selection results are unchanged.

Other targeted changes shorten the launch overlay, retain visible scene-heading focus after a choice, improve four small-text color pairs, and preserve all emitted lazy assets in release verification. Existing Phase 7 recovery controls and save-write authority were retained. Chromium exercised actual gameplay, recovery and nine layout profiles. The final verified publication is source `645cc428dbb845f3b89cf4f203a2cb4c6c5b1dcf`, with successful exact-main validation, artifact verification, Pages deployment, live rendering and isolated live persistence checks. Safari, physical iPhone, VoiceOver/TalkBack and field metrics remain unverified.

## B. Canonical baseline

- Repository: `mirpkered/lets-go-shall-we`, canonical origin verified.
- Exact-main source used for the baseline build: `c8cdb0f66ba0fb62dbd85b33aed0cb501ae3d30b`.
- Starting production source: `49eda798d00e9ff7ef84812a97ae37300b9e7cf6`; starting `gh-pages`: `08e7d67876c8e48c78494ace22a4e3ebe9be8819`.
- Starting registry: 907 Adventures (832 Adventure, 59 Encounter, 16 Deep Exploration); Gear 74 definitions / 72 carryable; stable Knowledge 33.
- Semantic ledger: 422 findings, 0 open. RC12: 144 assignments, 124 Adventures, 0 open.
- Starting deployed JavaScript/CSS: 4,265,857 / 36,655 bytes. Phase 6 prior artifact was 4,227,132 / 34,264 bytes.
- Final verified production entry/CSS: 643,829 / 36,825 bytes; QA chunk 13,088 bytes and content-quality chunk 5,496 bytes.
- Environment: Windows, Node 24.20.0, npm 11.19.0, Chrome 157.0.8103.79. The exact registry, protected branch and production state were rechecked before implementation. Final dependency audits remained clean (0 known findings in full and production-only audit).
- Existing evidence reused: Phase 7 save measurements and browser harness, Phase 6 supply-chain policy, 2026-12-02 performance and coverage artifacts. No historical library census was repeated.

## C. Application architecture

`index.html` loads the CSS and `src/main.ts` entry. Before this change, that entry eagerly included the full registry. It now includes the generated selector/save identity index, save and gameplay engine, compact item/continuity metadata, and shell UI. The generated index preserves canonical order, IDs, titles, exact ordered scene IDs, nonqualifying scene IDs, season/affinity eligibility, risk, historical classification, requirements, save version and random-selection definitions.

`npm run predev`, `prebuild`, `pretest` and the browser-test pre-script derive `src/generated/scenario-runtime.ts` and 32 content-addressed `public/scenario-data/*.json` groups from the canonical scenario registry. These generated files are ignored and must never be hand-edited. Full story data loads on the selected Adventure or active-run resume. QA loads the complete registry only after QA mode is opened; audit reports load only when requested.

Current generated sizes: selector JSON 415,840 bytes (generated TypeScript module 501,625 bytes); story data 6,247,590 raw bytes / 1,401,198 gzip bytes across 32 groups. The current JS entry is 643,838 bytes raw / 131,520 bytes Vite-reported gzip (131,823 bytes browser transfer). Vite still reports a raw >500 KB main chunk and a static/dynamic import warning for `scenarioDiversity.ts`; the warnings were not suppressed.

## D. Performance methodology

The before/after harness uses the exact-main baseline build and the final 32-group candidate build, a temporary Chromium profile for each cold repetition, a local server that serves gzip, 390×844 emulation, and five runs per profile. Fast uses no CPU/network throttle; typical mobile uses 4× CPU slowdown, 150 ms latency and 200,000 bytes/s download; constrained mobile uses 6× CPU slowdown, 300 ms latency and 62,500 bytes/s download. The warm-title measure is a reload in the same trial profile. QA picker uses three fast-profile runs.

Metrics use the browser performance API and Chromium DevTools. Same-origin transfer totals use compressed `transferSize`; they distinguish game assets from the existing Google Fonts CSS import. Candidate all-network encoded transfer (including external requests and protocol overhead) had medians of 522 KB at the fast title, and 567 KB fast / 581 KB typical / 569 KB constrained through first play. The existing Google Fonts requests contributed about 167 KB by first play in these local samples; CDN encoding/cache varies, and this external font load remains a startup dependency. Baseline network-request detail was captured only for the fast profile, so cross-profile total-network comparisons are not claimed. Timings are p50 and p95 over five runs. These are local lab measurements, not real-user Core Web Vitals or phone benchmarks. The browser was running on a desktop Windows environment; throttling is an emulation. The baseline and candidate JSON samples are in `docs/audits/phase-8-performance-2026-12-04/`.

## E. Baseline and candidate results

| Profile | Metric | Exact-main baseline p50 | Final candidate p50 | Final candidate p95 |
|---|---:|---:|---:|---:|
| Fast | Title controls usable | 4.50 s | 1.432 s | 1.510 s |
| Fast | Warm reload controls usable | 3.84 s | 1.146 s | 1.149 s |
| Fast | First playable Adventure | 5.39 s | 1.543 s | 1.606 s |
| Fast | Selection tap to playable | 0.86 s | 0.081 s | 0.088 s |
| Fast | Active Adventure resume | 3.87 s | 1.168 s | 1.177 s |
| Fast | Choice to rendered result | 11.1 ms | 10.2 ms | 15.3 ms |
| Typical mobile | Title controls usable | 11.68 s | 2.919 s | 2.941 s |
| Typical mobile | Warm reload controls usable | — | 1.393 s | 1.414 s |
| Typical mobile | First playable Adventure | 13.58 s | 3.865 s | 3.915 s |
| Typical mobile | Selection tap to playable | 1.84 s | 0.906 s | 0.988 s |
| Typical mobile | Active Adventure resume | 4.11 s | 1.449 s | 1.512 s |
| Typical mobile | Choice to rendered result | 13 ms | 45.5 ms | 49.8 ms |
| Constrained mobile | Title controls usable | 27.57 s | 6.344 s | 6.355 s |
| Constrained mobile | Warm reload controls usable | — | 1.646 s | 1.660 s |
| Constrained mobile | First playable Adventure | 31.75 s | 10.641 s | 11.388 s |
| Constrained mobile | Selection tap to playable | 4.26 s | 4.269 s | 5.023 s |
| Constrained mobile | Active Adventure resume | 4.33 s | 1.764 s | 1.780 s |
| Constrained mobile | Choice to rendered result | 62 ms | 95.0 ms | 147.3 ms |

Five-run median initial compressed JavaScript fell 89.2% (1,222,102 → 131,823 bytes). Initial same-origin transfer fell 75–82% depending on profile (about 1.44–1.46 MB → 269–354 KB). Transfer through the first playable Adventure fell about 72% (about 1.44–1.46 MB → 399–413 KB). One selected content group contributed a median 40.8–48.1 KB compressed. Title usability improved 68–77%; first playable access improved about 67–71%. In the fast-profile comparison where both network summaries are available, all-network encoded transfer through first play fell from 1.61 MB to 567 KB. Selection tap-to-playable improved substantially in fast and typical profiles, while constrained p50 was essentially unchanged (4.26 → 4.269 s) and p95 was 5.023 s. The final run has broader variability than the earlier candidate sample; the constrained result is not described as an improvement.

Candidate median JS heap at the title was 2.66–2.67 MB versus baseline 11.81–11.93 MB; after the first story loaded it was 3.51–3.76 MB versus 11.81–11.93 MB. This is a Chromium heap sample, not a complete native/process-memory measurement.

QA picker readiness improved from 1.89s to 1.67s p50 (three fast-profile runs). Choice response remained 10.2/45.5/95.0 ms p50 in fast/typical/constrained profiles; constrained p95 was 147.3 ms versus baseline 117.6 ms. This is a small lab-measured slowdown under strongest throttling, not an interaction improvement. It remains below 150 ms in this five-run sample but close enough to warrant mobile playtest attention.

## F. Candidate decisions

- **ACCEPT:** generated selector/save metadata plus bounded 32-way grouped content loading. This provides the measured critical-path reduction without changing content or selector behavior.
- **ACCEPT:** single-group runtime cache and one active scenario object in normal mode. In-flight requests are still shared; successful story groups are not all retained for the lifetime of the tab. Hashed assets may be reused by the browser HTTP cache.
- **ACCEPT:** asynchronous QA-only full-library loading, searchable 50-row pages and deferred content-quality panels. Search retains all 907 IDs.
- **ACCEPT:** reuse one selector diagnostics table in a selector simulation instead of building it twice. Exact source baseline comedy batch test took 59.37s; candidate took 33.77s, both 16/16 passing (43% lower test time in a single-file, uncontended runner comparison). RNG draws and weights are unchanged.
- **ACCEPT:** the existing whole-library Bell graph test used repeated `Array.shift()` on its BFS queue and timed out under this shared runner. Replaced only queue traversal with a FIFO cursor and released processed entries; the test body, exploration order and assertions are unchanged. The isolated test then passed in 18.42s, compared with a 44.79s synchronous run that exceeded its existing 30s test bound.
- **ACCEPT:** launch overlay shortened so controls become usable at 700ms normal / 340ms reduced-motion; four small-text colors raised to the existing muted palette value, with contrast tests.
- **REJECT:** 16 content groups. It reduced full compressed content by about 4.8% versus 32 groups but made the constrained tap-to-playable p50 about 5.13s versus 3.93s. The 32-group candidate retained the faster first selection and smaller selected group.
- **REJECT:** broad manual chunks, full-library idle prefetch, service worker, third-party framework, UI rewrite and unmeasured selector reweighting. They add complexity or bandwidth without a demonstrated need.

## G. Bundle, loading and failure behavior

Generated content is placed in 32 hash groups to avoid one huge startup bundle and avoid hundreds of small requests. Group bytes have a build-generated size and SHA-256; browser loading verifies byte length, SHA-256 when Web Crypto is available, the schema/group identity and exact ordered scenario/scene identity against the generated index. Release validation independently verifies every emitted asset hash and inventory.

New-game selection occurs synchronously from complete metadata, consuming the same random draws in the same order. The chosen story group is fetched before creating the run. For a saved active Adventure, its exact indexed ID and scene are checked before content is loaded; an unloaded valid Adventure is a content-loading state, not a corrupt-save state. HTTP errors, interrupted loads and retry keep the current save and chosen identity unchanged. Chromium injected a 503 and verified safe retry.

The static site has no service worker. Previously bundled stories could remain available after the application was loaded; now an uncached story group needs a network response (a browser HTTP cache hit may satisfy it). An unavailable group shows a retry screen and does not reroll or alter progress. This offline behavior change is a known limitation; full offline browsing was not measured. There is no claim of guaranteed offline operation or continuous internet independence.

## H. Selector and library scalability

The generated index is derived directly from `src/scenarios/index.ts`; no author-maintained duplicate registry exists. A registry test compares every entry’s order, identity, title, scene IDs, season metadata, requirements, risk, history and content round trip against the canonical scenarios. A five-profile selector-equivalence test compares eligible and season-eligible counts, recent relaxation, category weights, tier summaries, each ordered per-story weight and 200 seeded selected IDs.

| Library size | Index JSON | Synthetic content raw / gzip | Selector p50 / p95 (30 samples) |
|---:|---:|---:|---:|
| 907 real | 415,840 B | 6.25 MB / 1.40 MB | 0.64 / 2.70 ms |
| 1,000 synthetic | 477,617 B | 7.63 MB / 1.72 MB | 0.79 / 1.11 ms |
| 1,500 synthetic | 707,751 B | 10.52 MB / 2.40 MB | 1.12 / 2.60 ms |
| 2,000 synthetic | 946,500 B | 14.38 MB / 3.21 MB | 1.63 / 4.72 ms |

The original full-object 907 selector on the same Node runner measured 1.64 / 3.79 ms p50/p95; the indexed selector measured 0.64 / 2.70 ms. These are 30 post-warmup samples on a desktop runner. Synthetic rows repeat existing stories with new IDs/titles, so they model metadata/count and group mechanics but not the size of new unique narrative text. Projection is illustrative, not a future-production guarantee. Content and index generation still scales with the canonical source at build/test time.

## I. Rendering, interaction and memory

The game retains its existing DOM-rendering architecture. The change focuses on eliminating eager narrative evaluation, lazy QA modules, paginated QA DOM creation, bounding loaded-story retention and reusing diagnostics in simulations. Keyboard selection of a choice was verified with Enter; the new scene heading receives focus. Final choice-to-result p50 was 10.2 ms fast, 45.5 ms typical and 95.0 ms constrained; constrained p95 was 147.3 ms. Long-term heap across hundreds of actual human journeys was not measured.

## J. Persistence performance and Phase 7 safety

Browser instrumentation on the short fresh-Traveler path observed sub-millisecond localStorage read/write and serialization medians; this is not a long-lived save benchmark. Browser storage overhead for 200-completion records was not remeasured in this phase. No persistence optimization was made. The complete Phase 7 write checks, two validated checkpoints, raw recovery, import validation, explicit restore/reset, conflict detection and QA namespaces remain in source and passed the isolated browser regression.

## K. Mobile presentation

Actual Chromium layout measurements covered 320×568, 320×720, 375×667, 390×844, 393×852 and 430×932 portrait; 844×390 landscape; 768×1024 tablet; and 1280×800 desktop. The browser test verified no horizontal overflow and at least 44 CSS-pixel height for visible Adventure choices. Recovery layouts were also exercised at 320×720, 375×667, 390×844 and 430×932; controls remained reachable and content could scroll vertically. No physical device was used.

The existing safe-area padding, dynamic viewport fallbacks, 16px form controls and zoom allowance were preserved. No broad redesign was needed. Long form/mobile import is covered in the isolated Chromium recovery test; native iOS Files picker behavior is not verified.

## L. Accessibility

Targeted, verified changes: focus moves to the new scene heading after keyboard choice activation; secondary screen re-render restores focus; four small-text colors (`footer`, `.fine-print`, `.traveler-status small`, `.home-tools small`) are tested at ≥4.5:1 against their coded dark surfaces; gameplay buttons meet the preferred 44px height in the tested viewports; existing reduced-motion timings remain shorter. The presentation retains semantic native buttons and file controls.

Manual keyboard testing verified Enter activates a focused Adventure choice and focus lands on the next scene heading; Escape behavior, broad Tab traversal, screen-reader announcements, zoom/reflow at 200%, all rendered image-overlaid contrast pairs, and full dialog focus behavior were not exhaustively tested. No automated scanner, VoiceOver, TalkBack, physical iPhone/Safari or formal WCAG audit was performed. These findings do not establish WCAG 2.2 AA conformance. WCAG 2.2’s AA contrast/reflow and target-size criteria are described in the [W3C Recommendation](https://www.w3.org/TR/WCAG22/) and [target-size guidance](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum); 44px is a project preference for primary controls, not the universal WCAG 2.2 AA minimum.

## M. Browser compatibility

Chrome 157.0.8103.79 headless used temporary profiles and synthetic state for the isolated recovery/gameplay suite, plus the benchmark harness. Covered fresh creation, selection, reload/resume, an interrupted story request, pending Gear reward, export/import/cancellation, injected quota error, stale tab conflict, malformed raw save, QA start/isolation, keyboard choice, QA search for `the-broken-antler`, and viewports in §K. No personal browser profile or actual player save was opened. WebKit/Safari/iPhone and assistive-technology compatibility remain unmeasured.

## N. Behavioral equivalence

No Adventure definition, source ID, scene ID, narrative, choice, requirement, destination, consequence, risk, season, reward, Gear/Knowledge definition, merchant price, economy, progression, capacity, selector weight or SaveData v1 semantics was changed. Selector equivalence is described in §H. Full scenario JSON is losslessly rehydrated and tested against every source definition. Phase 4’s Bell Before the Flag outcomes and Phase 5 Compass/Pliers, Knowledge, Contact and Favor chains remain unchanged.

## O. Regression safeguards

- Full-index identity, scene ordering, metadata and content round-trip test.
- Seeded exact selector equivalence across five state profiles and 200 seeds.
- Bounded scenario-group cache test; failed group request/retry test.
- Build guard checks 12 generated narrative excerpts are absent from the initial entry.
- Complete release inventory hashes every emitted file, including lazy JS, JSON groups, Worker/imported assets, CSS, HTML and identity; release tests reject missing or altered lazy chunks.
- Publisher keeps the immediately previous scenario content generation so old open tabs have a chance to finish; older generated hashes are pruned on later publications.
- QA picker search/pagination, all nine viewport layouts, preferred choice target size, keyboard scene focus, no horizontal overflow, save recovery and QA isolation are exercised by the existing isolated browser harness.

## P. Validation

- Clean `npm ci`: passed; 45 packages added, 46 audited, 0 vulnerabilities.
- Full and production-only `npm audit`: each reported 0 vulnerabilities.
- `npm run test:release-tools`: 13/13 passed on final main, including lazy-asset live-verifier and dependency-free publisher-smoke regressions.
- `npm run test:weekly-automation`: 9/9 passed.
- `npm run validate:rc12`: 144 assignments, 124 Adventures, 0 open.
- Targeted scenario-runtime and contrast tests: 9/9 passed.
- Comedy batch: baseline 16/16 in 59.37s; optimized candidate 16/16 in 33.77s.
- Isolated Chrome save-recovery/gameplay harness: passed all 11 assertion groups listed in §M.
- Final clean-install `npm test -- --maxWorkers=1`: 144 files / 2,729 tests passed, 0 failed, 0 skipped; elapsed 777.52s on a heavily shared Windows host. A prior repeat hit the existing Bell-graph test's 30s bound; its FIFO traversal was made linear-time without changing order or assertions, then the targeted test and full suite passed.
- Final verified production artifact: 55 assets with source/tree identity, including 3 JavaScript assets (one entry plus two lazy chunks), 32 scenario-data groups, CSS, HTML, identity and static assets. The entry JavaScript is 643,829 bytes raw; CSS 36,825 bytes; QA chunk 13,088 bytes; content-quality chunk 5,496 bytes. The candidate build's Vite log reported approximately 131.52 kB gzip entry and 9.28 kB gzip CSS; the browser measured 131,823 compressed JS transfer bytes. The existing raw chunk-size warning remains visible.
- Final isolated `npm run test:save-recovery:browser -- --chrome <supported Chrome> --dist dist`: passed 11 assertion groups, including synthetic save recovery, QA isolation, interrupted story loading, nine viewport profiles and keyboard focus. The verified publisher also passed its separate live synthetic persistence smoke in Chrome 158, covering interrupted content retry, viewport/keyboard behavior, Traveler save/reload, pending Gear reward reload, export/import/cancel, reward idempotence, QA separation, quota error, stale-tab conflict, malformed-save preservation and no uncaught errors. No real save was used.
- Final `git diff --check`: passed. Full audit and production-only audit each reported 0 known vulnerabilities. No package or lockfile changes were made.
- Exact registry and canonical definition comparisons are covered by the generated-index equivalence tests; RC12 is 144 assignments / 124 Adventures / 0 open. Release-tool and publisher integrity tests passed 13/13; weekly automation safeguards passed 9/9. Final exact-main `LGSW Validation` run `47403374544` passed the full suite, build, manifest, Chromium checks and artifact upload.

## Q. Source control and production

Implementation began in an isolated worktree from exact main `c8cdb0f66ba0fb62dbd85b33aed0cb501ae3d30b`. Phase 8 implementation PR [#31](https://github.com/mirpkered/lets-go-shall-we/pull/31) merged as `2921a4f5b7b0d0d16167306ae80a9848147b8852`; its final PR validation passed in run `47397808971`. That release exposed a live-verifier assumption that every emitted JavaScript chunk must appear in HTML. Release-tool compatibility PR [#32](https://github.com/mirpkered/lets-go-shall-we/pull/32) added exact entry-reference checks while retaining SHA/size checks for every lazy asset; it merged as `0e6e3846fed8e762c7ef3d13ee1ce850f38b0e1c`, validated in run `47400454938`. The next publisher run revealed that the live browser smoke invoked an npm pre-hook that imports Vite in a publisher job without `node_modules`. Workflow correction PR [#33](https://github.com/mirpkered/lets-go-shall-we/pull/33) invokes the same Node-only harness directly; it merged as final deployed source `645cc428dbb845f3b89cf4f203a2cb4c6c5b1dcf`, validated in exact-main push run `47403374544`.

Publisher run `47404129869` completed successfully. Final `gh-pages` is `0095fd4619bafb2fa5b38cebda1bb34d015efad1`, and Pages deployment `47404207452` succeeded. The live manifest reports source `645cc428dbb845f3b89cf4f203a2cb4c6c5b1dcf`, source tree `d3d55b7753cd4954e1e327b498ac5809efdb45ab`, validation run `47403374544`, registry count 907 and 55 verified assets. Production and QA rendered with the exact manifest; the live synthetic persistence smoke passed. All three code PRs retained the genuine required `validate` check; no bypass or force-push was used. This report-only update changes no runtime or build files, so the published artifact remains valid for the game source above.

## R. Human playtest guide

**Normal mobile play:** after the update, use ordinary choices. Observe title-to-controls time, Continue time, choice response, story loading between Adventures, readability, scrolling, touch accuracy and save/reload. If story content fails to load, use Retry; do not reset the Traveler.

**Safe backup check:** in Save & Recovery, use Export Save, retain the downloaded JSON somewhere the player controls, then inspect Import Save’s preview and cancel. Do not replace a valuable Traveler just to test import. Use QA or a separate browser profile for destructive restore tests.

**Targeted QA:** search for `The Bell Before the Flag`, `The Night Mile past the Siding`, `The Broken Antler`, `The Compass among Iron Pegs`, `The Pie with No Recipe`, and `Supper at the Inn`. Verify corresponding race, Compass, Pliers, Knowledge, Contact/Favor routes with ordinary intervening play as supported by Phase 5.

**iPhone/Safari:** verify portrait and landscape return, Safari browser chrome expansion/collapse, text zoom, active-run reload, background/resume, Save & Recovery file export, Files picker import preview and cancellation. These are requested human checks, not completed device verification. Optional accessibility checks: increased text size, reduced-motion, VoiceOver, logical scene reading order and choice labels.

## S. Residual risks

1. Uncached story groups need a successful network request or usable browser cache; there is no service worker or guaranteed offline package. Content failure is recoverable and does not alter/reroll the save.
2. Actual iPhone/Safari, physical mobile CPU/network, VoiceOver/TalkBack and field Core Web Vitals were not measured.
3. Synthetic 1,000–2,000 story tests reuse existing narrative and cannot predict unique future writing size or authoring/build duration.
4. Long-lived multi-hundred-journey heap and large-save browser persistence timing were not measured; Phase 7 protections were intentionally retained without optimization.
5. Under constrained emulation, selector-to-playable p50 was 4.36s versus 4.26s baseline; first-play overall still fell from 31.75s to 10.65s. The static site does not guarantee offline loading of unseen story groups.

## T. Executive scorecard

| Area | Status | Evidence / limitation |
|---|---|---|
| Repository, dependency health, RC12 | GREEN | Clean install, audits zero, protected baseline checks; 144/0 RC12. |
| Production / live publication | GREEN | Exact-main source `645cc428…`, validation `47403374544`, publisher `47404129869`, Pages deployment `47404207452`, live manifest and synthetic persistence smoke passed. |
| Cold/warm startup and first Adventure | GREEN (lab) | Five runs/profile; §E. |
| Initial dependency graph / total first-play transfer | GREEN | 89% less initial JS; 71–82% less critical transfer. |
| Content integrity and failure handling | GREEN | Generated exact index, size/hash checks, retry without save mutation, all-assets release manifest. |
| Selector equivalence | GREEN | 200 exact seeded comparisons across five profiles. |
| 907–2,000 selector scaling | GREEN (synthetic projection) | 0.64ms p50 real, 1.63ms p50 at synthetic 2,000. |
| Story memory retention | GREEN | One content group plus active definition in normal mode. |
| QA picker | GREEN (lab) | 50 rendered rows, searchable all IDs; 1.65s p50. |
| Choice responsiveness | AMBER under constrained emulation | 10–95 ms p50; constrained p95 147.3 ms (baseline 62 ms p50 / 117.6 ms p95); lab variance and throttling warrant human playtest. |
| Save persistence performance | AMBER | Short fresh-save path only; no large-save browser measurement. |
| Phase 7 save protections | GREEN | Isolated recovery suite passed; no persistence optimization. |
| Mobile layout / touch sizing | GREEN (Chromium emulation) | Nine gameplay profiles and four recovery profiles; no horizontal overflow. |
| Text contrast | GREEN for four tested pairs; broader surfaces AMBER | Automated literals only; image-overlaid combinations unmeasured. |
| Keyboard focus | GREEN for tested route | Enter and next-scene heading; broad Tab/dialog traversal not exhaustive. |
| WCAG 2.2 AA, screen reader | AMBER / UNMEASURED | Not a full audit; no actual assistive tech. |
| Safari/WebKit / physical iPhone | UNMEASURED | Not available in this environment. |
| Offline new-story access | AMBER | Uncached dynamic groups require network; retry preserves save. |
| 1,000/1,500/2,000 story-text size | AMBER | Synthetic repeated content; future unique narrative not represented. |
| Release integrity | GREEN | Complete 55-asset manifest, including lazy JS and scenario data, verified live; publisher and Pages deployment succeeded. |

## U. Eight-phase program closeout

| Phase | Implemented / verified | Deployed / status |
|---|---|---|
| 1 — Release protection | Protected validation, exact-main artifact, manifest, verified publisher and Pages checks. | Previously deployed; verify final safeguards remain unchanged. |
| 2 — Weekly automation contract | Repository-side durable records and atomic claims/CI. Scheduler binding remains deferred. | Infrastructure preserved; no scheduler changes. |
| 3 — Economy research | Starting-Traveler research completed; existing economy retained. | Research only plus baseline preservation. |
| 4 — Narrative quality | The Bell Before the Flag race outcomes and authoring review guidance. | Deployed and preserved. |
| 5 — Continuity | Trail Compass and Fencing Pliers applications; existing Knowledge/Contact/Favor chains. | Deployed and preserved. |
| 6 — Dependency health | Vite/Vitest remediation, strict installation policy and clean audits. | Deployed and preserved; current audits 0. |
| 7 — Save recovery | Protected load/write, checkpoints, raw recovery, local export/import and conflict handling. | Deployed and browser-regression checked. |
| 8 — Performance/accessibility | Lazy content groups, compact index, bounded cache, QA pagination, focus/contrast/splash fixes, complete asset inventory and live-verifier compatibility for lazy chunks. | Deployed from exact validated main through protected PRs #31–#33; live synthetic gameplay/persistence checks passed. Safari/device/assistive-tech confirmation remains human work. |

Research, synthetic simulation and Chromium emulation are not substitutes for normal human play, iPhone/Safari or assistive-technology confirmation. The program did not complete Phase 2 unattended scheduling or eliminate all gameplay/economy/narrative questions.

## V. Bounded future maintenance backlog

- **P0:** none identified in the implemented code; publication must not proceed if final required validation or asset integrity fails.
- **P1:** obtain ordinary player feedback; verify physical iPhone Safari file/content behavior; perform VoiceOver scene/recovery testing; decide whether offline unseen-story access is a required product guarantee; monitor content-load failure rate only through privacy-preserving local repros (no tracking added).
- **P2:** measure 200-completion saves on a physical mobile browser; benchmark very long sessions/heap; add real-authoring-derived scaling fixtures as the library grows; continue targeted Gear/Knowledge usefulness and early-Traveler economy review.
- **P3:** optional future prefetch/cache strategy only with data/network preference evidence; continue dependency and narrative-diversity maintenance.
- Phase 2 scheduler environment binding/rehearsal remains explicitly deferred. Do not modify scheduled tasks or start a new phase from this report.

## W. Final maintenance handoff

No new development phase is started. Useful ongoing measurements are first-Adventure p50/p95, constrained post-selection wait, complete generated asset verification, QA searchable-library response, mobile choice layout/contrast and save-resume behavior. Preserve the generator as derived output from the canonical registry and keep future authoring on the established source workflow.
