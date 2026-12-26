import { Canvas } from "@react-three/fiber";
import { OrbitControls, RoundedBox, useTexture } from "@react-three/drei";
import { SRGBColorSpace } from "three";
const oak = "#a66c34",
  cream = "#f8eee0",
  metal = "#493b30";
function piece(
  x,
  y,
  z,
  width,
  height,
  depth,
  color,
  r = 0.018,
  texture = null,
) {
  return (
    <RoundedBox
      position={[x, y, z]}
      args={[width, height, depth]}
      radius={r}
      smoothness={2}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial color={color} map={texture} roughness={0.78} />
    </RoundedBox>
  );
}
function Interior({ d }) {
  const grain = useTexture("/operations/oak-color.jpg");
  grain.colorSpace = SRGBColorSpace;
  const sofa = d.furniture === "Sofa",
    warm = d.lighting === "Warm";
  return (
    <>
      <hemisphereLight
        intensity={warm ? 1.45 : 1.8}
        color={warm ? "#ffebd1" : "#e4f6ff"}
        groundColor="#c9aaa1"
      />
      <directionalLight
        position={[3, 7, 4]}
        color={warm ? "#ffe6ba" : "#ffffff"}
        intensity={2.4}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      />
      <pointLight
        position={[-0.6, 2.35, -0.74]}
        intensity={4.1}
        color={warm ? "#ffab52" : "#8cbaff"}
      />
      {piece(0, -0.105, 0, 5.16, 0.2, 4.16, oak)}
      {Array.from({ length: 12 }, (_, i) => (
        <group key={i}>
          {piece(
            0,
            0,
            -2 + (i + 0.5) / 3,
            5,
            0.04,
            0.328,
            d.flooring === "Oak" ? "white" : i % 2 ? "#e6e4e2" : "#eeeae5",
            0.002,
            d.flooring === "Oak" ? grain : null,
          )}
        </group>
      ))}
      {piece(-2.54, 1.28, 0, 0.09, 2.56, 4.14, d.wall)}
      {piece(0, 1.28, -2.04, 5.14, 2.56, 0.09, d.wall)}
      {piece(-2.47, 0.09, 0, 0.06, 0.16, 4, cream)}
      {piece(0, 0.09, -1.97, 5, 0.16, 0.06, cream)}
      {piece(-0.35, 0.03, 0.08, 3.3, 0.018, 2.44, "#e4d5ba", 0.006)}
      {[-1, 0, 1].map((n, i) => (
        <group key={n} position={[n * 0.86 - 0.35, 1.54, -1.935]}>
          {piece(0, 0, 0, 0.7, 0.94, 0.09, metal)}
          {piece(0, 0, 0.05, 0.63, 0.87, 0.025, cream)}
          <mesh position={[0, 0.11, 0.075]}>
            <circleGeometry args={[0.186, 48]} />
            <meshStandardMaterial
              color={["#df875e", "#37705c", "#dba648"][i]}
            />
          </mesh>
          {piece(0, -0.22, 0.08, 0.42, 0.06, 0.02, metal)}
        </group>
      ))}
      {Array.from({ length: 9 }, (_, i) => (
        <group key={i}>
          {piece(-2.47, 1.33, -1.83 + i * 0.195, 0.09, 2.42, 0.11, oak)}
        </group>
      ))}
      {[-0.32, 0, 0.32].map((x, i) => (
        <group key={i} position={[1.2 + x, 0, -1.32]}>
          {piece(0, 2.4, 0, 0.015, 0.54, 0.015, metal)}
          <mesh position={[0, 2.12 - i * 0.08, 0]}>
            <sphereGeometry args={[0.15, 20, 20]} />
            <meshStandardMaterial
              emissive={warm ? "#ffcb7c" : "#dbeaff"}
              color={cream}
            />
          </mesh>
        </group>
      ))}
      <group position={[(d.x - 33) * 0.05, 0.02, (d.y - 40) * 0.04]}>
        {[-0.71, 0.71].flatMap((x) =>
          [-0.3, 0.3].map((z) => (
            <group key={x + "," + z}>
              {piece(
                x,
                sofa ? 0.11 : 0.36,
                z,
                0.06,
                sofa ? 0.22 : 0.72,
                0.06,
                metal,
              )}
            </group>
          )),
        )}
        {sofa ? (
          <>
            {piece(0, 0.26, 0, 1.7, 0.25, 0.79, "#265347", 0.065)}
            {[-1, 1].map((j) => (
              <group key={j}>
                {piece(j * 0.76, 0.435, 0, 0.18, 0.37, 0.8, "#386b5a", 0.07)}
                {piece(
                  j * 0.33,
                  0.406,
                  0.085,
                  0.65,
                  0.146,
                  0.565,
                  "#4c816c",
                  0.055,
                )}
                {piece(
                  j * 0.33,
                  0.572,
                  -0.288,
                  0.652,
                  0.47,
                  0.216,
                  "#3e705f",
                  0.076,
                )}
              </group>
            ))}
            {piece(-0.49, 0.624, -0.059, 0.32, 0.322, 0.17, "#efb76e", 0.067)}
          </>
        ) : (
          <>
            {piece(0, 0.765, 0, 1.68, 0.092, 0.78, oak, 0.024, grain)}
            {piece(0, 0.965, -0.2, 0.04, 0.32, 0.035, metal)}
            {piece(0, 1.203, -0.2, 0.82, 0.46, 0.053, metal)}
            {piece(0, 1.21, -0.167, 0.756, 0.403, 0.019, "#a1c7bc")}
            {piece(0, 0.824, 0.128, 0.56, 0.026, 0.17, cream)}
          </>
        )}
      </group>
    </>
  );
}
export default function RoomView({ d }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [4.8, 4.9, 6.4], fov: 38 }}
      frameloop="demand"
    >
      <Interior d={d} />
      <OrbitControls
        target={[0, 0.78, 0]}
        minDistance={4}
        maxDistance={13}
        enablePan={false}
        minAzimuthAngle={0.01}
        maxAzimuthAngle={1.53}
        maxPolarAngle={1.52}
      />
    </Canvas>
  );
}
