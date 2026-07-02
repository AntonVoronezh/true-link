import { useMemo, useSyncExternalStore } from 'react';
import type { TrueLinkOptions, TrueLinkSnapshot } from './core/types.js';
import { createTrueLinkStore } from './core/engine.js';

export type UseTrueLinkResult = TrueLinkSnapshot | null;

export const useTrueLink = (options?: TrueLinkOptions): UseTrueLinkResult => {
    const store = useMemo(() => createTrueLinkStore(options), [options]);

    return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
};