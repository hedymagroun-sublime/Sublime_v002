import { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";

// Floating particle field
function ParticleField({ count = 1200 }) {
  const mesh = useRef(null);

  const [positions, sizes] = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const sz = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 0] = (Math.random() - 0.5) * 20;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 20;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 12;
      sz[i] = Math.random() * 0.015 + 0.004;
    }
    return [pos, sz];
  }, [count]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (mesh.current) {
      mesh.current.rotation.y = t * 0.012;
      mesh.current.rotation.x = Math.sin(t * 0.008) * 0.1;
    }
  });

  return (
    <points ref={mesh}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
        <bufferAttribute
          attach="attributes-size"
          args={[sizes, 1]}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.012}
        color="#C8A96E"
        transparent
        opacity={0.55}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

// Ambient floating mesh
function FloatingMesh() {
  const groupRef = useRef(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (groupRef.current) {
      groupRef.current.rotation.x = Math.sin(t * 0.15) * 0.15;
      groupRef.current.rotation.y = t * 0.08;
      groupRef.current.position.y = Math.sin(t * 0.3) * 0.2;
    }
  });

  return (
    <group ref={groupRef}>
      <mesh>
        <icosahedronGeometry args={[1.8, 1]} />
        <meshStandardMaterial
          color="#1a1a1a"
          wireframe
          transparent
          opacity={0.18}
        />
      </mesh>
      <mesh scale={[1.02, 1.02, 1.02]}>
        <icosahedronGeometry args={[1.8, 1]} />
        <meshStandardMaterial
          color="#C8A96E"
          wireframe
          transparent
          opacity={0.06}
        />
      </mesh>
    </group>
  );
}

export default function WebGLBackground() {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        pointerEvents: "none",
      }}
    >
      <Canvas
        camera={{ position: [0, 0, 6], fov: 60 }}
        gl={{ antialias: true, alpha: true }}
        dpr={[1, 1.5]}
      >
        <ambientLight intensity={0.3} />
        <pointLight position={[5, 5, 5]} intensity={0.8} color="#C8A96E" />
        <pointLight position={[-5, -5, -5]} intensity={0.4} color="#6E8FC8" />
        <ParticleField />
        <FloatingMesh />
      </Canvas>
    </div>
  );
}
