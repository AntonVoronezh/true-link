export const scheduleDelayed = (fn: () => void, delay: number): (() => void) => {
    const id = setTimeout(fn, delay);
    return () => clearTimeout(id);
};

export const debounce = <T extends (...args: unknown[]) => void>(
    fn: T,
    delay: number
): ((...args: Parameters<T>) => void) => {
    let id: ReturnType<typeof setTimeout> | null = null;

    return (...args: Parameters<T>) => {
        if (id !== null) clearTimeout(id);
        id = setTimeout(() => {
            fn(...args);
        }, delay);
    };
};