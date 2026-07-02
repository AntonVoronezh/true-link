import { Directive, DestroyRef, inject, input, signal, type OnInit, type Signal } from '@angular/core';
import type { TrueLinkOptions, TrueLinkSnapshot } from './core/types.js';
import { createTrueLinkStore } from './core/engine.js';

@Directive({
    selector: '[trueLink]',
    standalone: true,
    exportAs: 'trueLink',
})
export class TrueLinkDirective implements OnInit {
    private readonly destroyRef = inject(DestroyRef);

    readonly options = input<TrueLinkOptions | undefined>(undefined, { alias: 'trueLink' });

    private readonly _snap = signal<TrueLinkSnapshot | null>(null);

    snap(): Signal<TrueLinkSnapshot | null> {
        return this._snap.asReadonly();
    }

    ngOnInit(): void {
        const store = createTrueLinkStore(this.options());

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
