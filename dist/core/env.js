export const canUseDOM = () => typeof window !== 'undefined' &&
    typeof document !== 'undefined' &&
    typeof navigator !== 'undefined';
export const now = () => {
    const p = (typeof performance !== 'undefined' ? performance : undefined);
    return typeof p?.now === 'function' ? p.now() : Date.now();
};
//# sourceMappingURL=env.js.map