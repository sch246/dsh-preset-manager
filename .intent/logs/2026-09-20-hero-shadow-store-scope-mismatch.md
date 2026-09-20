# Hero shadow store-scope mismatch

The cold 0.1.6 candidate loaded the preset-manager browser bundle and rendered preset grouping, but the new-session hero still rendered the official selector. Its button title was the official copy and the current menu row did not expose the preset-manager default action.

Harness single-slot election orders registrations by ascending priority, so the preset-manager registration at priority `-1` precedes the official registration at priority `0`. Priority was not the cause. The shadow declared `conversation.hero.agentPreset.manager` as `session-maybe`, then registered that child with the same persistent store handle already mounted by the root-scoped sidebar. Slot registration rejects one shared handle mounted under different scopes. The child registration therefore failed, the enclosing Cordis effect rolled back the preceding shadow registration, and the official entry remained the live winner.

The selector needs both the official hero occurrence's Session identity and the root display store. The repair keeps the manager child root-scoped, passes the occurrence Session identity and main-view eligibility as owner props from the session-maybe `SeatRoot`, and addresses the corresponding controller through an injected keyed source. The shared store is then mounted only under root scope. The priority `-1` shadow wins while installed; disposing it leaves the official priority `0` registration as the next live entry.

No final Host checkout, candidate Home, live profile or service was modified while diagnosing this mismatch.
