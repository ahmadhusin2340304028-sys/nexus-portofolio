import { useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, MathUtils, ShaderMaterial, Vector3, type Group, type Mesh } from 'three';
import { setMoving } from './sfx';

export type Target = { x: number; z: number; n: number } | null;
const MAX_SPEED = 5.2;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

const white = { color: '#f3f6fb', roughness: 0.22, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12 } as const;

// Robot putih melayang dengan visor hitam dan mata cyan (mengacu pada gambar referensi).
export default function Robot({ target, animate, waving, posRef, onArrive }: {
  target: Target; animate: boolean; waving: boolean; posRef: MutableRefObject<Vector3>; onArrive: (n: number) => void;
}) {
  const root = useRef<Group>(null), tilt = useRef<Group>(null), eyes = useRef<Group>(null);
  const handL = useRef<Mesh>(null), handR = useRef<Mesh>(null);
  const s = useRef({ speed: 0, yaw: 0, doneN: -1, nextBlink: 2, blink: 0 });
  const glow = useMemo(() => new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { c: { value: new Color('#2be6ff') } },
    vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 u; uniform vec3 c; void main(){ float d=distance(u,vec2(.5))*2.; gl_FragColor=vec4(c,smoothstep(1.,0.,d)*.35); }',
  }), []);

  useFrame((st, dt) => {
    const r = root.current, t = tilt.current;
    if (!r || !t) return;
    const S = s.current, p = r.position;
    let moving = false;
    if (target) {
      const dx = target.x - p.x, dz = target.z - p.z, dist = Math.hypot(dx, dz);
      if (!animate || dist < 0.06) {
        p.x = target.x; p.z = target.z; S.speed = 0;
        if (S.doneN !== target.n) { S.doneN = target.n; onArrive(target.n); }
      } else {
        const want = Math.min(MAX_SPEED, dist * 2.4 + 0.4);
        S.speed = MathUtils.lerp(S.speed, want, 1 - Math.exp(-5 * dt));
        const step = Math.min(dist, S.speed * dt);
        p.x += (dx / dist) * step; p.z += (dz / dist) * step;
        S.yaw += wrap(Math.atan2(dx, dz) - S.yaw) * (1 - Math.exp(-9 * dt));
        moving = true;
      }
    }
    if (!moving) { S.speed = MathUtils.lerp(S.speed, 0, 1 - Math.exp(-8 * dt)); S.yaw += wrap(0 - S.yaw) * (1 - Math.exp(-5 * dt)); }
    posRef.current.copy(p);
    setMoving(S.speed);

    const time = st.clock.elapsedTime, sp = S.speed;
    r.rotation.y = S.yaw;
    t.rotation.x = MathUtils.lerp(t.rotation.x, animate ? sp * 0.045 : 0, 0.15);
    t.rotation.z = animate ? Math.sin(time * 9) * 0.03 * Math.min(sp, 1) : 0;
    t.position.y = 0.95 + (animate ? Math.sin(time * 1.8) * 0.07 : 0);
    if (handL.current && handR.current && animate) {
      const sw = Math.sin(time * 8) * 0.45 * Math.min(sp / 3, 1);
      handL.current.rotation.z = 0.5 + sw + Math.sin(time * 1.8) * 0.06;
      handR.current.rotation.z = -0.5 - sw - Math.sin(time * 1.8) * 0.06;
      if (waving) handR.current.rotation.z = -1.0 + Math.sin(time * 7) * 0.4;
    }
    if (eyes.current && animate) { // berkedip
      S.nextBlink -= dt;
      if (S.nextBlink < 0) { S.blink = 0.14; S.nextBlink = 2.5 + Math.random() * 3; }
      S.blink = Math.max(0, S.blink - dt);
      eyes.current.scale.y = S.blink > 0 ? 0.12 : 1;
    }
  });

  return (
    <group ref={root}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.03} scale={1.7} material={glow}><circleGeometry args={[1, 32]} /></mesh>
      <group ref={tilt} position-y={0.95}>
        <mesh position={[0, -0.05, 0]} scale={[0.52, 0.62, 0.5]}><sphereGeometry args={[1, 40, 32]} /><meshPhysicalMaterial {...white} /></mesh>
        <mesh position={[0, 0.5, 0.42]} scale={[0.1, 0.03, 0.03]}><sphereGeometry args={[1, 12, 12]} /><meshBasicMaterial color="#37d3ff" toneMapped={false} /></mesh>
        <group position={[0, 1.0, 0]}>
          <mesh scale={[0.82, 0.68, 0.72]}><sphereGeometry args={[1, 48, 36]} /><meshPhysicalMaterial {...white} /></mesh>
          <mesh position={[0, 0, 0.3]} scale={[0.7, 0.5, 0.45]}><sphereGeometry args={[1, 40, 32]} /><meshPhysicalMaterial color="#05080c" roughness={0.08} metalness={0.4} clearcoat={1} /></mesh>
          <group ref={eyes} position={[0, -0.02, 0.73]}>
            {[-0.27, 0.27].map((x) => (
              <mesh key={x} position={[x, -0.04, 0]}><torusGeometry args={[0.15, 0.035, 12, 28, Math.PI]} /><meshBasicMaterial color="#3fd2ff" toneMapped={false} /></mesh>
            ))}
          </group>
          <mesh position={[0.84, 0, 0]} rotation-y={Math.PI / 2}><torusGeometry args={[0.2, 0.05, 14, 32]} /><meshPhysicalMaterial {...white} /></mesh>
          <mesh position={[-0.62, 0.78, 0]} rotation-z={0.32}><cylinderGeometry args={[0.022, 0.022, 0.62, 10]} /><meshPhysicalMaterial {...white} /></mesh>
        </group>
        <mesh ref={handL} position={[-0.95, 0.05, 0.05]} rotation-z={0.5} scale={[0.34, 0.1, 0.13]}><sphereGeometry args={[1, 24, 16]} /><meshPhysicalMaterial {...white} /></mesh>
        <mesh ref={handR} position={[0.95, 0.05, 0.05]} rotation-z={-0.5} scale={[0.34, 0.1, 0.13]}><sphereGeometry args={[1, 24, 16]} /><meshPhysicalMaterial {...white} /></mesh>
      </group>
    </group>
  );
}
