'use client';

import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, ContactShadows, RoundedBox } from '@react-three/drei';
import type { Group } from 'three';
import { CustomerNPC, TimeOfDay } from '@/types/game';

interface BarbershopSceneProps {
  activeCustomer: CustomerNPC | null;
  queue: CustomerNPC[];
  installedUpgrades: string[];
  timeOfDay: TimeOfDay;
}

function BarberPole({ position }: { position: [number, number, number] }) {
  const ref = useRef<Group>(null);
  useFrame((_, delta) => {
    if (ref.current) {
      ref.current.rotation.y += delta * 2.2;
    }
  });

  return (
    <group position={position}>
      <mesh position={[0, 1.85, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.14, 0.08, 16]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.2} />
      </mesh>
      <group ref={ref} position={[0, 1.4, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.11, 0.11, 0.8, 12]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
        <mesh position={[0, 0.2, 0]} rotation={[0.3, 0, 0]}>
          <torusGeometry args={[0.11, 0.03, 8, 16]} />
          <meshStandardMaterial color="#dc2626" />
        </mesh>
        <mesh position={[0, 0, 0]} rotation={[0.3, 1.2, 0]}>
          <torusGeometry args={[0.11, 0.03, 8, 16]} />
          <meshStandardMaterial color="#2563eb" />
        </mesh>
        <mesh position={[0, -0.2, 0]} rotation={[0.3, 2.4, 0]}>
          <torusGeometry args={[0.11, 0.03, 8, 16]} />
          <meshStandardMaterial color="#dc2626" />
        </mesh>
      </group>
      <mesh position={[0, 0.95, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.14, 0.08, 16]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.2} />
      </mesh>
    </group>
  );
}

function BarberChair({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.55, 0.62, 0.16, 20]} />
        <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.35, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.14, 0.4, 16]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
      </mesh>
      <RoundedBox args={[0.92, 0.22, 0.92]} radius={0.08} position={[0, 0.58, 0]} castShadow>
        <meshStandardMaterial color="#991b1b" roughness={0.45} />
      </RoundedBox>
      <RoundedBox args={[0.88, 0.92, 0.22]} radius={0.08} position={[0, 1.08, -0.35]} castShadow>
        <meshStandardMaterial color="#7f1d1d" roughness={0.45} />
      </RoundedBox>
      <RoundedBox args={[0.12, 0.12, 0.72]} radius={0.04} position={[-0.48, 0.85, 0]} castShadow>
        <meshStandardMaterial color="#1e293b" metalness={0.5} />
      </RoundedBox>
      <RoundedBox args={[0.12, 0.12, 0.72]} radius={0.04} position={[0.48, 0.85, 0]} castShadow>
        <meshStandardMaterial color="#1e293b" metalness={0.5} />
      </RoundedBox>
    </group>
  );
}

function CharacterAvatar({
  position,
  shirtColor,
  isBarber = false,
}: {
  position: [number, number, number];
  shirtColor: string;
  isBarber?: boolean;
}) {
  const bodyRef = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (bodyRef.current) {
      bodyRef.current.position.y = Math.sin(clock.getElapsedTime() * 2.5 + position[0]) * 0.03;
    }
  });

  return (
    <group position={position}>
      <group ref={bodyRef}>
        <RoundedBox args={[0.52, 0.78, 0.36]} radius={0.1} position={[0, 0.86, 0]} castShadow>
          <meshStandardMaterial color={shirtColor} />
        </RoundedBox>
        {isBarber && (
          <RoundedBox args={[0.44, 0.56, 0.39]} radius={0.04} position={[0, 0.72, 0.02]} castShadow>
            <meshStandardMaterial color="#0f172a" roughness={0.6} />
          </RoundedBox>
        )}
        <mesh position={[0, 1.56, 0]} castShadow>
          <sphereGeometry args={[0.25, 16, 16]} />
          <meshStandardMaterial color="#f1c27d" />
        </mesh>
        <mesh position={[0, 1.67, -0.02]} castShadow>
          <sphereGeometry args={[0.245, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
          <meshStandardMaterial color="#18181b" />
        </mesh>
      </group>
    </group>
  );
}

function PottedPlant({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.18, 0.5, 12]} />
        <meshStandardMaterial color="#b45309" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.78, 0]} castShadow>
        <dodecahedronGeometry args={[0.38, 0]} />
        <meshStandardMaterial color="#15803d" roughness={0.7} />
      </mesh>
    </group>
  );
}

export default function BarbershopScene({
  activeCustomer,
  queue,
  installedUpgrades,
  timeOfDay,
}: BarbershopSceneProps) {
  const hasLedMirror = installedUpgrades.includes('mirror-led');
  const hasSecondChair = installedUpgrades.includes('chair-classic');
  const hasLeatherSofa = installedUpgrades.includes('sofa-leather');
  const hasAc = installedUpgrades.includes('ac-1pk');

  const chairCount = hasSecondChair ? 2 : 1;

  const ambientIntensity =
    timeOfDay === 'morning' ? 0.75 : timeOfDay === 'afternoon' ? 0.9 : timeOfDay === 'evening' ? 0.55 : 0.35;
  const lightColor =
    timeOfDay === 'morning' ? '#fef3c7' : timeOfDay === 'afternoon' ? '#ffffff' : timeOfDay === 'evening' ? '#fdba74' : '#93c5fd';

  return (
    <div className="w-full h-[380px] sm:h-[460px] rounded-2xl overflow-hidden border border-slate-700 bg-slate-900 relative">
      <Canvas shadows camera={{ position: [7.5, 7, 7.5], fov: 35 }}>
        <ambientLight intensity={ambientIntensity} color={lightColor} />
        <directionalLight position={[6, 10, 5]} intensity={timeOfDay === 'night' ? 0.6 : 1.3} color={lightColor} castShadow />

        {/* Floor */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[10, 8]} />
          <meshStandardMaterial color="#d6d3d1" roughness={0.65} />
        </mesh>
        {/* Wooden Rug / Mat */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -1.8]} receiveShadow>
          <planeGeometry args={[6.2, 2.8]} />
          <meshStandardMaterial color="#92400e" roughness={0.8} />
        </mesh>

        {/* Back Wall */}
        <mesh position={[0, 2, -4]} receiveShadow>
          <boxGeometry args={[10, 4, 0.25]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        {/* Accent Side Wall */}
        <mesh position={[-5, 2, 0]} receiveShadow>
          <boxGeometry args={[0.25, 4, 8]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>

        {/* Mirrors */}
        {Array.from({ length: chairCount }).map((_, i) => {
          const xPos = chairCount === 2 ? (i === 0 ? -1.4 : 1.4) : 0;
          return (
            <group key={i} position={[xPos, 2.15, -3.82]}>
              <mesh>
                <boxGeometry args={[2.1, 1.75, 0.06]} />
                <meshStandardMaterial color={hasLedMirror ? '#38bdf8' : '#334155'} emissive={hasLedMirror ? '#0284c7' : '#000000'} emissiveIntensity={hasLedMirror ? 0.9 : 0} />
              </mesh>
              <mesh position={[0, 0, 0.04]}>
                <boxGeometry args={[1.92, 1.56, 0.04]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.08} />
              </mesh>
            </group>
          );
        })}

        {/* AC Split Upgrade */}
        {hasAc && (
          <RoundedBox args={[2.0, 0.45, 0.35]} radius={0.06} position={[3.2, 3.3, -3.72]} castShadow>
            <meshStandardMaterial color="#f8fafc" roughness={0.3} />
          </RoundedBox>
        )}

        {/* Barber Chairs */}
        {Array.from({ length: chairCount }).map((_, i) => {
          const xPos = chairCount === 2 ? (i === 0 ? -1.4 : 1.4) : 0;
          return <BarberChair key={i} position={[xPos, 0, -2]} />;
        })}

        {/* Barber Avatar */}
        <CharacterAvatar
          position={[chairCount === 2 ? -0.55 : 0.85, 0, -2.2]}
          shirtColor="#f59e0b"
          isBarber
        />

        {/* Active Customer */}
        {activeCustomer && (
          <CharacterAvatar
            position={[chairCount === 2 ? -1.4 : 0, 0.28, -2]}
            shirtColor={activeCustomer.shirtColor}
          />
        )}

        {/* Waiting Sofa */}
        <group position={[-2.6, 0, 2.2]}>
          <RoundedBox args={[3.4, 0.55, 1.0]} radius={0.1} position={[0, 0.28, 0]} castShadow>
            <meshStandardMaterial color={hasLeatherSofa ? '#7c2d12' : '#334155'} roughness={hasLeatherSofa ? 0.35 : 0.8} />
          </RoundedBox>
          <RoundedBox args={[3.4, 0.65, 0.22]} radius={0.08} position={[0, 0.68, 0.42]} castShadow>
            <meshStandardMaterial color={hasLeatherSofa ? '#5c1d0c' : '#1e293b'} roughness={hasLeatherSofa ? 0.35 : 0.8} />
          </RoundedBox>
        </group>

        {/* Queued Customers */}
        {queue.slice(0, 3).map((npc, i) => (
          <CharacterAvatar
            key={npc.id}
            position={[-3.6 + i * 1.0, 0.08, 2.15]}
            shirtColor={npc.shirtColor}
          />
        ))}

        {/* Props */}
        <BarberPole position={[4.2, 0, -3.4]} />
        <PottedPlant position={[-4.2, 0, -3.2]} />

        <ContactShadows position={[0, 0.01, 0]} opacity={0.45} scale={12} blur={2} />
        <OrbitControls enablePan={false} maxPolarAngle={Math.PI / 2.2} minDistance={6} maxDistance={14} />
      </Canvas>
    </div>
  );
}
