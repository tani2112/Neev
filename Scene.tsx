import React from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, ContactShadows } from "@react-three/drei";
import { colors } from "./data";
const range = (n) => Array.from({ length: n }, (_, i) => i);
const cream = "#fff6e5",
  wood = "#b67242",
  metal = "#274249",
  gold = "#ffa61b";
function b(x, y, z, w, h, d, c, r = 0) {
  return (
    <mesh position={[x, y, z]} rotation={[0, 0, r]} castShadow receiveShadow>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial color={c} />
    </mesh>
  );
}
function tree(x, z, s = 1) {
  return (
    <group position={[x, 0, z]} scale={s}>
      {b(0, 0.5, 0, 0.13, 1, 0.13, wood)}
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          position={[i * 0.31 - 0.3, 1.3 + (i % 2) * 0.45, 0]}
          scale={[0.52, 0.83, 0.53]}
          castShadow
        >
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial
            flatShading
            color={["#537855", "#81a457", "#456555"][i]}
          />
        </mesh>
      ))}
    </group>
  );
}
function Crane() {
  return (
    <group position={[-5, 0, -2]}>
      {range(14).map((i) => (
        <group key={i}>
          {b(-0.34, i + 0.5, 0, 0.09, 1, 0.12, gold)}
          {b(0.34, i + 0.5, 0, 0.09, 1, 0.12, gold)}
          {b(0, i, 0, 0.75, 0.08, 0.12, gold)}
          {b(0, i + 0.5, 0, 0.07, 1.18, 0.1, gold, i % 2 ? 0.6 : -0.6)}
        </group>
      ))}
      {b(3, 12, 0, 14, 0.15, 0.52, gold)}
      {b(3, 12.7, 0, 14, 0.1, 0.12, gold)}
      {range(14).map((i) => (
        <group key={i}>
          {b(i - 3.5, 12.35, 0, 0.08, 1.21, 0.1, gold, i % 2 ? 0.96 : -0.96)}
        </group>
      ))}
      {b(4, 13.35, 0, 8.1, 0.043, 0.04, metal, -0.16)}
      {b(-1.6, 13.35, 0, 3.5, 0.04, 0.04, metal, 0.38)}
      {b(-3.4, 11.55, 0, 1, 0.9, 0.85, metal)}
      {b(0.73, 11.5, 0, 0.84, 1, 1, cream)}
      {b(0.73, 11.6, 0.51, 0.73, 0.62, 0.04, metal)}
      {b(9, 11, 0, 0.03, 2, 0.03, metal)}
      {b(9, 10, 0, 0.26, 0.38, 0.25, gold)}
    </group>
  );
}
function Level({ floor, p, hero, split, children, onClick }) {
  const ref = React.useRef<any>(null);
  const rise = (floor - 1) * (split ? 3 : 1.85);
  const part = hero ? Math.min(1, Math.max(0, (p - 9 * (floor - 1)) / 62)) : 1;
  const y = rise + (hero ? (floor - 1) * (1 - part) * 0.37 : 0);
  const x = hero ? (floor % 2 ? 1 : -1) * (1 - part) * 0.62 : 0;
  const initial = React.useRef([x, y, 0] as [number, number, number]);
  useFrame(({ invalidate }, dt) => {
    const group = ref.current;
    const decay = matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 1
      : 1 - Math.exp(-10 * Math.min(dt, 0.08));
    group.position.y += (y - group.position.y) * decay;
    group.position.x += (x - group.position.x) * decay;
    if (Math.abs(y - group.position.y) + Math.abs(x - group.position.x) > 0.001)
      invalidate();
  });
  return (
    <group ref={ref} position={initial.current} onClick={onClick}>
      {children}
    </group>
  );
}
export default function Scene({
  levels,
  night,
  select,
  split,
  zoom,
  hero,
}: any) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{
        position: [14, 14, 23],
        fov: hero ? 42 : 43,
        zoom: zoom * (split ? 0.8 : 1),
      }}
      frameloop="demand"
    >
      <hemisphereLight
        intensity={night ? 0.6 : 1.75}
        color="#fffaff"
        groundColor="#e9c4a4"
      />
      <directionalLight
        castShadow
        position={[8, 18, 7]}
        intensity={night ? 0.65 : 2.25}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={16}
        shadow-camera-bottom={-10}
      />
      <group position={[0, -6.4, 0]}>
        {b(0, -0.32, 0, 14, 0.55, 11, "#c2b296")}
        {b(0, -0.04, 0, 14, 0.16, 11, "#e6dfcc")}
        {b(0, 0.04, 4.3, 13, 0.08, 1.8, "#98ac75")}
        {b(0, 0.09, 4, 2, 0.09, 3, cream)}
        {[-6, -4.7, -3.5, 3, 4.5, 6].map((x, i) => (
          <group key={i}>
            {tree(x, 4, i % 2 ? 0.82 : 1.25)}
            {tree(6, x * 0.52, 1.3)}
          </group>
        ))}
        <Crane />
        {levels.map(
          ({ floor, state, p }) =>
            (p > 0 || (!hero && state === "Delayed")) && (
              <Level
                key={floor}
                {...{ floor, p, hero, split }}
                onClick={(e) => {
                  e.stopPropagation();
                  select(floor);
                }}
              >
                {b(0, 0.12, 0, 9, 0.24, 6.6, hero ? cream : colors[state])}
                {b(
                  0,
                  0.12,
                  3.31,
                  9,
                  hero ? 0.08 : 0.23,
                  0.03,
                  hero ? wood : colors[state],
                )}
                {b(
                  0,
                  1,
                  0,
                  7.9,
                  1.7,
                  5.1,
                  hero ? (night ? "#fdb65c" : "#49727b") : colors[state],
                )}
                {range(13).map((i) => (
                  <group key={i}>
                    {b(i * 0.65 - 3.9, 1, 2.57, 0.058, 1.65, 0.09, metal)}
                    {i < 9 && b(4, 1, i * 0.62 - 2.5, 0.08, 1.7, 0.06, metal)}
                  </group>
                ))}
                {b(floor % 2 ? -2 : 2, 1, 2.74, 2.6, 1.7, 0.34, wood)}
                {range(10).map((i) => (
                  <group key={i}>
                    {b(
                      (floor % 2 ? -3.2 : 0.8) + i * 0.26,
                      1,
                      2.96,
                      0.09,
                      1.7,
                      0.18,
                      "#e2ae72",
                    )}
                  </group>
                ))}
                {b(4.13, 1, -1, 0.45, 1.7, 2.5, cream)}
                {b(0, 0.85, 3.16, 8.9, 0.05, 0.05, metal)}
                {range(9).map((i) => (
                  <group key={i}>
                    {b(i - 4, 0.54, 3.16, 0.035, 0.62, 0.035, metal)}
                  </group>
                ))}
                {b(0, 1.87, 0, 9, 0.18, 6.6, cream)}
                {b(-4.2, 1, 3, 0.26, 1.7, 0.28, cream)}
                {b(4.2, 1, 3, 0.26, 1.7, 0.28, cream)}
                {b(-0.3, 0.42, 3, 1.2, 0.4, 0.55, cream)}
                <group position={[-0.32, 0.52, 3]}>{tree(0, 0, 0.48)}</group>
                {floor === 5 && (
                  <>
                    {b(-1, 2.4, 0, 4, 1, 3, wood)}
                    {b(-1, 2.96, 0, 4.6, 0.18, 3.6, cream)}
                    {tree(2.6, 1, 0.85)}
                  </>
                )}
              </Level>
            ),
        )}
        {range(4).map((i) => (
          <group key={i}>
            {b(0, 0.14 + i * 0.07, 4.6 - i * 0.36, 2, 0.12, 0.4, cream)}
          </group>
        ))}
        <ContactShadows
          position={[0, -0.63, 0]}
          scale={26}
          blur={2.6}
          opacity={0.56}
          far={9}
          frames={1}
        />
      </group>
      <OrbitControls
        makeDefault
        enableZoom={!hero}
        minDistance={11}
        maxDistance={50}
        maxPolarAngle={1.53}
      />
    </Canvas>
  );
}
