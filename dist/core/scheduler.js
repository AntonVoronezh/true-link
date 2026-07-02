export const scheduleDelayed = (fn, delay) => {
    const id = setTimeout(fn, delay);
    return () => clearTimeout(id);
};
export const debounce = (fn, delay) => {
    let id = null;
    return (...args) => {
        if (id !== null)
            clearTimeout(id);
        id = setTimeout(() => {
            fn(...args);
        }, delay);
    };
};
//# sourceMappingURL=scheduler.js.map