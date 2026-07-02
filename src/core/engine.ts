import type { TrueLinkOptions, TrueLinkSnapshot, TrueLinkStore } from './types.js';
import { canUseDOM, now } from './env.js';

const DEFAULT_PING_TIMEOUT_MS = 5000;
const DEFAULT_PING_INTERVAL_MS = 30000;
const DEFAULT_WEAK_LATENCY_MS = 2000;
const DEFAULT_JITTER_MS = 500;

const clampFinite = (n: number, fallback: number): number =>
    Number.isFinite(n) ? n : fallback;

const sameSnapshot = (a: TrueLinkSnapshot, b: TrueLinkSnapshot): boolean =>
    a.isOnline === b.isOnline &&
    a.strength === b.strength &&
    a.latency === b.latency &&
    a.isChecking === b.isChecking;

const withDefaults = (options?: TrueLinkOptions): Required<TrueLinkOptions> => ({
    pingUrl: options?.pingUrl ?? '',
    pingTimeoutMs: clampFinite(options?.pingTimeoutMs ?? DEFAULT_PING_TIMEOUT_MS, DEFAULT_PING_TIMEOUT_MS),
    pingIntervalMs: clampFinite(options?.pingIntervalMs ?? DEFAULT_PING_INTERVAL_MS, DEFAULT_PING_INTERVAL_MS),
    weakLatencyMs: clampFinite(options?.weakLatencyMs ?? DEFAULT_WEAK_LATENCY_MS, DEFAULT_WEAK_LATENCY_MS),
    jitterMs: clampFinite(options?.jitterMs ?? DEFAULT_JITTER_MS, DEFAULT_JITTER_MS),
    enabled: options?.enabled ?? true,
});

const isOnlineNav = (): boolean => {
    if (typeof navigator === 'undefined') return true;
    const onLine = (navigator as { onLine?: unknown }).onLine;
    return typeof onLine === 'boolean' ? onLine : true;
};

const computeInitialSnapshot = (): TrueLinkSnapshot => {
    const online = isOnlineNav();
    return {
        isOnline: online,
        strength: online ? 'strong' : 'offline',
        latency: null,
        isChecking: false,
        ts: now(),
    };
};

export const createTrueLinkStore = (options?: TrueLinkOptions): TrueLinkStore => {
    const opt = withDefaults(options);

    if (!canUseDOM()) {
        return {
            getSnapshot: () => {
                throw new Error('true-link: getSnapshot() called on the server. Use getServerSnapshot().');
            },
            getServerSnapshot: () => null,
            subscribe: () => () => void 0,
            destroy: () => void 0,
        };
    }

    let snapshot: TrueLinkSnapshot = computeInitialSnapshot();
    const listeners = new Set<() => void>();
    let destroyed = false;

    let pingIntervalId: ReturnType<typeof setInterval> | null = null;
    let abortController: AbortController | null = null;
    let pingTimeoutId: ReturnType<typeof setTimeout> | null = null;
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    let jitterTimeout: ReturnType<typeof setTimeout> | null = null;

    const emit = (): void => {
        listeners.forEach((l) => l());
    };

    const setSnapshot = (next: Omit<TrueLinkSnapshot, 'ts'>): void => {
        if (destroyed) return;
        if (sameSnapshot(snapshot, { ...next, ts: snapshot.ts } as TrueLinkSnapshot)) return;
        snapshot = { ...next, ts: now() } as TrueLinkSnapshot;
        emit();
    };

    const getDefaultPingUrl = (): string => {
        if (opt.pingUrl) return opt.pingUrl;
        try {
            const loc = window.location;
            return `${loc.protocol}//${loc.host}/favicon.ico`;
        } catch {
            return '/favicon.ico';
        }
    };

    const runPing = async (): Promise<void> => {
        if (destroyed) return;

        const url = getDefaultPingUrl();
        const timeoutMs = opt.pingTimeoutMs;

        snapshot = { ...snapshot, isChecking: true, ts: now() };
        emit();

        abortController = new AbortController();
        pingTimeoutId = setTimeout(() => {
            abortController?.abort();
        }, timeoutMs);

        const startTime = now();

        try {
            await fetch(url, {
                method: 'GET',
                cache: 'no-store',
                mode: 'no-cors',
                signal: abortController.signal,
            });

            const latency = now() - startTime;

            const strength: 'strong' | 'weak' =
                latency < opt.weakLatencyMs ? 'strong' : 'weak';

            setSnapshot({
                isOnline: true,
                strength,
                latency,
                isChecking: false,
            });
        } catch {
            setSnapshot({
                isOnline: false,
                strength: 'offline',
                latency: null,
                isChecking: false,
            });
        } finally {
            if (pingTimeoutId !== null) {
                clearTimeout(pingTimeoutId);
                pingTimeoutId = null;
            }
            abortController = null;
        }
    };

    const schedulePing = (): void => {
        if (destroyed || !opt.enabled) return;

        const jitter = Math.random() * opt.jitterMs;
        jitterTimeout = setTimeout(() => {
            runPing();
        }, jitter);
    };

    const onOnline = (): void => {
        if (debounceTimer !== null) clearTimeout(debounceTimer);

        debounceTimer = setTimeout(() => {
            schedulePing();
        }, 200);
    };

    const onOffline = (): void => {
        if (debounceTimer !== null) {
            clearTimeout(debounceTimer);
            debounceTimer = null;
        }

        if (jitterTimeout !== null) {
            clearTimeout(jitterTimeout);
            jitterTimeout = null;
        }

        if (abortController !== null) {
            abortController.abort();
            abortController = null;
        }

        if (pingTimeoutId !== null) {
            clearTimeout(pingTimeoutId);
            pingTimeoutId = null;
        }

        setSnapshot({
            isOnline: false,
            strength: 'offline',
            latency: null,
            isChecking: false,
        });
    };

    let attached = false;

    const attach = (): void => {
        if (attached || destroyed) return;
        attached = true;

        schedulePing();

        pingIntervalId = setInterval(() => {
            schedulePing();
        }, opt.pingIntervalMs);

        window.addEventListener('online', onOnline, { passive: true });
        window.addEventListener('offline', onOffline, { passive: true });
    };

    const detach = (): void => {
        if (!attached) return;
        attached = false;

        if (pingIntervalId !== null) {
            clearInterval(pingIntervalId);
            pingIntervalId = null;
        }

        if (jitterTimeout !== null) {
            clearTimeout(jitterTimeout);
            jitterTimeout = null;
        }

        if (debounceTimer !== null) {
            clearTimeout(debounceTimer);
            debounceTimer = null;
        }

        if (pingTimeoutId !== null) {
            clearTimeout(pingTimeoutId);
            pingTimeoutId = null;
        }

        window.removeEventListener('online', onOnline);
        window.removeEventListener('offline', onOffline);
    };

    const destroy = (): void => {
        if (destroyed) return;
        destroyed = true;

        detach();

        if (abortController !== null) {
            abortController.abort();
            abortController = null;
        }

        listeners.clear();
    };

    return {
        getSnapshot: () => snapshot,
        getServerSnapshot: () => null,
        subscribe: (listener: () => void): (() => void) => {
            if (destroyed) return () => void 0;

            listeners.add(listener);
            if (listeners.size === 1) attach();

            return () => {
                listeners.delete(listener);
                if (listeners.size === 0) detach();
            };
        },
        destroy,
    };
};
