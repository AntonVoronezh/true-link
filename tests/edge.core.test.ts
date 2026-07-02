/// <reference types="vitest" />

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createTrueLinkStore } from '../src';

function expectFiniteNonNegative(n: unknown) {
    expect(typeof n).toBe('number');
    expect(Number.isFinite(n as number)).toBe(true);
    expect((n as number) >= 0).toBe(true);
}

describe('true-link edge cases', () => {
    beforeEach(() => {
        vi.useFakeTimers();

        vi.stubGlobal('AbortController', AbortController);
        vi.stubGlobal('AbortSignal', {
            timeout: () => new AbortController().signal,
        });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.useRealTimers();
    });

    it('navigator.onLine undefined → fallback to true', async () => {
        (global as any).navigator = {};
        (global as any).window = {
            location: { protocol: 'https:', host: 'example.com' },
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        };
        vi.stubGlobal('fetch', () => Promise.resolve({ ok: true, status: 200 }));

        const store = createTrueLinkStore({ pingIntervalMs: 60000, jitterMs: 0 });
        store.subscribe(() => {});

        await vi.advanceTimersByTimeAsync(100);

        const s = store.getSnapshot();
        expect(s.isOnline).toBe(true);

        store.destroy();
    });

    it('fetch throws → graceful offline', async () => {
        (global as any).navigator = { onLine: true };
        (global as any).window = {
            location: { protocol: 'https:', host: 'example.com' },
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        };
        vi.stubGlobal('fetch', () => Promise.reject(new Error('Network error')));

        const store = createTrueLinkStore({ pingIntervalMs: 60000, jitterMs: 0 });
        store.subscribe(() => {});

        await vi.advanceTimersByTimeAsync(100);

        const s = store.getSnapshot();
        expect(s.strength).toBe('offline');
        expect(s.isOnline).toBe(false);
        expect(s.latency).toBeNull();

        store.destroy();
    });

    it('double destroy → no crash', async () => {
        (global as any).navigator = { onLine: true };
        (global as any).window = {
            location: { protocol: 'https:', host: 'example.com' },
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        };
        vi.stubGlobal('fetch', () => Promise.resolve({ ok: true, status: 200 }));

        const store = createTrueLinkStore();

        store.subscribe(() => {});
        await vi.advanceTimersByTimeAsync(100);

        expect(() => {
            store.destroy();
            store.destroy();
        }).not.toThrow();
    });

    it('subscribe after destroy → no-op', async () => {
        (global as any).navigator = { onLine: true };
        (global as any).window = {
            location: { protocol: 'https:', host: 'example.com' },
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        };
        vi.stubGlobal('fetch', () => Promise.resolve({ ok: true, status: 200 }));

        const store = createTrueLinkStore();
        store.destroy();

        const unsub = store.subscribe(() => {});
        expect(typeof unsub).toBe('function');

        expect(() => unsub()).not.toThrow();
    });

    it('options with invalid numbers → fallback to defaults', async () => {
        (global as any).navigator = { onLine: true };
        (global as any).window = {
            location: { protocol: 'https:', host: 'example.com' },
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        };
        vi.stubGlobal('fetch', () => Promise.resolve({ ok: true, status: 200 }));

        const store = createTrueLinkStore({
            pingTimeoutMs: NaN,
            pingIntervalMs: Infinity,
            weakLatencyMs: -100,
            jitterMs: 'bad' as any,
        });

        const s = store.getSnapshot();
        expect(s).toBeDefined();

        store.destroy();
    });

    it('snapshot has valid structure', async () => {
        (global as any).navigator = { onLine: true };
        (global as any).window = {
            location: { protocol: 'https:', host: 'example.com' },
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        };
        vi.stubGlobal('fetch', () => Promise.resolve({ ok: true, status: 200 }));

        const store = createTrueLinkStore();
        store.subscribe(() => {});

        await vi.advanceTimersByTimeAsync(100);

        const s = store.getSnapshot();

        expect(typeof s.isOnline).toBe('boolean');
        expect(['strong', 'weak', 'offline']).toContain(s.strength);
        if (s.latency !== null) {
            expectFiniteNonNegative(s.latency);
        }
        expect(typeof s.isChecking).toBe('boolean');
        expectFiniteNonNegative(s.ts);

        store.destroy();
    });
});