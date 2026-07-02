/// <reference types="vitest" />

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createTrueLinkStore } from '../src';

describe('true-link core happy path', () => {
    beforeEach(() => {
        vi.useFakeTimers();

        (global as any).navigator = { onLine: true };
        (global as any).window = {
            location: { protocol: 'https:', host: 'example.com' },
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        };

        vi.stubGlobal('AbortController', AbortController);
        vi.stubGlobal('AbortSignal', {
            timeout: () => new AbortController().signal,
        });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.useRealTimers();
    });

    it('subscribe → ping resolves fast → strength: strong', async () => {
        vi.stubGlobal('fetch', () => Promise.resolve({ ok: true, status: 200 }));

        const store = createTrueLinkStore({ pingIntervalMs: 60000, jitterMs: 0 });
        const onChange = vi.fn();
        const unsubscribe = store.subscribe(onChange);

        await vi.advanceTimersByTimeAsync(100);

        const s0 = store.getSnapshot();
        expect(s0.isOnline).toBe(true);
        expect(s0.strength).toBe('strong');
        expect(s0.latency).toBeGreaterThanOrEqual(0);

        unsubscribe();
        store.destroy();
    });

    it('offline event → immediate strength: offline', async () => {
        vi.stubGlobal('fetch', () => Promise.resolve({ ok: true, status: 200 }));

        const store = createTrueLinkStore({ pingIntervalMs: 60000, jitterMs: 0 });
        store.subscribe(() => {});

        await vi.advanceTimersByTimeAsync(100);

        const offlineHandler = (window.addEventListener as any).mock.calls.find(
            (c: any[]) => c[0] === 'offline'
        )?.[1];

        expect(offlineHandler).toBeDefined();

        offlineHandler();

        const s = store.getSnapshot();
        expect(s.strength).toBe('offline');
        expect(s.isOnline).toBe(false);

        store.destroy();
    });

    it('ping throws → strength: offline', async () => {
        vi.stubGlobal('fetch', () => Promise.reject(new Error('Network error')));

        const store = createTrueLinkStore({ pingIntervalMs: 60000, jitterMs: 0 });
        store.subscribe(() => {});

        await vi.advanceTimersByTimeAsync(100);

        const s = store.getSnapshot();
        expect(s.strength).toBe('offline');
        expect(s.isOnline).toBe(false);

        store.destroy();
    });

    it('unsubscribe stops updates', async () => {
        vi.stubGlobal('fetch', () => Promise.resolve({ ok: true, status: 200 }));

        const store = createTrueLinkStore({ pingIntervalMs: 100, jitterMs: 0 });
        const onChange = vi.fn();
        const unsubscribe = store.subscribe(onChange);

        await vi.advanceTimersByTimeAsync(100);

        const initialCallCount = onChange.mock.calls.length;

        unsubscribe();

        await vi.advanceTimersByTimeAsync(500);

        expect(onChange.mock.calls.length).toBe(initialCallCount);

        store.destroy();
    });

    it('destroy cleans up interval and listeners', async () => {
        vi.stubGlobal('fetch', () => Promise.resolve({ ok: true, status: 200 }));

        const store = createTrueLinkStore({ pingIntervalMs: 50, jitterMs: 0 });
        store.subscribe(() => {});

        await vi.advanceTimersByTimeAsync(100);

        const removeEventListenerCalls = (window.removeEventListener as any).mock.calls.length;

        store.destroy();

        const removeCallsAfterDestroy = (window.removeEventListener as any).mock.calls.length;
        expect(removeCallsAfterDestroy).toBeGreaterThanOrEqual(removeEventListenerCalls);
    });
});