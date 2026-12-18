'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, ContactShadows, RoundedBox, Float } from '@react-three/drei';
import * as THREE from 'three';
import type { Group, InstancedMesh } from 'three';
import { CustomerNPC, HiredEmployee, TimeOfDay } from '@/types/game';

interface BarbershopSceneProps {
  activeCustomer: CustomerNPC | null;
  queue: CustomerNPC[];
  installedUpgrades: string[];
  employees: HiredEmployee[];
  timeOfDay: TimeOfDay;
  isCutting?: boolean;
  cutToolIndex?: number;
  cutBurstKey?: number;
}

// ---------- Procedural Canvas Textures (tanpa file eksternal) ----------
function useWoodTexture() {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#c8a882';
    ctx.fillRect(0, 0, 512, 512);

    const plankH = 64;
    for (let y = 0; y < 512; y += plankH) {
      const shade = (y / plankH) % 2 === 0 ? '#b8946d' : '#c6a27a';
      ctx.fillStyle = shade;
      ctx.fillRect(0, y, 512, plankH - 2);
      // wood grain lines
      ctx.strokeStyle = 'rgba(92, 60, 32, 0.16)';
      ctx.lineWidth = 1.5;
      for (let g = 0; g < 6; g++) {
        ctx.beginPath();
        const gy = y + 8 + g * 9;
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(170, gy + (g % 2 ? 4 : -4), 340, gy - (g % 2 ? 3 : -3), 512, gy);
        ctx.stroke();
      }
      // plank seam
      ctx.fillStyle = 'rgba(60, 38, 18, 0.35)';
      ctx.fillRect(0, y + plankH - 2, 512, 2);
      const offsetX = ((y / plankH) % 2) * 256;
      ctx.fillRect((offsetX + 120) % 512, y, 2, plankH);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2.5);
    return tex;
  }, []);
}

function useWallSlatTexture() {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#2c221b';
    ctx.fillRect(0, 0, 256, 256);

    for (let x = 0; x < 256; x += 24) {
      ctx.fillStyle = x % 48 === 0 ? '#6d4c33' : '#5e402a';
      ctx.fillRect(x + 2, 0, 18, 256);
      ctx.fillStyle = 'rgba(255,230,200,0.06)';
      ctx.fillRect(x + 4, 0, 3, 256);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 1);
    return tex;
  }, []);
}

function useSignTexture() {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TUKANG CUKUR', 256, 54);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('CLASSIC & MODERN BARBERSHOP', 256, 94);
    return new THREE.CanvasTexture(canvas);
  }, []);
}

// ---------- Animated Falling Hair Clippings ----------
function HairParticles({
  position,
  active,
  burstKey,
}: {
  position: [number, number, number];
  active: boolean;
  burstKey: number;
}) {
  const meshRef = useRef<InstancedMesh>(null);
  const count = 42;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const data = useMemo(
    () =>
      Array.from({ length: count }, () => ({
        x: (Math.random() - 0.5) * 0.55,
        y: 1.55 + Math.random() * 0.35,
        z: (Math.random() - 0.5) * 0.55,
        vx: (Math.random() - 0.5) * 0.012,
        vy: -0.012 - Math.random() * 0.018,
        vz: (Math.random() - 0.5) * 0.012,
        rot: Math.random() * Math.PI,
      })),
    []
  );

  useEffect(() => {
    // Reset partikel saat pemain menekan tombol POTONG
    data.forEach((p) => {
      p.x = (Math.random() - 0.5) * 0.4;
      p.y = 1.65 + Math.random() * 0.25;
      p.z = (Math.random() - 0.5) * 0.4;
      p.vx = (Math.random() - 0.5) * 0.025;
      p.vy = -0.008 - Math.random() * 0.022;
      p.vz = (Math.random() - 0.5) * 0.025;
    });
  }, [burstKey, data]);

  useFrame(() => {
    if (!meshRef.current) return;
    data.forEach((p, i) => {
      if (active) {
        p.x += p.vx;
        p.y += p.vy;
        p.z += p.vz;
        p.rot += 0.1;
        if (p.y < 0.04) {
          p.x = (Math.random() - 0.5) * 0.42;
          p.y = 1.62 + Math.random() * 0.2;
          p.z = (Math.random() - 0.5) * 0.42;
        }
        dummy.position.set(position[0] + p.x, p.y, position[2] + p.z);
        dummy.rotation.set(p.rot, p.rot * 0.7, 0);
        dummy.scale.set(0.035, 0.012, 0.06);
      } else {
        dummy.scale.set(0, 0, 0);
      }
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#18181b" roughness={0.9} />
    </instancedMesh>
  );
}

// ---------- Smooth Camera Rig ----------
function CameraRig({ isCutting, chairCount }: { isCutting: boolean; chairCount: number }) {
  const { camera } = useThree();
  const targetPos = useRef(new THREE.Vector3());

  useFrame(() => {
    if (isCutting) {
      const focusX = chairCount === 2 ? -1.45 : 0;
      targetPos.current.set(focusX + 1.85, 2.55, 0.85);
      camera.position.lerp(targetPos.current, 0.06);
      camera.lookAt(focusX, 1.35, -2.0);
    }
  });

  return null;
}

// ---------- Props & Furniture ----------
function BarberPole({ position }: { position: [number, number, number] }) {
  const ref = useRef<Group>(null);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 2.5;
  });

  return (
    <group position={position}>
      <mesh position={[0, 1.92, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.15, 0.1, 16]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[0, 2.02, 0]}>
        <sphereGeometry args={[0.1, 16, 16]} />
        <meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={1.2} />
      </mesh>
      <group ref={ref} position={[0, 1.45, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.11, 0.11, 0.84, 16]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.2} />
        </mesh>
        {[0.24, 0, -0.24].map((y, idx) => (
          <mesh key={idx} position={[0, y, 0]} rotation={[0.38, idx * 1.1, 0]}>
            <torusGeometry args={[0.115, 0.028, 10, 18]} />
            <meshStandardMaterial color={idx % 2 === 0 ? '#dc2626' : '#2563eb'} roughness={0.3} />
          </mesh>
        ))}
      </group>
      <mesh position={[0, 0.98, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.15, 0.1, 16]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2} />
      </mesh>
    </group>
  );
}

function PendantLamp({ position, isOn }: { position: [number, number, number]; isOn: boolean }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 1.1, 8]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh position={[0, 0, 0]}>
        <coneGeometry args={[0.32, 0.22, 16, 1, true]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.35} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, -0.04, 0]}>
        <sphereGeometry args={[0.08, 12, 12]} />
        <meshStandardMaterial
          color="#fef3c7"
          emissive="#fbbf24"
          emissiveIntensity={isOn ? 2.2 : 0.4}
        />
      </mesh>
    </group>
  );
}

function BarberChair({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Chrome Base */}
      <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.52, 0.58, 0.12, 24]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
      </mesh>
      {/* Hydraulic Pump */}
      <mesh position={[0, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.13, 0.38, 16]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.18} />
      </mesh>
      {/* Footrest */}
      <RoundedBox args={[0.58, 0.06, 0.28]} radius={0.02} position={[0, 0.28, 0.58]} castShadow>
        <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.25} />
      </RoundedBox>
      <mesh position={[0, 0.42, 0.42]} rotation={[0.5, 0, 0]}>
        <boxGeometry args={[0.45, 0.05, 0.32]} />
        <meshStandardMaterial color="#334155" metalness={0.7} />
      </mesh>
      {/* Seat Cushion */}
      <RoundedBox args={[0.86, 0.2, 0.84]} radius={0.08} position={[0, 0.54, 0]} castShadow>
        <meshStandardMaterial color="#7f1d1d" roughness={0.38} />
      </RoundedBox>
      {/* Backrest */}
      <RoundedBox args={[0.82, 0.86, 0.2]} radius={0.08} position={[0, 1.0, -0.34]} rotation={[-0.08, 0, 0]} castShadow>
        <meshStandardMaterial color="#991b1b" roughness={0.38} />
      </RoundedBox>
      {/* Headrest */}
      <RoundedBox args={[0.4, 0.22, 0.16]} radius={0.06} position={[0, 1.54, -0.38]} castShadow>
        <meshStandardMaterial color="#7f1d1d" roughness={0.35} />
      </RoundedBox>
      {/* Chrome Armrests */}
      <RoundedBox args={[0.1, 0.09, 0.68]} radius={0.03} position={[-0.45, 0.78, 0.02]} castShadow>
        <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.3} />
      </RoundedBox>
      <RoundedBox args={[0.1, 0.09, 0.68]} radius={0.03} position={[0.45, 0.78, 0.02]} castShadow>
        <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.3} />
      </RoundedBox>
      <mesh position={[-0.45, 0.64, 0.22]}>
        <cylinderGeometry args={[0.03, 0.03, 0.26, 8]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.9} />
      </mesh>
      <mesh position={[0.45, 0.64, 0.22]}>
        <cylinderGeometry args={[0.03, 0.03, 0.26, 8]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.9} />
      </mesh>
    </group>
  );
}

// ---------- Realistic Articulated Human Avatar ----------
function RealisticAvatar({
  position,
  shirtColor,
  pantsColor = '#1e293b',
  skinColor = '#e0ac69',
  hairColor = '#18181b',
  hairStyle = 'fade',
  isBarber = false,
  isSeated = false,
  isCaped = false,
  isCutting = false,
  cutToolIndex = 0,
  rotationY = 0,
}: {
  position: [number, number, number];
  shirtColor: string;
  pantsColor?: string;
  skinColor?: string;
  hairColor?: string;
  hairStyle?: 'fade' | 'quiff' | 'buzz';
  isBarber?: boolean;
  isSeated?: boolean;
  isCaped?: boolean;
  isCutting?: boolean;
  cutToolIndex?: number;
  rotationY?: number;
}) {
  const bodyRef = useRef<Group>(null);
  const rightArmRef = useRef<Group>(null);
  const leftArmRef = useRef<Group>(null);
  const headRef = useRef<Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (bodyRef.current) {
      bodyRef.current.position.y = (isSeated ? -0.18 : 0) + Math.sin(t * 2.3 + position[0]) * 0.018;
    }

    if (isBarber && isCutting) {
      // Gerakan tangan kanan memegang clipper/gunting mengitari kepala pelanggan
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = -1.15 + Math.sin(t * 14) * 0.16;
        rightArmRef.current.rotation.z = -0.25 + Math.sin(t * 5) * 0.22;
      }
      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = -0.85 + Math.cos(t * 3) * 0.08;
        leftArmRef.current.rotation.z = 0.2;
      }
      if (bodyRef.current) {
        bodyRef.current.rotation.y = Math.sin(t * 3.5) * 0.14;
      }
    } else if (isBarber) {
      if (rightArmRef.current) rightArmRef.current.rotation.set(Math.sin(t * 1.6) * 0.06, 0, -0.08);
      if (leftArmRef.current) leftArmRef.current.rotation.set(-Math.sin(t * 1.6) * 0.06, 0, 0.08);
      if (bodyRef.current) bodyRef.current.rotation.y = 0;
    }

    if (headRef.current && isSeated && !isCaped) {
      headRef.current.rotation.y = Math.sin(t * 1.2 + position[0]) * 0.18;
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <group ref={bodyRef}>
        {/* Legs & Shoes */}
        {!isSeated ? (
          <>
            <RoundedBox args={[0.16, 0.56, 0.16]} radius={0.05} position={[-0.12, 0.34, 0]} castShadow>
              <meshStandardMaterial color={pantsColor} roughness={0.8} />
            </RoundedBox>
            <RoundedBox args={[0.16, 0.56, 0.16]} radius={0.05} position={[0.12, 0.34, 0]} castShadow>
              <meshStandardMaterial color={pantsColor} roughness={0.8} />
            </RoundedBox>
            {/* Sneakers */}
            <RoundedBox args={[0.17, 0.1, 0.27]} radius={0.04} position={[-0.12, 0.05, 0.04]} castShadow>
              <meshStandardMaterial color="#f8fafc" roughness={0.4} />
            </RoundedBox>
            <RoundedBox args={[0.17, 0.1, 0.27]} radius={0.04} position={[0.12, 0.05, 0.04]} castShadow>
              <meshStandardMaterial color="#f8fafc" roughness={0.4} />
            </RoundedBox>
          </>
        ) : (
          <>
            <RoundedBox args={[0.16, 0.16, 0.38]} radius={0.05} position={[-0.12, 0.56, 0.16]} castShadow>
              <meshStandardMaterial color={pantsColor} roughness={0.8} />
            </RoundedBox>
            <RoundedBox args={[0.16, 0.16, 0.38]} radius={0.05} position={[0.12, 0.56, 0.16]} castShadow>
              <meshStandardMaterial color={pantsColor} roughness={0.8} />
            </RoundedBox>
            <RoundedBox args={[0.15, 0.38, 0.15]} radius={0.04} position={[-0.12, 0.38, 0.32]} castShadow>
              <meshStandardMaterial color={pantsColor} roughness={0.8} />
            </RoundedBox>
            <RoundedBox args={[0.15, 0.38, 0.15]} radius={0.04} position={[0.12, 0.38, 0.32]} castShadow>
              <meshStandardMaterial color={pantsColor} roughness={0.8} />
            </RoundedBox>
            <RoundedBox args={[0.16, 0.09, 0.24]} radius={0.03} position={[-0.12, 0.17, 0.36]} castShadow>
              <meshStandardMaterial color="#0f172a" roughness={0.5} />
            </RoundedBox>
            <RoundedBox args={[0.16, 0.09, 0.24]} radius={0.03} position={[0.12, 0.17, 0.36]} castShadow>
              <meshStandardMaterial color="#0f172a" roughness={0.5} />
            </RoundedBox>
          </>
        )}

        {/* Torso */}
        <RoundedBox args={[0.46, 0.64, 0.28]} radius={0.09} position={[0, 0.94, 0]} castShadow>
          <meshStandardMaterial color={shirtColor} roughness={0.65} />
        </RoundedBox>

        {/* Neck */}
        <mesh position={[0, 1.29, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.09, 0.12, 12]} />
          <meshStandardMaterial color={skinColor} roughness={0.6} />
        </mesh>

        {/* Barber Apron + Pocket */}
        {isBarber && (
          <group>
            <RoundedBox args={[0.4, 0.54, 0.32]} radius={0.04} position={[0, 0.78, 0.02]} castShadow>
              <meshStandardMaterial color="#0f172a" roughness={0.75} />
            </RoundedBox>
            <RoundedBox args={[0.24, 0.14, 0.04]} radius={0.01} position={[0, 0.72, 0.18]}>
              <meshStandardMaterial color="#78350f" roughness={0.6} />
            </RoundedBox>
          </group>
        )}

        {/* Barber Cape for Active Seated Customer */}
        {isCaped && (
          <mesh position={[0, 0.88, 0.09]} castShadow>
            <cylinderGeometry args={[0.16, 0.52, 0.88, 18]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} />
          </mesh>
        )}

        {/* Left Arm */}
        <group ref={leftArmRef} position={[-0.29, 1.16, 0]}>
          <RoundedBox args={[0.13, 0.46, 0.13]} radius={0.05} position={[0, -0.2, 0]} castShadow>
            <meshStandardMaterial color={isCaped ? '#1e293b' : shirtColor} roughness={0.6} />
          </RoundedBox>
          <mesh position={[0, -0.45, 0]}>
            <sphereGeometry args={[0.068, 10, 10]} />
            <meshStandardMaterial color={skinColor} />
          </mesh>
        </group>

        {/* Right Arm + Realistic Barber Tool */}
        <group ref={rightArmRef} position={[0.29, 1.16, 0]}>
          <RoundedBox args={[0.13, 0.46, 0.13]} radius={0.05} position={[0, -0.2, 0]} castShadow>
            <meshStandardMaterial color={isCaped ? '#1e293b' : shirtColor} roughness={0.6} />
          </RoundedBox>
          <mesh position={[0, -0.45, 0]}>
            <sphereGeometry args={[0.068, 10, 10]} />
            <meshStandardMaterial color={skinColor} />
          </mesh>
          {isBarber && (
            <group position={[0, -0.48, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
              {cutToolIndex === 2 ? (
                /* Gunting */
                <group>
                  <mesh position={[-0.02, 0.1, 0]} rotation={[0, 0, 0.15]}>
                    <boxGeometry args={[0.015, 0.22, 0.01]} />
                    <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.1} />
                  </mesh>
                  <mesh position={[0.02, 0.1, 0]} rotation={[0, 0, -0.15]}>
                    <boxGeometry args={[0.015, 0.22, 0.01]} />
                    <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.1} />
                  </mesh>
                </group>
              ) : (
                /* Clipper / Trimmer */
                <group>
                  <RoundedBox args={[0.075, 0.18, 0.055]} radius={0.02} castShadow>
                    <meshStandardMaterial color={cutToolIndex === 1 ? '#f59e0b' : '#1e293b'} metalness={0.7} roughness={0.25} />
                  </RoundedBox>
                  <mesh position={[0, 0.11, 0]}>
                    <boxGeometry args={[0.08, 0.04, 0.03]} />
                    <meshStandardMaterial color="#cbd5e1" metalness={0.95} roughness={0.15} />
                  </mesh>
                </group>
              )}
            </group>
          )}
        </group>

        {/* Head with Facial Details */}
        <group ref={headRef} position={[0, 1.54, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.215, 20, 20]} />
            <meshStandardMaterial color={skinColor} roughness={0.55} />
          </mesh>
          {/* Ears */}
          <mesh position={[-0.21, 0, 0]}>
            <sphereGeometry args={[0.05, 8, 8]} />
            <meshStandardMaterial color={skinColor} />
          </mesh>
          <mesh position={[0.21, 0, 0]}>
            <sphereGeometry args={[0.05, 8, 8]} />
            <meshStandardMaterial color={skinColor} />
          </mesh>
          {/* Eyes & Brows */}
          <mesh position={[-0.07, 0.025, 0.19]}>
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
          <mesh position={[0.07, 0.025, 0.19]}>
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
          <mesh position={[-0.07, 0.07, 0.195]}>
            <boxGeometry args={[0.065, 0.014, 0.014]} />
            <meshStandardMaterial color={hairColor} />
          </mesh>
          <mesh position={[0.07, 0.07, 0.195]}>
            <boxGeometry args={[0.065, 0.014, 0.014]} />
            <meshStandardMaterial color={hairColor} />
          </mesh>
          {/* Nose */}
          <mesh position={[0, -0.015, 0.215]}>
            <sphereGeometry args={[0.026, 8, 8]} />
            <meshStandardMaterial color={skinColor} />
          </mesh>
          {/* Mouth / Slight Smile */}
          <mesh position={[0, -0.08, 0.192]}>
            <boxGeometry args={[0.075, 0.015, 0.015]} />
            <meshStandardMaterial color="#7f1d1d" />
          </mesh>

          {/* Hair Styles */}
          <mesh position={[0, 0.09, -0.015]} castShadow>
            <sphereGeometry args={[0.218, 18, 18, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
            <meshStandardMaterial color={hairColor} roughness={0.75} />
          </mesh>
          {hairStyle === 'quiff' && (
            <RoundedBox args={[0.28, 0.12, 0.22]} radius={0.05} position={[0, 0.21, 0.08]} rotation={[-0.25, 0, 0]} castShadow>
              <meshStandardMaterial color={hairColor} roughness={0.75} />
            </RoundedBox>
          )}
        </group>
      </group>
    </group>
  );
}

function CashierCounter({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <RoundedBox args={[2.2, 0.94, 0.8]} radius={0.06} position={[0, 0.47, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#5c3a21" roughness={0.55} />
      </RoundedBox>
      {/* Marble Top */}
      <RoundedBox args={[2.28, 0.08, 0.88]} radius={0.03} position={[0, 0.96, 0]} castShadow>
        <meshStandardMaterial color="#f5f5f4" roughness={0.22} />
      </RoundedBox>
      {/* Glowing POS Monitor */}
      <RoundedBox args={[0.44, 0.3, 0.05]} radius={0.02} position={[-0.4, 1.18, -0.1]} castShadow>
        <meshStandardMaterial color="#0f172a" />
      </RoundedBox>
      <mesh position={[-0.4, 1.18, -0.07]}>
        <planeGeometry args={[0.38, 0.24]} />
        <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.6} />
      </mesh>
      {/* Pomade & Tonic Jars */}
      <mesh position={[0.42, 1.07, 0.08]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 0.12, 12]} />
        <meshStandardMaterial color="#f59e0b" metalness={0.3} roughness={0.3} />
      </mesh>
      <mesh position={[0.62, 1.07, 0.08]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 0.12, 12]} />
        <meshStandardMaterial color="#0ea5e9" metalness={0.3} roughness={0.3} />
      </mesh>
      <mesh position={[0.8, 1.12, -0.04]} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 0.22, 12]} />
        <meshStandardMaterial color="#10b981" roughness={0.25} />
      </mesh>
    </group>
  );
}

function PottedPlant({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.24, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.18, 0.48, 14]} />
        <meshStandardMaterial color="#9a3412" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow>
        <dodecahedronGeometry args={[0.36, 1]} />
        <meshStandardMaterial color="#15803d" roughness={0.65} />
      </mesh>
      <mesh position={[0.14, 0.94, 0.1]} castShadow>
        <dodecahedronGeometry args={[0.22, 1]} />
        <meshStandardMaterial color="#16a34a" roughness={0.65} />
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
  isCutting = false,
  cutToolIndex = 0,
  cutBurstKey = 0,
}: BarbershopSceneProps) {
  const woodTex = useWoodTexture();
  const wallTex = useWallSlatTexture();
  const signTex = useSignTexture();

  const hasLedMirror = installedUpgrades.includes('mirror-led');
  const hasSecondChair = installedUpgrades.includes('chair-classic');
  const hasLeatherSofa = installedUpgrades.includes('sofa-leather');
  const hasAc = installedUpgrades.includes('ac-1pk');

  const chairCount = hasSecondChair ? 2 : 1;
  const activeChairX = chairCount === 2 ? -1.45 : 0;
  const hasCashier = employees.some((e) => e.role === 'cashier' || e.role === 'branch_manager');
  const extraBarber = employees.find(
    (e) => e.role === 'junior_barber' || e.role === 'senior_barber' || e.role === 'master_barber'
  );

  const isLampOn = timeOfDay === 'evening' || timeOfDay === 'night' || hasLedMirror;
  const ambientIntensity =
    timeOfDay === 'morning' ? 0.78 : timeOfDay === 'afternoon' ? 0.9 : timeOfDay === 'evening' ? 0.62 : 0.45;
  const lightColor =
    timeOfDay === 'morning' ? '#fef3c7' : timeOfDay === 'afternoon' ? '#ffffff' : timeOfDay === 'evening' ? '#fdba74' : '#bfdbfe';

  return (
    <div className="w-full h-[380px] sm:h-[470px] rounded-2xl overflow-hidden border border-slate-700 bg-slate-900 relative">
      <Canvas shadows camera={{ position: [7.6, 6.9, 8.0], fov: 35 }}>
        <ambientLight intensity={ambientIntensity} color={lightColor} />
        <directionalLight position={[6, 10, 5]} intensity={timeOfDay === 'night' ? 0.65 : 1.25} color={lightColor} castShadow />
        <pointLight position={[0, 3.4, -1.6]} intensity={isLampOn ? 1.8 : 0.8} distance={8} color="#fde68a" />

        {/* Procedural Wood Plank Floor */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[10, 8]} />
          <meshStandardMaterial map={woodTex} roughness={0.62} />
        </mesh>

        {/* Barber Anti-Fatigue Rubber Mat */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -1.85]} receiveShadow>
          <planeGeometry args={[6.4, 2.7]} />
          <meshStandardMaterial color="#1f2937" roughness={0.92} />
        </mesh>

        {/* Back Wall with Wood Slats */}
        <mesh position={[0, 2, -4]} receiveShadow>
          <boxGeometry args={[10, 4, 0.25]} />
          <meshStandardMaterial map={wallTex} roughness={0.78} />
        </mesh>
        {/* Baseboard Trim */}
        <mesh position={[0, 0.14, -3.86]}>
          <boxGeometry args={[10, 0.28, 0.08]} />
          <meshStandardMaterial color="#1c1917" />
        </mesh>
        {/* Side Accent Wall */}
        <mesh position={[-5, 2, 0]} receiveShadow>
          <boxGeometry args={[0.25, 4, 8]} />
          <meshStandardMaterial color="#334155" roughness={0.85} />
        </mesh>

        {/* Illuminated Signboard */}
        <mesh position={[0, 3.42, -3.83]}>
          <planeGeometry args={[3.4, 0.82]} />
          <meshStandardMaterial map={signTex} emissive="#f59e0b" emissiveIntensity={0.25} />
        </mesh>

        {/* Ceiling Pendant Lamps */}
        <PendantLamp position={[-1.45, 3.45, -1.8]} isOn={isLampOn} />
        <PendantLamp position={[1.45, 3.45, -1.8]} isOn={isLampOn} />

        {/* Mirrors & Vanity Shelves with Bottles */}
        {Array.from({ length: chairCount }).map((_, i) => {
          const xPos = chairCount === 2 ? (i === 0 ? -1.45 : 1.45) : 0;
          return (
            <group key={i} position={[xPos, 2.08, -3.8]}>
              <mesh>
                <boxGeometry args={[2.0, 1.6, 0.06]} />
                <meshStandardMaterial
                  color={hasLedMirror ? '#38bdf8' : '#1e293b'}
                  emissive={hasLedMirror ? '#0ea5e9' : '#000000'}
                  emissiveIntensity={hasLedMirror ? 0.9 : 0}
                />
              </mesh>
              <mesh position={[0, 0, 0.04]}>
                <boxGeometry args={[1.82, 1.44, 0.04]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.08} />
              </mesh>
              {/* Vanity Shelf */}
              <RoundedBox args={[1.95, 0.1, 0.36]} radius={0.02} position={[0, -0.92, 0.18]} castShadow>
                <meshStandardMaterial color="#451a03" roughness={0.5} />
              </RoundedBox>
              {/* Spray bottle & clippers on shelf */}
              <mesh position={[-0.65, -0.78, 0.18]}>
                <cylinderGeometry args={[0.045, 0.045, 0.18, 10]} />
                <meshStandardMaterial color="#38bdf8" />
              </mesh>
              <mesh position={[0.65, -0.81, 0.18]}>
                <cylinderGeometry args={[0.06, 0.06, 0.1, 10]} />
                <meshStandardMaterial color="#f59e0b" />
              </mesh>
            </group>
          );
        })}

        {/* AC Split Upgrade */}
        {hasAc && (
          <RoundedBox args={[1.9, 0.42, 0.32]} radius={0.06} position={[3.35, 3.25, -3.7]} castShadow>
            <meshStandardMaterial color="#f8fafc" roughness={0.28} />
          </RoundedBox>
        )}

        {/* Barber Chairs */}
        {Array.from({ length: chairCount }).map((_, i) => {
          const xPos = chairCount === 2 ? (i === 0 ? -1.45 : 1.45) : 0;
          return <BarberChair key={i} position={[xPos, 0, -2.0]} />;
        })}

        {/* Main Player Barber (bergerak ke belakang-samping kursi saat sedang mencukur!) */}
        <RealisticAvatar
          position={
            isCutting
              ? [activeChairX + 0.52, 0, -2.35]
              : [chairCount === 2 ? -2.35 : 0.92, 0, -2.0]
          }
          rotationY={isCutting ? -1.05 : -0.45}
          shirtColor="#f59e0b"
          hairStyle="quiff"
          isBarber
          isCutting={isCutting}
          cutToolIndex={cutToolIndex}
        />

        {/* Extra Hired Barber beside Chair 2 */}
        {extraBarber && chairCount === 2 && (
          <RealisticAvatar
            position={[2.35, 0, -2.0]}
            rotationY={-0.6}
            shirtColor={extraBarber.shirtColor}
            isBarber
          />
        )}

        {/* Active Customer Seated on Chair 1 with Barber Cape */}
        {activeCustomer && (
          <RealisticAvatar
            position={[activeChairX, 0.18, -1.96]}
            shirtColor={activeCustomer.shirtColor}
            isSeated
            isCaped
            hairStyle={activeCustomer.difficulty >= 3 ? 'quiff' : 'fade'}
          />
        )}

        {/* Live Hair Clippings Particles */}
        <HairParticles
          position={[activeChairX, 0, -1.96]}
          active={isCutting}
          burstKey={cutBurstKey}
        />

        {/* Waiting Area Sofa + Side Coffee Table */}
        <group position={[-2.6, 0, 2.2]}>
          <RoundedBox args={[3.4, 0.48, 0.94]} radius={0.09} position={[0, 0.28, 0]} castShadow>
            <meshStandardMaterial color={hasLeatherSofa ? '#7c2d12' : '#475569'} roughness={hasLeatherSofa ? 0.35 : 0.8} />
          </RoundedBox>
          <RoundedBox args={[3.4, 0.62, 0.2]} radius={0.08} position={[0, 0.68, 0.4]} castShadow>
            <meshStandardMaterial color={hasLeatherSofa ? '#5c1d0c' : '#334155'} roughness={hasLeatherSofa ? 0.35 : 0.8} />
          </RoundedBox>
          <RoundedBox args={[0.18, 0.46, 0.9]} radius={0.06} position={[-1.72, 0.46, 0]} castShadow>
            <meshStandardMaterial color={hasLeatherSofa ? '#5c1d0c' : '#334155'} />
          </RoundedBox>
          <RoundedBox args={[0.18, 0.46, 0.9]} radius={0.06} position={[1.72, 0.46, 0]} castShadow>
            <meshStandardMaterial color={hasLeatherSofa ? '#5c1d0c' : '#334155'} />
          </RoundedBox>
        </group>

        {/* Queued Customers Seated Cleanly on Sofa */}
        {queue.slice(0, 3).map((npc, i) => (
          <RealisticAvatar
            key={npc.id}
            position={[-3.55 + i * 0.95, 0.16, 2.1]}
            rotationY={Math.PI}
            shirtColor={npc.shirtColor}
            isSeated
            hairStyle={i % 2 === 0 ? 'fade' : 'quiff'}
          />
        ))}

        {/* Cashier Counter & Hired Cashier */}
        <CashierCounter position={[3.0, 0, 2.1]} />
        {hasCashier && (
          <RealisticAvatar
            position={[3.0, 0, 2.95]}
            rotationY={Math.PI}
            shirtColor="#10b981"
          />
        )}

        {/* Props */}
        <Float speed={1.5} rotationIntensity={0.05} floatIntensity={0.05}>
          <BarberPole position={[4.25, 0, -3.35]} />
        </Float>
        <PottedPlant position={[-4.2, 0, -3.15]} />

        <CameraRig isCutting={isCutting} chairCount={chairCount} />
        <ContactShadows position={[0, 0.01, 0]} opacity={0.42} scale={12} blur={2} />
        <OrbitControls
          enabled={!isCutting}
          enablePan={false}
          maxPolarAngle={Math.PI / 2.15}
          minDistance={6.2}
          maxDistance={14}
        />
      </Canvas>

      {isCutting && (
        <div className="pointer-events-none absolute top-3 left-3 px-3 py-1 rounded-full bg-amber-500/90 text-slate-950 text-xs font-black tracking-wide shadow">
          LIVE VIEW: PROSES CUKUR
        </div>
      )}
    </div>
  );
}
