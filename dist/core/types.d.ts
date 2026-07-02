export type ConnectionStrength = 'strong' | 'weak' | 'offline';
export type TrueLinkSnapshot = Readonly<{
    isOnline: boolean;
    strength: ConnectionStrength;
    latency: number | null;
    isChecking: boolean;
    ts: number;
}>;
export type TrueLinkSubscribe = (onStoreChange: () => void) => () => void;
export type TrueLinkStore = Readonly<{
    getSnapshot: () => TrueLinkSnapshot;
    getServerSnapshot: () => TrueLinkSnapshot | null;
    subscribe: TrueLinkSubscribe;
    destroy: () => void;
}>;
export type TrueLinkOptions = Readonly<{
    pingUrl?: string;
    pingTimeoutMs?: number;
    pingIntervalMs?: number;
    weakLatencyMs?: number;
    jitterMs?: number;
    enabled?: boolean;
}>;
//# sourceMappingURL=types.d.ts.map