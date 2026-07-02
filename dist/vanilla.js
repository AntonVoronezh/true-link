import { createTrueLinkStore } from './core/engine.js';
export const createTrueLink = (options) => {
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
//# sourceMappingURL=vanilla.js.map