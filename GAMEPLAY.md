# Afterlight — Hide & Seek

Blackpine Lookout is a 168-metre-square forest with five districts, six cabins and a climbable lookout. You start in third person. Open **My hiker** to choose your skin tone, hairstyle and jacket. The game uses WebGL for its detailed environment, with a lighter canvas view available on devices without WebGL 2.

## Ashwick Flats

Use **Change map** on the title screen or choose **Ashwick Flats** under **Game map** in Practice solo or Create room. Friends who join use the host’s map.

There are three floors, numbered 101–108, 201–208 and 301–308. Each room has a wardrobe and a desk, trunk or cabinet. Approach the front of the furniture and tap **Hide** or press **F**. Seekers can inspect the same furniture. The 48 hiding places each hold one player.

Follow the red carpet to the north stairs between floors 1 and 2, or the south stairs between floors 2 and 3. Tap the stair prompt or press **F** to change floors. The round menu includes a floor plan with an orange dot for your position. Select a different floor to preview it. Tags cannot cross floors or closed doors.

## Play with friends

Choose **Create room**. Copy the invite link or share the six-character code. A friend can also select **Join room** and enter the code. The host picks day or night and can start once there are 2 to 20 players, including the host. Players can join in the lobby between rounds.

The seeker counts for 25 seconds. Hiders can crouch behind cover, use the lookout, or enter marked cupboards, crates, desks, tents, cars and lockers. Blackpine Lookout has 50 hiding places for one player each. The trail map marks 18 hollow pines with amber triangles. Look for two amber bands, approach from any side and tap **Hide** or press **F**. The six oak barrels also work from any side. Approach the six log stacks and five fern thickets from the front. Use **Leave** to step back out. After the count, the seeker has three minutes to find everyone. Close in, face a visible hider and tag them. Use the interact prompt at a hiding place to inspect its contents. If no visible hider is in reach, Tag also checks nearby cover. Walls, solid trunks and closed doors block direct tags. Caught players spectate and can switch whom they follow. If anyone stays hidden when time runs out, the hiders win. The seeker rotates between rounds.

**Practice solo** works without a room or microphone. Choose your role and lighting. A practice seeker can skip the count or request a hint. The pause menu stops the practice clock. An online room shares one clock and keeps running.

## Live minimap

The white arrow points the way you are looking. North stays at the top, and dots trace your recent steps. The map follows the player you are watching in spectator mode. It never shows the other players.

Tap the minimap or press **M** to open the full map. Choose a floor indoors and tap a location to set a private blue waypoint. When the destination is on another floor, the marker gives the direction and distance to the next staircase. After you arrive, the waypoint clears. You can also use **Clear waypoint** on the full map. The gold marker belongs to the exit in Last Light. Green squares mark travel points.

The round menu includes **Show minimap**. Your choice is saved on this device.

## Controls

Open **Round menu** during play and choose **Smooth**, **Auto**, **High detail** or **Lite** under **Graphics**. Smooth is the initial setting for touch devices. It reduces rendering resolution, grass and shadow work. Auto balances frame rate and detail. High detail gives extra resolution to large displays. Lite uses the simpler 3D software renderer. Try this if WebGL is slow or unavailable. It keeps animated shadows, swinging interior doors and close-up perspective on props, with simplified lighting and reflections. All four preserve the same player speed and collisions. Turn on **Show FPS** to view your current frame rate. Under **Camera**, choose **Right shoulder**, **Centered** or **Left shoulder** for the third-person view. Your choices are saved on this device. In tight spaces the shoulder camera moves inward to keep the hiker visible. Lite limits vertical tilt near the ground and sky to keep the scene within the rendering area.

| Action | PC | Touchscreen |
| --- | --- | --- |
| Move and look | WASD to move. Drag or click for mouse look. Arrow keys also work. | Move with the left stick. Drag the scene to look. |
| Run | Hold Shift | Push the stick to the edge |
| Jump or crouch | Space to jump. C toggles crouch. | Jump and crouch buttons |
| Use a door, hide, leave cover or inspect | F when prompted | Tap the interaction prompt |
| Tag a nearby hider | E | Target button |
| Text or voice | T opens room chat. Enable the microphone, then hold V to talk. | Open Room chat, enable the microphone, then hold Talk. |
| Map and view | M opens or closes the map. B changes the camera. | Tap the minimap to open the map. Open the round menu for camera controls. |
| Pause or return | Esc | Pause button |

If your device hides the joystick, open the round menu and choose **Show joystick**. Drag past the rim to keep running. You can turn the camera with a second finger. The seeker stays still during the countdown.

## Room communication

Room text chat works in the lobby and during play. During a round, spectators have a separate channel. The microphone is off until you enable it and give the browser permission. Audio is captured while you hold Talk. Voice fades with distance and stops beyond 20 metres. The seeker cannot listen to hiders during the count. The game briefly buffers encoded audio for live playback. Leaving the room turns off microphone access.

## Development and checks

Run `npm ci`, then `node scripts/bundle-game.mjs` after changing client modules. Run `node --test tests/*.test.mjs` for the game, movement, camera, room, communication and asset checks. The client uses Three.js, Web Audio and an AudioWorklet. The server uses the Vinext worker and the D1 binding named `DB`. Apply all five tracked migrations in numeric order for a new local database as described in README.md. Character and audio credits ship under `public/avatars` and `public/audio`.

## Forest equipment and looking out

Tap **Run** or press **R** to toggle running. Holding Shift and pushing the joystick to the edge also work. **Headlamp** (L) lights the way ahead. **Binoculars** (Z) zoom your view. The headlamp switches off when you enter cover.

From a hiding place, **Watch seeker** (P) follows a nearby seeker moving in front of the opening while the path is clear. Drag or swipe to look around independently. Tap **Watch seeker** again to follow. You stay hidden until you leave or the seeker inspects the spot.

Both players should turn on voice. Hold Talk, or close the chat and hold V, while speaking. The line under the button indicates the microphone input level. Release to mute. Switching away from the game disconnects the mic.
