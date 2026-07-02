import { type OnInit, type Signal } from '@angular/core';
import type { TrueLinkSnapshot } from './core/types.js';
export declare class TrueLinkDirective implements OnInit {
    private readonly destroyRef;
    readonly options: import("@angular/core").InputSignal<Readonly<{
        pingUrl?: string;
        pingTimeoutMs?: number;
        pingIntervalMs?: number;
        weakLatencyMs?: number;
        jitterMs?: number;
        enabled?: boolean;
    }> | undefined>;
    private readonly _snap;
    snap(): Signal<TrueLinkSnapshot | null>;
    ngOnInit(): void;
}
//# sourceMappingURL=angular.d.ts.map