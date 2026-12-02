import { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

const PRESET_CAMERAS = {
  front: { pos: [0, 1.3, -2.5], target: [0, 2.2, -7.5] },
  middle: { pos: [-1.2, 2.4, 1.2], target: [0, 2.2, -7.5] },
  back: { pos: [2.2, 3.8, 4.8], target: [0, 2.2, -7.5] },
};

function CameraRig({ preset, reducedMotion }) {
  const { camera } = useThree();
  const targetVec = useRef(new THREE.Vector3(0, 2.2, -7.5));
  const desiredPos = useRef(new THREE.Vector3(...PRESET_CAMERAS.middle.pos));

  useEffect(() => {
    const cfg = PRESET_CAMERAS[preset] || PRESET_CAMERAS.middle;
    desiredPos.current.set(...cfg.pos);
    targetVec.current.set(...cfg.target);
    if (reducedMotion) {
      camera.position.copy(desiredPos.current);
      camera.lookAt(targetVec.current);
    }
  }, [preset, camera, reducedMotion]);

  useFrame((_, delta) => {
    if (reducedMotion) return;
    camera.position.lerp(desiredPos.current, Math.min(1, delta * 3.5));
    camera.lookAt(targetVec.current);
  });

  return null;
}

function MiniAuditorium({ activePreset }) {
  const rows = 5;
  const cols = 8;

  return (
    <group>
      {/* Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[14, 16]} />
        <meshStandardMaterial color="#0f1320" roughness={0.9} />
      </mesh>

      {/* Cinema Screen */}
      <mesh position={[0, 2.5, -7.5]}>
        <planeGeometry args={[9.5, 4.4]} />
        <meshStandardMaterial
          color="#e2e8f0"
          emissive="#8B5CF6"
          emissiveIntensity={0.35}
        />
      </mesh>

      {/* Screen Frame */}
      <mesh position={[0, 2.5, -7.55]}>
        <planeGeometry args={[10.1, 4.9]} />
        <meshStandardMaterial color="#1C2231" />
      </mesh>

      {/* Seat Rows */}
      {Array.from({ length: rows }).map((_, rIdx) => {
        const z = -2.2 + rIdx * 1.6;
        const y = 0.35 + rIdx * 0.45;
        const isPresetRow =
          (activePreset === 'front' && rIdx === 0) ||
          (activePreset === 'middle' && rIdx === 2) ||
          (activePreset === 'back' && rIdx === 4);

        return Array.from({ length: cols }).map((__, cIdx) => {
          const x = (cIdx - (cols - 1) / 2) * 1.05 + (cIdx >= cols / 2 ? 0.35 : -0.35);
          return (
            <mesh key={`${rIdx}-${cIdx}`} position={[x, y, z]}>
              <boxGeometry args={[0.65, 0.55, 0.6]} />
              <meshStandardMaterial
                color={isPresetRow ? '#EC4899' : '#2d3548'}
                emissive={isPresetRow ? '#8B5CF6' : '#000000'}
                emissiveIntensity={isPresetRow ? 0.25 : 0}
              />
            </mesh>
          );
        });
      })}
    </group>
  );
}

export default function SeatVisionMiniScene({ preset = 'middle', reducedMotion = false }) {
  return (
    <Canvas
      camera={{ position: PRESET_CAMERAS.middle.pos, fov: 55, near: 0.1, far: 50 }}
      dpr={[1, 1.5]}
      className="w-full h-full"
    >
      <color attach="background" args={['#0B0D17']} />
      <ambientLight intensity={0.65} />
      <directionalLight position={[4, 8, 4]} intensity={0.9} color="#ffffff" />
      <pointLight position={[0, 3, -5]} intensity={1.2} color="#8B5CF6" />
      <MiniAuditorium activePreset={preset} />
      <CameraRig preset={preset} reducedMotion={reducedMotion} />
      <OrbitControls enableZoom={false} enablePan={false} maxPolarAngle={Math.PI / 2.1} />
    </Canvas>
  );
}
