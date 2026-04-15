import { inject, Injectable } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { distinctUntilChanged } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class TranslateCoreService {
    private translateService = inject(TranslateService);

    /**
     * Constructor
     */
    constructor() {
        this.translateService.onLangChange.pipe(distinctUntilChanged()).subscribe((event) => {
            this.lang = event.lang;
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    /**
     * Setter & getter for language
     * * @param value type string
     */
    set lang(value: string) {
        localStorage.setItem('lang', value);
    }

    get lang(): string {
        return localStorage.getItem('lang') ?? 'en';
    }
}
