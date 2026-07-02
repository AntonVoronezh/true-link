export const canUseDOM = (): boolean =>
    typeof window !== 'undefined' &&
    typeof document !== 'undefined' &&
    typeof navigator !== 'undefined';

export const now = (): number => {
    const p = (typeof performance !== 'undefined' ? performance : undefined) as
        | { now?: () => number }
        | undefined;
    return typeof p?.now === 'function' ? p.now() : Date.now();
};