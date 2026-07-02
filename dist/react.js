import { useMemo, useSyncExternalStore } from 'react';
import { createTrueLinkStore } from './core/engine.js';
export const useTrueLink = (options) => {
    const store = useMemo(() => createTrueLinkStore(options), [options]);
    return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
};
//# sourceMappingURL=react.js.map