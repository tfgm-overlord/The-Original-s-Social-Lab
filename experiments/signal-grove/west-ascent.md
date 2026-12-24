# Signal Grove — After Dark | T10 west ascent

**Question** — Can players recognise the path from the meadow, reach a usable village door and find a different route back without a waypoint?

The earlier scene showed village stairs that players could approach but could not climb. The first reward in this proposal is entry to a timber home. The numbers and interior details below are proposals. Coordinates are metres (x,z) from the meadow, +z toward the lake. All spaces below belong to one Observatory map.

| Stop | Position | What the player learns |
|---|---|---|
| Meadow | (0,0) | Amber lanterns and worn violet stone lead past the boat builder. The jetty remains reachable independently. |
| First flight | (-5.65,9.8) to (-5.65,12.2) | Climb north eight 16 cm risers on 30 cm treads. The repair mark on the rail matches the builder's tools. |
| Turn | (-5.65,13.1) | At 1.28 m above the meadow, pause on a 1.8 m square landing. Residents yield here. On the narrow approach, wait at either end when someone is coming through. |
| Second flight | (-6.55,13.1) to (-8.95,13.1) | Turn west. Eight more matching steps reveal the warm doorway. Carry laundry above the walking line, clear of the east view. |
| Door | (-9.85,13.1) at +2.56 m | Open the west-facing approach into a small timber home. Enter and leave freely. Optional clue after the train crosses: a resident sets an extra place for supper. |
| Reverse view | Look east from the threshold toward (0,12) | Recognise the jetty below. Check its true position and the eclipse reflection from this height. Keep the doorway the first reward. |
| Return | Terrace to x=-11.8, then south to z=5 | Descend two flights with a resting place. Turn east past the cafe and rejoin the meadow. Leave room around the bench and the tree. |

## Blockout checks for a future build

Allow 1.4 m clear width on both routes. Check player radius, posts and camera separately. The old cafe blocker spans x=-10.65 to -6.35, z=5.65 to 9.35. Lake starts at x=-4.7 beside the ascent. Check clearance on turns. Keep the return inside x=-13. No new adjacent map is required.

Use one geometry definition for visible steps, collision, AI travel, camera and saves. Allow for all 2.56 m of elevation and test old saves, stair saves, falls and swimming. Inspect the staircase from both sides and turn 360 degrees halfway up. Walk out through the cafe without teleporting. Test with and without a crossing and with a resident on the stairs. Keep the dish, jetty and train aligned while moving.

## Playtest protocol

Start a first-time player in the meadow. Ask them to visit the village and return by a different route. Record the first path chosen, requests for help, blocked movement, doorway use and return route. Ask what they learned on the way without mentioning the repair mark or the supper setting.

An inaccessible door, forced teleport, character overlap, broken save height or missing return path fails the traversal check. Record the player's observations separately from interpretations about visual appeal or clue recognition.

**Status** — Proposed layout. No implementation or playtest results yet.

