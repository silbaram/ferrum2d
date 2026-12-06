# Explore Features and Examples

[한국어](../../engine/showcase-hub.md) · English

> The example site is being rebuilt ([plan](../../planning/example-site-rebuild-plan.md)). The public links below currently lead to the new site's first page.
> The same experiments run from the repository: `pnpm dev:starter-runtime`, then open `?feature=<id>`.

Try engine features without installing tools. Follow the actions and expected results shown in each demo.
Open the [Feature Lab](https://silbaram.github.io/ferrum2d/starter-runtime/) to choose a topic, or use the direct links below.
Some controls are in Korean. For audio, click the screen or press Play first.

## Three experiments to try first

1. **Normal lighting:** move the light with the pointer and toggle lighting to compare depth on the same image.
2. **Navigation:** click beyond a wall and watch the character walk around it.
3. **9-slice:** resize a dialogue box and compare ordinary stretching with preserved corners.

## Feature map

| Experiment | What to try and observe |
| --- | --- |
| [Drawing a sprite](https://silbaram.github.io/ferrum2d/?example=sprite) | Select and drag stickers cut from one sheet, change the sheet cell (frame), rotation, scale, pivot, tint, and opacity, spin a sticker around its pivot, and see that the draw calls stay the same because every sticker shares the sheet. A 9-slice memo keeps its corners at any size, and its pins and shadow are primitive circle, point, and rectangle shapes. |
| [Sprite animation](https://silbaram.github.io/ferrum2d/?example=animation) | A village square with a windmill, lanterns, a cat, a kid, and a chest: forward, reverse, and ping-pong clips, staggered start frames, per-frame times, pausing and frame stepping, flipX, and one-shot completion events. |
| [Navigation and obstacles](https://silbaram.github.io/ferrum2d/?example=navigation) | In a garden maze: the cheapest way by dirt path, grass, and mud costs; plant hedges or mud mid-walk to replan, and tune the mud cost. |
| [Collisions and triggers](https://silbaram.github.io/ferrum2d/?example=collision) | A parcel depot: get blocked and slide along walls, shelves, and a moving forklift, pick up parcels, watch the scanner gate trigger report entries, exits, and passes, switch the fences between solid and trigger, and show collision shapes and contacts. |
| [Rigid body physics](https://silbaram.github.io/ferrum2d/?example=rigid-bodies) | In a test hall, pick a wooden crate, rubber ball, ice block, steel drum, stone, or paper box for each of two lanes and launch them with the same impulse to compare paths, launch speeds, rebounds, and distances. Push an L-shaped beam made of two boxes (a compound collider) toward a convex wedge, and watch bodies at rest fall asleep under a mark, or turn sleeping off. |
| [Character movement](https://silbaram.github.io/ferrum2d/?example=movement) | On a construction site seen from the side, change the step limit and jump height, compare 30° and 65° slopes, ride a crane's beam, jump higher from a spring pad, ride a conveyor whose surface velocity carries crates, and float up a fan's wind (a character force), with the belt speed and fan strength. |
| [Normal-map lighting](https://silbaram.github.io/ferrum2d/?example=lighting) | In an underground crypt: a lantern that follows the pointer, flickering torches, normal-mapped relief, pillar shadows, and the unlit original. |
| [Post-processing](https://silbaram.github.io/ferrum2d/?example=postprocess) | On a rainy neon street: bloom, CRT, vignette, glitch, pixel art, and a stack of them, with strength, a frozen street to compare, and the pass count. |
| [Camera](https://silbaram.github.io/ferrum2d/?example=camera) | In a harbour town three screens wide, compare the engine's follow, a `CameraRigController` dead zone, and a landmark tour (by button or minimap), with follow time, wheel zoom, world bounds, and a shake. |
| [Game UI and 9-slice](https://silbaram.github.io/ferrum2d/?example=game-ui) | A tavern RPG window: 9-slice frame, bar frames, and button, a stretch comparison, a bag with potions to use, and health and mana HUD meters. |
| [Tile map](https://silbaram.github.io/ferrum2d/?example=tilemap) | Paint a park map and let tile rules pick the path, shore, and wall shapes while the water tiles move. Turn the auto tiles off and on, read each cell's brush and tile, show the blocking cells, and see tree and lamp sprites drawn over the tiles. |
| [Drawing layers](https://silbaram.github.io/ferrum2d/?example=layers) | Watch the draw order on the tags change as a walker passes in front of and behind the trees in a park. Move the walker between layers, turn sorting by feet off, replay the frame one sprite at a time, turn layers off, and tap a board to swap two postcards by their sort order. |
| [Particles and VFX](https://silbaram.github.io/ferrum2d/?example=particles) | In a night festival plaza: a campfire, smoke, a fountain, snow or petals, fireworks sent up by pressing the sky, the wind, and the engine's particle limit. |
| [Spatial audio](https://silbaram.github.io/ferrum2d/?example=audio) | Walk a robot through a forest clearing and hear the brook, campfire, and bird change direction and loudness; compare distance models, reference distance, panning, and ranges. |
| [Input](https://silbaram.github.io/ferrum2d/?example=input) | A robot training yard with a live keys → controls → actions → axes panel: keyboard, gamepad, and on-screen controls make the same actions, Space stamps on the press, Shift dashes through a physical-key (code) binding, Enter charges while held and sends a ring on release, a click plants a flag that a movement key cancels, and input turns off. |
| [Scene transitions](https://silbaram.github.io/ferrum2d/?example=scene-transition) | Move between four village places with black, white, or posterize transitions; each loads on its first visit and is reused after, with a slow-connection option. |
| [Interaction and triggers](https://silbaram.github.io/ferrum2d/?example=interaction) | In a farm barn: open the gate with a lever, a key for a locked chest (a guard), a sign, a pressure-plate trigger, action rings, and the navigation grid. |
| [Save and load](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=save-load) | Save and restore movement and collection progress, then delete the demo slot. |
| [Dialogue and quests](https://silbaram.github.io/ferrum2d/?example=dialogue) | On a lane: accept or refuse a delivery, a parcel flag condition, two objectives, and portraits that change expression. |
| [HUD, localization, and accessibility](https://silbaram.github.io/ferrum2d/?example=hud) | A mountain weather station's panel: a game language apart from the site's, text size, contrast, reduced motion, and wind and battery warnings with an acknowledge button. |
| [Projectiles and wall impacts](https://silbaram.github.io/ferrum2d/?example=projectiles) | Aim with the pointer in a turret range and compare stopping, passing, and bouncing shots, with sparks where each shot meets the wall and a speed slider. |
| [Behavior recipes and state machines](https://silbaram.github.io/ferrum2d/?example=behavior-fsm) | A museum guard's four states (two patrols, search, chase), alarm thresholds 25 and 50, a thief you tap to move, and a state chart. |
| [Cutscenes and reduced motion](https://silbaram.github.io/ferrum2d/?example=cutscene) | Tour a harbour at dawn: camera pans, subtitles, a bell and a horn, a last pan that follows a steamer in, reduced motion, and skip. |
| [Asset Loading: Cancel and Retry](https://silbaram.github.io/ferrum2d/?example=asset-loading) | Fill a warehouse shelf's eight bays one file at a time; cancel, fail on a missing file, retry or resume, and release the textures. |
| [Level streaming](https://silbaram.github.io/ferrum2d/?example=level-streaming) | Walk a world of 3 × 3 chunks that load and release as you go; compare the only-what-is-seen, keep-what-was-left, and one-chunk-ahead policies on a slow connection, with a chunk map. |
| [HD-2D movement](https://silbaram.github.io/ferrum2d/?example=hd2d-movement) | A terraced courtyard with pines and lamps: climb a ramp between floors, ride vertical or horizontal platforms, and tap the ground to walk there. |
| [AI pursuit and combat](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=ai-combat) | Observe obstacle avoidance, melee damage, and ranged projectiles. |
| [Parent/child attachments](https://silbaram.github.io/ferrum2d/?example=attachments) | A tree of links (cart → crate → flag, cart → lantern): move or turn the cart, detach and reattach the crate, and change the flag's parent. |
| [HD-2D lights and shadows](https://silbaram.github.io/ferrum2d/?example=hd2d-shadows) | Light a lamp, a tree, a fence, and a villager on a stone court at dusk; compare point and sun lighting, billboard and volume shadows, hard and PCF edges, and scenery shadows. |
| [Spatial screen effects](https://silbaram.github.io/ferrum2d/?example=hd2d-effects) | Light a village corner at dusk (a house with lit windows, stone lanterns) with fog, bloom, ambient occlusion, depth of field, and ACES, one by one or as a mood. |
| [Destructible terrain](https://silbaram.github.io/ferrum2d/?example=destructible-terrain) | Dig and blast a quarry cliff with a shovel and dynamite to roll three rocks into a mine cart, and watch collider chunks rebuild. |
| [Rays and area queries](https://silbaram.github.io/ferrum2d/?example=physics-queries) | In a museum vault at night, a security drone follows the pointer and finds colliders with a ray, a circle, a turning rectangle, a sweeping circle, and a nearest-point search, with numbered results, contact normals, and the sweep at its first impact. Change the target (category mask), include sensors, keep the first hit only (limit), and turn the direction. |
| [Joints](https://silbaram.github.io/ferrum2d/?example=joints) | Compare joints in a machine workshop: a pendulum, a sign on two ropes, motor-driven gears, a seesaw, and a rail elevator with a counterweight. |
| [High-speed Collision](https://silbaram.github.io/ferrum2d/?example=fast-collisions) | In a glass test lab, see from each step's marks why faster balls skip thicker panes, and how continuous collision stops them. |
| [Physics ticks and interpolation](https://silbaram.github.io/ferrum2d/?example=physics-ticks) | On an arcade air hockey table, run the physics at 10, 30, or 60 Hz and turn display interpolation on and off. Compare each puck's tick positions with the still frames, the biggest jump, and the draw lag read from the render commands. |
| [Stacking and contacts](https://silbaram.github.io/ferrum2d/?example=stacking) | Stack wooden and steel crates on a platform scale as a column, a pyramid, or a leaning stack, and see the contact points the engine finds, the solver's force arrows, and the mass the scale reads. Drop crates in and lift them out. |
| [Collision categories and masks](https://silbaram.github.io/ferrum2d/?example=collision-filters) | In a glass workshop's marble sorter, red, blue, and yellow marbles drop only through the glass gate of their color, green ones roll on to the end jar, and ghosts pass through everything and leave the room. Press a gate to change the color it lets through, and switch marble-to-marble collisions off and on. |
| [Impact effects](https://silbaram.github.io/ferrum2d/?example=impacts) | Drop or throw wooden, steel, and glass crates in a loading dock: only hard hits play each material's sound and debris. Change the impact threshold, the cooldown, and the sound. |
| [Rope bridge and chains](https://silbaram.github.io/ferrum2d/?example=rope-bridge) | See the joint loads across a plank bridge over a gorge, a crane chain, and a wooden puppet as colors, watch joints snap past a break limit, and change the rope slack. |
| [Vehicle](https://silbaram.github.io/ferrum2d/?example=vehicle) | Drive a loaded truck over a hill road on wheel motors (revolute joints) and suspension springs (prismatic joints). Change the motor power, top speed, spring stiffness, and cargo. |
| [Wind and buoyancy](https://silbaram.github.io/ferrum2d/?example=buoyancy) | In a harbor basin, a barrel, crate, log, ice block, and stone ball float or sink by density and drift in a fan's wind. Change the water density and wind; the example adds buoyancy, water drag, and wind every frame as continuous forces. |
| [Center of mass](https://silbaram.github.io/ferrum2d/?example=center-of-mass) | In a toy workshop, change the center of mass and the mass of a roly-poly toy and a loaded cart on a ramp, and compare standing back up with tipping over, shown with center marks and plumb lines. |
| [Rewind](https://silbaram.github.io/ferrum2d/?example=rewind) | Rewind a domino run on a science museum stand with runtime checkpoints and play it again: every body matches the record bit for bit at every tick, and the bell rings at the same time. Push a domino and the run parts from the record. |
| [Pixel resolution and snapping](https://silbaram.github.io/ferrum2d/?example=pixel-perfect) | A mountain railway at dusk: a train, clouds, and a water wheel at fractional speeds with snapping on and off, a slow camera pan, 160 × 96, 320 × 192, and 4:3 virtual screens with a letterbox color, and the cursor's virtual pixel with a pin. |
| [Pixel Post-Processing](https://silbaram.github.io/ferrum2d/?example=pixel-postprocess) | Color levels, dither, and scanlines on a lighthouse coast drawn at 320 × 192, with palette swaps for day, sunset, and night and palette cycling for the waves and stars. |
| [Sprite materials](https://silbaram.github.io/ferrum2d/?example=sprite-materials) | Layer per-texture team palettes, a hit flash on tap, 4-way, diagonal, and 8-way outlines with their color and draw calls, night, alarm, and fade color mixes with an amount, a pulse that changes the material every frame, and additive blending on four copies of one robot circling an arena, with a panel of the material values. |
| [Drawing many sprites](https://silbaram.github.io/ferrum2d/?example=mass-draw) | Compare draw calls for a swimming school of fish drawn from one atlas, from four textures grouped by kind, or from four textures mixed, on a strip of the draw commands. Change the fish count, and zoom in to see visible sprites drop as the engine skips what is off screen, with a map of the whole tank. |
| [Bitmap text](https://silbaram.github.io/ferrum2d/?example=text) | A station departure board in a pixel font, with a clock, a scrolling line, a label that rides the train, and a notice you write that shows fallback glyphs. Text size, color, alignment, tracking, line height, and shadow apply to every text, and the board lays out its rows and columns again for each size. |

Reset each experiment to compare again. In the Engine tab, pin the current readings to compare them with the values after a change.
For exact options, see the [shared references](../README.md#shared-detailed-references).
Give an agent [AI Game Development](ai-game-development.md) when you want a feature implemented in your game.

## Games and Studio

| Example | Open | What to try |
| --- | --- | --- |
| Top-down Shooter | [Play](https://silbaram.github.io/ferrum2d/?example=topdown-shooter) | Move, aim, fire, and survive enemy waves, with muzzle flashes, bursting drones, and scorch marks. |
| Platformer | [Play](https://silbaram.github.io/ferrum2d/?example=platformer) | Jump across ravines and ride a lift to the weather station, collecting star shards past a checkpoint flag, a spring pad, and a beetle to stomp. |
| Breakout | [Play](https://silbaram.github.io/ferrum2d/?example=breakout) | Bounce the ball to break bricks that take several hits around unbreakable steel, and catch falling capsules for a wide paddle, three balls, or a slow ball. |
| Pinball | [Play](https://silbaram.github.io/ferrum2d/?example=pinball) | Catch the ball with joint-motor flippers on a lighthouse-cove table and score off buoy bumpers, slingshots, and lane lamps, with three balls. |
| Catapult and Tower | [Play](https://silbaram.github.io/ferrum2d/?example=catapult) | Pull back the catapult's stone and let go to topple a sleeping timber tower: pots break on hard hits, tipping, or falls, and lantern cords on joints snap, with four stones. |
| Physics Lab | [Open](https://silbaram.github.io/ferrum2d/physics-sandbox/) | Choose a scenario and compare collisions, materials, and joints. |
| Little Garden of Light | [Play](https://silbaram.github.io/ferrum2d/pixel-art/) | Click to move, collect seeds, and compare pixel sources, normal lighting, and palettes. |
| 2D Lantern Garden | [Open Studio](https://silbaram.github.io/ferrum2d/studio/?scene=garden) | Compare editing, game preview, and play. |
| HD-2D Village | [Open Studio](https://silbaram.github.io/ferrum2d/studio/?scene=village) | Adjust a spatial scene, its camera, and lighting. |

See the [Simple User Guide](user-guide.md#edit-and-play-in-studio) for Studio controls and saving.

## Continue in your own project

[Run Your First Game](developer-quickstart.md) covers installation, play, and a small setting change.
Web examples use deployed development source and may differ from your installed release.
