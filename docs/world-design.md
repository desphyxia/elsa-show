# The show's world

Status: **design v1.1**, from the world questionnaire (2026-11-26); Elsa became a princess living with her parents (2026-11-27); the parents were named (2026-11-27).
The king is **Agnarr** and the queen is **Hiduna**. The names of the kingdom, the capital and the castle are **working names** until the family chooses them (see [Open questions](#11-open-questions)).

The world is designed in full outline now and built place by place, as episodes need it. Every place has a fixed spot on
the map, a fixed look and a fixed set of neighbours. Viewers can then recognise it between episodes and work out where
they are.

| Source of truth | What it holds |
|---|---|
| `design/world/world.json` | every region, place and room: name, position on its map, description, status, background id |
| `tools/world-maps.cjs` | draws the five maps from that file: `node tools/world-maps.cjs --png` |
| `design/world/maps/*.svg`, `*.png` | the five maps (generated) |
| `design/world/atlas.html` | the clickable atlas: every map, every place's card (generated) |
| this document | the rules and the reasons behind them |

To rename the kingdom, the capital or the castle, change `names` in `world.json` and run the map tool. Every map and the atlas update.

## Decisions (questionnaire)

| Topic | Decision |
|---|---|
| Feel | Our own Nordic fairy-tale kingdom: fjords, mountains, spruce forests, colourful wooden towns, a 19th-century-ish everyday life with sleighs and markets, and gentle magic. It is inspired by the fairy-tale North in general, never copied from any film. |
| Tone | **Safe at home, wonder further out.** Castle, town and the nearby forest are cosy. Distant places are vast, mysterious and beautiful, never scary. People love Elsa's magic. |
| Seasons | **The seasons turn.** Winter is the home base and the longest season, but spring, summer and autumn come too. |
| Elsa | A **princess**. She lives in the castle with Anna and their parents, **the king and the queen**, who rule the kingdom (section 6). |
| Castle | Pale stone, dark carved wood and slender towers with steep roofs, on a rocky rise above the harbour. **One tower is made of ice**, grown by Elsa: her magic workshop. All four groups of rooms: royal, family, secret, grounds. |
| Capital | Colourful wooden houses, the market square with a clock tower, the harbour, a wooden stave church, and winding streets up to the castle. |
| Friends | Kristoffer and Sven live in the log cabin in the foothills above town. Olof has no fixed home and wanders between everyone. |
| Kingdom | Mountains, forests and lakes, coast and islands, farms and villages. |
| World | A handful of **neighbour lands**, each with its own climate. |
| Names | Swedish and descriptive (Snökullen, Issjön, Fyrudden). |
| Maps | **Five levels**, drawn like a **picture book**. Delivered as this document, maps in the repo, and a clickable atlas. |

## 1. Rules that make places recognisable

1. **One landmark per place.** Every place has a single silhouette you can name from its establishing shot: the big
   spruce, the striped lighthouse, the windmill's sails. A new background is designed around its landmark first.
2. **The castle is the compass.** The ice tower (pale blue, with the snowflake on top) can be seen on the horizon from
   most places in and near town. The direction matches the map: from Snökullen and Backen you look south-west, down
   at the town, and the castle stands to the right of the harbour. If the castle is on screen, viewers know where they are.
3. **Each region has a colour and a sound.** Distant layers, props and light lean toward the region's colour, and the
   place sound uses the region's motif (table in section 4). A child can't name the region but can feel it.
4. **Places keep their layout through the seasons.** Spring, summer and autumn change only the dressing (snow,
   leaves, flowers, light), never where things stand. The big spruce is in the same spot in July.
5. **Same direction, same side.** On a journey, the screen direction stays the same as the map direction: going out
   from town into the country is left to right, coming home is right to left.
6. **Travel can show the map.** When an episode goes somewhere new, a two-second map moment (the picture-book map, a
   dotted line drawing itself from here to there) can replace a plain transition. The maps are drawn for this.
7. **Every place has an id.** A place's `id` in `world.json` links to its background id(s) (`bg`) and the episodes that
   used it. A script names the place, and the atlas shows where that is.

8. **A place looks the same wherever it is seen** (a general rule). When a background shows a place that has a scene
   of its own (the castle on the horizon, Kristoffer's cabin on Snökullen, the clock tower through Tronsalen's
   windows), it must be recognisably the same place as in its own scene. So each such place has **one drawing
   function, used at every distance**: never a separate simplified version. The far view may leave out detail, but
   keeps the shape, colours and signature details. Its layout follows the map, so it may be seen from another side.

   | Place (own scene) | Drawn by | Also seen in |
   |---|---|---|
   | Slottet (`slottet`) | `castleFront()`, and `castleFar()` from the north-east, built from the same parts (`roundTower`, `hallBlock`, `gableBlock` in `src/backgrounds/kit.ts`) | Snökullen, Backen, Stortorget, Hamnen |
   | Istornet (`istornet`) | inside: `iceTower()`; outside: `roundTower(…, ice)`, with the same three tall arched windows round the top room | every view of the castle |
   | Kristoffers stuga (`cabin`) | `cabin()` | Snökullen |
   | Stortorget (`stortorget`) | `clockTower()` and `townHouse()` (far away: `townFar()`) | Tronsalen's windows, Snökullen, Backen |
   | Slottet (`slottet`), from the south | `castleFront()`, further away | Slottsträdgården |
   | Frusna forsen (`frusna-forsen`) | `frozenFalls()` | Issjön, Bäcken (far off, on the mountain) |
   | Stora granen (`big-spruce`) | `bigSpruceTree()` | Harängen, at the meadow's far edge |
   | Slottet (`slottet`), from inside the courtyard | `roundTower()` and `hallBlock()` (kit.ts): the middle block with the balcony east of the doors, the centre tower with its flag, Istornet left and Stjärntornet right | Borggården |
   | The royal sleigh (Borggården) | `royalSleigh()` | Stallet, parked at the far end in winter |
   | Stortorget (`stortorget`), from the bakery | the yellow bakery's raspberry awning and bun sign; the square with the rink and fountain, `townHouse()` | Bageriet, through its shop window |
   | Slottet and the clock tower, from the north-east of town | `castleFar()` and `clockTower()` | Stavkyrkan (the castle on its rock to the right, the clock tower to the left) |
   | Slottet, from below on Slottsbacken | `castleFront()`, with the gatehouse at the top of the zigzags | Slottsbacken |
   | Slottet, from the hillside behind it | `castleFar()` (from the north-east, as from the hills) | Kälkbacken, at the foot of the slope |
   | Hamnen (`hamnen`) | `tradingShip()` and `harbourLight()` | Värdshuset's windows (and the ship model on its mantel) |
   | Väderkvarnen (`vaderkvarnen`) | `windmill()` | Storgården, on the ridge to the south-east |
   | Slottet, as a toy | `castleFront()` in small | Lekrummet (the wooden model of the castle) |
   | Borggården, from the inner rooms of the wings | `courtyardView()` (kit.ts): the other wing's long wall across the courtyard, with its corner tower at the north end | Pysselrummet and Lekrummet (west wing, looking east, Stjärntornet on the left); Musikrummet and Syrummet (east wing, looking west, Istornet on the right) |
   | Slottet, close up at the gate | `castleFront()` at three times its garden size | Porten |
   | Slottet, from the jetty below the cliff | `castleFront()`, small, on the cliff top | Slottsbryggan |
   | Istornet from outside (`istornet-ext`) | `roundTower(…, ice)` | Köksträdgården (big, on the left), Klipptrappan (over the cliff top), and every view of the castle |
   | Stjärntornet from outside (`stjarntornet-ext`) | `roundTower()`, with the observatory hatch on its roof | every view of the castle |
   | Slottsbryggan (`slottsbryggan`) | `boathouse()` and `castleBoat()` (places-grounds.ts) | Klipptrappan, far below |
   | Hemliga gången (`hemliga-gangen`) | its arched mouth with blue sea light, the girls' chalk arrows | Slottsbryggan (the mouth at the cliff foot, behind a juniper) and Gamla förrådet (the little door behind the crates) |
   | Familjerummet at Christmas | `adventStar()` and `strawGoat()` (christmas.ts) | Julförrådet, where they are kept the rest of the year |
   | Klocktornet (`klocktornet`) | `clockTower()`; inside, the back of the same clock face shows the same time | Stortorget, Leksaksboden and Godisbutiken (through the shop windows, `squareView()`), Porten, Utsikten, Hamnfyren, Tronsalen |
   | Hamnen's warehouses and fish stalls | `warehouse()` and `fishStall()` (places.ts) | Packhusen, Fisktorget |
   | Hamnfyren (`fyren`) | `harbourLight()` | Hamnen, Fisktorget, Utsikten, Båtvarvet, Värdshuset |
   | The trading ship | `tradingShip()` | Hamnen, Fisktorget, Packhusen, Utsikten, Hamnfyren, Båtvarvet, Värdshuset |
   | Stavkyrkan (`stavkyrkan`) | `staveChurch()` | Skolan, over the old town's roofs |
   | Storgården's cows | `cow()` (places.ts) | Fäboden |
   | Kristoffer's ice tongs | the same drawing | Iskällaren (on their hook), Smedjan (in for mending) |
   | The Sven sign (a carrot with antlers, crossed out) | the same drawing | Potatiskällaren, Köksträdgården |
   | Storgården (`storgarden`, `storgarden-night`) | the place itself (`renderFlat()`), with the haystack `haystack()` and the windmill `windmill()` | Anna's telescope in Stjärntornet (episode 4: `scope-view-farm`, `scope-view-farm-night` in `src/props/farm.ts`) |
   | Klocktornet (`klocktornet`), from Stjärntornet | `clockTower()` and `townFar()` | Anna's telescope (`scope-view-clock`, upside down, and tiny the wrong way round) |
   | Riket, the kingdom map (`2-kingdom.svg`) | the generated map itself (`tools/map-module.ts` → `src/backgrounds/map-kingdom.ts`) | Kartan (`kartan`, the map on the king's desk in Arbetsrummet), never a redrawn copy |
   | Getrud, Storgården's goat | `goat()` on the woodpile (places.ts); her kid `stjarna` (`src/characters/goat.ts`) has her off-white coat and red collar with a bell | Storgården, Anna's telescope |

   Add a row whenever a new place shows up in another place's background.

## 2. The five map levels

| Level | Map | Shows | Opens into |
|---|---|---|---|
| 1 | ![](../design/world/maps/1-world.png) **Världen**, the world | the kingdom, the sea and five neighbour lands | the kingdom |
| 2 | ![](../design/world/maps/2-kingdom.png) **Riket**, the kingdom | five regions, 25 places, roads, rivers and lakes | the capital |
| 3 | ![](../design/world/maps/3-capital.png) **Hamnstaden**, the capital | streets, square, harbour, shops and workshops | the castle |
| 4 | ![](../design/world/maps/4-castle.png) **Slottet**, castle and grounds | towers, courtyard, garden, stables, jetty | the floor plans |
| 5 | ![](../design/world/maps/5a-kallaren.png) ![](../design/world/maps/5b-botten.png) ![](../design/world/maps/5c-over.png) ![](../design/world/maps/5d-torn.png) **Inne i slottet**, one floor plan per floor | every room with walls, doors, windows and stairs; secrets dashed | – |

All maps are 1000×700 and share one look: soft navy outlines, the show's pastel palette, the folk-stripe border from
Anna's apron, and a round friendly typeface. They are good enough to appear in an episode.

## 3. The world (level 1)

The kingdom lies on the west coast of a northern land, with the open sea to the west. **Each neighbour land keeps one
season all year round.** A trip abroad is also a trip into another season, which is easy for a small viewer to grasp.

| Land | Season | What it is | Getting there |
|---|---|---|---|
| **Solön** (Sun Island) | summer | warm sand, flower hills, lemonade stands. Olof's dream destination. | by ship, south |
| **Blomsterslätten** (the Flower Plains) | spring | tulip fields, canals, windmills; the trading partner whose ships fill the harbour | by ship, across Sundet |
| **Trädlandet** (the Tree Land) | autumn | endless red and gold forest, tree houses joined by rope bridges, moose on the paths | over Fjällpasset |
| **Ångöarna** (the Steam Isles) | warmth in winter | green islands, sleepy puffing hills, hot springs in the snow, puffins | by boat, west |
| **Isvidderna** (the Ice Wilds) | deep winter | eternal ice where the northern lights begin; where Elsa's magic feels most at home | north over the mountains (a big journey) |

The neighbour lands are only sketched. Each gets fleshed out when an episode goes there.

## 4. The kingdom (level 2)

Five regions, each with its own colour, sound and mood:

| Region | Colour | Sound motif | Mood | Places |
|---|---|---|---|---|
| **Staden** (the capital) | raspberry | harbour bells, gulls, the clock tower's chime | lively, warm, colourful | Hamnstaden (level 3) |
| **Fjällen** (the mountains) | lilac-blue | wind, deep held notes, creaking ice | vast, quiet, awe | Issjön, Frusna forsen, Norrskensfjället, Fjällpasset |
| **Skogen** (forests and lakes) | green | birds, the stream, soft steps in snow | cosy, close, home | Kristoffers stuga, Snökullen, Granskogen, Backen, Bäcken, Stora granen, Harängen, Storsjön, Urskogen |
| **Kusten** (coast and islands) | teal | waves, gulls, a far-off foghorn | fresh, open, adventurous | Fiskeläget, Fyrudden, Sälskären, Havsgrottan, Sandviken, Skärgården |
| **Bygden** (farms and villages) | warm yellow | cowbells, the windmill's creak, a fiddle | sunny, busy, friendly | Storgården, Väderkvarnen, Fäboden, Älvby, Midsommarängen |

**The home valley.** All the places already in the show (marked ● in the atlas) sit together in the forest just
above the capital. That's where everyday episodes happen:

```
          Issjön (Kristoffer's ice lake)
             │
   Kristoffers stuga ── Bäcken ── Stora granen ── Harängen
        │                  │
    Snökullen ──────── Granskogen
        │
      Backen (the slope)
        │
   Hamnstaden ── castle on the rocky rise
```

Episode 1's route, on the map: Snökullen → Granskogen → Kristoffers stuga → Granskogen → Bäcken → Stora granen →
the ice slide down Backen towards town → the evening cabin.

**How far things are.** Home valley to town: a short walk. Town to the coast or the farms: a sleigh ride. The
mountains, Storsjön and Urskogen: a day trip. The neighbour lands: a voyage (a special episode).

Full place list with descriptions: `world.json` or the atlas.

## 5. The capital (level 3)

The town sits at the head of the fjord, and the castle stands on a rocky headland at its west end. From the square,
**Slottsbacken** winds up in zigzags, with steps and little bridges, to the castle gate. The river **Kvarnån** runs
down through the east of town into the harbour.

| Area | Places |
|---|---|
| Waterfront | **Hamnen** (quays, fishing boats, the tall trading ship), **Fisktorget**, **Packhusen** (warehouses), **Värdshuset** (the inn), **Hamnfyren** on the breakwater, **Slottsbryggan** under the castle cliff, **Båtvarvet** |
| The square | **Stortorget** with its fountain (Elsa's ice rink every winter), **Klocktornet**, **Bageriet**, **Leksaksboden**, **Godisbutiken** |
| Gamla stan (uphill) | **Stavkyrkan** (dark wood, stacked roofs), **Skolan** (yellow, with a bell), crooked lanes of red, yellow, green and blue houses |
| Along the river | **Kvarnen** (the water mill), **Smedjan**, **Parken** with the bandstand |
| Roads out | north to Backen and the home valley, east along the shore to Bygden, west by sea to the coast |

Townspeople are part of the place: the baker, the toy maker, the fishers, the smith, the lighthouse keeper and the
children at the school. They are background characters for now (see Open questions).

## 6. The castle (levels 4 and 5)

**Who lives here:** the royal family (the king, the queen, Elsa and Anna), the castle cook and a few friendly guards.
Kristoffer sleeps in the guest room on stormy nights, Sven has a stall in the stables, and Olof turns up everywhere.

### The royal family

The king is **Agnarr** and the queen is **Hiduna**. Everyone, the girls included, says **kungen** and **drottningen** to them, never Mamma and Pappa.
The narrator says "kung Agnarr" and "drottning Hiduna" when introducing them. Like
the rest of the cast, they are our own designs in the show's style: chibi proportions, soft round shapes, the navy
outline and the palette in the style guide.

| | Kungen (Agnarr) | Drottningen (Hiduna) |
|---|---|---|
| Personality | Responsible, protective and a little serious, a loving father who cares deeply about his daughters. Underneath: a big, surprising laugh, and he can't say no to a snowball fight. | Kind, gentle, patient and understanding, especially with Elsa. Brave and thoughtful, with a warm, nurturing way that makes her daughters feel loved and safe. |
| Look (chosen: option B) | The tallest in the cast (a little taller than Kristoffer), dark-brown hair and a full, fluffy beard. A deep-blue winter coat with a big cream fur collar and fur hem, and a gold crown with three gems. | Long, loose reddish-brown hair (Anna's colour comes from her) and blue eyes. A deep-blue dress with a white embroidered yoke and a pale-blue sash, and a small gold tiara. |
| In the show | `pappa` (`src/characters/pappa.ts`) | `mamma` (`src/characters/mamma.ts`) |
| Their places | Tronsalen, Biblioteket (maps and the big globe), Stallet, the head of the table in Stora salen | Familjerummet, Slottsträdgården, Istornet, where she sits with Elsa while she practises calm magic |

In stories the parents are the safe home base. The children solve the problems; the parents welcome them home, help a
little and are proud. Their outfits avoid the film's royal costumes (no dark uniform with gold braid and cape, no film dresses).

**The look** (drawn the same everywhere, by `castleView()` in `tools/world-maps-castle.cjs`):
pale stone walls with a dark-wood band and warm yellow windows under slate roofs: the long main hall, the two wings
and the low courtyard wall with its gatehouse. A slim centre tower with a raspberry flag rises over the main hall.
At the corners stand the two round towers: Stjärntornet with a steep slate cone and a pennant, and on the left
**Istornet**, Elsa's ice tower of translucent ice with a snowflake at its tip and a soft glow at night. It is the one
shape viewers learn to look for.

**Grounds:** Porten (the gatehouse, where Slottsbacken arrives) · Borggården (cobbled courtyard with the old well)
· Slottsträdgården (hedges, pond, apple trees, rose arches; the place that shows the season most) · Köksträdgården
(carrots, guarded from Sven) · Stallet (horses, the royal sleigh, a stall with Sven's name on it) · Kälkbacken (the
castle's own sledging slope) · Utsikten (a terrace over the roofs and the fjord) · Klipptrappan (zigzag stairs down
the cliff) · Slottsbryggan.

**One footprint for the whole castle.** The castle is a main hall along the north side and two wings, west and east,
around the courtyard, which opens to the south. **Every part has a corridor down the middle with rooms on both
sides:** the long corridor runs west to east through the main hall, and each wing has its own corridor running south
from it. On the ground floor the two wings are instead the two great halls: **Stora salen fills the west wing and
Tronsalen the east wing**, with double doors from the long corridor and from Entréhallen between them. A short middle block between the wings (Entréhallen, upstairs Trapphallen and Balsalen) faces the courtyard.
Istornet stands at the north-west corner and Stjärntornet at the north-east corner.

This one footprint (`PLAN` in `tools/world-maps-castle.cjs`) draws the castle on **every** map level: as a small
castle on the world, kingdom and capital maps, larger with its grounds on level 4, and as the four floor plans on
level 5. On every level you see the same main hall, the same two wings, the courtyard and the two corner towers.
Level 4 also agrees with level 3: the castle rise has land to the north and west, the town and Slottsbacken to the
east, and the fjord only to the south.

**Getting around inside:** the grand staircase starts in Entréhallen, reaches Trapphallen on the upper floor and
goes on up to the attic. The cellar stair runs from Köket down to Iskällaren. Both towers have spiral stairs.
Hemliga gången leaves Iskällaren through the rock for the jetty; Hemliga trappan leads down from the attic into
Familjerummet.

**Rooms, floor by floor** (main hall from west to east, then the middle block, the west wing and the east wing):

| Floor | Rooms |
|---|---|
| Källaren (cellar) | Iskällaren (under the kitchen; Olof's cool summer bedroom) · Matkällaren · Vedboden · Källargången (the corridor) · Saftkällaren · west wing: Gamla förrådet (the secret passage starts behind its crates), Potatiskällaren, Julförrådet, Verkstaden · east wing: Sommarförrådet, Skidförrådet · under the courtyard: Brunnskammaren · *Hemliga gången* (secret tunnel to the jetty) |
| Bottenvåningen (ground) | Köket · Skafferiet · Kapprummet (back door to the hillside) · Matsalen (everyday meals) · Arbetsrummet (Pappa's study) · Porträttgalleriet (the corridor) · Entréhallen with the grand staircase · **the whole west wing: Stora salen**, the feast hall across the corridor from the kitchen · **the whole east wing: Tronsalen**, with the red carpet to the thrones at the south end |
| Övervåningen (upper) | Elsas och Annas rum (the sisters share one room) · Mamma och pappas rum, next door · Gästrummet · Biblioteket (lessons happen here) · Långa korridoren (perfect for sliding in socks) · Trapphallen · Balsalen with Balkongen over the courtyard · west wing: Familjerummet (fireplace, cocoa), Badrummet, Pysselrummet, Lekrummet · east wing: Musikrummet, Syrummet (Mamma's embroidery), Sagorummet, Klädkammaren |
| Vinden och tornen (attic, towers) | Vinden (under every roof: trunks, old toys) · Istornet (Elsa's magic workshop) · Stjärntornet (star charts, roof hatch; Anna's planet telescope since episode 3) · *Hemliga trappan* (attic to family room, behind a bookcase) |

**Inside, the mood follows the rooms.** The royal rooms are grand but warm: polished wood, tapestries, tall windows,
Nordic painted patterns. The family rooms are small and cosy: rag rugs, cushions, firelight. Istornet is the only
room in cool blue-white light, and it glows.

## 7. Seasons

Winter is the home base. The other seasons are visits that make the home places feel new:

| Season | The kingdom looks like | Typical places |
|---|---|---|
| Winter (Dec–Mar) | deep snow, frozen lakes, northern lights, warm windows | ice rink on Stortorget, Issjön ice harvest, Norrskensfjället, Kälkbacken |
| Spring (Apr–May) | melting snow, the falls thunder, birch leaves, lambs | Frusna forsen thawing, Kvarnen starts turning, the castle garden blossoms |
| Summer (Jun–Aug) | light nights, meadows, swimming, boats | Midsommarängen, Sandviken, Fäboden, Skärgården |
| Autumn (Sep–Nov) | red and gold, apples, storms, the first frost | Storgården harvest, Urskogen's glowing moss, kites on Midsommarängen |

**Festivals** (a ready list of episode settings): Första snön (the first snow; Elsa's favourite day) · Lucia in
Stavkyrkan and the castle · Jul in Stora salen · Vinterfesten on the ice rink · Semmeldagen at Bageriet · Påsk ·
Valborg bonfire on Midsommarängen · Midsommar round the maypole · the harvest at Storgården · Kungadagen (the
yearly royal celebration: the family waves from the balcony, then a ball in Balsalen).

**Olof in summer:** he sleeps in Iskällaren, and each morning Elsa gives him a fresh frost coat that lasts until
evening (open to change).

## 8. What you see from each built place

The backgrounds are side views. Their far layers show the right neighbours, so the places stay consistent with the
map.

| Place (background) | Looking | On the horizon |
|---|---|---|
| Snökullen (`snowy-hill`) | south-west | **the castle** (built): seen from the north-east, so Stjärntornet is on the left and Istornet on the right, with the town's roofs beside it |
| Kristoffers stuga (`cabin`) | north | the mountains, with Issjön's ridge behind the cabin |
| Granskogen (`forest`) | east | only forest; light through the trunks; the big spruce's tip far right |
| Bäcken (`stream`) | north-east | forest and, on clear days, **Frusna forsen** (built) as a little white organ of ice on the mountain |
| Stora granen (`big-spruce`) | north | Harängen opening on the right; the mountains far off |
| Backen (`hill`, and the whole slope `backen`) | south-west | the town below and **the castle** (built) across the bay, the same way round as from Snökullen |
| Harängen (`harangen`) | north-west, back towards the spruce | **Stora granen** (built) at the meadow's far edge on the left, the forest, and the mountains |
| Frusna forsen (`frusna-forsen`) | north, up at the cliff | the falls in their cliff, with the high fells either side |
| Borggården (`borggarden`) | north, from just inside the gate | the middle block, the main hall's roof and centre tower, the wings on either side, **Istornet** (left) and **Stjärntornet** (right) over the roofs, and the wooded hillside behind the castle |
| Stora salen (`stora-salen`) | west, out of its windows | the snowy land west of the castle rise |
| Matsalen (`matsalen`) | north, out of its windows | the hillside behind the castle, as from Köket and Elsas och Annas rum |
| Entréhallen (`entrehallen`) | north, in from the courtyard doors | an inside room: the grand stair up to the gallery, Stora salen's door on the left and Tronsalen's on the right |
| Biblioteket (`biblioteket`) | north, out of its window seat | the snowy hillside behind the castle |
| Stallet (`stallet`) | east, along the stalls | the courtyard's snow through the barn doors and the end window |
| Bageriet (`bageriet`) | south, out of its shop window | **Stortorget** (built): the square with the frozen fountain rink, the houses on its far side and the string lights |
| Stavkyrkan (`stavkyrkan`) | south, from its hill | the fjord, the town's roofs with **the clock tower** (built) on the left, and **the castle** (built) on its rock to the right |
| Slottsbacken (`slottsbacken`) | north-west, up the hill | **the castle** (built) at the top, from below as from the garden, with the street zigzagging up to the gatehouse, and the town's houses either side |
| Kälkbacken (`kalkbacken`) | south-west, down the slope | **the castle** (built) at the foot of the slope from the north-east, the town's roofs to its left, the fjord beyond |
| Värdshuset (`vardshuset`) | south, out of its windows | **Hamnen** (built): the trading ship and the harbour light on the water |
| Storgården (`storgarden`) | south-east | the fields of Bygden and **Väderkvarnen** on its ridge |
| Lekrummet (`lekrummet`) | east, out of its windows | **Borggården**: the east wing's long wall and roof across the courtyard, with **Stjärntornet** at its north end on the left (`courtyardView()`) |
| Pysselrummet, Musikrummet, Syrummet | into the courtyard | as Lekrummet; from the east wing (Musikrummet, Syrummet) looking west, with **Istornet** on the right |
| Kapprummet, Arbetsrummet, Föräldrarnas rum, Gästrummet, Långa korridoren, Badrummet, Sagorummet, Klädkammaren | north, west or east, as their wing faces | the hillside behind the castle (`hillView()`), the snowy land to the west (`westView()`), or the town's roofs with **the clock tower** (`townView()`) |
| Balsalen (`balsalen`), Trapphallen | south, out of the balcony doors | the courtyard wall and **the gatehouse**, the town's roofs, the fjord (`southView()`) |
| Balkongen (`balkongen`) | south, over the courtyard | the courtyard below, the gatehouse, the town and the fjord |
| The cellar (13 rooms) | no windows | stone vaults and lanterns; Brunnskammaren has daylight down the well shaft from the courtyard |
| Porten (`porten`) | north, up at the gatehouse | **the castle** close up, the gate open on the courtyard; to the right, where Slottsbacken goes down, the town's roofs and **the clock tower** |
| Köksträdgården (`kokstradgarden`) | south-east, at the castle | **Istornet** on the left, the main hall's north wall with the kitchen door, window and chimney; the wooded hill behind |
| Utsikten (`utsikten`) | east and south, over the cliff edge | the town's roofs with **the clock tower**, **Hamnen** with its light and the trading ship, the fjord and the mountains |
| Klipptrappan (`klipptrappan`) | south-west, down the cliff | the west wing's gable and **Istornet** over the cliff top, **Slottsbryggan** far below, the fjord |
| Slottsbryggan (`slottsbryggan`) | north, up at the cliff | **the castle** on top of the cliff, Klipptrappan zigzagging up, the mouth of **Hemliga gången** at the foot, the fjord to the right |
| Istornet utifrån (`istornet-ext`), Stjärntornet utifrån (`stjarntornet-ext`) | up at the tower | the main hall and the wing either side |
| Klocktornet (`klocktornet`) | west, through the louvres | **the castle** on its rise, the town's roofs |
| Leksaksboden, Godisbutiken | out of the shop window | **Stortorget**: the rink, the fountain, the houses opposite and **the clock tower** |
| Fisktorget (`fisktorget`) | south, over the harbour | the harbour light, the trading ship, fishing boats and **the castle** on its headland to the right |
| Packhusen (`packhusen`) | south, down the lane | the quay and the trading ship's masts between the warehouses |
| Hamnfyren (`fyren`) | north, back across the harbour | the town with **the clock tower**, and **the castle** on its headland to the left |
| Skolan (`skolan`) | north, at the school | the old town's roofs and **Stavkyrkan** |
| Kvarnen, Smedjan, Parken | along Kvarnån | the frozen river and the houses on the far bank |
| Båtvarvet (`batvarvet`) | south, over the harbour | the trading ship and **the harbour light** far off to the right |
| Norrskensfjället, Fjällpasset | all round | the mountains; at night the aurora fills the sky |
| Storsjön, Urskogen | out over the lake, into the forest | forest shores; the old trees |
| Fiskeläget, Fyrudden, Sälskären, Havsgrottan, Sandviken | out to sea | skerries and the open sea |
| Väderkvarnen (`vaderkvarnen`) | south-west, down from the ridge | the farmland with **Storgården**'s red barn, and the fjord far off |
| Fäboden, Älvby, Midsommarängen | across the valley | mountains, the river, the forest |

## 9. Building it: the order

The world is built only as episodes need it. Suggested order, by how much it helps recognition:

1. ~~**Put the castle on the horizon** of `snowy-hill` and `hill`~~ **Done:** `castleFar()` in `src/backgrounds/kit.ts`.
2. ~~**The castle from outside**~~ **Done:** `slottet` and `slottet-night`, the castle from the garden in front of the gate, seen from the south as on the level-4 map: both wings end-on, the courtyard wall with the gatehouse, the main hall with its centre tower, Istornet on the left and Stjärntornet on the right (`castleFront()` in `src/backgrounds/kit.ts`). The town's clock tower chimes far away in its place sound. A view of the castle from Stortorget comes with `stortorget` (step 3).
3. ~~**`stortorget`** and **`hamnen`**~~ **Done.** `stortorget` / `stortorget-night`: from the south side of the square looking north, with the castle up on its rise to the left, the clock tower, the bakery, the toy shop, the sweet shop, the inn, market stalls, string lights, and the fountain frozen into Elsa's ice rink, where the characters stand. `hamnen` / `hamnen-night`: on the quay looking south over the harbour, with the warehouses on the left, the fish market on the right, fishing boats, the tall trading ship, the harbour light on its breakwater, and the castle on its headland to the right. From everywhere in town, as from the hills, the ice tower is on the castle's right. The clock tower chimes in both places' sound; the harbour adds water and gulls.
4. **Castle interiors** for everyday episodes: ~~`systrarnas-rum`~~ **done** (`systrarnas-rum`, `systrarnas-rum-night`: Elsa's side by the little door to the ice tower, Anna's side with the map and the unmade bed, the lamp between the beds for bedtime scenes), ~~`koket`~~ **done** (the stove with copper pots, the baking table, the kitchen-garden door, the cellar door and the pantry), ~~`familjerummet`~~ **done** (the fire, Pappa's armchair, Mamma's rocking chair, and the bookcase standing slightly open over the secret stair); for Christmas (episode 2) there are `familjerummet-jul` (the same room after dark on Christmas Eve, with the tree, presents, the Advent star and candlesticks in the windows, the garlanded mantel, the plate shelf, the straw goat and the Mora clock) and `familjerummet-julbord` (the same, with the long Christmas table laid in front), ~~`istornet`~~ **done** (the round ice room at the top of the tower: ice windows to the mountains, the icicle chandelier, the spiral stair through the floor, Elsa's table with her book of snowflakes and Mamma's window seat; icicles chime softly, and the music is the magic cue by day). ~~`tronsalen`~~ **done** (the whole east wing seen from inside along its east wall: the great doors at the north end, the carpet to the dais at the south end with the two thrones under a canopy and the princesses' smaller chairs either side (Anna's by the king's throne, Elsa's by the queen's), columns with banners, two chandeliers, and windows over the town's roofs and the clock tower; 1.6 screens wide so a scene can walk the whole way). All of them have an evening version (`-night`).
5. ~~**`issjon`** and **`slottstradgarden`**~~ **Done.** `issjon` / `issjon-night`: the frozen mountain lake where the characters stand on the ice, with cut lines, an open channel with floating blocks, Kristoffer's sledge loaded with ice, a stack of blocks, a lantern, the mountains all round and Frusna forsen on its cliff (the ice creaks now and then). `slottstradgarden` / `slottstradgarden-night`: the garden south of the castle looking north, with the castle behind it, one rose arch and two lanterns framing the path to the gate, hedges, snowy apple trees, a bench and Elsa's snow sculptures (a hare and a star), and in front the frozen pond, on the characters' ground: in winter it is a skating rink (episode 3), and a snow cover on it is a prop (`pond-snow`) that Elsa's magic can sweep away. The garden is drawn in winter; it is the first place to get the other seasons when seasons come to the code. ~~**`stjarntornet`**~~ is also **done** (`stjarntornet`, `stjarntornet-night`: star charts, a moon map, a celestial globe, the window seat, the crank and the hatch in the roof).
6. ~~**`stora-salen`**, **`borggarden`**, **`harangen`**, **`frusna-forsen`** and **`matsalen`**~~ **Done**, each with an evening version (`-night`).
   `stora-salen`: the whole west wing seen facing its west wall (south on the left): the fireplace you can walk into
   at the south end with the king's high chair at the head of the table beside it, then the queen's chair and the
   princesses' own (Anna's purple with a heart, Elsa's ice blue with a snowflake), tall windows, woven hangings, two
   crown chandeliers, the royal shield and the great doors to the corridor at the north end; 1.8 screens wide. The
   one long table is furniture among the characters (`FEAST_TABLE`, z 0.45): characters further in than that sit
   at it (`sitDown` with `hold`), characters in front stand before it. `matsalen`: the small everyday dining room
   facing north: the tiled stove (kakelugn) in the corner, the family portrait between two candle sconces, the
   painted cupboard, and the table (`FAMILY_TABLE`, z 0.4) with the family's own chairs in their colours (Elsa,
   the queen, the king, Anna, from the left) and Olof's little stool at the end; porridge for breakfast.
   `borggarden`: the courtyard from just inside the gate, in perspective, built from the castle's own parts: the
   middle block with Entréhallen's doors and the balcony, the wings' courtyard walls with Stora salen's door on the
   left, the corner towers over the roofs, the old well, the royal sleigh, snowball lanterns and torches that are
   lit in the evening (the advent calendar lights candles in the snow here). `harangen`: the snow meadow with Stora
   granen at its far edge, birches, snowy bushes, hare tracks, the hare kids' snow jump and their old stump in the
   middle, which one can stand on (`on: "stubben"`). `frusna-forsen`: the falls close up in their cliff, icicles on
   the ledges, frozen spray at the foot, and the frozen river in front where the characters stand; the ice glows at
   night and the icicles chime. Bäcken now shows the falls far off on its mountain.
7. ~~**`entrehallen`**, **`biblioteket`**, **`stallet`**, **`bageriet`** and **`stavkyrkan`**~~ **Done**, each with an
   evening version (`-night`). `entrehallen`: the castle's entrance hall in perspective from the courtyard doors:
   the grand stair with its raspberry runner up to the gallery, the two banners (the crown and Elsa's snowflake),
   the gold chandelier, a chequered floor, and the doors to Stora salen (left) and Tronsalen (right). `biblioteket`:
   bookcases to the ceiling with a rolling ladder, the window seat, the kingdom map, the big globe, the star door
   up to Stjärntornet, and the lesson table (`LESSON_TABLE`, z 0.4) with the princesses' own chairs, an atlas, a
   slate and a quill. `stallet`: the castle stable with the white and the brown horse, Sven's own stall with a
   carrot sign, the red harness with bells, lanterns, the hay loft, and the royal sleigh parked at the far end
   (the horses snort softly). `bageriet`: inside Stortorget's yellow bakery: the brick oven with its fire, shelves
   of loaves, buns and lussekatter, the counter (`COUNTER`, z 0.35) to stand behind, and the shop window with the
   raspberry awning, looking out on the square and Elsa's rink. `stavkyrkan`: the stave church on its hill
   north-east of the square, with its gallery, steep carved gables, the tower with a gold star, the separate bell
   tower, and a lantern path; its bell rings now and then.
8. ~~**`slottsbacken`**, **`kalkbacken`**, **`vardshuset`**, **`storgarden`** and **`lekrummet`**~~ **Done**, each
   with an evening version (`-night`). `slottsbacken`: a cobbled landing halfway up the street, with stone walls,
   steps, street lamps, old houses on the slope, a little bridge on the zigzags and the castle at the top.
   `kalkbacken`: the top of the castle's sledging slope with the family's sledges on a rack, a sign and two torches,
   the tracks running down to the castle. `vardshuset`: the inn by the harbour, with barrels behind the bar, a jar of
   cinnamon buns, the stone fireplace with a pot over the fire, lanterns, the long table (`INN_TABLE`, z 0.4) and
   the harbour through its windows. `storgarden`: the red farm in winter: the big hay barn, the farmhouse, cows at
   the barn door, hens by the hen house, the goat on the woodpile, a sledge with milk churns, and the windmill far
   off (a cowbell and clucking hens in its sound). `lekrummet`: the playroom with the rocking horse, the dolls'
   house, the toy box, teddies and dolls on a shelf, building blocks on the rag rug, the door to Pysselrummet, and a
   wooden model of the castle.
9. ~~**Everything else on the maps**~~ **Done**, each with an evening version (`-night`), in one file per area
   (`src/backgrounds/places-*.ts`):
   - **The castle** (`places-castle.ts`): Kapprummet, Arbetsrummet, Porträttgalleriet, Skafferiet, Vinden, Hemliga
     trappan, Föräldrarnas rum, Gästrummet, Långa korridoren, Trapphallen, Balsalen, Balkongen, Badrummet,
     Pysselrummet, Musikrummet, Sagorummet, Klädkammaren and Syrummet, built on one room template (`room()` in
     `rooms.ts`), whose window views follow the floor plans.
   - **The cellar** (`places-cellar.ts`): Gamla förrådet (with the little door to the secret passage behind the
     crates), Matkällaren, Vedboden, Källargången (2.4 screens wide, a door with a sign to each store), Saftkällaren,
     Iskällaren (the ice blocks, the stair from the kitchen, Olof's summer bed), Potatiskällaren, Julförrådet (the
     Advent star and the straw goats), Sommarförrådet, Skidförrådet, Brunnskammaren (under the courtyard well),
     Hemliga gången (through the rock to the jetty) and Verkstaden.
   - **The grounds** (`places-grounds.ts`): Porten, Köksträdgården, Utsikten, Klipptrappan, Slottsbryggan (one scene
     for both map entries), Istornet and Stjärntornet from outside.
   - **The capital** (`places-town.ts`): Klocktornet (inside, behind the clock face), Fisktorget, Packhusen,
     Hamnfyren, Skolan, Leksaksboden, Godisbutiken, Kvarnen (stopped by the ice), Smedjan, Parken and Båtvarvet.
   - **The kingdom** (`places-land.ts`): Norrskensfjället, Fjällpasset, Storsjön, Urskogen, Fiskeläget, Fyrudden,
     Sälskären, Havsgrottan, Väderkvarnen and Älvby in winter; Sandviken, Fäboden and Midsommarängen in summer
     (`SUMMER`, with a light summer night for the evening version), since that is when they are used (§7).
   - **The neighbour lands** (`places-world.ts`): Solön (summer), Blomsterslätten (spring), Trädlandet (autumn),
     Ångöarna (green, steaming islands in winter) and Isvidderna (eternal ice, where the northern lights rise).
   - Every new place has its sound in `ambience()`: indoors the wind drops, fires crackle, the clock tower chimes in
     town, water and gulls along the coast, ice chimes where there is ice, cowbells at Fäboden, birds in the woods.
   The map-only entries (the kingdom, Hamnstaden, Huvudbyggnaden) open a map level and have no scene.
10. New places as stories call for them. Each new place gets its `bg` id added to `world.json`, and its status becomes `built`.

Background ids should match place ids (`stortorget`, not `square`), so a script can name a place on the map.
The existing six keep their ids; `world.json` maps them.

**Seasons in code (later):** a place takes a `season` (winter by default) that swaps the dressing layers, so one
background serves the whole year.

## 10. What is ours, and what to avoid

Fairy-tale ingredients are shared by every story: a castle, a fjord, an ice tower, a princess with ice magic. The
combination and the details here are our own, as the style guide requires. Keep it that way when adding places:

- No lone ice palace on a mountain. Elsa's magic lives in a tower of the family castle.
- No forest of elemental spirits and no rock trolls. If the world needs magical beings, they come from Swedish
  folklore and stay gentle: tomtar on the farms, perhaps something small and shy in Urskogen.
- Our own place names (Swedish, descriptive), our own castle silhouette, and the folk-stripe palette.
- The king and queen are our own characters: our own names (chosen by the family) and our own costumes.
- The neighbour lands are our seasonal lands, not real countries.

## 11. Open questions

| Question | Suggestion |
|---|---|
| The names of the kingdom, the capital and the castle | The family decides; change them in `world.json`. Working names: Riket, Hamnstaden, Slottet. (The parents are named: kung Agnarr and drottning Hiduna.) |
| The king and the queen in 3D | The 2D rigs are done (design round: `design/drafts/parents/`, option B for both), with the ids `pappa` and `mamma`. Still to do: their 3D versions. Voices (chosen): the king George, the queen Matilda. |
| Recurring townspeople (baker, lighthouse keeper, castle cook…) | Add 2–3 as non-speaking background characters first; give voices later if episodes need them. |
| Magical beings beyond Elsa's snow creatures | Tomtar at Storgården; something shy and glowing in Urskogen. Decide per episode. |
| How Olof survives summer | Iskällaren at night plus Elsa's morning frost coat (section 7). |
| Seasons in the renderer | `season` on a place, swapping dressing layers (section 9). |
