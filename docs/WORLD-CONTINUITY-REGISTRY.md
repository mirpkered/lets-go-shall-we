# World Continuity Registry

A concise authoring reference for high-value established connections. This is not an exhaustive NPC database or an alternate canon source: verify details in the linked scenario and item definitions before reusing them. Identical names are not proof that two characters are the same person. Update this page only when an element is likely to support a meaningful future callback.

## Places

| Established place | Current source | Continuity notes |
| --- | --- | --- |
| Miller’s Crossing | `src/scenarios/lastLightAtMillersCrossing.ts` | A crossroads where the traveler may investigate an overturned wagon and search for Mara. No wider regional map is established here. |
| The Lantern House | `src/scenarios/noVacancy.ts`; `src/scenarios/theLastRoom.ts` | The same named inn appears in both adventures. No Vacancy names Ada as innkeeper; The Last Room leaves its innkeeper unnamed, so do not assume identity without an authored link. |
| Alderbrook | `src/scenarios/theEmptyCradle.ts` | A small settlement where Nessa went missing. It can recognize a current character with `found_missing_child`; fresh travelers receive the ordinary account. |

## People and name cautions

- **Lotte (baker)** recurs from The Pie with No Recipe in Notes After the Ribbon only when the Traveler awarded Hester’s pie and received Lotte as a Contact. The follow-up is about recording competing memories, not claiming the contest established recipe ownership.
- **Mara Bell** and **Ansel Reed (printer)** recur from The Last Verse Contest in A Line for the Broadside only after the Traveler accepted Mara’s family verse or favored the printed version. Contest choices establish what the Traveler did, not which account is historically true.
- **Nessa (inn cook)** offers one simple meal in The Last Clean Apron only after the Traveler makes a temporary cloth from the clean sack. The Last Clean Apron grants Nessa’s Contact and the single `nessa-simple-meal` Favor together; Supper at the Inn recognizes the Contact, but the meal option also requires the available Favor. Choosing it consumes that one-use offer. Other choices leave it available, and Nessa asks no work or debt in return.
- **Iven (cooperative foreman)** is introduced in Cold Storage. The Contact is granted after the rescue debrief; the returning-character text is scoped to the cold-store loading bay and reminds the Traveler to judge the present conditions. The current source does not establish a separate later Iven callback.
- **Ansel Reed’s Contact** is acquired in A Line for the Broadside when the Traveler participates in the layout decision. No later Contact-gated application is currently established. The separate courier named Ansel is not identified as Ansel Reed; do not merge the identities by name alone.
- Notes After the Ribbon records Hester and Lotte’s separately attributed memories of Mrs. Orrow’s pie method or a present-day composite clearly labeled as such. Vale’s pear-filling idea is her own, not part of their recipe disagreement. Neither preserved account verifies an original recipe.
- A Line for the Broadside may preserve Mara’s family-transmitted verse as an attributed oral variant, alone or beside the printed text. Its age and origin remain unverified; the prior contest outcome is not historical proof.
- Other cross-adventure NPC identities are not designated here as canonical recurring people. Scenario files contain both fixed names and run-randomized name pools; inspect them before assigning a name.
- Ada is the named Lantern House innkeeper in No Vacancy. The Bridge Out randomized `travelerOne` pool also contains Ada; treat that as a different person unless a future edit explicitly establishes otherwise. Avoid extending this collision to new NPCs.
- Within an adventure, do not infer a recurring identity from repeated names unless the narrative makes the connection clear.

## Character-history hooks

Use only if the active character still has the flag, and keep the response specific to the recorded action.

| History flag | Source / meaning | Good callback scope |
| --- | --- | --- |
| `found_missing_child` | The Empty Cradle; found Nessa | A family may remember a prior missing-child search. |
| `organized_emergency_shelter` | No Vacancy; helped organize shelter | Inn staff may remember practical help during a shelter crisis. |
| `gave_up_shelter_for_other` | No Vacancy; yielded a safe place to another traveler | A directly relevant host may remember that choice. |
| `rescued_person_from_fire` | Burning Loft; helped someone escape a fire | A nearby worker may have heard of that specific rescue if word could plausibly travel. |
| `rescued_trapped_traveler` | The Road Below; freed a person trapped in a collapse | A work crew may recognize the specific rescue, not a general reputation. |
| `stabilized_road_collapse` | The Road Below; helped brace a road collapse | A later road crew may know the road was stabilized. |
| `finder_took_watch_from_{{owner}}` | Finders Keepers; kept a named owner’s silver pocket watch | A matching owner/claimant can recognize that exact watch and its provenance. |
| `saved_wagon_cargo_after_breakdown` | Broken Wheel; protected cargo after a wagon breakdown | A relevant carrier may recall this work if they plausibly heard of it. |
| `sat_with_a_fevered_boarder` | The Long Night; sat with an ill boarder while help was arranged | A later caregiver may recognize the practical act, not infer medical skill. |
| `helped_deliver_a_private_telegram` | The Telegram; carried a private message discreetly | A callback may note the delivery without revealing its private contents. |
| `escorted_a_disputed_debt_claim` | To the Magistrate; accompanied a willing clerk to have both accounts heard | This records a peaceful escort, not a legal judgment or enforcement role. |
| `shared_a_memory_at_a_wake` | The Wake; offered a modest memory during a neighbor’s wake | A callback belongs in a related remembrance, not as a reputation. |
| `contributed_to_a_community_supper` | The Church Supper; contributed one coin to the shared meal | A local organizer may recall the contribution without treating it as status. |
| `worked_a_half_day_at_the_forge` | At the Forge; helped with safe shop tasks | A smith may remember useful labor, not treat the traveler as a trained smith. |
| `shared_new_year_supper_on_the_road` | New Year’s Eve; shared a road story at an inn supper | A later guest may recall the shared evening only with plausible contact. |
| `returned_a_found_locket_to_its_owner` | The Locket; returned a modest found keepsake | If the owner is specifically established later, acknowledge this exact return. |
| `kept_an_unidentified_found_locket` | The Locket; kept an unclaimed locket without learning its owner | Do not invent the owner or imply the traveler knows who lost it. |
| `shared_supper_with_a_homesick_traveler` | Supper for Two; shared a meal and listened to an immigrant traveler | A callback may recall the meal, not claim a lasting bond absent further play. |
| `awarded_hesters_pie_the_ribbon_at_fair` | The Pie with No Recipe; awarded Hester’s plum-and-pepper pie the ribbon | Unlocks Notes After the Ribbon only alongside the Lotte Contact; records a contest result, not recipe authorship. |
| `accepted_family_transmitted_verse_at_last_verse_contest` | The Last Verse Contest; chose Mara’s family-transmitted version for the prize | A Line for the Broadside may acknowledge this exact contest decision without asserting the verse’s age or truth. |
| `favored_printed_version_at_last_verse_contest` | The Last Verse Contest; chose the printed version for the prize | A Line for the Broadside may acknowledge this exact contest decision; it does not mean the Traveler disproved Mara’s account. |

Character-history flags are behavior records, not scores. The lists in source are broader than this short index; search the scenario definitions before adding or using a flag. History is character-specific and does not transfer after death, abandonment, or retirement.

## Distinctive item provenance and unusual continuity

| Item | Established origin / identity | Current continuity boundary |
| --- | --- | --- |
| Silver Pocket Watch (`foundPocketWatch`) | Finders Keepers; engraved with a run-randomized former owner’s name | Exact owner history is recorded; A Borrowed Coat can respond to a matching claim. Do not identify a different owner or assume theft. |
| Grave Coin (`graveCoin`) | For Whom the Bell Tolls; silver funeral token found with the handbell | A keepsake with a narrow response in The Grave Bell; it is not a general supernatural detector. |
| Yew Charm (`yewCharm`) | For Whom the Bell Tolls; ward tied with the priest’s red thread | A quiet, narrow response in The Grave Bell; preserve the red-thread description. |
| Bronze Mask Fragment (`bronzeMaskFragment`) | For Whom the Bell Tolls; fragment from the old burial’s masked keeper | Its purpose remains unknown; Strange Roads does not use it as a universal solution. |
| Crimson Signal Lens (`signalLens`) | All Aboard!; thick red glass from an old railway signal | The Lantern in the Marsh offers one restrained, uncertain response. |
| Brass Room Key (`brassRoomKey`) | The Last Room on the Left; old inn key with its number worn smooth | A modest memento; the key is not interchangeable with location-specific keys. |

## Practical Gear applications

These applications use existing carried Gear and keep the underlying Adventure routes available to Travelers without the item. They are optional opportunities, not promised encounters.

| Gear | Acquisition route | Later application | Actual difference and limits |
| --- | --- | --- | --- |
| Trail Compass (`trailCompass`) | The Long Way Home; after escorting Rowan to care, the Traveler may accept the doctor’s returned-property compass instead of the cloak or no gift. | The Night Mile past the Siding (`the-night-mile-past-the-siding`), `siding.useTravelerCompass` | A carried, usable compass lets the Traveler move clear of the iron rails and compare a second bearing before choosing the signed lane, uncertain ridge cut, or waiting. A bearing gives direction, not safe footing or a guaranteed arrival. The existing iron-compass Knowledge choice remains distinct. |
| Fencing Pliers (`fencingPliers`) | The Last Post at Miller Fence; after the owners confirm the old line and the post repair is completed, the Traveler may accept the released pair instead of two coins. | The Broken Antler (`the-broken-antler`), `elkWire.cutWireWithPliers` | From behind the fence, the Traveler can cut the loose wire loop without approaching the elk’s broken antler or damaging a small knife. Opening the hillside gate and waiting for a handler remain available; pliers do not restrain or treat the animal. |

The rules in this registry are specific to the described acquisition and present use. Do not infer that every Trail Compass or pair of Fencing Pliers comes from these sources, that these Adventures will follow one another, or that an item guarantees the resulting outcome.

## World events and current callback cautions

- Last Light at Miller’s Crossing records `searched_for_missing_traveler`. Its history-conditioned opening is a first-person memory of the Traveler’s own earlier search, not public reputation or proof of success. Keep that callback personal and specific if the scene is revised.
- The scenarios include recurring motifs and narrowly supernatural item reactions, but no mandatory chronology or global event plot. Keep each adventure understandable if it is the player’s first.
- No other public event is promoted here to region-wide news without checking how many people witnessed it and how word could travel.

## Source of truth

Scenario titles, names, randomized pools, locations, exact history flags, item definitions, acquisition choices, and provenance live in `src/scenarios/` and `src/items.ts`. This registry is an index and warning list, not permission to change established facts.
