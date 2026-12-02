import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

function getScreenCenterY(geometry) {
  return 1.8 + (geometry?.screen_height || 6.2) * 0.45;
}

function getOverviewCamera(geometry) {
  const depth = geometry?.auditorium_depth || 18;
  const dist = geometry?.screen_distance || 5;
  return {
    pos: [0, 6.8, dist + depth * 0.82],
    target: [0, getScreenCenterY(geometry), 0],
  };
}

function CameraController({ activeSeat, geometry, cameraMode, reducedMotion, resetNonce }) {
  const { camera } = useThree();
  const controlsRef = useRef(null);
  const desiredPos = useRef(new THREE.Vector3(0, 6.8, 18));
  const desiredTarget = useRef(new THREE.Vector3(0, 4.5, 0));
  const isAnimating = useRef(false);

  useEffect(() => {
    const screenY = getScreenCenterY(geometry);
    if (cameraMode === 'overview' || !activeSeat) {
      const ov = getOverviewCamera(geometry);
      desiredPos.current.set(...ov.pos);
      desiredTarget.current.set(...ov.target);
    } else {
      // Eye-level offset above seat cushion
      desiredPos.current.set(activeSeat.pos_x, activeSeat.pos_y + 0.55, activeSeat.pos_z);
      desiredTarget.current.set(0, screenY, 0);
    }

    if (reducedMotion) {
      camera.position.copy(desiredPos.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(desiredTarget.current);
        controlsRef.current.update();
      } else {
        camera.lookAt(desiredTarget.current);
      }
      isAnimating.current = false;
    } else {
      isAnimating.current = true;
    }
  }, [activeSeat, geometry, cameraMode, reducedMotion, resetNonce, camera]);

  useFrame((_, delta) => {
    if (!isAnimating.current || reducedMotion) return;
    const step = Math.min(1, delta * 4.2);
    camera.position.lerp(desiredPos.current, step);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(desiredTarget.current, step);
      controlsRef.current.update();
    }
    if (camera.position.distanceTo(desiredPos.current) < 0.03) {
      camera.position.copy(desiredPos.current);
      isAnimating.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.08}
      enablePan={false}
      minDistance={1.5}
      maxDistance={28}
      maxPolarAngle={Math.PI / 2.02}
      onStart={() => {
        isAnimating.current = false;
      }}
    />
  );
}

function AuditoriumMesh({ geometry, seats, selectedSeatIds, activeSeatId, compareSeatId }) {
  const screenW = geometry?.screen_width || 14;
  const screenH = geometry?.screen_height || 6.2;
  const screenY = getScreenCenterY(geometry);
  const hallW = Math.max(screenW + 4, (geometry?.seats_per_row || 12) * (geometry?.seat_spacing || 0.85) + 4);
  const hallD = (geometry?.screen_distance || 5) + (geometry?.row_count || 8) * (geometry?.row_spacing || 1.35) + 4;

  const selectedSet = useMemo(() => new Set(selectedSeatIds || []), [selectedSeatIds]);

  // Shared geometries for performance
  const seatBaseGeo = useMemo(() => new THREE.BoxGeometry(0.58, 0.36, 0.54), []);
  const seatBackGeo = useMemo(() => new THREE.BoxGeometry(0.58, 0.55, 0.14), []);

  useEffect(() => {
    return () => {
      seatBaseGeo.dispose();
      seatBackGeo.dispose();
    };
  }, [seatBaseGeo, seatBackGeo]);

  return (
    <group>
      {/* Auditorium Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, hallD / 2 - 1]}>
        <planeGeometry args={[hallW, hallD]} />
        <meshStandardMaterial color="#0d111d" roughness={0.92} />
      </mesh>

      {/* Side Walls */}
      <mesh position={[-hallW / 2, 4.5, hallD / 2 - 1]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[hallD, 9]} />
        <meshStandardMaterial color="#121726" roughness={0.9} />
      </mesh>
      <mesh position={[hallW / 2, 4.5, hallD / 2 - 1]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[hallD, 9]} />
        <meshStandardMaterial color="#121726" roughness={0.9} />
      </mesh>

      {/* Cinema Screen & Frame */}
      <mesh position={[0, screenY, -0.05]}>
        <planeGeometry args={[screenW + 0.8, screenH + 0.8]} />
        <meshStandardMaterial color="#1C2231" />
      </mesh>
      <mesh position={[0, screenY, 0]}>
        <planeGeometry args={[screenW, screenH]} />
        <meshStandardMaterial
          color="#f1f5f9"
          emissive="#8B5CF6"
          emissiveIntensity={0.28}
          roughness={0.4}
        />
      </mesh>

      {/* Seats */}
      {seats.map((seat) => {
        const isActive = seat.id === activeSeatId;
        const isCompare = seat.id === compareSeatId;
        const isSelected = selectedSet.has(seat.id);
        const isUnavailable = seat.status === 'booked' || seat.status === 'blocked';

        let color = '#2a3347';
        let emissive = '#000000';
        let emissiveIntensity = 0;

        if (isActive) {
          color = '#EC4899';
          emissive = '#EC4899';
          emissiveIntensity = 0.35;
        } else if (isCompare) {
          color = '#10B981';
          emissive = '#10B981';
          emissiveIntensity = 0.3;
        } else if (isSelected) {
          color = '#8B5CF6';
          emissive = '#8B5CF6';
          emissiveIntensity = 0.25;
        } else if (isUnavailable) {
          color = '#181d29';
        }

        return (
          <group key={seat.id} position={[seat.pos_x, seat.pos_y - 0.3, seat.pos_z]}>
            <mesh geometry={seatBaseGeo}>
              <meshStandardMaterial
                color={color}
                emissive={emissive}
                emissiveIntensity={emissiveIntensity}
                roughness={0.7}
              />
            </mesh>
            <mesh geometry={seatBackGeo} position={[0, 0.32, 0.22]}>
              <meshStandardMaterial
                color={color}
                emissive={emissive}
                emissiveIntensity={emissiveIntensity}
                roughness={0.7}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

export default function SeatVisionCanvas({
  geometry,
  seats,
  selectedSeatIds,
  activeSeat,
  compareSeat,
  cameraMode,
  reducedMotion,
  resetNonce,
}) {
  const ov = getOverviewCamera(geometry);

  return (
    <Canvas
      camera={{ position: ov.pos, fov: 56, near: 0.1, far: 80 }}
      dpr={[1, 1.5]}
      className="w-full h-full"
    >
      <color attach="background" args={['#0B0D17']} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[6, 10, 8]} intensity={0.85} color="#ffffff" />
      <pointLight position={[0, getScreenCenterY(geometry), 2.5]} intensity={1.4} color="#a78bfa" />
      <AuditoriumMesh
        geometry={geometry}
        seats={seats}
        selectedSeatIds={selectedSeatIds}
        activeSeatId={activeSeat?.id}
        compareSeatId={compareSeat?.id}
      />
      <CameraController
        activeSeat={activeSeat}
        geometry={geometry}
        cameraMode={cameraMode}
        reducedMotion={reducedMotion}
        resetNonce={resetNonce}
      />
    </Canvas>
  );
}
