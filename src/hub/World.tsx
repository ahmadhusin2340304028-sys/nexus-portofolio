import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Line, RoundedBox, Text, useCursor } from '@react-three/drei';
import { MathUtils, Vector3, type Group } from 'three';
import Robot, { type Target } from './Robot';
import Floor from './Floor';
import { SECTIONS, stationLayout, type Section, type SectionId, type Spot } from './sections';
import { sfx } from './sfx';

const CYAN = '#2be6ff';
const W = 2.8, H = 1.25;
const rect: [number, number, number][] = [[-W / 2, -H / 2, 0.07], [W / 2, -H / 2, 0.07], [W / 2, H / 2, 0.07], [-W / 2, H / 2, 0.07], [-W / 2, -H / 2, 0.07]];

function Station({ s, i, spot, ps, revealed, active, animate, onSelect }: {
  s: Section; i: number; spot: Spot; ps: number; revealed: boolean; active: boolean; animate: boolean; onSelect: (id: SectionId) => void;
}) {
  const panel = useRef<Group>(null);
  const t = useRef(0);
  const [hov, setHov] = useState(false);
  useCursor(hov);
  useFrame((st, dt) => {
    const g = panel.current; if (!g) return;
    if (revealed) t.current += dt;
    const want = revealed && t.current > i * 0.14 ? ps * (hov ? 1.07 : 1) : 0.0001;
    g.scale.setScalar(MathUtils.lerp(g.scale.x, want, 1 - Math.exp(-8 * dt)));
    g.position.y = 2.5 + (animate ? Math.sin(st.clock.elapsedTime * 1.2 + i) * 0.08 : 0);
  });
  const hot = hov || active;
  const over = (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); if (revealed) { setHov(true); sfx.hover(); } };
  const out = () => setHov(false);
  const click = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); if (revealed) { sfx.click(); onSelect(s.id); } };
  return (
    <group>
      <Line points={[[0, 0.04, 0], [spot.stopX, 0.04, spot.stopZ]]} color={CYAN} transparent opacity={revealed ? (active ? 0.9 : 0.3) : 0} lineWidth={1.2} />
      <mesh position={[spot.stopX, 0.05, spot.stopZ]} rotation-x={-Math.PI / 2} onPointerOver={over} onPointerOut={out} onClick={click}>
        <ringGeometry args={[0.8, 0.95, 48]} />
        <meshBasicMaterial color={CYAN} transparent opacity={revealed ? (hot ? 1 : 0.55) : 0} toneMapped={false} />
      </mesh>
      <group ref={panel} position={[spot.x, 2.5, spot.z]} scale={0.0001} onPointerOver={over} onPointerOut={out} onClick={click}>
        <RoundedBox args={[W, H, 0.12]} radius={0.1} smoothness={3}>
          <meshPhysicalMaterial color="#082a35" transparent opacity={0.62} roughness={0.15} metalness={0.2}
            emissive={hot ? '#1ad7f0' : '#06586a'} emissiveIntensity={hot ? 0.75 : 0.35} />
        </RoundedBox>
        <Line points={rect} color={CYAN} transparent opacity={hot ? 1 : 0.7} lineWidth={1.6} />
        <Text font="/fonts/chakra-petch-600.woff" fontSize={0.36} maxWidth={2.4} lineHeight={1.1} textAlign="center" anchorX="center" anchorY="middle"
          color={hot ? '#ffffff' : '#d9fbff'} position={[0, 0, 0.1]}>{s.label}</Text>
      </group>
    </group>
  );
}

// Kamera: memuat seluruh ring stasiun di layar, sedikit mengikuti robot dan pointer.
function Rig({ robot, rx, rz, animate }: { robot: React.MutableRefObject<Vector3>; rx: number; rz: number; animate: boolean }) {
  const { camera, size } = useThree();
  const aspect = size.width / size.height;
  const look = useMemo(() => new Vector3(0, 0.6, 0.5), []);
  const tmp = useMemo(() => new Vector3(), []);
  const base = useMemo(() => {
    const L = Math.hypot(10, 12), halfW = L * Math.tan(MathUtils.degToRad(22.5)) * aspect, halfH = L * Math.tan(MathUtils.degToRad(22.5));
    const s = Math.max(1, (rx + 1.9) / halfW, (rz * 0.7 + 2.5) / halfH);
    return new Vector3(0, 10 * s, 12 * s);
  }, [aspect, rx, rz]);
  useFrame(({ pointer }, dt) => {
    const k = 1 - Math.exp(-3 * dt), r = robot.current, f = animate ? 1 : 0;
    tmp.set(base.x + r.x * 0.18 + pointer.x * 0.7 * f, base.y - pointer.y * 0.3 * f, base.z + r.z * 0.12);
    camera.position.lerp(tmp, k);
    look.lerp(tmp.set(r.x * 0.3, 0.6, r.z * 0.3 + 0.5), k);
    camera.lookAt(look);
  });
  return null;
}

type Common = {
  revealed: boolean; active: SectionId | null; animate: boolean;
  onSelect: (id: SectionId) => void; onArrive: (n: number) => void;
};

function Contents({ revealed, active, target, animate, onSelect, onArrive }: Common & { target: Target }) {
  const size = useThree((s) => s.size);
  const lay = useMemo(() => stationLayout(size.width / size.height), [size.width, size.height]);
  const robot = useRef(new Vector3());
  return (
    <>
      <Rig robot={robot} rx={lay.rx} rz={lay.rz} animate={animate} />
      <hemisphereLight args={['#ffffff', '#0a6a7a', 0.9]} />
      <directionalLight position={[4, 8, 6]} intensity={2} />
      <pointLight position={[0, 1, 4]} intensity={18} color="#2be6ff" />
      <Floor animate={animate} />
      {SECTIONS.map((s, i) => (
        <Station key={s.id} s={s} i={i} spot={lay.spots[s.id]} ps={lay.panelScale} revealed={revealed} active={active === s.id} animate={animate} onSelect={onSelect} />
      ))}
      <Robot target={target} animate={animate} waving={!revealed} posRef={robot} onArrive={onArrive} />
    </>
  );
}

/** Target robot dihitung di dalam Canvas karena tata letak bergantung pada ukuran layar. */
export default function World(props: Common & { targetId: SectionId | null; navN: number }) {
  const { targetId, navN, ...rest } = props;
  return (
    <Canvas dpr={[1, 1.75]} camera={{ fov: 45, position: [0, 10, 12], near: 0.1, far: 200 }} gl={{ alpha: true, antialias: true }} aria-hidden="true">
      <TargetResolver id={targetId} n={navN} render={(target) => <Contents {...rest} target={target} />} />
    </Canvas>
  );
}

function TargetResolver({ id, n, render }: { id: SectionId | null; n: number; render: (t: Target) => React.ReactNode }) {
  const size = useThree((s) => s.size);
  const target = useMemo<Target>(() => {
    if (!id) return null;
    const sp = stationLayout(size.width / size.height).spots[id];
    return { x: sp.stopX, z: sp.stopZ, n };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, n]);
  return <>{render(target)}</>;
}
