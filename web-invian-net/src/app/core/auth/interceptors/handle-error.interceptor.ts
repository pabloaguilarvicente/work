import { HttpErrorResponse, HttpEvent, HttpHandlerFn, HttpRequest } from '@angular/common/http';
import { inject, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { errorExclusionRules, errorRequestUrlInclude } from '@core/auth/interceptors/handle-error.model';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { AuthService } from '@modules/auth/auth.service';
import {
    prepareDataErrorMessage,
    prepareEnvironmentErrorMessage,
    prepareErrorData,
} from '@modules/pages/error/errors/errors.model';
import { ErrorsService } from '@modules/pages/error/errors/errors.service';
import { Methods, isResourceExcluded } from '@shared/models/navigation.model';
import { Observable, catchError, throwError } from 'rxjs';

const openModal = signal(false);

export const handleErrorInterceptor = (
    request: HttpRequest<unknown>,
    next: HttpHandlerFn
): Observable<HttpEvent<unknown>> => {
    const router = inject(Router);
    const matDialog = inject(MatDialog);
    const invianConfirmation = inject(InvianConfirmationService);
    const authService = inject(AuthService);
    const errorsService = inject(ErrorsService);
    const invianMessages = inject(InvianMessagesService);
    const requestUrl = new URL(request.url);
    const method = request.method.toLowerCase() as Methods;

    return next(request).pipe(
        catchError((error: HttpErrorResponse) => {
            console.warn(error.error?.message || error.message);

            /**
             * Validates if the route is in the included routes array
             * Validates if the route is not in the excluded routes array
             * Validates if the error is an instance of HttpErrorResponse
             */
            if (
                errorRequestUrlInclude.some((url) => requestUrl.hostname.includes(url)) &&
                error instanceof HttpErrorResponse
            ) {
                const isExcluded = isResourceExcluded(
                    errorExclusionRules,
                    router.url,
                    requestUrl.pathname,
                    method,
                    error.status
                );

                if (!error.ok && !isExcluded) {
                    switch (error.status) {
                        case 401: // Unauthorized
                            if (!openModal()) {
                                matDialog.closeAll();
                                authService.clearLocalStorage();
                                router.navigate(['sign-in'], { queryParams: { redirectURL: router.url } });
                                openModal.set(true);
                                invianConfirmation
                                    .logout()
                                    .afterClosed()
                                    .subscribe((result) => {
                                        if (result === 'confirmed') {
                                            router.navigate(['forgot-password']);
                                        }
                                        openModal.set(false);
                                    });
                            }
                            break;
                        case 400: // Bad Request
                            invianMessages.error(
                                [
                                    error.error?.message || error.message,
                                    prepareEnvironmentErrorMessage(error.status, requestUrl.pathname),
                                ].join(''),
                                'error.request.400.label',
                                'error.request.400.message'
                            );
                            break;
                        case 404: // Not Found
                            invianMessages.error(
                                [
                                    error.error?.message || error.message,
                                    prepareEnvironmentErrorMessage(error.status, requestUrl.pathname),
                                ].join(''),
                                'error.request.404.label',
                                'error.request.404.message'
                            );
                            break;
                        case 422: // Unprocessable Entity
                            invianMessages.error(
                                [
                                    error.error?.data ? prepareDataErrorMessage(error.error.data) : '',
                                    prepareEnvironmentErrorMessage(error.status, requestUrl.pathname),
                                ].join(''),
                                'error.request.422.message',
                                error.error?.message || error.message
                            );
                            break;
                        case 503: // Service Unavailable
                            invianMessages.error(
                                [
                                    error.error?.message || error.message,
                                    prepareEnvironmentErrorMessage(error.status, requestUrl.pathname),
                                ].join(''),
                                'error.request.503.label',
                                'error.request.503.message'
                            );
                            break;
                        default:
                            // 403: Forbidden
                            // 405: Method Not Allowed
                            // 406: Not Acceptable
                            // 408: Request Timeout
                            // 500: Internal Server Error
                            // 502: Bad Gateway
                            // 504: Gateway Timeout
                            matDialog.closeAll();
                            errorsService.errorData = prepareErrorData(request, requestUrl, router.url, error);
                            router.navigate(['errors']);
                            break;
                    }
                }
            }

            return throwError(() => error);
        })
    );
};
