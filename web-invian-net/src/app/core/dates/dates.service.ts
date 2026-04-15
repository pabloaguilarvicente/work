import { inject, Injectable } from '@angular/core';
import { DateAdapter } from '@angular/material/core';
import { TranslateService } from '@ngx-translate/core';
import { enGB, es, ptBR } from 'date-fns/locale';
import { distinctUntilChanged } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class DatesService {
    private translateService = inject(TranslateService);
    private dateAdapter = inject(DateAdapter<Date>);

    /**
     * Constructor
     */
    constructor() {
        this.translateService.onLangChange.pipe(distinctUntilChanged()).subscribe((event) => {
            switch (event.lang) {
                case 'en':
                    this.dateAdapter.setLocale(enGB);
                    break;
                case 'es':
                    this.dateAdapter.setLocale(es);
                    break;
                case 'pt':
                    this.dateAdapter.setLocale(ptBR);
                    break;
                default:
                    this.dateAdapter.setLocale(enGB);
                    break;
            }
        });
    }
}
