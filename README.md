# Night Panther

## Run
    python -m http.server 8000
Open http://localhost:8000 (internet needed for Three.js and fonts). Opening index.html directly will not work.

## Character model (not included)
Put it at `models/panther.glb`.
- Rigged full-body humanoid, binary GLB, textures embedded
- Animation clips with names containing: Idle, Walk, Run, Pose (or Action)
- Walk and Run exported "In Place"
- Eye mesh or material name containing "eye" (for the glow)
- About 30k-60k triangles, 2K textures, under 15 MB for mobile

### One way to make it
1. Get a panther-style armored suit model whose licence allows your use (Sketchfab, CGTrader, or commission one). Avoid ripped film or game assets.
2. Rig it and download the four animations with Mixamo.
3. In Blender, import the FBX files, keep one armature, name each action, export as glTF Binary.
4. Optional compression: `npx @gltf-transform/cli optimize in.glb panther.glb --compress meshopt --texture-size 2048`

## Files
- index.html / style.css: sections and glass UI
- js/main.js: renderer, lights, bloom, camera shots, controls
- js/city.js: towers, platform, floor, pylons, particles
- js/character.js: GLB loading, AnimationMixer, suit glow shader

## Controls
Scroll moves the camera. Drag turns the hero. +/- zooms. "Explore freely" enables OrbitControls.
