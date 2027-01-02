# Turn your desk into a 6v6 game

[Play Last Atlas V5.9](https://last-atlas-v52-desk.vercel.app/v59/) · [Optional starter code](https://github.com/amitgangane/last-atlas-starter)

Film your desk for 30–60 seconds in steady light. Start above it, move slowly around both sides, then lower the camera to the height of a toy soldier. Keep objects still and include the same landmarks from several angles. Hide names, screens, photos and reflections before recording.

**Just have a video?** Attach it to a coding agent that can inspect video, edit files and run a browser. Paste the first prompt. Check the map preview before approving gameplay. If the laptop, mug or other cover is misplaced, point it out while the map is still easy to change.

**Want the original prompts?** The second section contains the original requests and a chronological prompt archive in my own words. Use them as an alternative to the first prompt. The finished game took multiple rounds of testing. The soldier model, animation files and desk footage are not included.

## Before you start

**Choose one route.** For a fresh project, use the combined prompt below. For an existing codebase, clone the starter and prepend “Work inside this starter. Keep the existing controls, tests and build commands. Show me the desk fit first.” The public starter has placeholder soldiers. The finished V5.9 game was refined manually over multiple versions.

**Run the starter locally.** Install Node.js 22 or later, npm and Python 3. Run each command on its own line in a terminal.

    git clone https://github.com/amitgangane/last-atlas-starter.git
    cd last-atlas-starter
    npm ci
    npm test
    npm start

Open http://localhost:8080 and press Deploy. Press V to change cameras. The optional local scan.html page provides a rough automatic map preview. For a closer fit, compare the video and map from above and from soldier height.

**Use your own assets.** Start with the included toy soldiers. For an animated replacement, check usage rights, rig and clips. In Blender, retarget your licensed animations to the same skeleton, remove root motion and attach the weapon to the hand. Export a self-contained GLB facing +Z with +Y up. Name the clips idle, run, crouch, fire, reload, throw, dive, hit and death. Place it at local/soldier.glb and restart npm start. The starter does not import separate FBX clips directly. Keep private assets out of Git and review the built files before sharing. See the [soldier guide](https://github.com/amitgangane/last-atlas-starter/blob/main/docs/SOLDIER.md).

**What I supplied.** One desk video, an initial soldier model, a replacement uniform model, two iPhone screenshots and animation files. The animation inputs included Basic Shooter Pack, Crouch To Stand, Crouch Walking, Dying, Firing Rifle, Left Strafing Jump, Rifle Aiming Idle, Run Forward and Strafe Right. Use your own equivalents.

**Check the result.** Match three landmarks in multiple frames. Shoot at a tall prop, then an exposed target. Move, aim and fire together. Pause and resume. Play a full round on your phone and record FPS and stutters. If something fails, send a screenshot with the steps to reproduce it. Review desk textures for private information before publishing.

## 1 · Copy this with your video

This reusable prompt combines the V5.9 features and asks the agent to create original soldiers. It works as a starting brief without a separate character download.

```text
I have attached one video of my desk. Build an original 3D miniature squad shooter that runs in a browser on iPhone and desktop. Work in the project files, run it and test it. Use the video as my only art input. Choose a short original name. Create all other necessary assets yourself.

Make my desk recognizable

Inspect the actual video before designing the map. Extract sharp, overlapping frames from different angles with timestamps. Correct orientation. Skip motion blur and redundant frames. Keep the footage local. Mask faces, reflections, screen content, mail, names and other identifying details before creating textures, previews or screenshots. Replace anything uncertain with a neutral surface. Never include the raw video in the game or repository.

Use camera tracking or structure from motion when possible. Fit a desk plane, estimate the camera poses and pick a visible object as a relative scale reference. If reconstruction fails, align frames using shared landmarks and a planar perspective transform. If you cannot decode the video, tell me exactly what failed and what input would unblock you. Do not invent a generic desk.

Build a top-down desk texture from aligned views. Remove object silhouettes and baked shadows using clean areas from other frames or nearby matching material. Rebuild each prominent object as simple 3D geometry. Preserve its real position, proportions, colors and orientation. Project the best masked views onto the visible faces. Use matching materials for unseen faces. Compare outlines against at least three separated frames where available. Correct floating, sliding or misaligned props. Save a privacy-safe fit comparison and label estimates. Show me the fit before building gameplay. Wait for my approval. Once approved, continue with the remaining steps.

Build the game

Use Three.js and a lightweight local build. Keep the real desk layout. Place two teams of six small original toy soldiers on opposite sides with readable team colors. Build them from reusable geometry with articulated limbs. Animate aiming, running, crouching, firing, reloading, throwing, diving, hits and falls. Keep hands aligned to weapon grips while aiming. Add soft contact shadows and warm evening light. Keep the action sharp.

Start with one fully playable team battle. First to 15 kills or the lead at 75 seconds wins the round. Resolve ties with sudden death. Swap sides each round and play best of three. Include respawns, a scoreboard, health, ammo, a timer, pause and replay. Let me control one soldier and take over any living teammate.

Give bots routes around real objects, line-of-sight checks, cover positions, flanking, grenade avoidance and squad rally orders. Let me order teammates to hold, follow or flank. Tall props block shots. Low props protect only the hidden body parts. Cast from the camera crosshair to select the target and check the muzzle path for obstructions. Show hit markers only for actual damage. Add recoil, enemy reactions and distinct original weapon sounds. Let soldiers crouch behind low cover and peek over it or around corners. Keep the exposed body, muzzle and hit detection in sync. Add positional audio relative to the current camera and an incoming damage indicator. Record a short rolling history. On death, pause the match for a skippable replay showing the actual attacker, weapon, shot or blast origin, damage and cover at impact. Resume automatically. Never invent a shot to explain a death.

Once the core match works, add a rifle, shotgun, machine gun, sniper and rocket launcher with different handling. Add grenades, a few explosive red barrels, a strike earned by five squad kills, short-lived sparks, smoke and scorch marks. Add Easy, Normal and Hard, local best scores and unlockable uniforms. Then add capture the flag, survival waves and a boss tank hunt on the same desk. Test each mode before moving on.

Controls

On phones use a left joystick and independent right-side swipe aiming. A swipe must never fire. Tap or hold lower-right Fire to shoot. Allow drag aiming while shooting. Add optional upper-right Fire, off by default, and adjustable swipe sensitivity in Pause → Customize. Save locally. Support simultaneous movement, aiming and firing. Tap open desk space to rally without confusing a swipe with a tap. Respect safe areas and clear stuck input on interruption.

On desktop use WASD, mouse aim without holding a button, click or hold to fire, R to reload, G for grenade, Q to cycle weapons and 1–6 to switch soldiers. V or a touch button switches between third person and overhead. Provide an installable web manifest, landscape layout and a usable rotation fallback. Start audio on a user gesture. Include an audio toggle. Use original music that builds near the end of each round.

Testing and delivery

Target 60 FPS on phones. Show an FPS counter. Batch static geometry, share meshes and materials, pool effects and reduce distant animation updates or particles before lowering resolution. Keep text and sights crisp. Add Auto, Smooth and Sharp graphics options, a live FPS counter and a pause readout for rendering resolution, average FPS and slow frames. Use soft contact shadows, subtle muzzle lighting and detailed close-up textures. Keep the background blur low.

Run full bot matches on both sides in each implemented mode. Report win rates and match lengths with sample counts. Check cover, hits, camera switching, respawn and replay. Test multi-touch, release and interruption with browser touch events. Inspect screenshots at small and large phone sizes and desktop. Fix overlaps and retest. Separate measured results from targets. Say plainly if you could not test on a physical phone.

Deliver runnable source, a built game, the fit comparison, a short player guide, asset credits and exact local launch instructions. Provide a local preview. Ask before publishing any imagery, code or game online. List unfinished features honestly.
```

## 2 · My original prompts

The wording below is from the build conversation, with formatting cleaned up. The first message is split into six steps so you can send them one at a time. Replace [your name] with your game title. Wait for the map preview after step 1. Skip step 3 unless you have your own licensed soldier model. The original message ended with “do this”.

Some follow-ups ask for a public link. Remove those requests unless you want to publish and have reviewed the imagery and asset permissions. Version numbers refer to my previous builds. Substitute your own. Performance and iPhone behavior are goals to test on your device.

### Step 1 · Reconstruct the desk

```text
Turn the desk in this video into a 3D game map for the browser.

- Pull sharp frames and recover the camera path (structure from
  motion, for example pycolmap).
- Find the desk surface and make a clean top-down texture of it
  with the objects removed.
- Fit a simple 3D shape to each object and check it against
  several frames. Then project the video onto those shapes.
- Blur anything private you can see.
- Show me the map in three.js with a camera I can turn.

No gameplay yet. Show me the fit before you go on.
```

### Step 2 · Build the first match

```text
Make this map a 6 v 6 toy soldier shooter called [your name].

- I control one soldier and can switch to any teammate.
- Tall objects block bullets. Low objects give partial cover.
- Soldiers find their own way around and look for cover.
- First to 15 kills or the lead after 75 seconds, best of three.
- Phone: joystick on the left, hold Fire on the right, automatic
  aim, tap the desk to send the squad.
- Computer: WASD, mouse aim, G for grenade.
- Easy, Normal and Hard.

It must run well on a phone. Test it at phone and desktop sizes
and give me a link I can open.
```

### Step 3 · Optional soldier model

```text
Use this model for every soldier. First check its size, skeleton,
animations and licence, and tell me what you find.

- Shrink it so a phone can load it, but keep the look.
- Recolour the uniform so the two teams are easy to tell apart.
- If it has no animations, build them in code: aim, run, kneel,
  reload, throw, dive, get hit and fall.
- Both hands must stay on the gun.
- Show me a sheet of every pose before you add it to the game.
- Credit the artist in the menu if the licence asks for it.
```

### Step 4 · Cinematic effects

```text
Make it feel like a film.

- Explosions with a fireball, smoke, sparks, flying debris, a
  shockwave and scorch marks that light up the desk.
- Red fuel barrels that explode when shot and set each other off.
- An airstrike that charges as my squad scores.
- Evening light and soft shadows.
- A camera sweep at the start of each round and a slow-motion
  close-up at the end.
- Sound for every weapon and blast, plus music that speeds up near
  the end. It must play on an iPhone in silent mode.
```

### Step 5 · Weapons and modes

```text
Give people a reason to keep playing.

- Five weapons that feel different: rifle, shotgun, machine gun,
  sniper and rocket launcher.
- Smarter soldiers that flank, cover each other, finish wounded
  enemies and dive away from grenades.
- Four modes: team battle, capture the flag, survival waves and a
  tank hunt with a boss tank.
- Best scores and uniforms to unlock.
```

### Step 6 · Playtesting

```text
Test the game like a player would.

- Run full matches of AI against AI in every mode on every map.
  Give me win rates and match lengths, then fix what is unfair.
- Try the touch controls with real touch events.
- Look at screenshots of every screen and fix what looks wrong.
- Measure how loud each sound is.
- Lower the quality automatically if the phone is slow.

Tell me plainly what you could not test.
```

## 3 · Build conversation archive

These are the follow-ups available in this conversation, including abandoned experiments and publishing requests. They rely on earlier replies, files and versions. Do not run the archive in order. Use section 1 to build your own game. For the Mixamo request, supply your own rigged soldier and compatible animation files.

### First map feedback

```text
they look little bit AI rendered the does not look real objects
```

### Approve gameplay

```text
looks better now go ahead and build the full 6v6 game on this map with the soldier model I gave you and all the features I mentioned
```

### Continue the build

```text
continue to work on it
```

### Exploration only · AR

```text
A real AR game on your phone: Build it in [Unity](https://unity.com/) with AR Foundation. It uses ARKit on iPhone and ARCore on Android to detect your desk or keyboard and place the soldiers on it. You'd control them with taps, and they'd shoot, take cover and blow things up live. The same Mixamo soldiers and Sketchfab tanks work here too. If you'd rather it run in a browser with no app install, use WebXR with three.js or Babylon.js.

just explore this idea do not jump on to build it
```

### Exploration only · LiDAR

```text
what would it take to get phase 1 running on my iPhone with the soldier model I gave you? can we do it without LiDAR? don't build it yet. we wont achevie all the phase at the same time but we can go step by step
```

### Return to the browser game

```text
let drop this idea and continue with our idea? is there room for improvements
```

### Third person and overhead

```text
let’s go ahead with V2 and start with the third person shooting experience. can we keep the overhead view as well and switch between the two?
```

### Camera bug

```text
switch camera is not working
```

### Mouse aiming

```text
my touch pad is working but for mouse have to click hold and then move to shoot
```

### Graphics research

```text
what about graphics? how can we improve it? is there any other tools that can be use to improve it?
```

### Blender comparison

```text
let’s go ahead with the Blender demo using my soldier model on the laptop keyboard and show me a side by side comparison with the current game before we make any changes
```

### Continue the comparison

```text
continue to work on it
```

### Graphics

```text
looks much better, let’s go ahead and bring these graphics into the game. keep the background blur low and make sure it still runs smoothly on my phone
```

### FPS counter

```text
can we add a small FPS counter so I can see how well it actually runs on my iPhone while playing?
```

### Roadmap

```text
now what are the next versions
```

### V3 comparison

```text
let’s go ahead with V3. keep the current version available so I can compare the two and make sure it still runs smoothly on my iPhone
```

### Public preview

```text
can you make think link public for now
```

### Next version

```text
let go to next version
```

### Squad commands

```text
let’s go ahead with V5, smarter soldiers and squad commands. keep V4 available so I can compare the two and make sure it still runs smoothly on my iPhone, also can you take a look at guns sounds or blasts sounds they dont sound realy
```

### Discarded map experiment

```text
let’s go ahead with V6 and start with the Keyboard Assault map. keep V5 available so I can compare the two and make sure it still runs smoothly on my iPhone. how are you gonna do this without AR
```

### Continue the experiment

```text
continue on it
```

### Return to the real desk

```text
NOPE NOPE this is changing whole point of my game like i just created it because i got an idea and wanted to make my table as a battle ground and which looks like my real table so drop this idea of v6
```

### Replacement soldier · GLB attached

```text
how can we make V5 look even closer to my real desk? would it help if I took more videos or photos of each object from different angles? also i want it to be more realistic game the movements of soldiers looks very and use this 3d soldier instead of old one
```

### Movement and damage

```text
let’s go ahead and improve the soldier movements while I get the photos of my desk. can you give me a link to try the new version on my iPhone and compare it with V5? i feel like my bullets are hitting but enemy is not dying.
```

### Optional Mixamo animations

```text
can we use Mixamo animations on this new soldier model to make the movements look more realistic? i want them to run, shoot and take cover like real soldiers without affecting the FPS on my iPhone. can you deploy it so that i can check it with public link on iphone
```

### V5.2 publication

```text
yes go ahead and publish V5.2 publicly on Vercel with my desk imagery and the new soldier model so I can try it on my iPhone
```

### Animation attachments

```text
these are mixamo and use these
```

### Hit feedback

```text
shooting exerience is not good few times i dont feel when i aim bullets are hitting '
```

### Shooting and recoil

```text
can we make shooting feel more realistic with better gun sounds, recoil and enemy reactions when they get hit? keep V5.4 available so i can compare the two on my iPhone. and i have tested it on iphone there i can not play it full screen also i can not make screen rotate horizontally which can enable me to feel real game
```

### Home Screen and landscape

```text
can we make it automatically open in full screen landscape and rotate it horizontally mode when i launch it from my iPhone home screen so it feels like a real game? and i think fps in mobile game is really low and blurry
```

### Two phone screenshots attached

```text
this is how it looks like on a phone
```

### Finish the game

```text
lets continue and try to finish the game
```

### Performance review

```text
what’s left to finish the game? can we get it running at a stable 60 FPS on my iPhone without making the graphics blurry?
```

### Independent aim

```text
moving button is there but for aim i have to hold a fire then slide to aim and then fire, what we can do i we can put a fire button for mobile on top right if it is possbile
```

### Custom controls and sharing

```text
remove that button, make customization option. and also push this code to github and its userguide if i post it on isnta gram i will ask them to comment it so that i can share full prompt and create a prompt to create a game with just video of desk and prompt
```

### Public starter project

```text
can we make the github repo public without the soldier model and add instructions on how people can use their own soldier model and desk video to create the game? also why the project structure is not proper?
```

### Separate experiment · automatic maps

```text
can we automate the desk reconstruction so people just upload a video of their desk and it automatically detects the objects and creates a playable 3D map without manually marking anything?

and one more thing. is this game live?
```

### Separate experiment · depth

```text
let’s go ahead with AI object detection, depth estimation and texture projection so it looks like my actual desk instead of boxes. test it with my desk video and give me a public link to try on my iPhone. how would you use AI here?
```

### Separate experiment · animated squad

```text
can we use my soldier model and Mixamo animations from V5.7.2 on this AI reconstructed desk? keep the model out of the public github repo and give me a link to try it on my iPhone. which AI model we can use to make that war filed(any desk or surface) accurate.
```

### Research · reconstruction

```text
let’s go ahead with Depth Anything 3 and SAM 2. test it with my desk video and give me a public link to compare with the current version on my iPhone. how much would the GPU server cost per scan?
```

### Pause research

```text
i think we should wait for a while let me get some information about VR and then we can work on it now just push the link of our game that we finalized version that code we pushed to our github
```

### Damage behind cover

```text
i am not able to understand how i am dying why am i dying when there is no bomb or granade or airstrike i am in cover i am still dying
```

### Continue debugging

```text
continue working on it
```

### Review

```text
is there any room for improvement for now?
```

### Kill cam and peeking

```text
let’s go ahead with V5.8, kill cam, dynamic cover and peeking and directional audio. keep the current version available so I can compare the two on my iPhone and give me a public link to try it
```

### V5.9 graphics and performance

```text
let’s go ahead with V5.9, improve the graphics and make sure we get stable 60 FPS on my iPhone without making it blurry. keep V5.8 available so I can compare the two and give me a public link to try it
```

### Release check

```text
I think we can deploy this version just see if there are no bugs
```

### Future research

```text
to make the version where we can take photo or video of our own desk and make it battle ground what are the best way to do it without any graphics downgrade or any other issue
```

### Sharing the guide

```text
now do one thing we will take a look at this after some research for now update the prompt file with exact prompts if they ask me for prompt in comments i can just use this file and send them
```

### Trailer request

```text
can you make a video of this game like from normal video to battlefield with all these?
```

### Recording tools

```text
what tools you used to record the video of this game
```

## 4 · Bonus recording prompt

This new prompt explains how to film your own game. Save the original desk footage and a local working build first.

```text
Create a 21-second vertical trailer from my original desk video and my working browser game. Keep production code unchanged. Use a local capture build with a repeatable bot match and a separate cinematic camera. Match a real video frame to the 3D map using the desk landmarks. Mask identifying details.

At 0–3 seconds show the real desk. At 3–6 seconds wipe into the matching 3D view and descend toward the keyboard. At 6–8 seconds track a soldier. At 8–14 seconds cut between real combat, a barrel blast and a close-up. At 14–17 seconds show an airstrike from above. Finish with the game title and a comment invitation. Only show features that work in my build.

Render 630 frames at 1080 × 1920, 30 FPS, using Three.js and Playwright in Chrome or an equivalent local setup. Capture shot and explosion times from the game. Mix only audio I have permission to use. Keep speech clear, leave room for captions, and export H.264 MP4 with AAC stereo plus a silent preview. Verify the full file decodes and review the cuts. Keep everything local until I approve publication.
```
