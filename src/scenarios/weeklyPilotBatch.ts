import type { Scenario } from '../types';

export const WEEKLY_PILOT_ADVENTURES: Scenario[] = [
  {
    "id": "the-proof-before-the-rain",
    "title": "The Proof Before the Rain",
    "subtitle": "A printer has one dry sheet left and a public notice with a missing word.",
    "startScene": "press",
    "diversity": {
      "playerRoles": [
        "temporary worker"
      ],
      "activities": [
        "puzzle/problem-solving"
      ],
      "structures": [
        "branching narrative"
      ],
      "tones": [
        "peaceful"
      ],
      "settings": [
        "workshop/mill/quarry/warehouse"
      ],
      "riskTier": "LOW",
      "fantasyDensity": "NONE",
      "supernaturalThreats": [
        "none specified"
      ],
      "combat": "NONE",
      "length": "STANDARD",
      "depthClass": "ENCOUNTER",
      "entryShapes": [
        "hired/posted work"
      ],
      "outcomeShapes": [
        "scenario-defined resolution"
      ],
      "rewardShapes": [
        "money/item/knowledge/history possible"
      ],
      "consequenceShapes": [
        "time/opportunity"
      ],
      "distinctiveHook": "A proof reader weighs a verified correction against using the sole dry sheet on a safer short notice.",
      "availability": {
        "season": "ALL_YEAR",
        "weightBoost": 1
      },
      "historicalPresence": "NONE",
      "historicalReferences": [],
      "historicalPortrayal": "NOT_APPLICABLE"
    },
    "scenes": {
      "press": {
        "id": "press",
        "title": "One Dry Sheet",
        "text": "Doria offers one coin for a readable ferry-closure notice before the rain reaches her open-front print shop. One full-size sheet is dry. The proof says the ferry is closed until six, but the torn copy does not say which day. Her apprentice has a clean half-sheet that could carry a shorter warning.",
        "tone": "safe",
        "choices": [
          {
            "id": "compare",
            "label": "Ask to compare the proof with the ferryman’s signed copy",
            "next": "copy"
          },
          {
            "id": "short",
            "label": "Plan a smaller notice that does not name a reopening date",
            "next": "short"
          }
        ]
      },
      "copy": {
        "id": "copy",
        "title": "The Missing Line",
        "text": "The ferryman’s signed copy says six on Thursday, provided a fresh inspection clears the landing. Doria asks whether to print that qualified time or save the dry sheet and use the half-sheet for a wording that can stay up if the inspection fails.",
        "tone": "safe",
        "choices": [
          {
            "id": "proof",
            "label": "Read back the qualified time and print the full notice",
            "next": "full",
            "effects": {
              "money": 1
            }
          },
          {
            "id": "smaller",
            "label": "Use the half-sheet with no promised reopening",
            "next": "short"
          }
        ]
      },
      "short": {
        "id": "short",
        "title": "Space for One More Line",
        "text": "The half-sheet can say the ferry is closed now and where to ask for news. The shop board is sheltered; the public river board is not. Doria offers the same coin if the short notice gives stranded passengers one dependable place to check.",
        "tone": "safe",
        "choices": [
          {
            "id": "publish",
            "label": "Print the warning and direct travelers to the sheltered shop board",
            "next": "small",
            "effects": {
              "money": 1
            }
          },
          {
            "id": "defer",
            "label": "Return the sheet and let Doria wait for the ferryman",
            "next": "wait"
          }
        ]
      },
      "full": {
        "id": "full",
        "title": "No Promise on Paper",
        "text": "The full notice names Thursday at six as the earliest reopening and makes the inspection condition clear. Doria reads the last line aloud before hanging it and pays you one coin.",
        "tone": "safe",
        "ending": "success",
        "choices": []
      },
      "small": {
        "id": "small",
        "title": "A Place to Ask",
        "text": "The half-sheet says the ferry is closed and directs passengers here for a fresh notice. Doria hangs it under the shop eave and pays you one coin. The larger sheet stays dry for the eventual reopening.",
        "tone": "safe",
        "ending": "success",
        "choices": []
      },
      "wait": {
        "id": "wait",
        "title": "The Press Stays Still",
        "text": "Doria keeps both sheets. She takes the unsigned proof off the pin and decides to speak to the ferryman herself; no notice or payment changes hands.",
        "tone": "safe",
        "ending": "success",
        "choices": []
      }
    }
  },
  {
    "id": "what-the-blue-stain-missed",
    "title": "What the Blue Stain Missed",
    "subtitle": "Blue water is coming out of a garden wall below two different channels.",
    "startScene": "bank",
    "diversity": {
      "playerRoles": [
        "investigator/explorer"
      ],
      "activities": [
        "investigation/mystery"
      ],
      "structures": [
        "branching narrative"
      ],
      "tones": [
        "peaceful"
      ],
      "settings": [
        "farm/homestead"
      ],
      "riskTier": "LOW",
      "fantasyDensity": "NONE",
      "supernaturalThreats": [
        "none specified"
      ],
      "combat": "NONE",
      "length": "STANDARD",
      "depthClass": "ENCOUNTER",
      "entryShapes": [
        "voluntary curiosity"
      ],
      "outcomeShapes": [
        "scenario-defined resolution"
      ],
      "rewardShapes": [
        "money/item/knowledge/history possible"
      ],
      "consequenceShapes": [
        "time/opportunity"
      ],
      "distinctiveHook": "A garden visitor distinguishes a stained emergence point from the source and chooses which separately fed work area can remain open.",
      "availability": {
        "season": "ALL_YEAR",
        "weightBoost": 1
      },
      "historicalPresence": "NONE",
      "historicalReferences": [],
      "historicalPortrayal": "NOT_APPLICABLE"
    },
    "scenes": {
      "bank": {
        "id": "bank",
        "title": "Blue on the Dry Side",
        "text": "A public dye garden’s guide, Osma, has closed two demonstration beds after bluish water appeared at the joint of their dividing wall. The upstream trough and a capped wash channel run separately above it. Osma asks which bed can safely reopen before the afternoon group arrives.",
        "tone": "safe",
        "choices": [
          {
            "id": "walk",
            "label": "Walk the paths and look for damp ground above the wall",
            "next": "walk"
          },
          {
            "id": "trace",
            "label": "Use what you know about tracing where water enters a wall",
            "next": "trace",
            "requirements": {
              "knowledgeKeys": [
                "trace-water-path-before-sealing-wall"
              ]
            }
          }
        ]
      },
      "walk": {
        "id": "walk",
        "title": "Two Dry Crossings",
        "text": "The path below the trough is dry. Above the joint, a bed of sand beside the wash channel is damp, and the trough itself still holds clear water. Osma can stop the wash channel at its own stopcock; shutting everything also means turning the visitors away.",
        "tone": "safe",
        "choices": [
          {
            "id": "test",
            "label": "Ask Osma to close just the wash channel and watch both beds",
            "next": "test"
          },
          {
            "id": "close",
            "label": "Recommend keeping both beds closed until she can inspect them",
            "next": "closed"
          }
        ]
      },
      "trace": {
        "id": "trace",
        "title": "Trace the Entry, Not the Stain",
        "text": "You explain that the stain shows where the water escaped, not where it entered. Osma lets you trace the channels from above. Damp sand reaches from the wash channel to the joint. An empty catch basin stands beneath that channel’s inspection outlet; it can collect the runoff while the independent trough continues to feed the clear bed.",
        "tone": "safe",
        "choices": [
          {
            "id": "divert",
            "label": "Divert the wash runoff into the catch basin and check both paths",
            "next": "basin"
          },
          {
            "id": "close",
            "label": "Keep both beds closed rather than infer safety from the dry path",
            "next": "closed"
          }
        ]
      },
      "basin": {
        "id": "basin",
        "title": "The Catch Basin",
        "text": "Osma diverts the wash runoff into the catch basin. Blue water starts collecting there and the stained wall slows to a drip. Keeping the basin in use requires an attendant; Osma offers to tend it herself while the visitors stick to the clear bed’s separate path.",
        "tone": "safe",
        "choices": [
          {
            "id": "keepSample",
            "label": "Keep the runoff as an inspection sample and open only the clear-bed path",
            "next": "sample"
          },
          {
            "id": "close",
            "label": "Keep both beds closed for inspection",
            "next": "closed"
          }
        ]
      },
      "sample": {
        "id": "sample",
        "title": "A Sample for the Inspector",
        "text": "Osma sets aside a jar from the catch basin and stays by the outlet while the visitors walk the dry path to the clear bed. The inspector will have runoff to examine, not merely a stained wall. The wash bed stays closed.",
        "tone": "safe",
        "ending": "success",
        "choices": []
      },
      "test": {
        "id": "test",
        "title": "What Still Runs",
        "text": "With the wash channel shut, blue water slows to a drip while the clear trough still supplies its own bed. Osma can open the separate path to the clear bed and keep visitors away from the wall, or close both until the channel has been examined. The drip does not prove where the wash channel is damaged.",
        "tone": "safe",
        "choices": [
          {
            "id": "open",
            "label": "Open the clear-bed path only; leave the wash channel isolated",
            "next": "limited"
          },
          {
            "id": "close",
            "label": "Close both beds and leave the leak location unsettled",
            "next": "closed"
          }
        ]
      },
      "limited": {
        "id": "limited",
        "title": "One Path Reopens",
        "text": "Osma ropes off the stained wall and leads visitors along the dry path to the working trough. The wash channel remains shut; the temporary reopening is not recorded as a repair.",
        "tone": "safe",
        "ending": "success",
        "choices": []
      },
      "closed": {
        "id": "closed",
        "title": "Both Paths Rest",
        "text": "Osma keeps both gates shut and moves her talk to the entrance. The beds miss a group, but no one has to treat a stain or a short trial as proof of a repair.",
        "tone": "safe",
        "ending": "success",
        "choices": []
      }
    }
  },
  {
    "id": "the-slat-under-the-landing",
    "title": "The Slat Under the Landing",
    "subtitle": "A parcel cage has a loose wooden slat that catches bundles as they slide underneath.",
    "startScene": "landing",
    "diversity": {
      "playerRoles": [
        "helper/rescuer"
      ],
      "activities": [
        "labor/repair"
      ],
      "structures": [
        "branching narrative"
      ],
      "tones": [
        "peaceful"
      ],
      "settings": [
        "shore/dock"
      ],
      "riskTier": "LOW",
      "fantasyDensity": "NONE",
      "supernaturalThreats": [
        "none specified"
      ],
      "combat": "NONE",
      "length": "STANDARD",
      "depthClass": "ENCOUNTER",
      "entryShapes": [
        "witnesses incident"
      ],
      "outcomeShapes": [
        "scenario-defined resolution"
      ],
      "rewardShapes": [
        "money/item/knowledge/history possible"
      ],
      "consequenceShapes": [
        "time/opportunity"
      ],
      "distinctiveHook": "A dock helper chooses between a stopped parcel lane, an exact long-reach grate tool, and sorting the delayed parcels after safe access returns.",
      "availability": {
        "season": "ALL_YEAR",
        "weightBoost": 1
      },
      "historicalPresence": "NONE",
      "historicalReferences": [],
      "historicalPortrayal": "NOT_APPLICABLE"
    },
    "scenes": {
      "landing": {
        "id": "landing",
        "title": "The Cage Jams",
        "text": "A loose slat has fallen across the runner under a shore parcel cage. Marret, the keeper, stops the hand winch and puts its handle on the bench. A fixed grille separates the runner from the walkway; the slat is light but the cage must not move while anyone reaches under it. A side door will be available at the next unloading break.",
        "tone": "safe",
        "choices": [
          {
            "id": "wait",
            "label": "Keep the winch stopped and wait for the side door",
            "next": "door"
          },
          {
            "id": "hook",
            "label": "Use your Drainage Hook to slide the loose slat back through the grille",
            "next": "hook",
            "requirements": {
              "items": [
                "drainageHook"
              ],
              "usableItems": [
                "drainageHook"
              ]
            }
          },
          {
            "id": "leave",
            "label": "Leave the stopped cage in Marret’s hands",
            "next": "deferred"
          }
        ]
      },
      "door": {
        "id": "door",
        "title": "After the Boat’s Departure",
        "text": "Marret opens the side door at the break, with the handle still removed. From the dry landing she lifts the light slat clear. The transfer boat has already left. A milk parcel and two addressed bundles are behind it. One address label has turned face-down.",
        "tone": "safe",
        "choices": [
          {
            "id": "sort",
            "label": "Read the labels and sort the parcels for the morning",
            "next": "stored"
          },
          {
            "id": "hold",
            "label": "Leave the delayed parcels covered for the keeper to sort",
            "next": "held"
          }
        ]
      },
      "hook": {
        "id": "hook",
        "title": "Clear Runner, Unclear Label",
        "text": "With Marret watching the removed handle, you use the long hook to slide the light slat to the grille edge; Marret lifts it out from her side. The transfer boat is still here. A milk parcel and two addressed bundles are behind it. One address label has turned face-down.",
        "tone": "safe",
        "choices": [
          {
            "id": "sort",
            "label": "Read the bundles’ labels before sending a parcel aboard",
            "next": "sorted"
          },
          {
            "id": "hold",
            "label": "Leave the delayed parcels covered for the keeper to sort",
            "next": "held"
          }
        ]
      },
      "stored": {
        "id": "stored",
        "title": "Three Parcels, No Guessing",
        "text": "You identify which parcel was for the departed boat. Marret takes the milk back to its sender for cold storage rather than letting it spoil on the landing; the two addressed bundles go under cover for the morning.",
        "tone": "safe",
        "ending": "success",
        "choices": []
      },
      "sorted": {
        "id": "sorted",
        "title": "The Right Boat",
        "text": "Only the milk parcel is for this boat. Marret sends it off and puts both other bundles under the ledge for the morning crew. The loose slat is on the bench, and the keeper keeps the cage out of use until its fasteners can be checked.",
        "tone": "safe",
        "ending": "success",
        "choices": []
      },
      "held": {
        "id": "held",
        "title": "A Dry Place to Wait",
        "text": "Marret covers all three parcels rather than dispatching any on a guess. The loose slat is on the bench, but the cage stays out of use until its fasteners can be checked.",
        "tone": "safe",
        "ending": "success",
        "choices": []
      },
      "deferred": {
        "id": "deferred",
        "title": "Handle on the Bench",
        "text": "You leave the lane stopped. Marret waits for the side door and tells the boat crew not to expect these parcels yet. You do not recover the slat or move a parcel.",
        "tone": "safe",
        "ending": "success",
        "choices": [],
        "completionQualification": "nonSubstantive"
      }
    }
  },
  {
    "id": "the-song-after-the-cut",
    "title": "The Song After the Cut",
    "subtitle": "A quarry chorus has one last chance to hear what the cut does to its music.",
    "startScene": "rim",
    "diversity": {
      "playerRoles": [
        "audience participant"
      ],
      "activities": [
        "social interaction"
      ],
      "structures": [
        "branching narrative"
      ],
      "tones": [
        "melancholy/tragic"
      ],
      "settings": [
        "workshop/mill/quarry/warehouse"
      ],
      "riskTier": "LOW",
      "fantasyDensity": "NONE",
      "supernaturalThreats": [
        "none specified"
      ],
      "combat": "NONE",
      "length": "STANDARD",
      "depthClass": "ENCOUNTER",
      "entryShapes": [
        "invited/known contact"
      ],
      "outcomeShapes": [
        "scenario-defined resolution"
      ],
      "rewardShapes": [
        "narrative-only payoff"
      ],
      "consequenceShapes": [
        "time/opportunity"
      ],
      "distinctiveHook": "A listener chooses where to hear a farewell chorus and whether a beautiful echo is worth losing words rather than judging a winner.",
      "availability": {
        "season": "ALL_YEAR",
        "weightBoost": 1
      },
      "historicalPresence": "NONE",
      "historicalReferences": [],
      "historicalPortrayal": "NOT_APPLICABLE"
    },
    "scenes": {
      "rim": {
        "id": "rim",
        "title": "One Song Before Dusk",
        "text": "On the level, fenced rim of a disused quarry, Edrin’s small chorus is rehearsing their farewell verse before the stone yard is reclaimed. From the back fence you can hear the singers and a delayed reflection from the cut. From the close bench you can hear their words clearly but hardly hear the echo. Edrin asks you to tell him what carries.",
        "tone": "safe",
        "choices": [
          {
            "id": "bench",
            "label": "Listen from the close bench",
            "next": "near"
          },
          {
            "id": "fence",
            "label": "Listen near the back fence",
            "next": "far"
          }
        ]
      },
      "near": {
        "id": "near",
        "title": "All the Words",
        "text": "On the close bench you hear every name in the farewell verse. The voices are so near that the reflection is barely distinct. Edrin can invite his relatives forward, or sing the final line and allow a pause for the echo from here.",
        "tone": "safe",
        "choices": [
          {
            "id": "move",
            "label": "Ask him to bring the listeners forward for the verse",
            "next": "words"
          },
          {
            "id": "pause",
            "label": "Suggest leaving silence after the final line",
            "next": "silence"
          }
        ]
      },
      "far": {
        "id": "far",
        "title": "The Fold in the Sound",
        "text": "The first line returns from the cut just as the chorus starts its second. Half the words disappear in their own harmony, but the held note at the end rings clear. Edrin can keep the audience at the fence and deliberately leave an answering silence, or bring them up to hear the verse.",
        "tone": "safe",
        "choices": [
          {
            "id": "pause",
            "label": "Leave silence after the final line so the cut can answer",
            "next": "silence"
          },
          {
            "id": "move",
            "label": "Bring the listeners forward so they can hear each name",
            "next": "words"
          }
        ]
      },
      "words": {
        "id": "words",
        "title": "Names on the Near Bench",
        "text": "Edrin brings the listeners close. One woman joins in when she recognizes her brother’s name. The echo is faint there; what the listeners carry away is the verse itself.",
        "tone": "safe",
        "ending": "success",
        "choices": []
      },
      "silence": {
        "id": "silence",
        "title": "The Quarry Answers Once",
        "text": "The chorus finishes and holds still. The cut returns the note before the yard goes quiet. Not everyone heard every name, but no one mistakes the silence for forgetting the words.",
        "tone": "safe",
        "ending": "success",
        "choices": []
      }
    }
  }
];
