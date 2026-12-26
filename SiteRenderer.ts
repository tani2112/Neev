import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { areas, zoneAt, type View } from "./siteModel";

const dir = new T.Vector3(0.544, 0.7, 0.839).normalize();
const right = new T.Vector3()
  .crossVectors(new T.Vector3(0, 1, 0), dir)
  .normalize();
const up = new T.Vector3().crossVectors(dir, right);
const root = "/operations/";

// Use the Cycles light field on the actual site surfaces in the fixed-angle
// view. Visit unlocks rotation and swaps to the local, relit PBR surfaces.
export async function createSite(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: false,
    powerPreference: "low-power",
  });
  const context = renderer.getContext();
  const debug = context.getExtension("WEBGL_debug_renderer_info");
  const software =
    debug &&
    /swiftshader|llvmpipe/i.test(
      context.getParameter(debug.UNMASKED_RENDERER_WEBGL),
    );
  const textures = new T.TextureLoader();
  const [{ scene: model }, atlas] = await Promise.all([
    new GLTFLoader().loadAsync(root + "palm-heights.glb"),
    textures.loadAsync(root + "atrium.webp"),
  ]);
  atlas.colorSpace = T.SRGBColorSpace;
  const world = new T.Scene();
  const cam = new T.OrthographicCamera(-18, 18, 12, -12, 0.1, 155);
  cam.position.copy(dir).multiplyScalar(55);
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();
  const matrix = new T.Matrix4().multiplyMatrices(
    cam.projectionMatrix,
    cam.matrixWorldInverse,
  );
  const baked = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { atlas: { value: atlas }, bakeProjection: { value: matrix } },
    vertexShader: `uniform mat4 bakeProjection;
    varying vec2 loc;
    void main(){
      vec4 pos=modelMatrix*vec4(position,1.);
      loc=(bakeProjection*pos).xy*.5+.5;
      gl_Position=projectionMatrix*viewMatrix*pos;
    }`,
    fragmentShader: `uniform sampler2D atlas;
    varying vec2 loc;
    void main(){
      gl_FragColor=texture2D(atlas,loc);
      #include <colorspace_fragment>
    }`,
  });
  const items: { mesh: T.Mesh; surface: T.MeshStandardMaterial }[] = [];
  const maps = new Map<string, T.Texture>();
  const materials = new Set<T.MeshStandardMaterial>();
  model.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const surface = o.material as T.MeshStandardMaterial;
    items.push({ mesh: o, surface });
    materials.add(surface);
    o.material = baked;
    o.castShadow = o.receiveShadow = true;
    surface.flatShading = true;
  });
  const sun = new T.DirectionalLight(0xffe2b7, 2.5);
  const sky = new T.HemisphereLight(0xfff7ee, 0xe6d3c1, 1.48);
  sun.position.set(-10, 9, 3);
  sun.castShadow = true;
  const res = software ? 768 : 2048;
  sun.shadow.mapSize.set(res, res);
  Object.assign(sun.shadow.camera, {
    left: -17,
    right: 17,
    top: 17,
    bottom: -17,
    near: 0.1,
    far: 44,
  });
  sun.shadow.bias = software ? -0.00155 : -0.00086;
  sun.shadow.normalBias = 0;
  renderer.shadowMap.type = software ? T.BasicShadowMap : T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  world.background = new T.Color("#e5dbc9");
  world.add(model, sun, sky);
  let orbit = false,
    w = 0,
    h = 0,
    disposed = false;
  let loaded = 0;
  function materialMaps() {
    for (const m of materials) {
      const id = m.name.toLowerCase();
      if (!["oak", "limestone"].includes(id)) continue;
      const map = (type: string) => {
        const key = id + "-" + type;
        if (!maps.has(key)) {
          const tex = textures.load(root + key + ".jpg", () => {
            if (++loaded === 6 && !disposed && orbit)
              renderer.render(world, cam);
          });
          tex.flipY = false;
          tex.wrapT = tex.wrapS = T.RepeatWrapping;
          if (type === "color") tex.colorSpace = T.SRGBColorSpace;
          maps.set(key, tex);
        }
        return maps.get(key)!;
      };
      m.color.set("#ffffff");
      m.map = map("color");
      m.normalMap = map("normal");
      m.roughnessMap = map("roughness");
      m.roughness = 1;
      m.normalScale.set(0.35, 0.35);
      m.needsUpdate = true;
    }
  }
  materialMaps();
  const ray = new T.Raycaster();
  return {
    software,
    render(
      view: View,
      pixels: number,
      angle: number | null,
      width: number,
      height: number,
    ) {
      if (width !== w || height !== h || orbit !== (angle !== null)) {
        w = width;
        h = height;
        renderer.setPixelRatio(
          software && angle !== null ? 0.72 : Math.min(1.5, devicePixelRatio),
        );
        renderer.setSize(w, h, false);
      }
      if (orbit !== (angle !== null)) {
        orbit = angle !== null;

        for (const { mesh, surface } of items)
          mesh.material = orbit ? surface : baked;
        renderer.shadowMap.enabled = orbit;
        renderer.shadowMap.needsUpdate = orbit;
      }
      const a = areas[view.area];
      const target = orbit
        ? new T.Vector3(a.x, 0.89, -a.y)
        : right.clone().multiplyScalar(view.x).addScaledVector(up, -view.y);
      const direction = orbit
        ? dir.clone().applyAxisAngle(new T.Vector3(0, 1, 0), angle!)
        : dir;
      cam.position.copy(target).addScaledVector(direction, 55);
      cam.lookAt(target);
      cam.left = -w / (pixels * 2);
      cam.right = -cam.left;
      cam.top = h / (pixels * 2);
      cam.bottom = -cam.top;
      cam.updateProjectionMatrix();
      renderer.render(world, cam);
    },
    pick(x: number, y: number) {
      ray.setFromCamera(new T.Vector2(x * 2 - 1, 1 - y * 2), cam);
      const hit = ray.intersectObject(model, true)[0];
      if (hit) return zoneAt(hit.point.x, -hit.point.z);
    },
    dispose() {
      disposed = true;
      for (const { mesh } of items) mesh.geometry.dispose();
      for (const m of materials) m.dispose();
      for (const map of maps.values()) map.dispose();
      sun.shadow.dispose();
      atlas.dispose();
      baked.dispose();
      renderer.dispose();
    },
  };
}
