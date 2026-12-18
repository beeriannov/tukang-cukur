'use client';

import { Canvas } from '@react-three/fiber';
import { OrbitControls, ContactShadows, RoundedBox } from '@react-three/drei';
import { CustomerNPC } from '@/types/game';

interface BarbershopSceneProps {
  activeCustomer: CustomerNPC | null;
  queueCount: number;
  chairCount?: number;
}

function BarberChair({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.55, 0.65, 0.3, 16]} />
        <meshStandardMaterial color="#374151" metalness={0.7} roughness={0.3} />
      </mesh>
      <RoundedBox args={[0.9, 0.25, 0.9]} radius={0.08} position={[0, 0.55, 0]} castShadow>
        <meshStandardMaterial color="#991b1b" roughness={0.5} />
      </RoundedBox>
      <RoundedBox args={[0.85, 0.95, 0.22]} radius={0.08} position={[0, 1.05, -0.35]} castShadow>
        <meshStandardMaterial color="#7f1d1d" roughness={0.5} />
      </RoundedBox>
    </group>
  );
}

function CustomerAvatar({ position, color }: { position: [number, number, number]; color: string }) {
  return (
    <group position={position}>
      <RoundedBox args={[0.55, 0.85, 0.4]} radius={0.1} position={[0, 0.9, 0]} castShadow>
        <meshStandardMaterial color={color} />
      </RoundedBox>
      <mesh position={[0, 1.65, 0]} castShadow>
        <sphereGeometry args={[0.28, 16, 16]} />
        <meshStandardMaterial color="#f1c27d" />
      </mesh>
      <mesh position={[0, 1.78, -0.02]} castShadow>
        <sphereGeometry args={[0.27, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
        <meshStandardMaterial color="#1f2937" />
      </mesh>
    </group>
  );
}

export default function BarbershopScene({ activeCustomer, queueCount, chairCount = 1 }: BarbershopSceneProps) {
  return (
    <div className="w-full h-[460px] rounded-2xl overflow-hidden border border-slate-700 bg-slate-900">
      <Canvas shadows camera={{ position: [7, 7, 7], fov: 35 }}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[6, 10, 5]} intensity={1.2} castShadow />

        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[10, 8]} />
          <meshStandardMaterial color="#d6d3d1" />
        </mesh>

        <mesh position={[0, 2, -4]} receiveShadow>
          <boxGeometry args={[10, 4, 0.25]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>

        <mesh position={[0, 2.2, -3.82]}>
          <boxGeometry args={[2.2, 1.8, 0.08]} />
          <meshStandardMaterial color="#93c5fd" metalness={0.9} roughness={0.1} />
        </mesh>

        {Array.from({ length: chairCount }).map((_, i) => (
          <BarberChair key={i} position={[i * 2.2 - ((chairCount - 1) * 1.1), 0, -2]} />
        ))}

        {activeCustomer && (
          <CustomerAvatar position={[0, 0.25, -2]} color="#0284c7" />
        )}

        <RoundedBox args={[3.2, 0.6, 1.0]} radius={0.1} position={[-2.8, 0.35, 2.2]} castShadow>
          <meshStandardMaterial color="#334155" />
        </RoundedBox>

        {Array.from({ length: Math.min(queueCount, 3) }).map((_, i) => (
          <CustomerAvatar key={i} position={[-3.6 + i * 0.9, 0.1, 2.2]} color="#10b981" />
        ))}

        <ContactShadows position={[0, 0.01, 0]} opacity={0.4} scale={12} blur={2} />
        <OrbitControls enablePan={false} maxPolarAngle={Math.PI / 2.2} minDistance={6} maxDistance={14} />
      </Canvas>
    </div>
  );
}
