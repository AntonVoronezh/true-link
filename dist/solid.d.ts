import { type Accessor } from 'solid-js';
import type { TrueLinkOptions, TrueLinkSnapshot } from './core/types.js';
export declare const createTrueLink: (options?: TrueLinkOptions) => Accessor<TrueLinkSnapshot | null>;
export declare const trueLinkDirective: (_el: HTMLElement, accessor: () => {
    onChange: (s: TrueLinkSnapshot) => void;
    options?: TrueLinkOptions;
}) => void;
//# sourceMappingURL=solid.d.ts.map