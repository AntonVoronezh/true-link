import type { TrueLinkOptions, TrueLinkSnapshot } from './core/types.js';
import { createTrueLinkStore } from './core/engine.js';

export type TrueLinkController = Readonly<{
    get: () => TrueLinkSnapshot;
    subscribe: (fn: (s: TrueLinkSnapshot) => void) => () => void;
    destroy: () => void;
}>;

export const createTrueLink = (options?: TrueLinkOptions): TrueLinkController => {
    const store = createTrueLinkStore(options);

    return {
        get() {
            return store.getSnapshot();
        },
        subscribe(fn) {
            return store.subscribe(() => fn(store.getSnapshot()));
        },
        destroy() {
            store.destroy();
        },
    };
};