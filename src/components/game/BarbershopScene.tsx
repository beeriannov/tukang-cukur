'use client';

import { memo, useEffect, useMemo, useRef } from 'react';
import { PropSlot } from './GlbProp';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, ContactShadows, RoundedBox, MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import type { ComponentRef } from 'react';
import type { Group, InstancedMesh, Mesh } from 'three';
import { CharacterAppearance, CinematicShot, CustomerNPC, HiredEmployee, StoryEmotion, TimeOfDay, WeatherType } from '@/types/game';
import { buildChapterOneCustomer } from '@/lib/characterFactory';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

interface BarbershopSceneProps {
  activeCustomer: CustomerNPC | null;
  queue: CustomerNPC[];
  installedUpgrades: string[];
  employees: HiredEmployee[];
  timeOfDay: TimeOfDay;
  isCutting?: boolean;
  cutToolIndex?: number;
  cutBurstKey?: number;
  cutStageProgress?: [number, number, number];
  lastReaction?: 'neutral' | 'happy' | 'wince';
  hairPileCount?: number;
  quality?: GraphicsQuality;
  cameraView?: 'mirror' | 'side';
  sceneMode?: 'interior' | 'hybrid' | 'cinematic';
  cinematicShot?: CinematicShot | null;
  cinematicEmotion?: StoryEmotion;
  cinematicSpeaker?: string;
  weather?: WeatherType;
  burstFeedback?: string;
}

// ============================================================
// 1. PROCEDURAL PBR TEXTURES
// ============================================================

function useSalonFloorTextures() {
  return useMemo(() => {
    const colorCanvas = document.createElement('canvas');
    colorCanvas.width = 512;
    colorCanvas.height = 512;
    const colorCtx = colorCanvas.getContext('2d')!;
    colorCtx.fillStyle = '#3d3027';
    colorCtx.fillRect(0, 0, 512, 512);

    const plankWidth = 128;
    const plankHeight = 48;
    for (let row = 0; row < 11; row += 1) {
      const y = row * plankHeight;
      const offset = row % 2 === 0 ? 0 : plankWidth / 2;
      for (let x = -plankWidth; x < 512 + plankWidth; x += plankWidth) {
        const tint = 48 + ((row * 17 + Math.round(x / plankWidth) * 11) % 20);
        colorCtx.fillStyle = `rgb(${tint + 12}, ${tint}, ${tint - 5})`;
        colorCtx.fillRect(x + offset + 1, y + 1, plankWidth - 2, plankHeight - 2);
        colorCtx.strokeStyle = 'rgba(222, 184, 139, 0.12)';
        colorCtx.lineWidth = 1;
        for (let grain = 0; grain < 4; grain += 1) {
          const gy = y + 8 + grain * 9;
          colorCtx.beginPath();
          colorCtx.moveTo(x + offset + 8, gy);
          colorCtx.bezierCurveTo(x + offset + 42, gy - 3, x + offset + 88, gy + 3, x + offset + 118, gy - 1);
          colorCtx.stroke();
        }
      }
      colorCtx.strokeStyle = 'rgba(12, 8, 6, 0.52)';
      colorCtx.lineWidth = 2;
      colorCtx.beginPath();
      colorCtx.moveTo(0, y);
      colorCtx.lineTo(512, y);
      colorCtx.stroke();
    }

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = 512;
    bumpCanvas.height = 512;
    const bumpCtx = bumpCanvas.getContext('2d')!;
    bumpCtx.fillStyle = '#777777';
    bumpCtx.fillRect(0, 0, 512, 512);
    bumpCtx.strokeStyle = '#3d3d3d';
    bumpCtx.lineWidth = 4;
    for (let row = 0; row <= 11; row += 1) {
      bumpCtx.beginPath();
      bumpCtx.moveTo(0, row * plankHeight);
      bumpCtx.lineTo(512, row * plankHeight);
      bumpCtx.stroke();
    }
    bumpCtx.strokeStyle = '#9a9a9a';
    bumpCtx.lineWidth = 1;
    for (let row = 0; row < 11; row += 1) {
      const offset = row % 2 === 0 ? 0 : plankWidth / 2;
      for (let x = -plankWidth; x < 512 + plankWidth; x += plankWidth) {
        bumpCtx.beginPath();
        bumpCtx.moveTo(x + offset, row * plankHeight);
        bumpCtx.lineTo(x + offset, (row + 1) * plankHeight);
        bumpCtx.stroke();
      }
    }

    const color = new THREE.CanvasTexture(colorCanvas);
    const bump = new THREE.CanvasTexture(bumpCanvas);
    for (const texture of [color, bump]) {
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(2.2, 2.8);
    }
    color.colorSpace = THREE.SRGBColorSpace;
    return { color, bump };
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
    ctx.fillStyle = '#d8d8d8';
    ctx.fillRect(0, 0, 256, 256);

    for (let x = 0; x < 256; x += 3) {
      const bright = Math.floor(195 + Math.random() * 60);
      ctx.strokeStyle = `rgb(${bright},${bright},${bright})`;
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
    tex.colorSpace = THREE.SRGBColorSpace;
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
// 2. SERVICE-AWARE HAIR / WATER / FOAM PHYSICS SYSTEM
// ============================================================

function useAsphaltTexture() {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#27303f';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 6500; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const v = 28 + Math.floor(Math.random() * 38);
      ctx.fillStyle = `rgb(${v},${v + 4},${v + 10})`;
      ctx.fillRect(x, y, 2, 2);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 2);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
}

function useSidewalkTexture() {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const shade = 92 + ((x * 7 + y * 13) % 18);
        ctx.fillStyle = `rgb(${shade},${shade + 6},${shade + 14})`;
        ctx.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
      }
    }
    ctx.strokeStyle = 'rgba(30,41,59,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 1.2);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
}

function ServiceParticles({
  position,
  active,
  burstKey,
  pileCount,
  maxParticles,
  mode,
}: {
  position: [number, number, number];
  active: boolean;
  burstKey: number;
  pileCount: number;
  maxParticles: number;
  mode: 'hair' | 'wash' | 'color' | 'style';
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

  const piles = useMemo(
    () =>
      Array.from({ length: maxPiles }, (_, i) => {
        const angle = (i * 2.39996) % (Math.PI * 2);
        const radius = 0.25 + ((i * 0.17) % 0.72);
        return {
          x: Math.cos(angle) * radius,
          z: Math.sin(angle) * radius + 0.1,
          rot: i * 1.13,
          sx: 0.045 + (i % 4) * 0.012,
          sz: 0.018 + (i % 3) * 0.008,
        };
      }),
    []
  );

  useEffect(() => {
    if (burstKey === 0) return;
    particles.forEach((p) => {
      p.x = (Math.random() - 0.5) * 0.36;
      p.y = 1.56 + Math.random() * 0.22;
      p.z = (Math.random() - 0.5) * 0.34;
      p.vx = (Math.random() - 0.5) * (mode === 'wash' ? 0.65 : 0.85);
      p.vy = (mode === 'wash' ? 0.5 : 0.28) + Math.random() * 0.4;
      p.vz = (Math.random() - 0.5) * 0.75;
      p.rx = Math.random() * Math.PI;
      p.ry = Math.random() * Math.PI;
      p.rz = Math.random() * Math.PI;
      p.alive = true;
    });
  }, [burstKey, particles, mode]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (fallingRef.current) {
      particles.forEach((p, i) => {
        if (p.alive) {
          p.vy -= (mode === 'wash' ? 2.4 : 3.8) * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          p.rx += dt * 7;
          p.rz += dt * 5;
          if (p.y <= 0.02) {
            p.alive = false;
            p.y = -10;
          }
          dummy.position.set(position[0] + p.x, p.y, position[2] + p.z);
          dummy.rotation.set(p.rx, p.ry, p.rz);
          if (mode === 'wash') {
            dummy.scale.set(0.028, 0.028, 0.028);
          } else {
            dummy.scale.set(0.04, 0.01, 0.015);
          }
        } else if (active && i % 6 === 0) {
          p.x = (Math.random() - 0.5) * 0.32;
          p.y = 1.54 + Math.random() * 0.16;
          p.z = (Math.random() - 0.5) * 0.3;
          p.vx = (Math.random() - 0.5) * 0.3;
          p.vy = -0.3 - Math.random() * 0.25;
          p.vz = (Math.random() - 0.5) * 0.3;
          p.alive = true;
          dummy.scale.set(0.022, 0.01, 0.014);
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

  const particleColor =
    mode === 'wash' ? '#bae6fd' : mode === 'color' ? '#f59e0b' : mode === 'style' ? '#e0f2fe' : '#18181b';

  return (
    <group>
      <instancedMesh ref={fallingRef} args={[undefined, undefined, maxParticles]}>
        {mode === 'wash' ? <sphereGeometry args={[1, 6, 6]} /> : <boxGeometry args={[1, 1, 1]} />}
        <meshStandardMaterial
          color={particleColor}
          transparent={mode === 'wash' || mode === 'style'}
          opacity={mode === 'wash' ? 0.78 : mode === 'style' ? 0.5 : 1}
          roughness={mode === 'wash' ? 0.2 : 0.9}
        />
      </instancedMesh>
      <instancedMesh ref={pileRef} args={[undefined, undefined, maxPiles]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#1c1917" roughness={0.95} />
      </instancedMesh>
    </group>
  );
}

// ============================================================
// 3. DYNAMIC HAIR SYSTEM (Changes per exact service & progress!)
// ============================================================
function DynamicHair({
  baseHairColor,
  hairStyle,
  hairTex,
  serviceSlug,
  stageProgress,
}: {
  baseHairColor: string;
  hairStyle: 'fade' | 'quiff' | 'curly';
  hairTex: THREE.CanvasTexture;
  serviceSlug: string;
  stageProgress: [number, number, number];
}) {
  const [p1, p2, p3] = stageProgress;
  const isWash = serviceSlug === 'hair-wash';
  const isColor = serviceSlug === 'hair-coloring';
  const isBuzz = serviceSlug === 'buzz-cut';
  const isStyling = serviceSlug === 'hair-styling';

  // Visibly shift hair color during Hair Coloring!
  const effectiveColor =
    isColor && (p1 + p2 + p3) > 0.3
      ? (p1 + p2 + p3) > 1.8
        ? '#b45309'
        : '#78350f'
      : baseHairColor;

  // Dramatic visible shrinkage per haircut type
  const sideFade = isWash || isStyling || isColor ? 0 : isBuzz ? Math.max(0.65, p1) : p1;
  const taperBack = isWash || isStyling || isColor ? 0 : isBuzz ? Math.max(0.7, p2) : p2;
  const topTrim = isWash || isColor ? 0 : isBuzz ? Math.max(0.72, p3) : isStyling ? -0.15 * p3 : p3;

  const sideScaleY = Math.max(0.24, 1 - sideFade * 0.76);
  const backScale = Math.max(0.32, 1 - taperBack * 0.68);
  const topScaleY = Math.max(0.35, 1 - topTrim * 0.6);
  const sideColor = sideFade > 0.55 ? '#2f2924' : effectiveColor;

  // Shampoo foam bubbles appear during Hair Wash Stage 1 & 2, then rinse away at Stage 3!
  const showFoam = isWash && (p1 > 0 || p2 > 0) && p3 < 0.7;

  return (
    <group>
      {/* Crown */}
      <mesh position={[0, 0.11, -0.02]} scale={[1.01, topScaleY, 1.03]} castShadow>
        <sphereGeometry args={[0.205, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
        <meshStandardMaterial
          color={effectiveColor}
          map={hairTex}
          bumpMap={hairTex}
          bumpScale={0.015}
          roughness={isStyling ? 0.35 : 0.78}
        />
      </mesh>

      {/* Left & Right Side Fade */}
      <mesh position={[-0.175, 0.045, -0.01]} scale={[0.42, sideScaleY, 0.85]} castShadow>
        <sphereGeometry args={[0.145, 14, 12]} />
        <meshStandardMaterial color={sideColor} map={hairTex} roughness={0.85} />
      </mesh>
      <mesh position={[0.175, 0.045, -0.01]} scale={[0.42, sideScaleY, 0.85]} castShadow>
        <sphereGeometry args={[0.145, 14, 12]} />
        <meshStandardMaterial color={sideColor} map={hairTex} roughness={0.85} />
      </mesh>

      {/* Sideburns */}
      {sideFade < 0.75 && (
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

      {/* Back Taper / Nape */}
      <mesh position={[0, 0.02, -0.155]} scale={[0.92, backScale, 0.58]} castShadow>
        <sphereGeometry args={[0.175, 16, 12]} />
        <meshStandardMaterial color={sideColor} map={hairTex} roughness={0.85} />
      </mesh>

      {/* Top Style (hidden when Buzzed down!) */}
      {!isBuzz && hairStyle === 'quiff' && (
        <group position={[0, 0.195 - topTrim * 0.045, 0.06]} scale={[1, topScaleY, 1]}>
          {[-0.09, -0.03, 0.03, 0.09].map((xOff, i) => (
            <RoundedBox
              key={i}
              args={[0.085, 0.098, 0.19]}
              radius={0.032}
              position={[xOff, i % 2 === 0 ? 0.016 : 0, i % 2 === 0 ? 0.02 : -0.01]}
              rotation={[-0.32 + topTrim * 0.18, xOff * 0.6, 0]}
              castShadow
            >
              <meshStandardMaterial color={effectiveColor} map={hairTex} roughness={isStyling ? 0.32 : 0.75} />
            </RoundedBox>
          ))}
        </group>
      )}

      {!isBuzz && hairStyle === 'fade' && (
        <group position={[0, 0.185 - topTrim * 0.035, 0.05]} scale={[1, topScaleY, 1]}>
          {[-0.1, -0.04, 0.02, 0.08].map((xOff, i) => (
            <RoundedBox
              key={i}
              args={[0.08, 0.068, 0.16]}
              radius={0.025}
              position={[xOff, 0, i % 2 === 0 ? 0.015 : -0.01]}
              rotation={[-0.18, 0, 0]}
              castShadow
            >
              <meshStandardMaterial color={effectiveColor} map={hairTex} roughness={isStyling ? 0.35 : 0.78} />
            </RoundedBox>
          ))}
        </group>
      )}

      {!isBuzz && hairStyle === 'curly' && (
        <group position={[0, 0.18 - topTrim * 0.035, 0.02]} scale={[1, topScaleY, 1]}>
          {[
            [-0.1, 0.01, 0.04], [-0.03, 0.04, 0.06], [0.05, 0.03, 0.05], [0.11, 0.0, 0.02],
            [-0.08, 0.03, -0.04], [0, 0.05, -0.03], [0.08, 0.02, -0.05],
          ].map(([cx, cy, cz], i) => (
            <mesh key={i} position={[cx, cy, cz]} castShadow>
              <dodecahedronGeometry args={[0.068, 1]} />
              <meshStandardMaterial color={effectiveColor} map={hairTex} roughness={0.85} />
            </mesh>
          ))}
        </group>
      )}

      {/* Live Shampoo Foam Bubbles during Hair Wash! */}
      {showFoam && (
        <group position={[0, 0.21, 0]}>
          {[
            [-0.1, 0.02, 0.05, 0.055],
            [0.08, 0.03, 0.04, 0.062],
            [0, 0.055, 0.02, 0.072],
            [-0.04, 0.04, -0.07, 0.058],
            [0.07, 0.01, -0.06, 0.05],
            [0, 0.01, 0.11, 0.045],
          ].map(([bx, by, bz, br], i) => (
            <mesh key={i} position={[bx, by, bz]}>
              <sphereGeometry args={[br, 10, 10]} />
              <meshStandardMaterial color="#f8fafc" transparent opacity={0.9} roughness={0.2} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}

// ============================================================
// 4. REALISTIC ARTICULATED AVATAR
// ============================================================
function RealisticAvatar({
  position,
  shirtColor,
  pantsColor = '#1e293b',
  skinColor = '#d69e66',
  hairColor = '#18181b',
  hairStyle = 'fade',
  hairTex,
  serviceSlug = 'basic-haircut',
  isBarber = false,
  isSeated = false,
  isCaped = false,
  isCutting = false,
  isPatrolling = false,
  cutToolIndex = 0,
  cutStageProgress = [0, 0, 0],
  lastReaction = 'neutral',
  rotationY = 0,
  appearance,
}: {
  position: [number, number, number];
  shirtColor: string;
  pantsColor?: string;
  skinColor?: string;
  hairColor?: string;
  hairStyle?: 'fade' | 'quiff' | 'curly';
  hairTex: THREE.CanvasTexture;
  serviceSlug?: string;
  isBarber?: boolean;
  isSeated?: boolean;
  isCaped?: boolean;
  isCutting?: boolean;
  isPatrolling?: boolean;
  cutToolIndex?: number;
  cutStageProgress?: [number, number, number];
  lastReaction?: 'neutral' | 'happy' | 'wince';
  rotationY?: number;
  appearance?: CharacterAppearance;
}) {
  const finalSkin = appearance?.skinTone ?? skinColor;
  const finalHairColor = appearance?.hairColor ?? hairColor;
  const finalPants = appearance?.pantsColor ?? pantsColor;
  const finalEyeColor = appearance?.eyeColor ?? '#18181b';
  const finalHairStyle = appearance?.hairStyle ?? hairStyle;
  const buildScaleX =
    appearance?.bodyBuild === 'slim'
      ? 0.9
      : appearance?.bodyBuild === 'broad'
      ? 1.1
      : appearance?.bodyBuild === 'stocky'
      ? 1.18
      : 1.0;
  const headScaleX =
    appearance?.headShape === 'round'
      ? 1.02
      : appearance?.headShape === 'square'
      ? 0.98
      : 0.92;
  const headScaleY = appearance?.headShape === 'round' ? 1.01 : 1.07;
  const jawScaleX = appearance?.jawWidth ?? 0.82;
  const noseScale = appearance?.noseScale ?? 1.0;
  const accessory = appearance?.accessory ?? 'none';
  const rootRef = useRef<Group>(null);
  const bodyRef = useRef<Group>(null);
  const headRef = useRef<Group>(null);
  const rightShoulderRef = useRef<Group>(null);
  const rightElbowRef = useRef<Group>(null);
  const leftShoulderRef = useRef<Group>(null);
  const leftElbowRef = useRef<Group>(null);
  const leftEyeLidRef = useRef<Mesh>(null);
  const rightEyeLidRef = useRef<Mesh>(null);

  const isWash = serviceSlug === 'hair-wash';
  const showDryer = isWash && cutToolIndex === 2;
  const showSpray = isWash && cutToolIndex === 0;

  const targetVecRef = useRef(new THREE.Vector3(position[0], position[1], position[2]));

  useFrame(({ clock }, rawDelta) => {
    const t = clock.getElapsedTime();
    const dt = Math.min(rawDelta, 0.05);
    let isMoving = false;

    // Hired barber patrols/walks around helping when Chair 2 is not bought yet!
    if (isPatrolling && rootRef.current) {
      const patrolX = position[0] + Math.sin(t * 0.85) * 1.15;
      rootRef.current.position.x = patrolX;
      rootRef.current.rotation.y = Math.cos(t * 0.85) > 0 ? Math.PI / 2 : -Math.PI / 2;
      isMoving = true;
    } else if (rootRef.current) {
      targetVecRef.current.set(position[0], position[1], position[2]);
      const dist = rootRef.current.position.distanceTo(targetVecRef.current);
      if (dist > 0.06) {
        rootRef.current.position.lerp(targetVecRef.current, 1 - Math.exp(-5.0 * dt));
        isMoving = true;
      } else {
        rootRef.current.position.copy(targetVecRef.current);
      }
    }

    if (bodyRef.current) {
      const bob = isMoving
        ? Math.abs(Math.sin(t * 9.5)) * 0.045
        : Math.sin(t * 2.1 + position[0]) * 0.012;
      bodyRef.current.position.y = (isSeated ? -0.18 : 0) + bob;
    }

    const blinkCycle = (t + position[0] * 0.7) % 3.6;
    const isBlinking = blinkCycle > 3.46;
    const lidScaleY = isBlinking ? 1.0 : lastReaction === 'wince' ? 0.55 : 0.08;
    if (leftEyeLidRef.current) leftEyeLidRef.current.scale.y = lidScaleY;
    if (rightEyeLidRef.current) rightEyeLidRef.current.scale.y = lidScaleY;

    if (isBarber && isCutting) {
      const targetHeight = cutToolIndex === 2 ? -1.32 : cutToolIndex === 1 ? -1.08 : -1.18;
      if (rightShoulderRef.current) {
        rightShoulderRef.current.rotation.x = targetHeight + Math.sin(t * 10) * 0.08;
        rightShoulderRef.current.rotation.z = -0.18 + Math.sin(t * 3.8) * 0.14;
      }
      if (rightElbowRef.current) {
        rightElbowRef.current.rotation.x = -0.58 + Math.cos(t * 10) * 0.12;
      }
      if (leftShoulderRef.current) {
        leftShoulderRef.current.rotation.x = -0.78 + Math.sin(t * 2.2) * 0.06;
        leftShoulderRef.current.rotation.z = 0.22;
      }
      if (leftElbowRef.current) leftElbowRef.current.rotation.x = -0.62;
    } else if (isBarber && isPatrolling) {
      if (rightShoulderRef.current) rightShoulderRef.current.rotation.set(Math.sin(t * 5) * 0.3, 0, -0.08);
      if (leftShoulderRef.current) leftShoulderRef.current.rotation.set(-Math.sin(t * 5) * 0.3, 0, 0.08);
    } else if (isBarber) {
      if (rightShoulderRef.current) rightShoulderRef.current.rotation.set(Math.sin(t * 1.4) * 0.05, 0, -0.1);
      if (rightElbowRef.current) rightElbowRef.current.rotation.set(-0.22, 0, 0);
      if (leftShoulderRef.current) leftShoulderRef.current.rotation.set(-Math.sin(t * 1.4) * 0.05, 0, 0.1);
      if (leftElbowRef.current) leftElbowRef.current.rotation.set(-0.22, 0, 0);
    } else if (isSeated && isCaped && headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 1.3) * 0.1;
      headRef.current.rotation.x = lastReaction === 'wince' ? 0.14 : 0.03;
    } else if (headRef.current && isSeated) {
      headRef.current.rotation.y = Math.sin(t * 1.1 + position[0]) * 0.18;
    }
  });

  const browTilt = lastReaction === 'wince' ? 0.28 : lastReaction === 'happy' ? -0.1 : 0;

  return (
    <group ref={rootRef} position={position} rotation={[0, rotationY, 0]}>
      <group ref={bodyRef}>
        {!isSeated ? (
          <>
            <RoundedBox args={[0.15, 0.56, 0.16]} radius={0.05} position={[-0.11, 0.34, 0]} castShadow>
              <meshStandardMaterial color={finalPants} roughness={0.82} />
            </RoundedBox>
            <RoundedBox args={[0.15, 0.56, 0.16]} radius={0.05} position={[0.11, 0.34, 0]} castShadow>
              <meshStandardMaterial color={finalPants} roughness={0.82} />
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
              <meshStandardMaterial color={finalPants} roughness={0.82} />
            </RoundedBox>
            <RoundedBox args={[0.15, 0.15, 0.38]} radius={0.05} position={[0.11, 0.55, 0.16]} castShadow>
              <meshStandardMaterial color={finalPants} roughness={0.82} />
            </RoundedBox>
            <RoundedBox args={[0.14, 0.36, 0.14]} radius={0.04} position={[-0.11, 0.38, 0.32]} castShadow>
              <meshStandardMaterial color={finalPants} roughness={0.82} />
            </RoundedBox>
            <RoundedBox args={[0.14, 0.36, 0.14]} radius={0.04} position={[0.11, 0.38, 0.32]} castShadow>
              <meshStandardMaterial color={finalPants} roughness={0.82} />
            </RoundedBox>
            <RoundedBox args={[0.15, 0.085, 0.24]} radius={0.03} position={[-0.11, 0.17, 0.36]} castShadow>
              <meshStandardMaterial color="#111827" roughness={0.5} />
            </RoundedBox>
            <RoundedBox args={[0.15, 0.085, 0.24]} radius={0.03} position={[0.11, 0.17, 0.36]} castShadow>
              <meshStandardMaterial color="#111827" roughness={0.5} />
            </RoundedBox>
          </>
        )}

        <mesh position={[0, 0.94, 0]} scale={[1.15 * buildScaleX, 1, 0.68 * (buildScaleX > 1.08 ? 1.08 : 1)]} castShadow>
          <cylinderGeometry args={[0.23, 0.18, 0.62, 16]} />
          <meshStandardMaterial color={isCaped ? '#1e293b' : shirtColor} roughness={0.68} />
        </mesh>
        <mesh position={[-0.24, 1.19, 0]} castShadow>
          <sphereGeometry args={[0.085, 12, 12]} />
          <meshStandardMaterial color={isCaped ? '#1e293b' : shirtColor} roughness={0.68} />
        </mesh>
        <mesh position={[0.24, 1.19, 0]} castShadow>
          <sphereGeometry args={[0.085, 12, 12]} />
          <meshStandardMaterial color={isCaped ? '#1e293b' : shirtColor} roughness={0.68} />
        </mesh>
        <mesh position={[0, 1.29, 0]} castShadow>
          <cylinderGeometry args={[0.068, 0.082, 0.14, 14]} />
          <meshStandardMaterial color={finalSkin} roughness={0.58} />
        </mesh>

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

        <group ref={leftShoulderRef} position={[-0.27, 1.18, 0]} visible={!isCaped}>
          <RoundedBox args={[0.11, 0.28, 0.11]} radius={0.045} position={[0, -0.12, 0]} castShadow>
            <meshStandardMaterial color={shirtColor} roughness={0.65} />
          </RoundedBox>
          <group ref={leftElbowRef} position={[0, -0.26, 0]}>
            <RoundedBox args={[0.092, 0.25, 0.092]} radius={0.04} position={[0, -0.11, 0]} castShadow>
              <meshStandardMaterial color={finalSkin} roughness={0.58} />
            </RoundedBox>
            <RoundedBox args={[0.078, 0.085, 0.05]} radius={0.02} position={[0, -0.26, 0.01]}>
              <meshStandardMaterial color={finalSkin} roughness={0.58} />
            </RoundedBox>
          </group>
        </group>

        <group ref={rightShoulderRef} position={[0.27, 1.18, 0]} visible={!isCaped}>
          <RoundedBox args={[0.11, 0.28, 0.11]} radius={0.045} position={[0, -0.12, 0]} castShadow>
            <meshStandardMaterial color={shirtColor} roughness={0.65} />
          </RoundedBox>
          <group ref={rightElbowRef} position={[0, -0.26, 0]}>
            <RoundedBox args={[0.092, 0.25, 0.092]} radius={0.04} position={[0, -0.11, 0]} castShadow>
              <meshStandardMaterial color={finalSkin} roughness={0.58} />
            </RoundedBox>
            <RoundedBox args={[0.078, 0.085, 0.05]} radius={0.02} position={[0, -0.26, 0.01]}>
              <meshStandardMaterial color={finalSkin} roughness={0.58} />
            </RoundedBox>

            {isBarber && !isPatrolling && (
              <group position={[0, -0.29, 0.09]} rotation={[Math.PI / 2, 0, 0]}>
                {showDryer ? (
                  <group>
                    <RoundedBox args={[0.08, 0.18, 0.08]} radius={0.02}>
                      <meshStandardMaterial color="#111827" metalness={0.5} roughness={0.28} />
                    </RoundedBox>
                    <mesh position={[0, 0.11, 0]}>
                      <cylinderGeometry args={[0.032, 0.042, 0.06, 12]} />
                      <meshStandardMaterial color="#ef4444" />
                    </mesh>
                  </group>
                ) : showSpray ? (
                  <group>
                    <mesh>
                      <cylinderGeometry args={[0.04, 0.04, 0.15, 10]} />
                      <meshStandardMaterial color="#38bdf8" roughness={0.2} />
                    </mesh>
                    <mesh position={[0, 0.1, 0]}>
                      <boxGeometry args={[0.04, 0.04, 0.07]} />
                      <meshStandardMaterial color="#f8fafc" />
                    </mesh>
                  </group>
                ) : cutToolIndex === 2 && !isWash ? (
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

        <group ref={headRef} position={[0, 1.53, 0]}>
          <mesh scale={[headScaleX, headScaleY, 0.98]} castShadow>
            <sphereGeometry args={[0.195, 24, 22]} />
            <meshStandardMaterial color={finalSkin} roughness={0.52} />
          </mesh>
          <mesh position={[0, -0.11, 0.045]} scale={[jawScaleX, 0.72, 0.78]} castShadow>
            <sphereGeometry args={[0.14, 16, 14]} />
            <meshStandardMaterial color={finalSkin} roughness={0.52} />
          </mesh>
          <mesh position={[-0.18, 0, -0.01]}>
            <sphereGeometry args={[0.04, 10, 10]} />
            <meshStandardMaterial color={finalSkin} roughness={0.55} />
          </mesh>
          <mesh position={[0.18, 0, -0.01]}>
            <sphereGeometry args={[0.04, 10, 10]} />
            <meshStandardMaterial color={finalSkin} roughness={0.55} />
          </mesh>

          {[-0.064, 0.064].map((ex, i) => (
            <group key={i} position={[ex, 0.02, 0.168]}>
              <mesh>
                <sphereGeometry args={[0.026, 12, 12]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.18} />
              </mesh>
              <mesh position={[0, 0, 0.02]}>
                <sphereGeometry args={[0.013, 10, 10]} />
                <meshStandardMaterial color={finalEyeColor} roughness={0.1} />
              </mesh>
              <mesh
                ref={i === 0 ? leftEyeLidRef : rightEyeLidRef}
                position={[0, 0.008, 0.018]}
                scale={[1.08, 0.08, 0.7]}
              >
                <sphereGeometry args={[0.026, 10, 8]} />
                <meshStandardMaterial color={finalSkin} roughness={0.55} />
              </mesh>
            </group>
          ))}

          <mesh position={[-0.064, 0.065, 0.175]} rotation={[0, 0, -browTilt]}>
            <boxGeometry args={[0.058, 0.012, 0.014]} />
            <meshStandardMaterial color={finalHairColor} />
          </mesh>
          <mesh position={[0.064, 0.065, 0.175]} rotation={[0, 0, browTilt]}>
            <boxGeometry args={[0.058, 0.012, 0.014]} />
            <meshStandardMaterial color={finalHairColor} />
          </mesh>

          <mesh position={[0, -0.02, 0.195]} rotation={[0.25, 0, 0]}>
            <boxGeometry args={[0.032 * noseScale, 0.062 * noseScale, 0.038 * noseScale]} />
            <meshStandardMaterial color={finalSkin} roughness={0.52} />
          </mesh>

          <mesh position={[0, -0.088, 0.168]}>
            <boxGeometry
              args={[
                lastReaction === 'happy' ? 0.072 : 0.058,
                lastReaction === 'happy' ? 0.018 : 0.011,
                0.014,
              ]}
            />
            <meshStandardMaterial color={lastReaction === 'happy' ? '#991b1b' : '#7f1d1d'} roughness={0.45} />
          </mesh>

          {accessory === 'glasses' && (
            <group position={[0, 0.02, 0.195]}>
              <mesh position={[-0.064, 0, 0]}>
                <torusGeometry args={[0.034, 0.005, 8, 18]} />
                <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.5} />
              </mesh>
              <mesh position={[0.064, 0, 0]}>
                <torusGeometry args={[0.034, 0.005, 8, 18]} />
                <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.5} />
              </mesh>
              <mesh position={[0, 0.003, 0]}>
                <boxGeometry args={[0.06, 0.006, 0.006]} />
                <meshStandardMaterial color="#0f172a" />
              </mesh>
            </group>
          )}
          {accessory === 'beard' && (
            <mesh position={[0, -0.125, 0.135]} scale={[jawScaleX * 1.15, 0.55, 0.55]}>
              <sphereGeometry args={[0.105, 14, 12]} />
              <meshStandardMaterial color={finalHairColor} roughness={0.9} />
            </mesh>
          )}
          {accessory === 'cap' && !isCaped && (
            <group position={[0, 0.135, 0]}>
              <mesh castShadow>
                <sphereGeometry args={[0.205, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
                <meshStandardMaterial color="#1e293b" roughness={0.75} />
              </mesh>
              <mesh position={[0, 0.01, 0.2]} rotation={[0.12, 0, 0]}>
                <boxGeometry args={[0.24, 0.018, 0.16]} />
                <meshStandardMaterial color="#0f172a" roughness={0.6} />
              </mesh>
            </group>
          )}

          <DynamicHair
            baseHairColor={finalHairColor}
            hairStyle={finalHairStyle}
            hairTex={hairTex}
            serviceSlug={isCaped ? serviceSlug : 'basic-haircut'}
            stageProgress={isCaped ? cutStageProgress : [0.35, 0.3, 0]}
          />
        </group>
      </group>
    </group>
  );
}

// ============================================================
// 5. CAMERA RIG (Mirror POV looks straight at customer's face & barber!)
// ============================================================
const INTERIOR_CAM_POS = new THREE.Vector3(7.6, 6.8, 8.0);
const INTERIOR_CAM_TARGET = new THREE.Vector3(0, 0.8, -0.4);
const HYBRID_CAM_POS = new THREE.Vector3(8.6, 6.8, 10.6);
const HYBRID_CAM_TARGET = new THREE.Vector3(0.0, 0.8, 0.4);

function CameraRig({
  isCutting,
  isWashStation,
  chairCount,
  cameraView,
  sceneMode,
  cinematicShot,
  controlsRef,
  userDraggingRef,
}: {
  isCutting: boolean;
  isWashStation: boolean;
  chairCount: number;
  cameraView: 'mirror' | 'side';
  sceneMode: 'interior' | 'hybrid' | 'cinematic';
  cinematicShot?: CinematicShot | null;
  controlsRef: React.RefObject<ComponentRef<typeof OrbitControls> | null>;
  userDraggingRef: React.MutableRefObject<boolean>;
}) {
  const { camera } = useThree();
  const desiredPos = useRef(new THREE.Vector3());
  const desiredTarget = useRef(new THREE.Vector3());
  const wasCuttingRef = useRef(false);
  const isReturningRef = useRef(false);

  useEffect(() => {
    if (wasCuttingRef.current && !isCutting) {
      isReturningRef.current = true;
    } else if (isCutting) {
      isReturningRef.current = false;
    }
    wasCuttingRef.current = isCutting;
  }, [isCutting]);

  useEffect(() => {
    if (!isCutting && sceneMode !== 'cinematic') {
      isReturningRef.current = true;
    }
  }, [sceneMode, isCutting]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const alpha = 1 - Math.exp(-6.5 * dt);
    const controls = controlsRef.current;

    if (isCutting) {
      if (isWashStation) {
        // Dedicated camera angle for Hair Wash Station on the right side
        desiredPos.current.set(1.55, 2.35, -0.35);
        desiredTarget.current.set(3.45, 1.18, -1.95);
      } else {
        const focusX = chairCount === 2 ? -1.45 : 0;
        if (cameraView === 'mirror') {
          // Safely inside back wall (z = -3.875) while keeping customer & barber clearly framed
          desiredPos.current.set(focusX + 0.72, 2.18, -3.18);
        } else {
          desiredPos.current.set(focusX + 2.25, 2.38, -0.55);
        }
        desiredTarget.current.set(focusX, 1.38, -2.0);
      }

      camera.position.lerp(desiredPos.current, alpha);
      if (controls) {
        controls.target.lerp(desiredTarget.current, alpha);
        controls.update();
      } else {
        camera.lookAt(desiredTarget.current);
      }
      return;
    }

    if (cinematicShot && !userDraggingRef.current) {
      const t = performance.now() * 0.00022;
      const shot = cinematicShot;
      if (shot === 'journey') {
        desiredPos.current.set(Math.cos(t) * 12.8, 5.8, Math.sin(t) * 12.8 + 2.8);
        desiredTarget.current.set(0, 1.1, 0.2);
      } else if (shot === 'salon-wide') {
        desiredPos.current.set(6.7, 4.25, 8.8);
        desiredTarget.current.set(0, 1.1, -1.1);
      } else if (shot === 'mentor-entry') {
        desiredPos.current.set(3.35, 2.35, 3.75);
        desiredTarget.current.set(0.9, 1.12, -1.55);
      } else if (shot === 'mentor-closeup') {
        desiredPos.current.set(2.45, 2.0, 1.85);
        desiredTarget.current.set(0.85, 1.42, -1.45);
      } else if (shot === 'customer-arrival') {
        desiredPos.current.set(-3.55, 1.85, 3.7);
        desiredTarget.current.set(-1.1, 1.0, 1.1);
      } else if (shot === 'customer-closeup') {
        desiredPos.current.set(1.45, 1.95, 0.55);
        desiredTarget.current.set(0, 1.42, -1.72);
      } else {
        desiredPos.current.set(2.15, 2.08, 0.65);
        desiredTarget.current.set(0, 1.25, -1.78);
      }
      camera.position.lerp(desiredPos.current, 1 - Math.exp(-3.8 * dt));
      if (controls) {
        controls.target.lerp(desiredTarget.current, 1 - Math.exp(-3.8 * dt));
        controls.update();
      }
      return;
    }

    if (isReturningRef.current) {
      if (userDraggingRef.current) {
        isReturningRef.current = false;
        return;
      }

      const goalPos = sceneMode === 'hybrid' ? HYBRID_CAM_POS : INTERIOR_CAM_POS;
      const goalTarget = sceneMode === 'hybrid' ? HYBRID_CAM_TARGET : INTERIOR_CAM_TARGET;
      camera.position.lerp(goalPos, alpha);
      if (controls) {
        controls.target.lerp(goalTarget, alpha);
        controls.update();
      }

      const posDist = camera.position.distanceTo(goalPos);
      const tgtDist = controls ? controls.target.distanceTo(goalTarget) : 0;
      if (posDist < 0.08 && tgtDist < 0.05) {
        camera.position.copy(goalPos);
        if (controls) {
          controls.target.copy(goalTarget);
          controls.update();
        }
        isReturningRef.current = false;
      }
    }
  });

  return null;
}

// ============================================================
// 6. FURNITURE & PROPS (Chairs now face the mirror at z = -4!)
// ============================================================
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
  /* Rotated Math.PI so customer sits FACING the mirror wall at z = -4! */
  return (
    <group position={position} rotation={[0, Math.PI, 0]}>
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



function WashStation({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Floor Mat */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <planeGeometry args={[1.65, 2.1]} />
        <meshStandardMaterial color="#0f172a" roughness={0.95} />
      </mesh>
      {/* Wash Chair Base */}
      <RoundedBox args={[0.78, 0.2, 0.92]} radius={0.07} position={[0, 0.44, 0.22]} castShadow>
        <meshStandardMaterial color="#1e293b" roughness={0.38} />
      </RoundedBox>
      <RoundedBox args={[0.74, 0.68, 0.2]} radius={0.07} position={[0, 0.78, -0.22]} rotation={[-0.38, 0, 0]} castShadow>
        <meshStandardMaterial color="#334155" roughness={0.38} />
      </RoundedBox>
      <RoundedBox args={[0.62, 0.14, 0.42]} radius={0.05} position={[0, 0.34, 0.62]} castShadow>
        <meshStandardMaterial color="#1e293b" roughness={0.4} />
      </RoundedBox>
      {/* Armrests */}
      <RoundedBox args={[0.09, 0.08, 0.64]} radius={0.03} position={[-0.42, 0.66, 0.14]} castShadow>
        <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.3} />
      </RoundedBox>
      <RoundedBox args={[0.09, 0.08, 0.64]} radius={0.03} position={[0.42, 0.66, 0.14]} castShadow>
        <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.3} />
      </RoundedBox>
      {/* Ceramic Pedestal & Basin */}
      <mesh position={[0, 0.48, -0.68]} castShadow>
        <cylinderGeometry args={[0.24, 0.28, 0.96, 16]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.18} />
      </mesh>
      <mesh position={[0, 0.98, -0.58]} castShadow>
        <cylinderGeometry args={[0.38, 0.28, 0.26, 20]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.15} />
      </mesh>
      <mesh position={[0, 1.07, -0.58]}>
        <cylinderGeometry args={[0.3, 0.26, 0.08, 18]} />
        <meshStandardMaterial color="#0ea5e9" roughness={0.12} transparent opacity={0.45} />
      </mesh>
      {/* Chrome Gooseneck Faucet / Sprayer */}
      <mesh position={[0.16, 1.24, -0.78]}>
        <cylinderGeometry args={[0.025, 0.025, 0.34, 10]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.95} roughness={0.12} />
      </mesh>
      <mesh position={[0.08, 1.38, -0.66]} rotation={[0.9, 0, 0]}>
        <cylinderGeometry args={[0.022, 0.022, 0.26, 10]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.95} roughness={0.12} />
      </mesh>
      {/* Shampoo & Conditioner Bottles */}
      <mesh position={[-0.26, 1.15, -0.74]}>
        <cylinderGeometry args={[0.042, 0.042, 0.2, 10]} />
        <meshStandardMaterial color="#0284c7" roughness={0.25} />
      </mesh>
      <mesh position={[-0.14, 1.13, -0.78]}>
        <cylinderGeometry args={[0.038, 0.038, 0.16, 10]} />
        <meshStandardMaterial color="#10b981" roughness={0.25} />
      </mesh>
      {/* Folded Towel Stack */}
      <RoundedBox args={[0.26, 0.07, 0.2]} radius={0.02} position={[0.38, 0.56, -0.68]}>
        <meshStandardMaterial color="#f8fafc" roughness={0.9} />
      </RoundedBox>
    </group>
  );
}

function GroomingRack({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation={[0, Math.PI / 2, 0]}>
      {/* Backing Panel */}
      <RoundedBox args={[2.1, 1.55, 0.08]} radius={0.02} position={[0, 1.65, 0]} castShadow>
        <meshStandardMaterial color="#3b2616" roughness={0.55} />
      </RoundedBox>
      {/* 3 Shelves + Pomade/Tonic Products */}
      {[1.18, 1.64, 2.1].map((sy, rIdx) => (
        <group key={rIdx} position={[0, sy, 0.16]}>
          <RoundedBox args={[1.98, 0.05, 0.28]} radius={0.01} castShadow>
            <meshStandardMaterial color="#78350f" roughness={0.45} />
          </RoundedBox>
          {[-0.72, -0.36, 0, 0.36, 0.72].map((px, cIdx) => {
            const colors = ['#f59e0b', '#0ea5e9', '#10b981', '#e11d48', '#f8fafc'];
            const col = colors[(rIdx + cIdx) % colors.length];
            return rIdx === 1 ? (
              <mesh key={cIdx} position={[px, 0.12, 0]}>
                <cylinderGeometry args={[0.048, 0.048, 0.2, 10]} />
                <meshStandardMaterial color={col} roughness={0.28} metalness={0.2} />
              </mesh>
            ) : (
              <mesh key={cIdx} position={[px, 0.08, 0]}>
                <cylinderGeometry args={[0.068, 0.068, 0.11, 12]} />
                <meshStandardMaterial color={col} roughness={0.32} metalness={0.35} />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
}

function SalonInteriorDetails({
  chairCount,
  isNight,
  hasLedMirror,
}: {
  chairCount: number;
  isNight: boolean;
  hasLedMirror: boolean;
}) {
  return (
    <group>
      {/* Architectural framing gives the shop a finished, built-in interior. */}
      <mesh position={[0, 3.82, -3.72]} castShadow>
        <boxGeometry args={[9.7, 0.16, 0.22]} />
        <meshStandardMaterial color="#17100d" roughness={0.48} metalness={0.08} />
      </mesh>
      {[-4.7, 4.7].map((x) => (
        <mesh key={x} position={[x, 2.0, -3.72]} castShadow>
          <boxGeometry args={[0.18, 3.65, 0.22]} />
          <meshStandardMaterial color="#17100d" roughness={0.48} metalness={0.08} />
        </mesh>
      ))}
      {[-3.25, -1.1, 1.1, 3.25].map((x) => (
        <mesh key={x} position={[x, 3.64, -3.77]} castShadow>
          <boxGeometry args={[1.82, 0.08, 0.1]} />
          <meshStandardMaterial color="#a16207" emissive="#7c2d12" emissiveIntensity={isNight ? 0.4 : 0.08} roughness={0.28} metalness={0.42} />
        </mesh>
      ))}

      {/* Warm woven runner separates the customer zone from the entrance. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 1.04]} receiveShadow>
        <planeGeometry args={[6.7, 1.25]} />
        <meshStandardMaterial color="#241a18" roughness={0.94} />
      </mesh>
      {[-2.95, 2.95].map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.029, 1.04]} receiveShadow>
          <planeGeometry args={[0.045, 1.04]} />
          <meshStandardMaterial color="#d97706" emissive="#92400e" emissiveIntensity={0.2} roughness={0.5} />
        </mesh>
      ))}

      {/* Small station shelves with real scale cues: towels, bottles, brush and clipper. */}
      {Array.from({ length: chairCount }).map((_, i) => {
        const x = chairCount === 2 ? (i === 0 ? -1.45 : 1.45) : 0;
        return (
          <group key={i} position={[x, 1.14, -3.42]}>
            <RoundedBox args={[1.68, 0.06, 0.28]} radius={0.018} castShadow>
              <meshStandardMaterial color="#6b4226" roughness={0.36} metalness={0.12} />
            </RoundedBox>
            <RoundedBox args={[0.25, 0.055, 0.18]} radius={0.02} position={[-0.48, 0.07, 0.01]}>
              <meshStandardMaterial color="#f4e8d0" roughness={0.88} />
            </RoundedBox>
            <mesh position={[-0.12, 0.12, 0.02]} castShadow>
              <cylinderGeometry args={[0.045, 0.045, 0.2, 12]} />
              <meshStandardMaterial color="#0ea5a4" roughness={0.24} metalness={0.18} />
            </mesh>
            <mesh position={[0.15, 0.12, 0.02]} castShadow>
              <cylinderGeometry args={[0.055, 0.055, 0.18, 12]} />
              <meshStandardMaterial color="#d97706" roughness={0.28} metalness={0.2} />
            </mesh>
            <group position={[0.48, 0.13, 0.02]} rotation={[0, 0, -0.18]}>
              <RoundedBox args={[0.11, 0.18, 0.08]} radius={0.018} castShadow>
                <meshStandardMaterial color="#111827" roughness={0.25} metalness={0.62} />
              </RoundedBox>
              <mesh position={[0, 0.105, 0]}>
                <boxGeometry args={[0.12, 0.018, 0.085]} />
                <meshStandardMaterial color="#cbd5e1" roughness={0.12} metalness={0.9} />
              </mesh>
            </group>
          </group>
        );
      })}

      {/* Framed Indonesian-inspired wall art and a simple clock. */}
      <group position={[-3.62, 2.72, -3.68]}>
        <RoundedBox args={[1.18, 0.86, 0.06]} radius={0.025} castShadow>
          <meshStandardMaterial color="#7c2d12" roughness={0.38} metalness={0.12} />
        </RoundedBox>
        <mesh position={[0, 0, 0.036]}>
          <planeGeometry args={[0.98, 0.66]} />
          <meshStandardMaterial color="#d97706" roughness={0.74} />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <torusGeometry args={[0.22, 0.012, 8, 24]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.28} metalness={0.52} />
        </mesh>
      </group>
      <group position={[3.48, 2.82, -3.66]}>
        <mesh>
          <cylinderGeometry args={[0.24, 0.24, 0.045, 24]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.03, 0.025]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.24, 0.018, 8, 24]} />
          <meshStandardMaterial color="#b45309" metalness={0.7} roughness={0.24} />
        </mesh>
        <mesh position={[0, 0.03, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
          <boxGeometry args={[0.012, 0.15, 0.012]} />
          <meshStandardMaterial color="#1e293b" roughness={0.42} />
        </mesh>
      </group>

      {/* Ceiling slats and soft cove glow make the night variant feel intentional. */}
      {[-3.4, 0, 3.4].map((x) => (
        <mesh key={x} position={[x, 3.94, -0.2]} castShadow>
          <boxGeometry args={[0.12, 0.12, 7.4]} />
          <meshStandardMaterial color="#2b1b14" roughness={0.58} />
        </mesh>
      ))}
      <mesh position={[0, 3.76, -3.62]}>
        <boxGeometry args={[8.2, 0.025, 0.025]} />
        <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={isNight ? 1.9 : hasLedMirror ? 0.75 : 0.2} />
      </mesh>
    </group>
  );
}

function RainEffect({ active }: { active: boolean }) {
  const ref = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const drops = useMemo(
    () =>
      Array.from({ length: 70 }, () => ({
        x: (Math.random() - 0.5) * 10,
        y: Math.random() * 5,
        z: 2.2 + Math.random() * 2.2,
        speed: 4.5 + Math.random() * 2.5,
      })),
    []
  );

  useFrame((_, rawDelta) => {
    if (!ref.current) return;
    const dt = Math.min(rawDelta, 0.05);
    drops.forEach((d, i) => {
      if (!active) {
        dummy.scale.set(0, 0, 0);
      } else {
        d.y -= d.speed * dt;
        if (d.y < 0) d.y = 4.8;
        dummy.position.set(d.x, d.y, d.z);
        dummy.scale.set(0.014, 0.24, 0.014);
      }
      dummy.updateMatrix();
      ref.current!.setMatrixAt(i, dummy.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 70]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#bae6fd" transparent opacity={0.45} />
    </instancedMesh>
  );
}

// ============================================================
// 7. MAIN SCENE
// ============================================================

// ============================================================
// 8. CLEAN STREET & ATMOSPHERE (No floating canopy / blocky props)
// ============================================================
function StreetEnvironment({
  weather,
  timeOfDay,
  asphaltTex,
  sidewalkTex,
}: {
  weather: WeatherType;
  timeOfDay: TimeOfDay;
  asphaltTex: THREE.CanvasTexture;
  sidewalkTex: THREE.CanvasTexture;
}) {
  const isNight = timeOfDay === 'night' || timeOfDay === 'evening';
  const isRain = weather === 'rain';
  const groundColor =
    timeOfDay === 'night'
      ? '#161e2e'
      : timeOfDay === 'evening'
      ? '#2d2a32'
      : isRain
      ? '#334155'
      : '#3b4a5e';

  return (
    <group>
      {/* Seamless extended ground blending into fog (eliminates black void) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial color={groundColor} roughness={0.95} />
      </mesh>

      {/* Clean concrete sidewalk (Trotoar) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 4.9]} receiveShadow>
        <planeGeometry args={[28, 2.0]} />
        <meshStandardMaterial
          map={sidewalkTex}
          roughness={isRain ? 0.35 : 0.85}
          color={isNight ? '#94a3b8' : '#cbd5e1'}
        />
      </mesh>

      {/* Low black-and-white curb (Kanstin) */}
      {Array.from({ length: 24 }).map((_, i) => (
        <mesh key={i} position={[-11.5 + i, 0.06, 5.88]} receiveShadow>
          <boxGeometry args={[0.98, 0.12, 0.2]} />
          <meshStandardMaterial color={i % 2 === 0 ? '#e2e8f0' : '#1e293b'} roughness={0.78} />
        </mesh>
      ))}

      {/* Textured asphalt street */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.015, 8.5]} receiveShadow>
        <planeGeometry args={[60, 5.2]} />
        <meshStandardMaterial
          map={asphaltTex}
          roughness={isRain ? 0.22 : 0.82}
          metalness={isRain ? 0.35 : 0.05}
          color={isRain ? '#64748b' : '#94a3b8'}
        />
      </mesh>

      {/* Subtle wet puddles when raining */}
      {isRain && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-1.8, -0.008, 7.6]}>
            <circleGeometry args={[1.4, 24]} />
            <meshStandardMaterial color="#475569" roughness={0.06} metalness={0.85} transparent opacity={0.45} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[2.8, -0.008, 8.8]}>
            <circleGeometry args={[1.15, 22]} />
            <meshStandardMaterial color="#475569" roughness={0.06} metalness={0.85} transparent opacity={0.42} />
          </mesh>
        </>
      )}

      {/* Clean zebra cross stripes */}
      {Array.from({ length: 5 }).map((_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-2.6, -0.005, 6.6 + i * 0.9]}>
          <planeGeometry args={[1.9, 0.38]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.72} transparent opacity={0.82} />
        </mesh>
      ))}

      {/* Clean streetlight pole */}
      <group position={[-5.4, 0, 5.3]}>
        <mesh position={[0, 2.3, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.085, 4.6, 12]} />
          <meshStandardMaterial color="#334155" metalness={0.55} roughness={0.45} />
        </mesh>
        <mesh position={[0.42, 4.55, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <cylinderGeometry args={[0.04, 0.04, 0.92, 10]} />
          <meshStandardMaterial color="#334155" metalness={0.55} roughness={0.45} />
        </mesh>
        <mesh position={[0.85, 4.46, 0]}>
          <boxGeometry args={[0.32, 0.09, 0.18]} />
          <meshStandardMaterial
            color={isNight ? '#fef08a' : '#cbd5e1'}
            emissive={isNight ? '#fbbf24' : '#000000'}
            emissiveIntensity={isNight ? 2.0 : 0}
          />
        </mesh>
        {isNight && (
          <pointLight position={[0.85, 4.1, 0.3]} intensity={3.5} distance={12} color="#fdba74" />
        )}
      </group>
    </group>
  );
}

function BarbershopSceneInner({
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
  cameraView = 'mirror',
  sceneMode = 'hybrid',
  cinematicShot = null,
  cinematicEmotion = 'neutral',
  cinematicSpeaker = '',
  weather = 'sunny',
  burstFeedback = '',
}: BarbershopSceneProps) {
  const salonFloorTextures = useSalonFloorTextures();
  const wallTex = useWallSlatTexture();
  const hairTex = useHairStrandTexture();
  const signTex = useSignTexture();
  const asphaltTex = useAsphaltTexture();
  const sidewalkTex = useSidewalkTexture();

  const skyColor =
    timeOfDay === 'night'
      ? '#0f172a'
      : timeOfDay === 'evening'
      ? '#3b2f4a'
      : timeOfDay === 'afternoon'
      ? weather === 'rain'
        ? '#475569'
        : '#64748b'
      : weather === 'rain'
      ? '#475569'
      : '#7ea2c7';

  useEffect(() => {
    return () => {
      salonFloorTextures.color.dispose();
      salonFloorTextures.bump.dispose();
      wallTex.dispose();
      hairTex.dispose();
      signTex.dispose();
    };
  }, [salonFloorTextures, wallTex, hairTex, signTex]);

  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const userDraggingRef = useRef(false);

  const hasLedMirror = installedUpgrades.includes('mirror-led');
  const hasSecondChair = installedUpgrades.includes('chair-classic');
  const hasLeatherSofa = installedUpgrades.includes('sofa-leather');
  const hasAc = installedUpgrades.includes('ac-1pk');
  const isCinematic = !!cinematicShot;
  const chapterOneCustomer = useMemo(() => buildChapterOneCustomer(), []);

  const chairCount = hasSecondChair ? 2 : 1;
  const activeChairX = chairCount === 2 ? -1.45 : 0;
  const hasCashier = employees.some((e) => e.role === 'cashier' || e.role === 'branch_manager');
  const extraBarber = employees.find(
    (e) => e.role === 'junior_barber' || e.role === 'senior_barber' || e.role === 'master_barber'
  );

  const svcSlug = activeCustomer?.serviceSlug ?? 'basic-haircut';
  const isWashStation = !!activeCustomer && svcSlug === 'hair-wash';
  const washPos: [number, number, number] = [3.45, 0, -1.85];
  const particleMode: 'hair' | 'wash' | 'color' | 'style' =
    svcSlug === 'hair-wash'
      ? 'wash'
      : svcSlug === 'hair-coloring'
      ? 'color'
      : svcSlug === 'hair-styling'
      ? 'style'
      : 'hair';

  const isLampOn = timeOfDay === 'evening' || timeOfDay === 'night' || hasLedMirror;
  const weatherBoost = weather === 'rain' ? -0.14 : weather === 'hot' ? 0.1 : 0;
  const baseAmbientIntensity =
    timeOfDay === 'morning' ? 0.68 : timeOfDay === 'afternoon' ? 0.8 : timeOfDay === 'evening' ? 0.52 : 0.36;
  const ambientIntensity = Math.max(0.18, baseAmbientIntensity + weatherBoost);
  const lightColor =
    timeOfDay === 'morning' ? '#fef3c7' : timeOfDay === 'afternoon' ? '#ffffff' : timeOfDay === 'evening' ? '#fdba74' : '#bfdbfe';

  const dpr: [number, number] =
    quality === 'low' ? [0.75, 1] : quality === 'medium' ? [1, 1.25] : quality === 'high' ? [1, 1.75] : [1.5, 2];
  const shadowsEnabled = quality !== 'low';
  const maxParticles = quality === 'low' ? 20 : quality === 'medium' ? 40 : quality === 'high' ? 65 : 95;

  return (
    <div className="w-full h-[380px] sm:h-[470px] rounded-2xl overflow-hidden border border-slate-700 bg-slate-900 relative">
      <Canvas shadows={shadowsEnabled} dpr={dpr} camera={{ position: [7.6, 6.8, 8.0], fov: 35 }}>
        <color attach="background" args={[skyColor]} />
        <fog attach="fog" args={[skyColor, 18, 48]} />
        <hemisphereLight args={[lightColor, '#334155', ambientIntensity]} />
         <directionalLight
           position={[6, 10, 5]}
           intensity={isCinematic ? 1.55 : timeOfDay === 'night' ? 0.7 : 1.35}
          color={lightColor}
          castShadow={shadowsEnabled}
          shadow-mapSize={quality === 'ultra' ? [2048, 2048] : [1024, 1024]}
         />
         <directionalLight position={[-6, 4, -5]} intensity={0.48} color="#93c5fd" />
         <pointLight position={[0, 3.3, -1.6]} intensity={isLampOn ? 2.1 : 0.9} distance={8} color="#fde68a" />
         {isCinematic && (
           <>
             <spotLight
               position={[0.9, 4.2, 1.8]}
               target-position={[0.7, 1.1, -1.4]}
               angle={0.42}
               penumbra={0.8}
               intensity={cinematicShot === 'journey' ? 0.8 : 2.4}
               color={cinematicEmotion === 'serious' ? '#93c5fd' : '#fde68a'}
               castShadow={shadowsEnabled}
             />
             <pointLight
               position={[-2.8, 2.2, 1.4]}
               intensity={1.1}
               distance={6}
               color={cinematicShot === 'customer-arrival' ? '#38bdf8' : '#f59e0b'}
             />
           </>
         )}

         <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
           <planeGeometry args={[10, 8]} />
           <meshStandardMaterial
             map={salonFloorTextures.color}
             bumpMap={salonFloorTextures.bump}
             bumpScale={0.055}
             roughness={0.48}
             metalness={0.08}
           />
         </mesh>

         <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -1.85]} receiveShadow>
           <planeGeometry args={[6.4, 2.7]} />
           <meshStandardMaterial color="#24252b" roughness={0.78} metalness={0.04} />
         </mesh>

         <mesh position={[0, 2, -4]} receiveShadow>
           <boxGeometry args={[10, 4, 0.25]} />
           <meshStandardMaterial map={wallTex} bumpMap={wallTex} bumpScale={0.028} roughness={0.64} />
         </mesh>
        <mesh position={[0, 0.14, -3.86]}>
          <boxGeometry args={[10, 0.28, 0.08]} />
          <meshStandardMaterial color="#1c1917" />
        </mesh>
        <mesh position={[-5, 2, 0]} receiveShadow>
          <boxGeometry args={[0.25, 4, 8]} />
          <meshStandardMaterial color="#2c3545" roughness={0.82} />
        </mesh>

         <mesh position={[0, 3.42, -3.83]}>
          <planeGeometry args={[3.4, 0.82]} />
          <meshStandardMaterial map={signTex} emissive="#f59e0b" emissiveIntensity={0.25} />
         </mesh>

         <SalonInteriorDetails chairCount={chairCount} isNight={timeOfDay === 'night' || timeOfDay === 'evening'} hasLedMirror={hasLedMirror} />

        <PropSlot propKey="pendant-lamp" position={[-1.45, 3.45, -1.8]} fallback={<PendantLamp position={[-1.45, 3.45, -1.8]} isOn={isLampOn} />} />
        <PropSlot propKey="pendant-lamp" position={[1.45, 3.45, -1.8]} fallback={<PendantLamp position={[1.45, 3.45, -1.8]} isOn={isLampOn} />} />

        {/* Mirrors & Vanity Shelves */}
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
              {quality === 'high' || quality === 'ultra' ? (
                <mesh position={[0, 0, 0.052]}>
                  <planeGeometry args={[1.82, 1.44]} />
                  <MeshReflectorMaterial
                    blur={[0, 0]}
                    resolution={quality === 'ultra' ? 512 : 256}
                    mixBlur={0}
                    mixStrength={1.25}
                    roughness={0.04}
                    metalness={0.88}
                    color="#d1d5db"
                    mirror={0.92}
                  />
                </mesh>
              ) : (
                <mesh position={[0, 0, 0.04]}>
                  <boxGeometry args={[1.82, 1.44, 0.04]} />
                  <meshStandardMaterial color="#cbd5e1" metalness={0.96} roughness={0.04} />
                </mesh>
              )}
              <RoundedBox args={[1.95, 0.1, 0.36]} radius={0.02} position={[0, -0.92, 0.18]} castShadow>
                <meshStandardMaterial color="#451a03" roughness={0.48} />
              </RoundedBox>
              <mesh position={[-0.72, -0.78, 0.18]}>
                <cylinderGeometry args={[0.042, 0.042, 0.18, 10]} />
                <meshStandardMaterial color="#38bdf8" roughness={0.25} />
              </mesh>
              <RoundedBox args={[0.28, 0.08, 0.18]} radius={0.02} position={[-0.36, -0.83, 0.18]}>
                <meshStandardMaterial color="#f8fafc" roughness={0.9} />
              </RoundedBox>
              <group position={[0.35, -0.82, 0.16]} rotation={[0, 0.4, 0]}>
                <RoundedBox args={[0.16, 0.075, 0.075]} radius={0.02}>
                  <meshStandardMaterial color="#111827" metalness={0.5} roughness={0.3} />
                </RoundedBox>
                <mesh position={[-0.03, -0.07, 0]} rotation={[0, 0, -0.25]}>
                  <boxGeometry args={[0.04, 0.1, 0.04]} />
                  <meshStandardMaterial color="#1f2937" />
                </mesh>
              </group>
              <mesh position={[0.72, -0.82, 0.18]}>
                <cylinderGeometry args={[0.06, 0.06, 0.09, 12]} />
                <meshStandardMaterial color="#f59e0b" metalness={0.35} roughness={0.3} />
              </mesh>
            </group>
          );
        })}

        {hasAc && (
          <RoundedBox args={[1.9, 0.42, 0.32]} radius={0.06} position={[3.35, 3.25, -3.7]} castShadow>
            <meshStandardMaterial color="#f8fafc" roughness={0.28} />
          </RoundedBox>
        )}

        {/* Barber Chairs — ALL FACING THE MIRROR */}
        {Array.from({ length: chairCount }).map((_, i) => {
          const xPos = chairCount === 2 ? (i === 0 ? -1.45 : 1.45) : 0;
          return (
            <PropSlot
              key={i}
              propKey="barber-chair"
              position={[xPos, 0, -2.0]}
              fallback={<BarberChair position={[xPos, 0, -2.0]} />}
            />
          );
        })}

        {/* Player Barber (stands BEHIND customer facing the mirror!) */}
         <RealisticAvatar
          position={
            isCutting && isWashStation
              ? [washPos[0] + 0.1, 0, washPos[2] - 1.02]
              : isCutting
              ? [activeChairX + 0.25, 0, -1.28]
              : [chairCount === 2 ? -2.35 : 0.96, 0, -1.9]
          }
          rotationY={isCutting && isWashStation ? 0 : Math.PI}
          shirtColor="#f59e0b"
          hairStyle="quiff"
          hairTex={hairTex}
          serviceSlug={svcSlug}
          isBarber
          isCutting={isCutting}
          cutToolIndex={cutToolIndex}
         />

         {isCinematic && (
           <RealisticAvatar
             position={[0.92, 0, -1.0]}
             rotationY={Math.PI}
             shirtColor="#0ea5e9"
             pantsColor="#0f172a"
             hairColor="#18181b"
             hairStyle="fade"
             hairTex={hairTex}
             isBarber
             isPatrolling={cinematicShot === 'mentor-entry'}
             lastReaction={cinematicEmotion === 'proud' || cinematicEmotion === 'happy' ? 'happy' : 'neutral'}
           />
         )}

         {isCinematic && (cinematicShot === 'customer-arrival' || cinematicShot === 'customer-closeup' || cinematicShot === 'gameplay-handoff') && !activeCustomer && (
           <RealisticAvatar
             position={cinematicShot === 'customer-arrival' ? [-2.1, 0.16, 1.55] : [0, 0.18, -2.04]}
             rotationY={Math.PI}
             shirtColor={chapterOneCustomer.shirtColor}
             hairTex={hairTex}
             appearance={chapterOneCustomer.appearance}
             isSeated={cinematicShot !== 'customer-arrival'}
             isCaped={cinematicShot !== 'customer-arrival'}
             hairStyle="fade"
             lastReaction={cinematicEmotion === 'surprised' ? 'wince' : 'neutral'}
           />
         )}

        {/* Hired Barber — ACTIVELY WORKS in Chair 2 (or patrols floor if only 1 chair!) */}
        {extraBarber && chairCount === 2 ? (
          <>
            <RealisticAvatar
              position={[1.7, 0, -1.28]}
              rotationY={Math.PI}
              shirtColor={extraBarber.shirtColor}
              hairTex={hairTex}
              isBarber
              isCutting
              cutToolIndex={0}
            />
            <RealisticAvatar
              position={[1.45, 0.18, -2.04]}
              rotationY={Math.PI}
              shirtColor="#0ea5e9"
              hairTex={hairTex}
              isSeated
              isCaped
              hairStyle="fade"
              cutStageProgress={[0.5, 0.4, 0.2]}
            />
          </>
        ) : extraBarber ? (
          <RealisticAvatar
            position={[0.4, 0, 0.55]}
            shirtColor={extraBarber.shirtColor}
            hairTex={hairTex}
            isBarber
            isPatrolling
          />
        ) : null}

        {/* Active Customer Seated FACING THE MIRROR */}
        {activeCustomer && (
          <RealisticAvatar
            position={isWashStation ? [washPos[0], 0.12, washPos[2] + 0.18] : [activeChairX, 0.18, -2.04]}
            rotationY={isWashStation ? 0 : Math.PI}
            shirtColor={activeCustomer.shirtColor}
            hairTex={hairTex}
            serviceSlug={svcSlug}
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

        {/* Service-Aware Particles (Hair / Water / Color / Spray) */}
        <ServiceParticles
          position={isWashStation ? [washPos[0], 0, washPos[2] + 0.18] : [activeChairX, 0, -2.04]}
          active={isCutting}
          burstKey={cutBurstKey}
          pileCount={hairPileCount}
          maxParticles={maxParticles}
          mode={particleMode}
        />

        {/* Waiting Sofa */}
        <PropSlot
          propKey="sofa"
          position={[-2.6, 0, 2.2]}
          fallback={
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
          }
        />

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

        <PropSlot propKey="cashier-counter" position={[3.0, 0, 2.1]} fallback={<CashierCounter position={[3.0, 0, 2.1]} />} />
        {hasCashier && (
          <RealisticAvatar
            position={[3.0, 0, 2.95]}
            rotationY={Math.PI}
            shirtColor="#10b981"
            hairTex={hairTex}
          />
        )}

        <StreetEnvironment weather={weather} timeOfDay={timeOfDay} asphaltTex={asphaltTex} sidewalkTex={sidewalkTex} />
        <RainEffect active={weather === 'rain'} />
        <PropSlot propKey="barber-pole" position={[4.25, 0, -3.35]} fallback={<BarberPole position={[4.25, 0, -3.35]} />} />
        <PropSlot propKey="wash-station" position={washPos} fallback={<WashStation position={washPos} />} />
        <PropSlot propKey="grooming-rack" position={[-4.84, 0, -0.35]} fallback={<GroomingRack position={[-4.84, 0, -0.35]} />} />
        <PropSlot propKey="potted-plant" position={[-4.2, 0, -3.15]} fallback={<PottedPlant position={[-4.2, 0, -3.15]} />} />

        <CameraRig
          isCutting={isCutting}
          isWashStation={isWashStation}
          chairCount={chairCount}
          cameraView={cameraView}
           sceneMode={sceneMode}
           cinematicShot={cinematicShot}
          controlsRef={controlsRef}
          userDraggingRef={userDraggingRef}
        />
        <ContactShadows position={[0, 0.01, 0]} opacity={0.42} scale={12} blur={2} />
        <OrbitControls
          ref={controlsRef}
          enabled={!isCutting}
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
          target={[0, 0.8, -0.4]}
          minPolarAngle={0.25}
          maxPolarAngle={Math.PI / 2.18}
          minDistance={isCutting ? 1.2 : 5.2}
          maxDistance={22}
          onStart={() => {
            userDraggingRef.current = true;
          }}
          onEnd={() => {
            userDraggingRef.current = false;
          }}
        />
      </Canvas>

      {isCinematic && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-slate-950/75" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-slate-950/80" />
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-slate-950/65 border border-amber-300/30 text-amber-200 text-[10px] font-black tracking-[0.22em] uppercase">
            {cinematicShot === 'journey' ? 'Perjalanan' : cinematicShot === 'gameplay-handoff' ? 'Kursi Pertama' : 'Barbershop Jagoan'}
            {cinematicSpeaker ? ` · ${cinematicSpeaker}` : ''}
          </div>
        </>
      )}
      {isCutting && (
        <div className="pointer-events-none absolute top-3 left-3 px-3 py-1 rounded-full bg-amber-500/95 text-slate-950 text-xs font-black tracking-wide shadow">
          {isWashStation ? 'STASIUN KERAMAS' : cameraView === 'mirror' ? 'POV CERMIN' : 'POV SAMPING'} · {activeCustomer?.serviceName.toUpperCase()}
        </div>
      )}
      {isCutting && burstFeedback && (
        <div className="pointer-events-none absolute top-3 right-3 px-3 py-1 rounded-full bg-slate-950/85 border border-emerald-400/60 text-emerald-300 text-xs font-black tracking-wide shadow animate-bounce">
          {burstFeedback}
        </div>
      )}
    </div>
  );
}

const BarbershopScene = memo(BarbershopSceneInner);
export default BarbershopScene;
