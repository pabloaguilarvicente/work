import { HttpEvent, HttpHandlerFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '@modules/auth/auth.service';
import { Observable } from 'rxjs';

export const authInterceptor = (request: HttpRequest<unknown>, next: HttpHandlerFn): Observable<HttpEvent<unknown>> => {
    const token = inject(AuthService).token;

    if (token) {
        request = request.clone({
            headers: request.headers.set('Authorization', `Bearer ${token}`),
        });
    }

    return next(request);
};
