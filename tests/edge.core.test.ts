/// <reference types="vitest" />

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createTrueLinkStore } from '../src';
import { trueLink } from '../src/svelte';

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

    it('destroy aborts in-flight ping', async () => {
        (global as any).navigator = { onLine: true };
        (global as any).window = {
            location: { protocol: 'https:', host: 'example.com' },
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        };

        let signal: AbortSignal | undefined;
        vi.stubGlobal('fetch', (_url: string, init?: RequestInit) => {
            signal = init?.signal as AbortSignal | undefined;
            return new Promise(() => undefined);
        });

        const store = createTrueLinkStore({ pingIntervalMs: 60000, jitterMs: 0 });
        store.subscribe(() => {});

        await vi.advanceTimersByTimeAsync(1);

        expect(signal).toBeDefined();
        expect(signal?.aborted).toBe(false);

        store.destroy();

        expect(signal?.aborted).toBe(true);
    });

    it('offline aborts in-flight ping', async () => {
        (global as any).navigator = { onLine: true };
        (global as any).window = {
            location: { protocol: 'https:', host: 'example.com' },
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        };

        let signal: AbortSignal | undefined;
        vi.stubGlobal('fetch', (_url: string, init?: RequestInit) => {
            signal = init?.signal as AbortSignal | undefined;
            return new Promise(() => undefined);
        });

        const store = createTrueLinkStore({ pingIntervalMs: 60000, jitterMs: 0 });
        store.subscribe(() => {});

        await vi.advanceTimersByTimeAsync(1);

        const offlineHandler = (window.addEventListener as any).mock.calls.find(
            (c: any[]) => c[0] === 'offline'
        )?.[1];

        expect(signal).toBeDefined();
        expect(offlineHandler).toBeDefined();

        offlineHandler();

        expect(signal?.aborted).toBe(true);
        expect(store.getSnapshot().strength).toBe('offline');

        store.destroy();
    });

    it('svelte store keeps remaining subscribers alive', async () => {
        (global as any).navigator = { onLine: true };
        (global as any).window = {
            location: { protocol: 'https:', host: 'example.com' },
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        };
        vi.stubGlobal('fetch', () => Promise.resolve({ ok: true, status: 200 }));

        const store = trueLink({ pingIntervalMs: 60000, jitterMs: 0 });
        const first = vi.fn();
        const second = vi.fn();

        const unsubFirst = store.subscribe(first);
        store.subscribe(second);

        await vi.advanceTimersByTimeAsync(100);

        unsubFirst();

        const secondCallsBeforeOffline = second.mock.calls.length;
        const offlineHandler = (window.addEventListener as any).mock.calls.find(
            (c: any[]) => c[0] === 'offline'
        )?.[1];

        expect(offlineHandler).toBeDefined();

        offlineHandler();

        expect(second.mock.calls.length).toBeGreaterThan(secondCallsBeforeOffline);
        expect(second.mock.calls.at(-1)?.[0]?.strength).toBe('offline');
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
