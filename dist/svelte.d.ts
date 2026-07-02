import type { TrueLinkOptions, TrueLinkSnapshot } from './core/types.js';
export declare const trueLink: (options?: TrueLinkOptions) => {
    subscribe(run: (v: TrueLinkSnapshot | null) => void): () => void;
};
export declare const trueLinkAction: (_node: HTMLElement, params: {
    onChange: (s: TrueLinkSnapshot) => void;
    options?: TrueLinkOptions;
}) => {
    update(next: typeof params): void;
    destroy(): void;
};
//# sourceMappingURL=svelte.d.ts.map