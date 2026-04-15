import { HttpErrorResponse, HttpEvent, HttpHandlerFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { NavigationService } from '@core/navigation/navigation.service';
import { environment } from '@environment';
import { ExcludeRule, prepareErrorData } from '@modules/pages/error/errors/errors.model';
import { ErrorsService } from '@modules/pages/error/errors/errors.service';
import { TranslateService } from '@ngx-translate/core';
import { Methods, isResourceAllowed, isResourceExcluded } from '@shared/models/navigation.model';
import { Observable, throwError } from 'rxjs';

const permissionRequestUrlInclude: string[] = ['api.viiamanager.com'];

const permissionExclusionRules: ExcludeRule[] = [
    { request: '/session' },
    { request: '/session/profile' },
    { request: '/session/forgot_password' },
    { request: '/session/verify_token' },
    { request: '/session/reset_password' },
    { request: '/session/navigation' },
    { request: '/nucleooh/session' }, // Deprecated
    { request: '/nucleooh/v2/session' },
    { request: '/nucleooh/session/profile' }, // Deprecated
    { request: '/nucleooh/v2/session/profile' },
    { request: '/nucleooh/session/forgot_password' }, // Deprecated
    { request: '/nucleooh/v2/session/forgot_password' },
    { request: '/nucleooh/session/verify_token' }, // Deprecated
    { request: '/nucleooh/v2/session/verify_token' },
    { request: '/nucleooh/session/reset_password' }, // Deprecated
    { request: '/nucleooh/v2/session/reset_password' },
    { request: '/logger/error' },
    { request: '/nucleooh/v2/logger/error' },
    { request: '/roadmap' },
    { request: '/notifications/users' },
    { request: '/persons' },
    { path: '/nucleooh/campaigns' },
    { path: '/nucleooh/campaigns/details' },
    { path: '/nucleooh/campaigns/details/(\\d+)' },
    { path: '/nucleooh/requests' }, // Deprecated
    { path: '/nucleooh/requests/details' }, // Deprecated
    { path: '/nucleooh/requests/details/(\\d+)' }, // Deprecated
    { path: '/nucleooh/opportunities' },
    { path: '/nucleooh/opportunities/details' },
    { path: '/nucleooh/opportunities/details/(\\d+)' },
    { path: '/profile/account' },
    { path: '/profile/security' },
];

export const permissionInterceptor = (
    request: HttpRequest<unknown>,
    next: HttpHandlerFn
): Observable<HttpEvent<unknown>> => {
    const router = inject(Router);
    const matDialog = inject(MatDialog);
    const errorsService = inject(ErrorsService);
    const translateService = inject(TranslateService);
    const requestUrl = new URL(request.url);
    const navigation = inject(NavigationService).navigation;
    const method = request.method.toLowerCase() as Methods;
    const isAllowed = isResourceAllowed(navigation, router.url, requestUrl.pathname, method, environment.production);
    const isExcluded = isResourceExcluded(permissionExclusionRules, router.url, requestUrl.pathname, method);

    /**
     * Validates if the route is in the included routes array
     * Validates if the route is not in the excluded routes array
     * Validates if the user has permissions to access the route
     */
    if (permissionRequestUrlInclude.some((url) => requestUrl.hostname.includes(url)) && !isAllowed && !isExcluded) {
        setTimeout(() => matDialog.closeAll());

        const error = new HttpErrorResponse({
            error: {
                message: translateService.instant('user_without_permissions.label'),
                code: 403,
            },
            status: 403,
        });

        console.warn(error.error.message);

        errorsService.errorData = prepareErrorData(request, requestUrl, router.url, error);

        router.navigate(['errors']);

        return throwError(() => error);
    } else {
        return next(request);
    }
};
