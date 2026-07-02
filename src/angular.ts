import { Directive, DestroyRef, inject, input, signal, type Signal } from '@angular/core';
import type { TrueLinkOptions, TrueLinkSnapshot } from './core/types.js';
import { createTrueLinkStore } from './core/engine.js';

@Directive({
    selector: '[trueLink]',
    standalone: true,
    exportAs: 'trueLink',
})
export class TrueLinkDirective {
    private readonly destroyRef = inject(DestroyRef);

    readonly tlOptions = input<TrueLinkOptions | undefined>(undefined);

    private readonly _snap = signal<TrueLinkSnapshot | null>(null);

    snap(): Signal<TrueLinkSnapshot | null> {
        return this._snap.asReadonly();
    }

    constructor() {
        const store = createTrueLinkStore(this.tlOptions());

        this._snap.set(store.getServerSnapshot());

        const unsub = store.subscribe(() => {
            this._snap.set(store.getSnapshot());
        });

        this.destroyRef.onDestroy(() => {
            unsub();
            store.destroy();
        });
    }
}