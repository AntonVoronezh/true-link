import { createSignal, onCleanup, type Accessor } from 'solid-js';
import type { TrueLinkOptions, TrueLinkSnapshot } from './core/types.js';
import { createTrueLinkStore } from './core/engine.js';

export const createTrueLink = (
    options?: TrueLinkOptions
): Accessor<TrueLinkSnapshot | null> => {
    const store = createTrueLinkStore(options);
    const [snap, setSnap] = createSignal<TrueLinkSnapshot | null>(store.getServerSnapshot());

    const unsub = store.subscribe(() => setSnap(store.getSnapshot()));

    onCleanup(() => {
        unsub();
        store.destroy();
    });

    return snap;
};

export const trueLinkDirective = (
    _el: HTMLElement,
    accessor: () => { onChange: (s: TrueLinkSnapshot) => void; options?: TrueLinkOptions }
) => {
    const cfg = accessor();
    const store = createTrueLinkStore(cfg.options);
    const unsub = store.subscribe(() => cfg.onChange(store.getSnapshot()));

    onCleanup(() => {
        unsub();
        store.destroy();
    });
};