'use client';

import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, ContactShadows, RoundedBox } from '@react-three/drei';
import type { Group } from 'three';
import { CustomerNPC, HiredEmployee, TimeOfDay } from '@/types/game';

interface BarbershopSceneProps {
  activeCustomer: CustomerNPC | null;
  queue: CustomerNPC[];
  installedUpgrades: string[];
  employees: HiredEmployee[];
  timeOfDay: TimeOfDay;
}

function BarberPole({ position }: { position: [number, number, number] }) {
  const ref = useRef<Group>(null);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 2.2;
  });

  return (
    <group position={position}>
      <mesh position={[0, 1.9, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.14, 0.08, 16]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.2} />
      </mesh>
      <group ref={ref} position={[0, 1.45, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.11, 0.11, 0.82, 12]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
        <mesh position={[0, 0.2, 0]} rotation={[0.35, 0, 0]}>
          <torusGeometry args={[0.115, 0.028, 8, 16]} />
          <meshStandardMaterial color="#dc2626" />
        </mesh>
        <mesh position={[0, 0, 0]} rotation={[0.35, 1.2, 0]}>
          <torusGeometry args={[0.115, 0.028, 8, 16]} />
          <meshStandardMaterial color="#2563eb" />
        </mesh>
        <mesh position={[0, -0.2, 0]} rotation={[0.35, 2.4, 0]}>
          <torusGeometry args={[0.115, 0.028, 8, 16]} />
          <meshStandardMaterial color="#dc2626" />
        </mesh>
      </group>
      <mesh position={[0, 1.0, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.14, 0.08, 16]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.2} />
      </mesh>
    </group>
  );
}

function BarberChair({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.07, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.52, 0.58, 0.14, 20]} />
        <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.32, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.13, 0.38, 16]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
      </mesh>
      <RoundedBox args={[0.88, 0.2, 0.88]} radius={0.07} position={[0, 0.54, 0]} castShadow>
        <meshStandardMaterial color="#991b1b" roughness={0.45} />
      </RoundedBox>
      <RoundedBox args={[0.84, 0.88, 0.2]} radius={0.07} position={[0, 1.02, -0.34]} castShadow>
        <meshStandardMaterial color="#7f1d1d" roughness={0.45} />
      </RoundedBox>
      <RoundedBox args={[0.1, 0.1, 0.68]} radius={0.03} position={[-0.44, 0.78, 0]} castShadow>
        <meshStandardMaterial color="#1e293b" metalness={0.5} />
      </RoundedBox>
      <RoundedBox args={[0.1, 0.1, 0.68]} radius={0.03} position={[0.44, 0.78, 0]} castShadow>
        <meshStandardMaterial color="#1e293b" metalness={0.5} />
      </RoundedBox>
    </group>
  );
}

function CharacterAvatar({
  position,
  shirtColor,
  isBarber = false,
  isSeated = false,
}: {
  position: [number, number, number];
  shirtColor: string;
  isBarber?: boolean;
  isSeated?: boolean;
}) {
  const animRef = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (animRef.current) {
      animRef.current.position.y = Math.sin(clock.getElapsedTime() * 2.4 + position[0]) * 0.025;
    }
  });

  const bodyOffsetY = isSeated ? -0.18 : 0;

  return (
    <group position={position}>
      <group ref={animRef} position={[0, bodyOffsetY, 0]}>
        {/* Legs */}
        {!isSeated ? (
          <>
            <RoundedBox args={[0.18, 0.58, 0.18]} radius={0.05} position={[-0.12, 0.29, 0]} castShadow>
              <meshStandardMaterial color="#1e293b" />
            </RoundedBox>
            <RoundedBox args={[0.18, 0.58, 0.18]} radius={0.05} position={[0.12, 0.29, 0]} castShadow>
              <meshStandardMaterial color="#1e293b" />
            </RoundedBox>
          </>
        ) : (
          <>
            <RoundedBox args={[0.17, 0.18, 0.42]} radius={0.05} position={[-0.12, 0.52, 0.15]} castShadow>
              <meshStandardMaterial color="#1e293b" />
            </RoundedBox>
            <RoundedBox args={[0.17, 0.18, 0.42]} radius={0.05} position={[0.12, 0.52, 0.15]} castShadow>
              <meshStandardMaterial color="#1e293b" />
            </RoundedBox>
          </>
        )}

        {/* Torso */}
        <RoundedBox args={[0.48, 0.68, 0.32]} radius={0.09} position={[0, 0.92, 0]} castShadow>
          <meshStandardMaterial color={shirtColor} />
        </RoundedBox>

        {/* Barber Apron */}
        {isBarber && (
          <RoundedBox args={[0.42, 0.56, 0.35]} radius={0.03} position={[0, 0.78, 0.02]} castShadow>
            <meshStandardMaterial color="#0f172a" roughness={0.6} />
          </RoundedBox>
        )}

        {/* Arms */}
        <RoundedBox args={[0.14, 0.46, 0.14]} radius={0.05} position={[-0.31, 0.92, 0]} castShadow>
          <meshStandardMaterial color={shirtColor} />
        </RoundedBox>
        <RoundedBox args={[0.14, 0.46, 0.14]} radius={0.05} position={[0.31, 0.92, 0]} castShadow>
          <meshStandardMaterial color={shirtColor} />
        </RoundedBox>

        {/* Head & Hair */}
        <mesh position={[0, 1.54, 0]} castShadow>
          <sphereGeometry args={[0.23, 16, 16]} />
          <meshStandardMaterial color="#f1c27d" />
        </mesh>
        <mesh position={[0, 1.63, -0.02]} castShadow>
          <sphereGeometry args={[0.228, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
          <meshStandardMaterial color="#18181b" />
        </mesh>
      </group>
    </group>
  );
}

function CashierCounter({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <RoundedBox args={[2.1, 0.95, 0.78]} radius={0.06} position={[0, 0.48, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#78350f" roughness={0.6} />
      </RoundedBox>
      <RoundedBox args={[2.18, 0.08, 0.86]} radius={0.03} position={[0, 0.97, 0]} castShadow>
        <meshStandardMaterial color="#d6d3d1" roughness={0.3} />
      </RoundedBox>
      {/* Small Monitor / POS */}
      <RoundedBox args={[0.42, 0.3, 0.05]} radius={0.02} position={[-0.35, 1.18, -0.1]} castShadow>
        <meshStandardMaterial color="#0f172a" />
      </RoundedBox>
      {/* Pomade Display */}
      <mesh position={[0.45, 1.07, 0.08]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 0.12, 12]} />
        <meshStandardMaterial color="#f59e0b" />
      </mesh>
      <mesh position={[0.65, 1.07, 0.08]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 0.12, 12]} />
        <meshStandardMaterial color="#38bdf8" />
      </mesh>
    </group>
  );
}

function PottedPlant({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.24, 0]} castShadow>
        <cylinderGeometry args={[0.23, 0.17, 0.48, 12]} />
        <meshStandardMaterial color="#b45309" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.76, 0]} castShadow>
        <dodecahedronGeometry args={[0.36, 0]} />
        <meshStandardMaterial color="#15803d" roughness={0.7} />
      </mesh>
    </group>
  );
}

export default function BarbershopScene({
  activeCustomer,
  queue,
  installedUpgrades,
  employees,
  timeOfDay,
}: BarbershopSceneProps) {
  const hasLedMirror = installedUpgrades.includes('mirror-led');
  const hasSecondChair = installedUpgrades.includes('chair-classic');
  const hasLeatherSofa = installedUpgrades.includes('sofa-leather');
  const hasAc = installedUpgrades.includes('ac-1pk');

  const chairCount = hasSecondChair ? 2 : 1;
  const hasCashier = employees.some((e) => e.role === 'cashier' || e.role === 'branch_manager');
  const extraBarber = employees.find(
    (e) => e.role === 'junior_barber' || e.role === 'senior_barber' || e.role === 'master_barber'
  );

  const ambientIntensity =
    timeOfDay === 'morning' ? 0.85 : timeOfDay === 'afternoon' ? 0.95 : timeOfDay === 'evening' ? 0.65 : 0.42;
  const lightColor =
    timeOfDay === 'morning' ? '#fef3c7' : timeOfDay === 'afternoon' ? '#ffffff' : timeOfDay === 'evening' ? '#fdba74' : '#93c5fd';

  return (
    <div className="w-full h-[360px] sm:h-[450px] rounded-2xl overflow-hidden border border-slate-700 bg-slate-900 relative">
      <Canvas shadows camera={{ position: [7.8, 7.2, 8.2], fov: 35 }}>
        <ambientLight intensity={ambientIntensity} color={lightColor} />
        <directionalLight position={[6, 10, 5]} intensity={timeOfDay === 'night' ? 0.7 : 1.35} color={lightColor} castShadow />

        {/* Floor */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[10, 8]} />
          <meshStandardMaterial color="#e7e5e4" roughness={0.7} />
        </mesh>

        {/* Barber Mat */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -1.8]} receiveShadow>
          <planeGeometry args={[6.4, 2.8]} />
          <meshStandardMaterial color="#92400e" roughness={0.85} />
        </mesh>

        {/* Warm Modern Walls (fixed dark contrast from Phase 2) */}
        <mesh position={[0, 2, -4]} receiveShadow>
          <boxGeometry args={[10, 4, 0.25]} />
          <meshStandardMaterial color="#334155" roughness={0.85} />
        </mesh>
        {/* Wood Wainscoting Trim on Back Wall */}
        <mesh position={[0, 0.65, -3.86]} receiveShadow>
          <boxGeometry args={[10, 1.3, 0.06]} />
          <meshStandardMaterial color="#57534e" roughness={0.75} />
        </mesh>
        <mesh position={[-5, 2, 0]} receiveShadow>
          <boxGeometry args={[0.25, 4, 8]} />
          <meshStandardMaterial color="#273449" roughness={0.85} />
        </mesh>

        {/* Mirrors & Vanity Shelves */}
        {Array.from({ length: chairCount }).map((_, i) => {
          const xPos = chairCount === 2 ? (i === 0 ? -1.45 : 1.45) : 0;
          return (
            <group key={i} position={[xPos, 2.15, -3.8]}>
              <mesh>
                <boxGeometry args={[2.0, 1.65, 0.06]} />
                <meshStandardMaterial
                  color={hasLedMirror ? '#38bdf8' : '#475569'}
                  emissive={hasLedMirror ? '#0ea5e9' : '#000000'}
                  emissiveIntensity={hasLedMirror ? 0.65 : 0}
                />
              </mesh>
              <mesh position={[0, 0, 0.04]}>
                <boxGeometry args={[1.82, 1.48, 0.04]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.88} roughness={0.12} />
              </mesh>
              {/* Vanity Shelf */}
              <RoundedBox args={[1.9, 0.1, 0.34]} radius={0.02} position={[0, -0.95, 0.16]} castShadow>
                <meshStandardMaterial color="#78350f" />
              </RoundedBox>
            </group>
          );
        })}

        {/* AC Split Upgrade */}
        {hasAc && (
          <RoundedBox args={[1.9, 0.42, 0.32]} radius={0.06} position={[3.3, 3.3, -3.7]} castShadow>
            <meshStandardMaterial color="#f8fafc" roughness={0.3} />
          </RoundedBox>
        )}

        {/* Barber Chairs */}
        {Array.from({ length: chairCount }).map((_, i) => {
          const xPos = chairCount === 2 ? (i === 0 ? -1.45 : 1.45) : 0;
          return <BarberChair key={i} position={[xPos, 0, -2]} />;
        })}

        {/* Main Player Barber (positioned cleanly beside Chair 1) */}
        <CharacterAvatar
          position={[chairCount === 2 ? -2.35 : 0.95, 0, -2.0]}
          shirtColor="#f59e0b"
          isBarber
        />

        {/* Extra Hired Barber beside Chair 2 */}
        {extraBarber && chairCount === 2 && (
          <CharacterAvatar
            position={[2.35, 0, -2.0]}
            shirtColor={extraBarber.shirtColor}
            isBarber
          />
        )}

        {/* Active Customer Seated on Chair 1 */}
        {activeCustomer && (
          <CharacterAvatar
            position={[chairCount === 2 ? -1.45 : 0, 0.2, -1.98]}
            shirtColor={activeCustomer.shirtColor}
            isSeated
          />
        )}

        {/* Waiting Sofa */}
        <group position={[-2.6, 0, 2.2]}>
          <RoundedBox args={[3.4, 0.52, 0.96]} radius={0.08} position={[0, 0.26, 0]} castShadow>
            <meshStandardMaterial color={hasLeatherSofa ? '#7c2d12' : '#475569'} roughness={hasLeatherSofa ? 0.35 : 0.8} />
          </RoundedBox>
          <RoundedBox args={[3.4, 0.62, 0.2]} radius={0.07} position={[0, 0.66, 0.4]} castShadow>
            <meshStandardMaterial color={hasLeatherSofa ? '#5c1d0c' : '#334155'} roughness={hasLeatherSofa ? 0.35 : 0.8} />
          </RoundedBox>
        </group>

        {/* Queued Customers (seated cleanly on sofa) */}
        {queue.slice(0, 3).map((npc, i) => (
          <CharacterAvatar
            key={npc.id}
            position={[-3.55 + i * 0.95, 0.14, 2.08]}
            shirtColor={npc.shirtColor}
            isSeated
          />
        ))}

        {/* Cashier Counter & Hired Cashier */}
        <CashierCounter position={[3.0, 0, 2.1]} />
        {hasCashier && (
          <CharacterAvatar position={[3.0, 0, 2.9]} shirtColor="#10b981" />
        )}

        {/* Props */}
        <BarberPole position={[4.2, 0, -3.35]} />
        <PottedPlant position={[-4.2, 0, -3.15]} />

        <ContactShadows position={[0, 0.01, 0]} opacity={0.4} scale={12} blur={2} />
        <OrbitControls enablePan={false} maxPolarAngle={Math.PI / 2.2} minDistance={6.5} maxDistance={14} />
      </Canvas>
    </div>
  );
}
