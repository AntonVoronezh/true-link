import type { TrueLinkOptions, TrueLinkSnapshot } from './core/types.js';
import { createTrueLinkStore } from './core/engine.js';

export const trueLink = (options?: TrueLinkOptions) => {
    const store = createTrueLinkStore(options);

    return {
        subscribe(run: (v: TrueLinkSnapshot | null) => void) {
            run(store.getServerSnapshot());
            const unsub = store.subscribe(() => run(store.getSnapshot()));
            return () => {
                unsub();
                store.destroy();
            };
        },
    };
};

export const trueLinkAction = (
    _node: HTMLElement,
    params: { onChange: (s: TrueLinkSnapshot) => void; options?: TrueLinkOptions }
) => {
    const store = createTrueLinkStore(params?.options);
    const unsub = store.subscribe(() => params.onChange(store.getSnapshot()));

    return {
        update(next: typeof params) {
            params = next;
        },
        destroy() {
            unsub();
            store.destroy();
        },
    };
};