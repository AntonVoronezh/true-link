var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Directive, DestroyRef, inject, input, signal } from '@angular/core';
import { createTrueLinkStore } from './core/engine.js';
let TrueLinkDirective = class TrueLinkDirective {
    destroyRef = inject(DestroyRef);
    options = input(undefined, { alias: 'trueLink' });
    _snap = signal(null);
    snap() {
        return this._snap.asReadonly();
    }
    ngOnInit() {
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
};
TrueLinkDirective = __decorate([
    Directive({
        selector: '[trueLink]',
        standalone: true,
        exportAs: 'trueLink',
    })
], TrueLinkDirective);
export { TrueLinkDirective };
//# sourceMappingURL=angular.js.map