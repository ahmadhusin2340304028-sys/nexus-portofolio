import { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float, Html } from '@react-three/drei';
import { MathUtils, type Group } from 'three';

type Stop = { label: string; to: string; pos: [number, number, number] };
export const STOPS: Stop[] = [
  { label: 'Tentang', to: '/about', pos: [-2.7, 0.9, 0] },
  { label: 'Proyek', to: '/projects', pos: [2.7, 0.9, 0] },
  { label: 'Guestbook', to: '/guestbook', pos: [-2.1, -1.5, 0.5] },
  { label: 'Kontak', to: '/contact', pos: [2.1, -1.5, 0.5] },
];

// Robot placeholder dari primitif. Ganti dengan model Blender: const { scene } = useGLTF('/robot.glb')
function Robot({ animate }: { animate: boolean }) {
  const head = useRef<Group>(null);
  useFrame(({ pointer }) => {
    if (!animate || !head.current) return;
    head.current.rotation.y = MathUtils.lerp(head.current.rotation.y, pointer.x * 0.6, 0.08);
    head.current.rotation.x = MathUtils.lerp(head.current.rotation.x, -pointer.y * 0.3, 0.08);
  });
  return (
    <Float speed={animate ? 2 : 0} floatIntensity={animate ? 0.8 : 0}>
      <mesh position={[0, -0.25, 0]}><boxGeometry args={[1.1, 1.2, 0.7]} /><meshStandardMaterial color="#2a3a78" metalness={0.6} roughness={0.35} /></mesh>
      <mesh position={[-0.8, -0.2, 0]}><boxGeometry args={[0.2, 0.9, 0.3]} /><meshStandardMaterial color="#3a4c96" metalness={0.5} roughness={0.4} /></mesh>
      <mesh position={[0.8, -0.2, 0]}><boxGeometry args={[0.2, 0.9, 0.3]} /><meshStandardMaterial color="#3a4c96" metalness={0.5} roughness={0.4} /></mesh>
      <group ref={head} position={[0, 0.8, 0]}>
        <mesh><boxGeometry args={[0.95, 0.7, 0.75]} /><meshStandardMaterial color="#c9d3ff" metalness={0.3} roughness={0.3} /></mesh>
        <mesh position={[-0.22, 0.05, 0.39]}><sphereGeometry args={[0.09, 16, 16]} /><meshBasicMaterial color="#ffb547" /></mesh>
        <mesh position={[0.22, 0.05, 0.39]}><sphereGeometry args={[0.09, 16, 16]} /><meshBasicMaterial color="#ffb547" /></mesh>
        <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.03, 0.03, 0.3]} /><meshStandardMaterial color="#c9d3ff" /></mesh>
        <mesh position={[0, 0.7, 0]}><sphereGeometry args={[0.07, 12, 12]} /><meshBasicMaterial color="#ffb547" /></mesh>
      </group>
    </Float>
  );
}

function Checkpoint({ stop, open, animate, onGo }: { stop: Stop; open: boolean; animate: boolean; onGo: (to: string) => void }) {
  const ref = useRef<Group>(null);
  useFrame((_, dt) => {
    if (!ref.current) return;
    ref.current.scale.setScalar(MathUtils.lerp(ref.current.scale.x, open ? 1 : 0.001, Math.min(1, dt * 5)));
    if (animate) ref.current.rotation.y += dt * 0.8;
  });
  return (
    <group position={stop.pos}>
      <group ref={ref} scale={0.001}>
        <mesh onClick={() => onGo(stop.to)} onPointerOver={() => (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = '')}>
          <torusGeometry args={[0.45, 0.07, 16, 48]} />
          <meshStandardMaterial color="#6c8cff" emissive="#6c8cff" emissiveIntensity={0.7} />
        </mesh>
      </group>
      {open && (
        <Html center position={[0, -0.85, 0]}>
          <button className="cp-label" onClick={() => onGo(stop.to)}>{stop.label}</button>
        </Html>
      )}
    </group>
  );
}

function Rig() {
  const { camera, size } = useThree();
  useEffect(() => { camera.position.z = size.width < 640 ? 11 : 7.5; camera.updateProjectionMatrix(); }, [camera, size.width]);
  return null;
}

export default function Scene3D({ explore, animate, onGo }: { explore: boolean; animate: boolean; onGo: (to: string) => void }) {
  return (
    <Canvas camera={{ position: [0, 0.4, 7.5], fov: 50 }} dpr={[1, 1.5]} frameloop={animate ? 'always' : 'demand'} aria-hidden="true">
      <Rig />
      <ambientLight intensity={0.7} />
      <directionalLight position={[3, 4, 5]} intensity={1.4} />
      <pointLight position={[-4, -2, 3]} intensity={25} color="#6c8cff" />
      <Robot animate={animate} />
      {STOPS.map((s) => <Checkpoint key={s.to} stop={s} open={explore} animate={animate} onGo={onGo} />)}
    </Canvas>
  );
}
