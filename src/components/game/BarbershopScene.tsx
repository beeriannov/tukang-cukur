'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, ContactShadows, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import type { Group, InstancedMesh, Mesh } from 'three';
import { CustomerNPC, HiredEmployee, TimeOfDay } from '@/types/game';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export interface HairPileItem {
  id: number;
  x: number;
  z: number;
  scale: number;
  rot: number;
}

interface BarbershopSceneProps {
  activeCustomer: CustomerNPC | null;
  queue: CustomerNPC[];
  installedUpgrades: string[];
  employees: HiredEmployee[];
  timeOfDay: TimeOfDay;
  isCutting?: boolean;
  cutToolIndex?: number;
  cutBurstKey?: number;
  cutStageProgress?: [number, number, number]; // [sideFade, taperBack, topTrim] 0..1
  lastReaction?: 'neutral' | 'happy' | 'wince';
  hairPileCount?: number;
  sweepKey?: number;
  quality?: GraphicsQuality;
}

// ============================================================
// 1. PROCEDURAL PBR TEXTURES (Wood, Slats, Hair Strands, Sign)
// ============================================================
function useWoodTexture() {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#b9936c';
    ctx.fillRect(0, 0, 512, 512);

    const plankH = 64;
    for (let y = 0; y < 512; y += plankH) {
      const shade = (y / plankH) % 2 === 0 ? '#a9825a' : '#bc9670';
      ctx.fillStyle = shade;
      ctx.fillRect(0, y, 512, plankH - 2);

      ctx.strokeStyle = 'rgba(72, 44, 20, 0.18)';
      ctx.lineWidth = 1.4;
      for (let g = 0; g < 7; g++) {
        ctx.beginPath();
        const gy = y + 6 + g * 8;
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(170, gy + (g % 2 ? 4 : -4), 340, gy - (g % 2 ? 3 : -3), 512, gy);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(48, 28, 12, 0.4)';
      ctx.fillRect(0, y + plankH - 2, 512, 2);
      const offsetX = ((y / plankH) % 2) * 256;
      ctx.fillRect((offsetX + 120) % 512, y, 2, plankH);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3.2, 2.6);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
}

function useWallSlatTexture() {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#241c17';
    ctx.fillRect(0, 0, 256, 256);

    for (let x = 0; x < 256; x += 24) {
      ctx.fillStyle = x % 48 === 0 ? '#6b4a32' : '#593c28';
      ctx.fillRect(x + 2, 0, 17, 256);
      ctx.fillStyle = 'rgba(255,225,190,0.08)';
      ctx.fillRect(x + 3, 0, 3, 256);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4.5, 1);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
}

function useHairStrandTexture() {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#222225';
    ctx.fillRect(0, 0, 256, 256);

    for (let x = 0; x < 256; x += 3) {
      const bright = Math.floor(20 + Math.random() * 45);
      ctx.strokeStyle = `rgb(${bright},${bright},${bright + 4})`;
      ctx.lineWidth = 1 + Math.random() * 1.4;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(
        x + (Math.random() - 0.5) * 6,
        85,
        x + (Math.random() - 0.5) * 6,
        170,
        x + (Math.random() - 0.5) * 4,
        256
      );
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 1);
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
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText('CLASSIC & MODERN BARBERSHOP', 256, 94);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
}

// ============================================================
// 2. HAIR FALLING PHYSICS + ACCUMULATED FLOOR PILES
// ============================================================
function HairPhysicsSystem({
  position,
  active,
  burstKey,
  pileCount,
  maxParticles,
}: {
  position: [number, number, number];
  active: boolean;
  burstKey: number;
  pileCount: number;
  maxParticles: number;
}) {
  const fallingRef = useRef<InstancedMesh>(null);
  const pileRef = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const maxPiles = 80;

  const particles = useMemo(
    () =>
      Array.from({ length: maxParticles }, () => ({
        x: 0,
        y: -10,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        alive: false,
      })),
    [maxParticles]
  );

  // Deterministically generated floor pile positions around the barber chair
  const piles = useMemo(
    () =>
      Array.from({ length: maxPiles }, (_, i) => {
        const angle = (i * 2.39996) % (Math.PI * 2);
        const radius = 0.25 + ((i * 0.17) % 0.72);
        return {
          x: Math.cos(angle) * radius,
          z: Math.sin(angle) * radius + 0.12,
          rot: i * 1.13,
          sx: 0.045 + (i % 4) * 0.012,
          sz: 0.018 + (i % 3) * 0.008,
        };
      }),
    []
  );

  useEffect(() => {
    if (burstKey === 0) return;
    particles.forEach((p, idx) => {
      if (idx % 1 === 0) {
        p.x = (Math.random() - 0.5) * 0.38;
        p.y = 1.56 + Math.random() * 0.24;
        p.z = (Math.random() - 0.5) * 0.34;
        p.vx = (Math.random() - 0.5) * 0.85;
        p.vy = 0.3 + Math.random() * 0.45;
        p.vz = (Math.random() - 0.5) * 0.85;
        p.rx = Math.random() * Math.PI;
        p.ry = Math.random() * Math.PI;
        p.rz = Math.random() * Math.PI;
        p.alive = true;
      }
    });
  }, [burstKey, particles]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (fallingRef.current) {
      particles.forEach((p, i) => {
        if (p.alive) {
          p.vy -= 3.8 * dt; // Gravity
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          p.rx += dt * 7;
          p.rz += dt * 5;
          if (p.y <= 0.02) {
            p.y = 0.02;
            p.vx = 0;
            p.vy = 0;
            p.vz = 0;
            p.alive = false;
          }
          dummy.position.set(position[0] + p.x, p.y, position[2] + p.z);
          dummy.rotation.set(p.rx, p.ry, p.rz);
          dummy.scale.set(0.04, 0.01, 0.015);
        } else if (active && i % 5 === 0) {
          // Gentle continuous ambient trimming wisps while actively cutting
          p.x = (Math.random() - 0.5) * 0.32;
          p.y = 1.52 + Math.random() * 0.16;
          p.z = (Math.random() - 0.5) * 0.3;
          p.vx = (Math.random() - 0.5) * 0.35;
          p.vy = -0.35 - Math.random() * 0.25;
          p.vz = (Math.random() - 0.5) * 0.35;
          p.alive = true;
          dummy.scale.set(0.025, 0.008, 0.012);
        } else {
          dummy.scale.set(0, 0, 0);
        }
        dummy.updateMatrix();
        fallingRef.current!.setMatrixAt(i, dummy.matrix);
      });
      fallingRef.current.instanceMatrix.needsUpdate = true;
    }

    if (pileRef.current) {
      const visibleCount = Math.min(maxPiles, pileCount);
      piles.forEach((pile, i) => {
        if (i < visibleCount) {
          dummy.position.set(position[0] + pile.x, 0.022, position[2] + pile.z);
          dummy.rotation.set(0, pile.rot, 0);
          dummy.scale.set(pile.sx, 0.012, pile.sz);
        } else {
          dummy.scale.set(0, 0, 0);
        }
        dummy.updateMatrix();
        pileRef.current!.setMatrixAt(i, dummy.matrix);
      });
      pileRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <instancedMesh ref={fallingRef} args={[undefined, undefined, maxParticles]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#18181b" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={pileRef} args={[undefined, undefined, maxPiles]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#1c1917" roughness={0.95} />
      </instancedMesh>
    </group>
  );
}

// ============================================================
// 3. DYNAMIC LAYERED HAIR SYSTEM (Reacts live to haircut stages)
// ============================================================
function DynamicHair({
  hairColor,
  hairStyle,
  hairTex,
  sideFade,
  taperBack,
  topTrim,
}: {
  hairColor: string;
  hairStyle: 'fade' | 'quiff' | 'curly';
  hairTex: THREE.CanvasTexture;
  sideFade: number; // 0 = full, 1 = clean skin fade
  taperBack: number; // 0 = full, 1 = crisp tapered nape
  topTrim: number; // 0 = long, 1 = neat short trimmed
}) {
  const sideScaleY = Math.max(0.32, 1 - sideFade * 0.68);
  const backScale = Math.max(0.45, 1 - taperBack * 0.55);
  const topScaleY = Math.max(0.55, 1 - topTrim * 0.45);
  const sideColor = sideFade > 0.6 ? '#2a2623' : hairColor;

  return (
    <group>
      {/* Natural Crown Base (replaces flat helmet sphere) */}
      <mesh position={[0, 0.11, -0.02]} scale={[1.01, topScaleY, 1.03]} castShadow>
        <sphereGeometry args={[0.205, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
        <meshStandardMaterial
          color={hairColor}
          map={hairTex}
          bumpMap={hairTex}
          bumpScale={0.014}
          roughness={0.78}
        />
      </mesh>

      {/* Left & Right Side Hair (Visibly fades down as Stage 1 progresses!) */}
      <mesh position={[-0.175, 0.045, -0.01]} scale={[0.42, sideScaleY, 0.85]} castShadow>
        <sphereGeometry args={[0.145, 14, 12]} />
        <meshStandardMaterial color={sideColor} map={hairTex} roughness={0.85} />
      </mesh>
      <mesh position={[0.175, 0.045, -0.01]} scale={[0.42, sideScaleY, 0.85]} castShadow>
        <sphereGeometry args={[0.145, 14, 12]} />
        <meshStandardMaterial color={sideColor} map={hairTex} roughness={0.85} />
      </mesh>

      {/* Sideburns (shorten on fade) */}
      {sideFade < 0.85 && (
        <>
          <mesh position={[-0.19, -0.025, 0.04]} scale={[1, Math.max(0.2, 1 - sideFade), 1]}>
            <boxGeometry args={[0.024, 0.09, 0.032]} />
            <meshStandardMaterial color={sideColor} roughness={0.85} />
          </mesh>
          <mesh position={[0.19, -0.025, 0.04]} scale={[1, Math.max(0.2, 1 - sideFade), 1]}>
            <boxGeometry args={[0.024, 0.09, 0.032]} />
            <meshStandardMaterial color={sideColor} roughness={0.85} />
          </mesh>
        </>
      )}

      {/* Back Taper / Nape (Visibly tightens during Stage 2!) */}
      <mesh position={[0, 0.02, -0.155]} scale={[0.92, backScale, 0.58]} castShadow>
        <sphereGeometry args={[0.175, 16, 12]} />
        <meshStandardMaterial color={sideColor} map={hairTex} roughness={0.85} />
      </mesh>

      {/* Top Layered Strands / Texture (Shortens dynamically during Stage 3!) */}
      {hairStyle === 'quiff' && (
        <group position={[0, 0.195 - topTrim * 0.04, 0.06]} scale={[1, topScaleY, 1]}>
          {[-0.09, -0.03, 0.03, 0.09].map((xOff, i) => (
            <RoundedBox
              key={i}
              args={[0.085, 0.095, 0.19]}
              radius={0.032}
              position={[xOff, i % 2 === 0 ? 0.015 : 0, i % 2 === 0 ? 0.02 : -0.01]}
              rotation={[-0.32 + topTrim * 0.15, xOff * 0.6, 0]}
              castShadow
            >
              <meshStandardMaterial color={hairColor} map={hairTex} roughness={0.75} />
            </RoundedBox>
          ))}
        </group>
      )}

      {hairStyle === 'fade' && (
        <group position={[0, 0.185 - topTrim * 0.03, 0.05]} scale={[1, topScaleY, 1]}>
          {[-0.1, -0.04, 0.02, 0.08].map((xOff, i) => (
            <RoundedBox
              key={i}
              args={[0.08, 0.065, 0.16]}
              radius={0.025}
              position={[xOff, 0, i % 2 === 0 ? 0.015 : -0.01]}
              rotation={[-0.18, 0, 0]}
              castShadow
            >
              <meshStandardMaterial color={hairColor} map={hairTex} roughness={0.78} />
            </RoundedBox>
          ))}
        </group>
      )}

      {hairStyle === 'curly' && (
        <group position={[0, 0.18 - topTrim * 0.03, 0.02]} scale={[1, topScaleY, 1]}>
          {[
            [-0.1, 0.01, 0.04], [-0.03, 0.04, 0.06], [0.05, 0.03, 0.05], [0.11, 0.0, 0.02],
            [-0.08, 0.03, -0.04], [0, 0.05, -0.03], [0.08, 0.02, -0.05],
          ].map(([cx, cy, cz], i) => (
            <mesh key={i} position={[cx, cy, cz]} castShadow>
              <dodecahedronGeometry args={[0.068, 1]} />
              <meshStandardMaterial color={hairColor} map={hairTex} roughness={0.85} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}

// ============================================================
// 4. REALISTIC ARTICULATED HUMAN AVATAR (2-Segment Arms + Blink + Expressions)
// ============================================================
function RealisticAvatar({
  position,
  shirtColor,
  pantsColor = '#1e293b',
  skinColor = '#d69e66',
  hairColor = '#18181b',
  hairStyle = 'fade',
  hairTex,
  isBarber = false,
  isSeated = false,
  isCaped = false,
  isCutting = false,
  cutToolIndex = 0,
  cutStageProgress = [0, 0, 0],
  lastReaction = 'neutral',
  rotationY = 0,
}: {
  position: [number, number, number];
  shirtColor: string;
  pantsColor?: string;
  skinColor?: string;
  hairColor?: string;
  hairStyle?: 'fade' | 'quiff' | 'curly';
  hairTex: THREE.CanvasTexture;
  isBarber?: boolean;
  isSeated?: boolean;
  isCaped?: boolean;
  isCutting?: boolean;
  cutToolIndex?: number;
  cutStageProgress?: [number, number, number];
  lastReaction?: 'neutral' | 'happy' | 'wince';
  rotationY?: number;
}) {
  const bodyRef = useRef<Group>(null);
  const headRef = useRef<Group>(null);
  const rightShoulderRef = useRef<Group>(null);
  const rightElbowRef = useRef<Group>(null);
  const leftShoulderRef = useRef<Group>(null);
  const leftElbowRef = useRef<Group>(null);
  const leftEyeLidRef = useRef<Mesh>(null);
  const rightEyeLidRef = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    // Subtle breathing
    if (bodyRef.current) {
      bodyRef.current.position.y = (isSeated ? -0.18 : 0) + Math.sin(t * 2.1 + position[0]) * 0.012;
    }

    // Natural eye blinking every ~3.5 seconds
    const blinkCycle = (t + position[0] * 0.7) % 3.6;
    const isBlinking = blinkCycle > 3.46;
    const lidScaleY = isBlinking ? 1.0 : lastReaction === 'wince' ? 0.55 : 0.08;
    if (leftEyeLidRef.current) leftEyeLidRef.current.scale.y = lidScaleY;
    if (rightEyeLidRef.current) rightEyeLidRef.current.scale.y = lidScaleY;

    // Articulated 2-segment barber arms targeting customer's head WITHOUT clipping
    if (isBarber && isCutting) {
      const targetHeight = cutToolIndex === 2 ? -1.38 : cutToolIndex === 1 ? -1.05 : -1.16;
      if (rightShoulderRef.current) {
        rightShoulderRef.current.rotation.x = targetHeight + Math.sin(t * 11) * 0.09;
        rightShoulderRef.current.rotation.z = -0.18 + Math.sin(t * 3.8) * 0.14;
      }
      if (rightElbowRef.current) {
        rightElbowRef.current.rotation.x = -0.58 + Math.cos(t * 11) * 0.12;
      }
      if (leftShoulderRef.current) {
        leftShoulderRef.current.rotation.x = -0.78 + Math.sin(t * 2.2) * 0.06;
        leftShoulderRef.current.rotation.z = 0.22;
      }
      if (leftElbowRef.current) {
        leftElbowRef.current.rotation.x = -0.62;
      }
    } else if (isBarber) {
      if (rightShoulderRef.current) rightShoulderRef.current.rotation.set(Math.sin(t * 1.4) * 0.05, 0, -0.1);
      if (rightElbowRef.current) rightElbowRef.current.rotation.set(-0.22, 0, 0);
      if (leftShoulderRef.current) leftShoulderRef.current.rotation.set(-Math.sin(t * 1.4) * 0.05, 0, 0.1);
      if (leftElbowRef.current) leftElbowRef.current.rotation.set(-0.22, 0, 0);
    } else if (isSeated && isCaped) {
      // Customer head reacts naturally during haircut
      if (headRef.current) {
        headRef.current.rotation.y = Math.sin(t * 1.3) * 0.12;
        headRef.current.rotation.x = lastReaction === 'wince' ? 0.14 : 0.04;
      }
    } else if (headRef.current && isSeated) {
      headRef.current.rotation.y = Math.sin(t * 1.1 + position[0]) * 0.2;
    }
  });

  const browTilt = lastReaction === 'wince' ? 0.28 : lastReaction === 'happy' ? -0.1 : 0;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <group ref={bodyRef}>
        {/* Legs & Shoes */}
        {!isSeated ? (
          <>
            <RoundedBox args={[0.15, 0.56, 0.16]} radius={0.05} position={[-0.11, 0.34, 0]} castShadow>
              <meshStandardMaterial color={pantsColor} roughness={0.82} />
            </RoundedBox>
            <RoundedBox args={[0.15, 0.56, 0.16]} radius={0.05} position={[0.11, 0.34, 0]} castShadow>
              <meshStandardMaterial color={pantsColor} roughness={0.82} />
            </RoundedBox>
            <RoundedBox args={[0.16, 0.095, 0.26]} radius={0.04} position={[-0.11, 0.05, 0.04]} castShadow>
              <meshStandardMaterial color="#f1f5f9" roughness={0.45} />
            </RoundedBox>
            <RoundedBox args={[0.16, 0.095, 0.26]} radius={0.04} position={[0.11, 0.05, 0.04]} castShadow>
              <meshStandardMaterial color="#f1f5f9" roughness={0.45} />
            </RoundedBox>
          </>
        ) : (
          <>
            <RoundedBox args={[0.15, 0.15, 0.38]} radius={0.05} position={[-0.11, 0.55, 0.16]} castShadow>
              <meshStandardMaterial color={pantsColor} roughness={0.82} />
            </RoundedBox>
            <RoundedBox args={[0.15, 0.15, 0.38]} radius={0.05} position={[0.11, 0.55, 0.16]} castShadow>
              <meshStandardMaterial color={pantsColor} roughness={0.82} />
            </RoundedBox>
            <RoundedBox args={[0.14, 0.36, 0.14]} radius={0.04} position={[-0.11, 0.38, 0.32]} castShadow>
              <meshStandardMaterial color={pantsColor} roughness={0.82} />
            </RoundedBox>
            <RoundedBox args={[0.14, 0.36, 0.14]} radius={0.04} position={[0.11, 0.38, 0.32]} castShadow>
              <meshStandardMaterial color={pantsColor} roughness={0.82} />
            </RoundedBox>
            <RoundedBox args={[0.15, 0.085, 0.24]} radius={0.03} position={[-0.11, 0.17, 0.36]} castShadow>
              <meshStandardMaterial color="#111827" roughness={0.5} />
            </RoundedBox>
            <RoundedBox args={[0.15, 0.085, 0.24]} radius={0.03} position={[0.11, 0.17, 0.36]} castShadow>
              <meshStandardMaterial color="#111827" roughness={0.5} />
            </RoundedBox>
          </>
        )}

        {/* Anatomically Tapered Torso (broader shoulders, narrower waist) */}
        <mesh position={[0, 0.94, 0]} scale={[1.15, 1, 0.68]} castShadow>
          <cylinderGeometry args={[0.23, 0.18, 0.62, 16]} />
          <meshStandardMaterial color={isCaped ? '#1e293b' : shirtColor} roughness={0.68} />
        </mesh>

        {/* Rounded Shoulders */}
        <mesh position={[-0.24, 1.19, 0]} castShadow>
          <sphereGeometry args={[0.085, 12, 12]} />
          <meshStandardMaterial color={isCaped ? '#1e293b' : shirtColor} roughness={0.68} />
        </mesh>
        <mesh position={[0.24, 1.19, 0]} castShadow>
          <sphereGeometry args={[0.085, 12, 12]} />
          <meshStandardMaterial color={isCaped ? '#1e293b' : shirtColor} roughness={0.68} />
        </mesh>

        {/* Neck & Collar Ring */}
        <mesh position={[0, 1.29, 0]} castShadow>
          <cylinderGeometry args={[0.068, 0.082, 0.14, 14]} />
          <meshStandardMaterial color={skinColor} roughness={0.58} />
        </mesh>

        {/* Barber Leather Apron */}
        {isBarber && (
          <group>
            <RoundedBox args={[0.38, 0.56, 0.32]} radius={0.04} position={[0, 0.8, 0.015]} castShadow>
              <meshStandardMaterial color="#0f172a" roughness={0.78} />
            </RoundedBox>
            <RoundedBox args={[0.22, 0.13, 0.035]} radius={0.01} position={[0, 0.72, 0.17]}>
              <meshStandardMaterial color="#7c2d12" roughness={0.6} />
            </RoundedBox>
          </group>
        )}

        {/* Barber Cape — Covers shoulders cleanly so ZERO shirt clipping! */}
        {isCaped && (
          <group>
            <mesh position={[0, 1.24, 0]}>
              <torusGeometry args={[0.105, 0.022, 8, 18]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.87, 0.06]} scale={[1.08, 1, 0.92]} castShadow>
              <cylinderGeometry args={[0.22, 0.54, 0.78, 22]} />
              <meshStandardMaterial color="#0f172a" roughness={0.48} />
            </mesh>
          </group>
        )}

        {/* Left 2-Segment Articulated Arm */}
        <group ref={leftShoulderRef} position={[-0.27, 1.18, 0]} visible={!isCaped}>
          <RoundedBox args={[0.11, 0.28, 0.11]} radius={0.045} position={[0, -0.12, 0]} castShadow>
            <meshStandardMaterial color={shirtColor} roughness={0.65} />
          </RoundedBox>
          <group ref={leftElbowRef} position={[0, -0.26, 0]}>
            <RoundedBox args={[0.092, 0.25, 0.092]} radius={0.04} position={[0, -0.11, 0]} castShadow>
              <meshStandardMaterial color={skinColor} roughness={0.58} />
            </RoundedBox>
            {/* Palm & Thumb */}
            <RoundedBox args={[0.078, 0.085, 0.05]} radius={0.02} position={[0, -0.26, 0.01]}>
              <meshStandardMaterial color={skinColor} roughness={0.58} />
            </RoundedBox>
          </group>
        </group>

        {/* Right 2-Segment Articulated Arm + Realistic Tool */}
        <group ref={rightShoulderRef} position={[0.27, 1.18, 0]} visible={!isCaped}>
          <RoundedBox args={[0.11, 0.28, 0.11]} radius={0.045} position={[0, -0.12, 0]} castShadow>
            <meshStandardMaterial color={shirtColor} roughness={0.65} />
          </RoundedBox>
          <group ref={rightElbowRef} position={[0, -0.26, 0]}>
            <RoundedBox args={[0.092, 0.25, 0.092]} radius={0.04} position={[0, -0.11, 0]} castShadow>
              <meshStandardMaterial color={skinColor} roughness={0.58} />
            </RoundedBox>
            <RoundedBox args={[0.078, 0.085, 0.05]} radius={0.02} position={[0, -0.26, 0.01]}>
              <meshStandardMaterial color={skinColor} roughness={0.58} />
            </RoundedBox>

            {/* Barber Tool held directly in hand */}
            {isBarber && (
              <group position={[0, -0.29, 0.09]} rotation={[Math.PI / 2, 0, 0]}>
                {cutToolIndex === 2 ? (
                  /* Gunting Baja */
                  <group>
                    <mesh position={[-0.018, 0.11, 0]} rotation={[0, 0, 0.16]}>
                      <boxGeometry args={[0.014, 0.22, 0.01]} />
                      <meshStandardMaterial color="#f1f5f9" metalness={0.96} roughness={0.08} />
                    </mesh>
                    <mesh position={[0.018, 0.11, 0]} rotation={[0, 0, -0.16]}>
                      <boxGeometry args={[0.014, 0.22, 0.01]} />
                      <meshStandardMaterial color="#f1f5f9" metalness={0.96} roughness={0.08} />
                    </mesh>
                  </group>
                ) : (
                  /* Cordless Clipper / Gold Trimmer */
                  <group>
                    <RoundedBox args={[0.068, 0.175, 0.05]} radius={0.018} castShadow>
                      <meshStandardMaterial
                        color={cutToolIndex === 1 ? '#d97706' : '#1e293b'}
                        metalness={0.75}
                        roughness={0.22}
                      />
                    </RoundedBox>
                    <mesh position={[0, 0.105, 0]}>
                      <boxGeometry args={[0.076, 0.036, 0.028]} />
                      <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.14} />
                    </mesh>
                  </group>
                )}
              </group>
            )}
          </group>
        </group>

        {/* Anatomically Sculpted Head (slightly elongated oval + tapered jaw) */}
        <group ref={headRef} position={[0, 1.53, 0]}>
          <mesh scale={[0.92, 1.07, 0.98]} castShadow>
            <sphereGeometry args={[0.195, 24, 22]} />
            <meshStandardMaterial color={skinColor} roughness={0.52} />
          </mesh>
          {/* Tapered Jaw / Chin */}
          <mesh position={[0, -0.11, 0.045]} scale={[0.82, 0.72, 0.78]} castShadow>
            <sphereGeometry args={[0.14, 16, 14]} />
            <meshStandardMaterial color={skinColor} roughness={0.52} />
          </mesh>
          {/* Ears */}
          <mesh position={[-0.18, 0, -0.01]}>
            <sphereGeometry args={[0.04, 10, 10]} />
            <meshStandardMaterial color={skinColor} roughness={0.55} />
          </mesh>
          <mesh position={[0.18, 0, -0.01]}>
            <sphereGeometry args={[0.04, 10, 10]} />
            <meshStandardMaterial color={skinColor} roughness={0.55} />
          </mesh>

          {/* Realistic Eyes (Sclera + Iris + Eyelid Blink) */}
          {[-0.064, 0.064].map((ex, i) => (
            <group key={i} position={[ex, 0.02, 0.168]}>
              <mesh>
                <sphereGeometry args={[0.026, 12, 12]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.18} />
              </mesh>
              <mesh position={[0, 0, 0.02]}>
                <sphereGeometry args={[0.013, 10, 10]} />
                <meshStandardMaterial color="#18181b" roughness={0.1} />
              </mesh>
              <mesh
                ref={i === 0 ? leftEyeLidRef : rightEyeLidRef}
                position={[0, 0.008, 0.018]}
                scale={[1.08, 0.08, 0.7]}
              >
                <sphereGeometry args={[0.026, 10, 8]} />
                <meshStandardMaterial color={skinColor} roughness={0.55} />
              </mesh>
            </group>
          ))}

          {/* Expressive Eyebrows */}
          <mesh position={[-0.064, 0.065, 0.175]} rotation={[0, 0, -browTilt]}>
            <boxGeometry args={[0.058, 0.012, 0.014]} />
            <meshStandardMaterial color={hairColor} />
          </mesh>
          <mesh position={[0.064, 0.065, 0.175]} rotation={[0, 0, browTilt]}>
            <boxGeometry args={[0.058, 0.012, 0.014]} />
            <meshStandardMaterial color={hairColor} />
          </mesh>

          {/* Nose Bridge */}
          <mesh position={[0, -0.02, 0.195]} rotation={[0.25, 0, 0]}>
            <boxGeometry args={[0.032, 0.062, 0.038]} />
            <meshStandardMaterial color={skinColor} roughness={0.52} />
          </mesh>

          {/* Reactive Mouth */}
          <mesh position={[0, -0.088, 0.168]} rotation={[0, 0, lastReaction === 'happy' ? 0 : 0]}>
            <boxGeometry args={[lastReaction === 'happy' ? 0.072 : 0.058, lastReaction === 'happy' ? 0.018 : 0.011, 0.014]} />
            <meshStandardMaterial color={lastReaction === 'happy' ? '#991b1b' : '#7f1d1d'} roughness={0.45} />
          </mesh>

          {/* Dynamic Layered Hair System */}
          <DynamicHair
            hairColor={hairColor}
            hairStyle={hairStyle}
            hairTex={hairTex}
            sideFade={isCaped ? cutStageProgress[0] : 0.35}
            taperBack={isCaped ? cutStageProgress[1] : 0.3}
            topTrim={isCaped ? cutStageProgress[2] : 0}
          />
        </group>
      </group>
    </group>
  );
}

// ============================================================
// 5. CAMERA RIG & PROPS
// ============================================================
function CameraRig({ isCutting, chairCount }: { isCutting: boolean; chairCount: number }) {
  const { camera } = useThree();
  const targetPos = useRef(new THREE.Vector3());

  useFrame(() => {
    if (isCutting) {
      const focusX = chairCount === 2 ? -1.45 : 0;
      targetPos.current.set(focusX + 1.55, 2.3, 0.25);
      camera.position.lerp(targetPos.current, 0.065);
      camera.lookAt(focusX, 1.38, -2.0);
    }
  });

  return null;
}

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
        <sphereGeometry args={[0.095, 16, 16]} />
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
      <mesh>
        <coneGeometry args={[0.3, 0.22, 16, 1, true]} />
        <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.3} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, -0.04, 0]}>
        <sphereGeometry args={[0.08, 12, 12]} />
        <meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={isOn ? 2.2 : 0.4} />
      </mesh>
    </group>
  );
}

function BarberChair({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.52, 0.58, 0.12, 24]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.92} roughness={0.18} />
      </mesh>
      <mesh position={[0, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.13, 0.38, 16]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.92} roughness={0.16} />
      </mesh>
      <RoundedBox args={[0.58, 0.06, 0.28]} radius={0.02} position={[0, 0.28, 0.58]} castShadow>
        <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.22} />
      </RoundedBox>
      <RoundedBox args={[0.86, 0.2, 0.84]} radius={0.08} position={[0, 0.54, 0]} castShadow>
        <meshStandardMaterial color="#7f1d1d" roughness={0.36} />
      </RoundedBox>
      <RoundedBox args={[0.82, 0.86, 0.2]} radius={0.08} position={[0, 1.0, -0.34]} rotation={[-0.08, 0, 0]} castShadow>
        <meshStandardMaterial color="#991b1b" roughness={0.36} />
      </RoundedBox>
      <RoundedBox args={[0.4, 0.22, 0.16]} radius={0.06} position={[0, 1.54, -0.38]} castShadow>
        <meshStandardMaterial color="#7f1d1d" roughness={0.34} />
      </RoundedBox>
      <RoundedBox args={[0.1, 0.09, 0.68]} radius={0.03} position={[-0.45, 0.78, 0.02]} castShadow>
        <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.28} />
      </RoundedBox>
      <RoundedBox args={[0.1, 0.09, 0.68]} radius={0.03} position={[0.45, 0.78, 0.02]} castShadow>
        <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.28} />
      </RoundedBox>
    </group>
  );
}

function CashierCounter({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <RoundedBox args={[2.2, 0.94, 0.8]} radius={0.06} position={[0, 0.47, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#5c3a21" roughness={0.55} />
      </RoundedBox>
      <RoundedBox args={[2.28, 0.08, 0.88]} radius={0.03} position={[0, 0.96, 0]} castShadow>
        <meshStandardMaterial color="#f5f5f4" roughness={0.2} />
      </RoundedBox>
      <RoundedBox args={[0.44, 0.3, 0.05]} radius={0.02} position={[-0.4, 1.18, -0.1]} castShadow>
        <meshStandardMaterial color="#0f172a" />
      </RoundedBox>
      <mesh position={[-0.4, 1.18, -0.07]}>
        <planeGeometry args={[0.38, 0.24]} />
        <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.6} />
      </mesh>
      <mesh position={[0.42, 1.07, 0.08]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 0.12, 12]} />
        <meshStandardMaterial color="#f59e0b" metalness={0.3} roughness={0.3} />
      </mesh>
      <mesh position={[0.62, 1.07, 0.08]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 0.12, 12]} />
        <meshStandardMaterial color="#0ea5e9" metalness={0.3} roughness={0.3} />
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

// ============================================================
// 6. MAIN SCENE EXPORT
// ============================================================
export default function BarbershopScene({
  activeCustomer,
  queue,
  installedUpgrades,
  employees,
  timeOfDay,
  isCutting = false,
  cutToolIndex = 0,
  cutBurstKey = 0,
  cutStageProgress = [0, 0, 0],
  lastReaction = 'neutral',
  hairPileCount = 0,
  quality = 'high',
}: BarbershopSceneProps) {
  const woodTex = useWoodTexture();
  const wallTex = useWallSlatTexture();
  const hairTex = useHairStrandTexture();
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
    timeOfDay === 'morning' ? 0.65 : timeOfDay === 'afternoon' ? 0.78 : timeOfDay === 'evening' ? 0.5 : 0.35;
  const lightColor =
    timeOfDay === 'morning' ? '#fef3c7' : timeOfDay === 'afternoon' ? '#ffffff' : timeOfDay === 'evening' ? '#fdba74' : '#bfdbfe';

  const dpr: [number, number] =
    quality === 'low' ? [0.75, 1] : quality === 'medium' ? [1, 1.25] : quality === 'high' ? [1, 1.75] : [1.5, 2];
  const shadowsEnabled = quality !== 'low';
  const maxParticles = quality === 'low' ? 20 : quality === 'medium' ? 40 : quality === 'high' ? 65 : 95;

  return (
    <div className="w-full h-[380px] sm:h-[470px] rounded-2xl overflow-hidden border border-slate-700 bg-slate-900 relative">
      <Canvas shadows={shadowsEnabled} dpr={dpr} camera={{ position: [7.6, 6.8, 8.0], fov: 35 }}>
        <hemisphereLight args={[lightColor, '#334155', ambientIntensity]} />
        <directionalLight
          position={[6, 10, 5]}
          intensity={timeOfDay === 'night' ? 0.7 : 1.35}
          color={lightColor}
          castShadow={shadowsEnabled}
          shadow-mapSize={quality === 'ultra' ? [2048, 2048] : [1024, 1024]}
        />
        {/* Rim light for realistic character separation */}
        <directionalLight position={[-6, 4, -5]} intensity={0.45} color="#93c5fd" />
        <pointLight position={[0, 3.3, -1.6]} intensity={isLampOn ? 2.1 : 0.9} distance={8} color="#fde68a" />

        {/* Floor */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[10, 8]} />
          <meshStandardMaterial map={woodTex} roughness={0.58} metalness={0.04} />
        </mesh>

        {/* Barber Mat */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -1.85]} receiveShadow>
          <planeGeometry args={[6.4, 2.7]} />
          <meshStandardMaterial color="#1f2937" roughness={0.94} />
        </mesh>

        {/* Back Wall & Baseboard */}
        <mesh position={[0, 2, -4]} receiveShadow>
          <boxGeometry args={[10, 4, 0.25]} />
          <meshStandardMaterial map={wallTex} roughness={0.76} />
        </mesh>
        <mesh position={[0, 0.14, -3.86]}>
          <boxGeometry args={[10, 0.28, 0.08]} />
          <meshStandardMaterial color="#1c1917" />
        </mesh>
        <mesh position={[-5, 2, 0]} receiveShadow>
          <boxGeometry args={[0.25, 4, 8]} />
          <meshStandardMaterial color="#2c3545" roughness={0.82} />
        </mesh>

        {/* Signboard */}
        <mesh position={[0, 3.42, -3.83]}>
          <planeGeometry args={[3.4, 0.82]} />
          <meshStandardMaterial map={signTex} emissive="#f59e0b" emissiveIntensity={0.25} />
        </mesh>

        {/* Pendant Lamps */}
        <PendantLamp position={[-1.45, 3.45, -1.8]} isOn={isLampOn} />
        <PendantLamp position={[1.45, 3.45, -1.8]} isOn={isLampOn} />

        {/* Mirrors + Vanity Shelves (with Hair Dryer, Towel, Spray Bottle, Pomade) */}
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
                <meshStandardMaterial color="#e2e8f0" metalness={0.94} roughness={0.05} />
              </mesh>
              <RoundedBox args={[1.95, 0.1, 0.36]} radius={0.02} position={[0, -0.92, 0.18]} castShadow>
                <meshStandardMaterial color="#451a03" roughness={0.48} />
              </RoundedBox>
              {/* Spray bottle */}
              <mesh position={[-0.72, -0.78, 0.18]}>
                <cylinderGeometry args={[0.042, 0.042, 0.18, 10]} />
                <meshStandardMaterial color="#38bdf8" roughness={0.25} />
              </mesh>
              {/* Folded Towel */}
              <RoundedBox args={[0.28, 0.08, 0.18]} radius={0.02} position={[-0.36, -0.83, 0.18]}>
                <meshStandardMaterial color="#f8fafc" roughness={0.9} />
              </RoundedBox>
              {/* Hair Dryer */}
              <group position={[0.35, -0.82, 0.16]} rotation={[0, 0.4, 0]}>
                <RoundedBox args={[0.16, 0.075, 0.075]} radius={0.02}>
                  <meshStandardMaterial color="#111827" metalness={0.5} roughness={0.3} />
                </RoundedBox>
                <mesh position={[-0.03, -0.07, 0]} rotation={[0, 0, -0.25]}>
                  <boxGeometry args={[0.04, 0.1, 0.04]} />
                  <meshStandardMaterial color="#1f2937" />
                </mesh>
              </group>
              {/* Pomade Jar */}
              <mesh position={[0.72, -0.82, 0.18]}>
                <cylinderGeometry args={[0.06, 0.06, 0.09, 12]} />
                <meshStandardMaterial color="#f59e0b" metalness={0.35} roughness={0.3} />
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

        {/* Player Barber (cleanly positioned behind-right of active customer, NO clipping) */}
        <RealisticAvatar
          position={
            isCutting
              ? [activeChairX + 0.62, 0, -2.42]
              : [chairCount === 2 ? -2.35 : 0.96, 0, -2.0]
          }
          rotationY={isCutting ? -1.18 : -0.45}
          shirtColor="#f59e0b"
          hairStyle="quiff"
          hairTex={hairTex}
          isBarber
          isCutting={isCutting}
          cutToolIndex={cutToolIndex}
        />

        {/* Extra Hired Barber */}
        {extraBarber && chairCount === 2 && (
          <RealisticAvatar
            position={[2.35, 0, -2.0]}
            rotationY={-0.6}
            shirtColor={extraBarber.shirtColor}
            hairTex={hairTex}
            isBarber
          />
        )}

        {/* Active Customer Seated with Dynamic Hair & Cape */}
        {activeCustomer && (
          <RealisticAvatar
            position={[activeChairX, 0.18, -1.96]}
            shirtColor={activeCustomer.shirtColor}
            hairTex={hairTex}
            isSeated
            isCaped
            hairStyle={
              activeCustomer.difficulty >= 4
                ? 'quiff'
                : activeCustomer.difficulty === 2
                ? 'curly'
                : 'fade'
            }
            cutStageProgress={cutStageProgress}
            lastReaction={lastReaction}
          />
        )}

        {/* Falling Hair Physics + Accumulated Floor Piles */}
        <HairPhysicsSystem
          position={[activeChairX, 0, -1.96]}
          active={isCutting}
          burstKey={cutBurstKey}
          pileCount={hairPileCount}
          maxParticles={maxParticles}
        />

        {/* Waiting Area Sofa */}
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

        {/* Queued Customers Seated on Sofa */}
        {queue.slice(0, 3).map((npc, i) => (
          <RealisticAvatar
            key={npc.id}
            position={[-3.55 + i * 0.95, 0.16, 2.1]}
            rotationY={Math.PI}
            shirtColor={npc.shirtColor}
            hairTex={hairTex}
            isSeated
            hairStyle={i % 3 === 0 ? 'fade' : i % 3 === 1 ? 'quiff' : 'curly'}
          />
        ))}

        {/* Cashier Counter & Hired Cashier */}
        <CashierCounter position={[3.0, 0, 2.1]} />
        {hasCashier && (
          <RealisticAvatar
            position={[3.0, 0, 2.95]}
            rotationY={Math.PI}
            shirtColor="#10b981"
            hairTex={hairTex}
          />
        )}

        {/* Props */}
        <BarberPole position={[4.25, 0, -3.35]} />
        <PottedPlant position={[-4.2, 0, -3.15]} />

        <CameraRig isCutting={isCutting} chairCount={chairCount} />
        <ContactShadows position={[0, 0.01, 0]} opacity={0.42} scale={12} blur={2} />
        <OrbitControls
          enabled={!isCutting}
          enablePan={false}
          maxPolarAngle={Math.PI / 2.15}
          minDistance={5.8}
          maxDistance={14}
        />
      </Canvas>

      {isCutting && (
        <div className="pointer-events-none absolute top-3 left-3 px-3 py-1 rounded-full bg-amber-500/95 text-slate-950 text-xs font-black tracking-wide shadow">
          LIVE VIEW: {cutToolIndex === 0 ? 'SIDE FADE' : cutToolIndex === 1 ? 'TRIMMER TAPER' : 'TOP SCISSOR'}
        </div>
      )}
    </div>
  );
}
