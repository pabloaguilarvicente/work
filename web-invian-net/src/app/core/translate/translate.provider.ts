import { HttpClient } from '@angular/common/http';
import { EnvironmentProviders, inject, provideAppInitializer, Provider } from '@angular/core';
import { TranslateCoreService } from '@core/translate/translate.service';
import { provideTranslateService, TranslateLoader, TranslateService } from '@ngx-translate/core';
import { TranslateHttpLoader } from '@ngx-translate/http-loader';
import { firstValueFrom } from 'rxjs';

export function httpLoaderFactory(http: HttpClient) {
    return new TranslateHttpLoader(http, window.location.origin + '/i18n/', '.json');
}

export const provideTranslate = (): (Provider | EnvironmentProviders)[] => {
    return [
        provideTranslateService({
            loader: {
                provide: TranslateLoader,
                useFactory: httpLoaderFactory,
                deps: [HttpClient],
            },
        }),
        provideAppInitializer(() => {
            const translate = inject(TranslateService);
            const translateService = inject(TranslateCoreService);

            translate.addLangs(['en', 'es', 'pt']);
            translate.setDefaultLang('en');

            return firstValueFrom(translate.use(translateService.lang));
        }),
    ];
};
