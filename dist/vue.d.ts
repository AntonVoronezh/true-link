import { type ShallowRef, type Directive } from 'vue';
import type { TrueLinkOptions, TrueLinkSnapshot } from './core/types.js';
export declare const useTrueLink: (options?: TrueLinkOptions) => ShallowRef<TrueLinkSnapshot | null>;
export declare const vTrueLink: Directive<HTMLElement, {
    onChange: (s: TrueLinkSnapshot) => void;
    options?: TrueLinkOptions;
}>;
//# sourceMappingURL=vue.d.ts.map