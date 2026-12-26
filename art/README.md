# Palm Heights open-roof model

The meshes, materials, icon and renders are original Neev assets. No third-party model, scan, photograph or texture was imported. The supplied screenshot was a composition reference and is not distributed. The local files under public/operations and public/neev.svg may be used, modified and redistributed with the app. There are no model or texture attribution requirements.

- surfaces.py synthesizes seamless grain, stone colour, tangent-space normals and roughness with seeded noise. The six JPEG maps serve both Cycles and Three.js.
- courtyard.py constructs individual blades, planting, joinery, furniture, street frontage, paving and lighting from geometry. export_glb.py writes palm-heights.glb with indexed millimetre geometry, UVs, material names and KHR_mesh_quantization. SiteRenderer.ts binds the maps from the same directory.
- atrium.webp is a camera-projected lighting bake of that geometry. An orthographic camera can translate and zoom without changing the projection. The browser uses the same plate while loading or without WebGL. Visit switches to a freely rotatable, directly lit GLB. The interactive orbit and baked view have different shadows and reflections.
- map.png is a second transparent render with surrounding context disabled.

## Rebuild art only

Prebuilt assets are included. The web build needs only npm. To regenerate from the repository root, use Blender 4.3, Python with NumPy, Pillow and SciPy, ImageMagick and the Intel Open Image Denoise 2.3 CLI. These tools are not bundled. Set OIDN to the full path to oidnDenoise. The scripts use a sibling scratch directory for intermediate renders.

```sh
mkdir -p ../scratch public/operations
python art/surfaces.py
MODEL=1 blender -b -t 2 --python-exit-code 1 -P art/courtyard.py
MINI=1 blender -b -t 2 --python-exit-code 1 -P art/courtyard.py
bash art/render.sh
```
