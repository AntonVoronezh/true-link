import { createSignal, onCleanup } from 'solid-js';
import { createTrueLinkStore } from './core/engine.js';
export const createTrueLink = (options) => {
    const store = createTrueLinkStore(options);
    const [snap, setSnap] = createSignal(store.getServerSnapshot());
    const unsub = store.subscribe(() => setSnap(store.getSnapshot()));
    onCleanup(() => {
        unsub();
        store.destroy();
    });
    return snap;
};
export const trueLinkDirective = (_el, accessor) => {
    const cfg = accessor();
    const store = createTrueLinkStore(cfg.options);
    const unsub = store.subscribe(() => cfg.onChange(store.getSnapshot()));
    onCleanup(() => {
        unsub();
        store.destroy();
    });
};
//# sourceMappingURL=solid.js.map