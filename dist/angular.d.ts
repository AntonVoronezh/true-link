import { type Signal } from '@angular/core';
import type { TrueLinkSnapshot } from './core/types.js';
export declare class TrueLinkDirective {
    private readonly destroyRef;
    readonly tlOptions: import("@angular/core").InputSignal<Readonly<{
        pingUrl?: string;
        pingTimeoutMs?: number;
        pingIntervalMs?: number;
        weakLatencyMs?: number;
        jitterMs?: number;
        enabled?: boolean;
    }> | undefined>;
    private readonly _snap;
    snap(): Signal<TrueLinkSnapshot | null>;
    constructor();
}
//# sourceMappingURL=angular.d.ts.map