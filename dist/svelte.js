import { createTrueLinkStore } from './core/engine.js';
export const trueLink = (options) => {
    const store = createTrueLinkStore(options);
    return {
        subscribe(run) {
            run(store.getServerSnapshot());
            const unsub = store.subscribe(() => run(store.getSnapshot()));
            return () => {
                unsub();
                store.destroy();
            };
        },
    };
};
export const trueLinkAction = (_node, params) => {
    const store = createTrueLinkStore(params?.options);
    const unsub = store.subscribe(() => params.onChange(store.getSnapshot()));
    return {
        update(next) {
            params = next;
        },
        destroy() {
            unsub();
            store.destroy();
        },
    };
};
//# sourceMappingURL=svelte.js.map