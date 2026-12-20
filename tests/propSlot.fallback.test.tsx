import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import TestRenderer, { act } from 'react-test-renderer';

const Fallback = () => <span id="fallback">bawaan</span>;

describe('PropSlot tanpa file GLB (kondisi sekarang)', () => {
  it('langsung menampilkan versi bawaan', async () => {
    vi.resetModules();
    const { PropSlot } = await import('@/components/game/GlbProp');
    const html = renderToStaticMarkup(<PropSlot propKey="sofa" position={[0, 0, 0]} fallback={<Fallback />} />);
    expect(html).toContain('bawaan');
  });
});

describe('PropSlot saat file GLB terdaftar tetapi gagal dimuat', () => {
  it('error boundary menangkap error dan menampilkan versi bawaan (bukan layar kosong)', async () => {
    vi.resetModules();
    vi.doMock('@/lib/propModels.generated', () => ({ AVAILABLE_PROP_FILES: ['sofa'] }));
    vi.doMock('@react-three/drei', () => ({
      useGLTF: () => {
        throw new Error('404: file tidak ditemukan');
      },
    }));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});

    const { PropSlot } = await import('@/components/game/GlbProp');
    let renderer!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = TestRenderer.create(<PropSlot propKey="sofa" position={[0, 0, 0]} fallback={<Fallback />} />);
    });
    expect(JSON.stringify(renderer.toJSON())).toContain('bawaan');
    expect(warn).toHaveBeenCalled(); // peringatan terbaca di konsol untuk debugging
    warn.mockRestore();
    err.mockRestore();
    vi.doUnmock('@react-three/drei');
    vi.doUnmock('@/lib/propModels.generated');
  });
});
