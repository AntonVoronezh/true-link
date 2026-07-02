import { onBeforeUnmount, onMounted, shallowRef } from 'vue';
import { createTrueLinkStore } from './core/engine.js';
export const useTrueLink = (options) => {
    const store = createTrueLinkStore(options);
    const state = shallowRef(store.getServerSnapshot());
    let unsub = null;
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
export const vTrueLink = {
    mounted(_el, binding) {
        const store = createTrueLinkStore(binding.value?.options);
        const onChange = binding.value?.onChange;
        const unsub = store.subscribe(() => onChange(store.getSnapshot()));
        _el.__tl = { store, unsub };
    },
    unmounted(el) {
        const bag = el.__tl;
        bag?.unsub?.();
        bag?.store?.destroy?.();
        delete el.__tl;
    },
};
//# sourceMappingURL=vue.js.map