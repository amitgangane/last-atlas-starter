# Use your own soldier

1. Choose a character you have permission to use. In Blender, orient it upright with feet on the floor. Export a single glTF Binary file (.glb) with embedded textures. The exported character should face +Z with +Y up. Include the weapon on the hand bone if you want it visible. The game does not attach a gun to imported models.
2. For animation, use a rigged character and export in-place clips on that same rig. Name the exported clips idle, run, crouch, fire, reload, throw, dive, hit and death. Names are case insensitive. Avoid root motion because the game moves the soldier. No separate FBX files or automatic retargeting are supported.
3. Create a local folder in the project root and save the file as `local/soldier.glb`. Use a self-contained file with no external URLs, Draco, Meshopt or KTX2 dependencies.
4. Run `npm run build` and confirm the output says “custom soldier”. Start with `npm start`. Switch soldiers and views, sprint and fire. Look for sliding feet, backwards movement or clipped weapons.

The loader normalizes height, centers the feet and clones the skeleton for each soldier. A colored marker identifies the team. Missing clips fall back to idle or simple transforms. A static model cannot perform articulated running. Use modest meshes and shared 1K textures because twelve soldiers can appear together.

If the character faces backwards, rotate it 180 degrees around its vertical axis in Blender and export again. If loading fails, inspect the browser console and check the export. Move the GLB outside local and rebuild to restore the toy soldiers. Add any required artist credits to public/Credits.txt before distribution.
