# Turn my desk video into a playable game

I have attached one video of my desk. Build an original 3D miniature squad shooter that runs in a browser on iPhone and desktop. Work in the project files, run it and test it. Use the video as my only art input. Choose a short original name. Create all other necessary assets yourself.

## Make my desk recognizable

Inspect the actual video before designing the map. Extract sharp, overlapping frames from different angles with timestamps. Correct orientation. Skip motion blur and redundant frames. Keep the footage local. Mask faces, reflections, screen content, mail, names and other identifying details before creating textures, previews or screenshots. Replace anything uncertain with a neutral surface. Never include the raw video in the game or repository.

Use camera tracking or structure from motion when possible. Fit a desk plane, estimate the camera poses and pick a visible object as a relative scale reference. If reconstruction fails, align frames using shared landmarks and a planar perspective transform. If you cannot decode the video, tell me exactly what failed and what input would unblock you. Do not invent a generic desk.

Build a top-down desk texture from aligned views. Remove object silhouettes and baked shadows using clean areas from other frames or nearby matching material. Rebuild each prominent object as simple 3D geometry. Preserve its real position, proportions, colors and orientation. Project the best masked views onto the visible faces. Use matching materials for unseen faces. Compare outlines against at least three separated frames where available. Correct floating, sliding or misaligned props. Save a privacy-safe fit comparison and label estimates. Continue into the playable build.

## Make it fun

Use Three.js and a lightweight local build. Keep the real desk layout. Place two teams of six small original toy soldiers on opposite sides with readable team colors. Build them from reusable geometry with articulated limbs. Animate aiming, running, crouching, firing, reloading, throwing, diving, hits and falls. Keep hands aligned to weapon grips while aiming. Add soft contact shadows and warm evening light. Keep the action sharp.

Start with one fully playable team battle. First to 15 kills or the lead at 75 seconds wins the round. Resolve ties with sudden death. Swap sides each round and play best of three. Include respawns, a scoreboard, health, ammo, a timer, pause and replay. Let me control one soldier and take over any living teammate.

Give bots routes around real objects, line-of-sight checks, cover positions, flanking, grenade avoidance and squad rally orders. Tall props block shots. Low props protect only the hidden body parts. Cast from the camera crosshair to select the target and check the muzzle path for obstructions. Show hit markers only for actual damage. Add recoil, enemy reactions and distinct original weapon sounds.

Once the core match works, add a rifle, shotgun, machine gun, sniper and rocket launcher with different handling. Add grenades, a few explosive red barrels, a strike earned by five squad kills, short-lived sparks, smoke and scorch marks. Add Easy, Normal and Hard, local best scores and unlockable uniforms. Then add capture the flag, survival waves and a boss tank hunt on the same desk. Test each mode before moving on.

## Make the controls feel right

On phones use a left joystick and independent right-side swipe aiming. A swipe must never fire. Tap or hold lower-right Fire to shoot. Allow drag aiming while shooting. Add optional upper-right Fire, off by default, and adjustable swipe sensitivity in Pause → Customize. Save locally. Support simultaneous movement, aiming and firing. Tap open desk space to rally without confusing a swipe with a tap. Respect safe areas and clear stuck input on interruption.

On desktop use WASD, mouse aim without holding a button, click or hold to fire, R to reload, G for grenade, Q to cycle weapons and 1–6 to switch soldiers. V or a touch button switches between third person and overhead. Provide an installable web manifest, landscape layout and a usable rotation fallback. Start audio on a user gesture.

## Test and deliver

Target 60 FPS on phones. Show an FPS counter. Batch static geometry, share meshes and materials, pool effects and reduce distant animation updates or particles before lowering resolution. Keep text and sights crisp.

Run full bot matches on both sides in each implemented mode. Report win rates and match lengths with sample counts. Check cover, hits, camera switching, respawn and replay. Test multi-touch, release and interruption with browser touch events. Inspect screenshots at small and large phone sizes and desktop. Fix overlaps and retest. Separate measured results from targets. Say plainly if you could not test on a physical phone.

Deliver runnable source, a built game, the fit comparison, a short player guide, asset credits and exact local launch instructions. Provide a local preview. Ask before publishing any imagery, code or game online. List unfinished features honestly.
