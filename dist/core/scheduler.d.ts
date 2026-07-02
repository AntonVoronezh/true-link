export declare const scheduleDelayed: (fn: () => void, delay: number) => (() => void);
export declare const debounce: <T extends (...args: unknown[]) => void>(fn: T, delay: number) => ((...args: Parameters<T>) => void);
//# sourceMappingURL=scheduler.d.ts.map