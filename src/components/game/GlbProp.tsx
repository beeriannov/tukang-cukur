'use client';

import { Component, Suspense, useMemo, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import { Box3, Mesh, type Object3D } from 'three';
import { clone as cloneModel } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { PROP_MODEL_REGISTRY, computeFit, type PropKey, type PropModelEntry } from '@/lib/propModels';

/** Jika model gagal dimuat (file hilang/rusak), tampilkan versi bawaan, jangan sampai layar kosong. */
class GlbErrorBoundary extends Component<{ fallback: ReactNode; label: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.warn(`[GLB] Gagal memuat model "${this.props.label}", memakai versi bawaan.`, error);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function GlbModel({ entry }: { entry: PropModelEntry }) {
  const { scene } = useGLTF(entry.url);

  const { object, scale, shift } = useMemo(() => {
    const object = cloneModel(scene) as Object3D;
    object.traverse((child) => {
      if ((child as Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    const box = new Box3().setFromObject(object);
    const fit = computeFit(box, entry);
    return { object, scale: fit.scale, shift: fit.shift };
  }, [scene, entry]);

  return (
    <group position={entry.offset} rotation={[0, entry.rotationY, 0]}>
      <group scale={scale}>
        <primitive object={object} position={shift} />
      </group>
    </group>
  );
}

interface PropSlotProps {
  propKey: PropKey;
  position: [number, number, number];
  /** Versi bawaan (dibuat dari kode) lengkap dengan posisinya sendiri. */
  fallback: ReactNode;
}

/**
 * Menampilkan model GLB jika ada file public/models/props/<propKey>.glb,
 * selain itu (atau selama memuat / jika gagal) menampilkan versi bawaan.
 */
export function PropSlot({ propKey, position, fallback }: PropSlotProps) {
  const entry = PROP_MODEL_REGISTRY[propKey];
  if (!entry) return <>{fallback}</>;
  return (
    <GlbErrorBoundary fallback={fallback} label={propKey}>
      <Suspense fallback={fallback}>
        <group position={position}>
          <GlbModel entry={entry} />
        </group>
      </Suspense>
    </GlbErrorBoundary>
  );
}
