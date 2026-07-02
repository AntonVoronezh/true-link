import { createTrueLinkStore } from './core/engine.js';
export const trueLink = (options) => {
    const store = createTrueLinkStore(options);
    let subscribers = 0;
    return {
        subscribe(run) {
            run(store.getServerSnapshot());
            subscribers += 1;
            const unsub = store.subscribe(() => run(store.getSnapshot()));
            let closed = false;
            return () => {
                if (closed)
                    return;
                closed = true;
                unsub();
                subscribers -= 1;
                if (subscribers === 0) {
                    store.destroy();
                }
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