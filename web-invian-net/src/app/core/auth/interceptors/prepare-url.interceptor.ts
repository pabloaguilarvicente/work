import { HttpEvent, HttpHandlerFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { TranslateCoreService } from '@core/translate/translate.service';
import { environment } from '@environment';
import { prepareUrl } from '@shared/functions/prepare-url';
import { Observable } from 'rxjs';

export const prepareUrlInterceptor = (
    request: HttpRequest<unknown>,
    next: HttpHandlerFn
): Observable<HttpEvent<unknown>> => {
    const lang = inject(TranslateCoreService).lang;

    request = request.clone({
        url: prepareUrl(request.url, environment.apiUrl),
        setHeaders: {
            'X-Device-Type': '2',
            'Accept-Language': lang,
            'x-platform-origin': 'web_v3',
        },
    });

    return next(request);
};
