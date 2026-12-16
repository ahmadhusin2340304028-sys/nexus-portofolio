import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, ShaderMaterial } from 'three';

// Lantai grid neon cyan yang memudar ke arah horizon.
export default function Floor({ animate }: { animate: boolean }) {
  const mat = useMemo(() => new ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uColor: { value: new Color('#19e6ff') } },
    vertexShader: 'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: `
      varying vec3 w; uniform vec3 uColor; uniform float uTime;
      float grid(vec2 p, float s, float wd){ vec2 q=p/s; vec2 g=abs(fract(q-.5)-.5)/fwidth(q); return 1.-min(min(g.x,g.y)/wd,1.); }
      void main(){
        float d=length(w.xz);
        float g=grid(w.xz,2.,1.2)*.85+grid(w.xz,10.,2.)*.7;
        float fade=smoothstep(70.,6.,d);
        float pulse=.8+.2*sin(uTime*.9-d*.22);
        float halo=exp(-d*.07)*.07;
        gl_FragColor=vec4(uColor*(g*pulse+halo*2.),(g*pulse+halo)*fade);
      }`,
  }), []);
  useFrame((st) => { if (animate) mat.uniforms.uTime.value = st.clock.elapsedTime; });
  return <mesh rotation-x={-Math.PI / 2} material={mat}><planeGeometry args={[240, 240]} /></mesh>;
}
