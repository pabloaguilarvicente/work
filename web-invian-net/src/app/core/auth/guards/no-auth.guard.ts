/* eslint-disable @typescript-eslint/no-unused-vars */
import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router } from '@angular/router';
import { AuthService } from '@modules/auth/auth.service';
import { of, switchMap } from 'rxjs';

export const NoAuthGuard: CanActivateFn | CanActivateChildFn = (route, state) => {
    const authService = inject(AuthService);
    const router = inject(Router);

    /**
     *  Check the authentication status
     */
    return authService.check().pipe(
        switchMap((authenticated) => {
            // If the user is authenticated...
            if (authenticated) {
                // Redirect to the root
                return of(router.parseUrl(''));
            }

            // Allow the access
            return of(true);
        })
    );
};
