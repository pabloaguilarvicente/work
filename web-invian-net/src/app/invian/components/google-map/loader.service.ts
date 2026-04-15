import { Injectable } from '@angular/core';
import { environment } from '@environment';
import { Loader } from '@googlemaps/js-api-loader';
import { TranslateService } from '@ngx-translate/core';

@Injectable({
    providedIn: 'root',
})
export class LoaderService {
    private loader!: Loader;

    constructor(private translateService: TranslateService) {
        this.loader = new Loader({
            apiKey: environment.googleMapsApiKey,
            version: 'weekly',
            language: this.translateService.currentLang,
            libraries: ['drawing', 'geometry'],
        });
    }

    load(): Promise<google.maps.CoreLibrary> {
        return this.loader.importLibrary('core');
    }
}
