import { onBeforeUnmount, onMounted, shallowRef, type ShallowRef, type Directive } from 'vue';
import type { TrueLinkOptions, TrueLinkSnapshot } from './core/types.js';
import { createTrueLinkStore } from './core/engine.js';

export const useTrueLink = (
    options?: TrueLinkOptions
): ShallowRef<TrueLinkSnapshot | null> => {
    const store = createTrueLinkStore(options);
    const state = shallowRef<TrueLinkSnapshot | null>(store.getServerSnapshot());

    let unsub: null | (() => void) = null;

    onMounted(() => {
        unsub = store.subscribe(() => {
            state.value = store.getSnapshot();
        });
    });

    onBeforeUnmount(() => {
        unsub?.();
        store.destroy();
    });

    return state;
};

export const vTrueLink: Directive<HTMLElement, { onChange: (s: TrueLinkSnapshot) => void; options?: TrueLinkOptions }> =
    {
        mounted(_el, binding) {
            const store = createTrueLinkStore(binding.value?.options);
            const onChange = binding.value?.onChange;

            const unsub = store.subscribe(() => onChange(store.getSnapshot()));

            (_el as any).__tl = { store, unsub };
        },
        unmounted(el) {
            const bag = (el as any).__tl as undefined | { store: ReturnType<typeof createTrueLinkStore>; unsub: () => void };
            bag?.unsub?.();
            bag?.store?.destroy?.();
            delete (el as any).__tl;
        },
    };