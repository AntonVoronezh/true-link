import type { TrueLinkOptions, TrueLinkSnapshot } from './core/types.js';
export type TrueLinkController = Readonly<{
    get: () => TrueLinkSnapshot;
    subscribe: (fn: (s: TrueLinkSnapshot) => void) => () => void;
    destroy: () => void;
}>;
export declare const createTrueLink: (options?: TrueLinkOptions) => TrueLinkController;
//# sourceMappingURL=vanilla.d.ts.map