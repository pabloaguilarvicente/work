import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router } from '@angular/router';
import { AuthService } from '@modules/auth/auth.service';
import { of, switchMap } from 'rxjs';

export const permissionGuard: CanActivateFn | CanActivateChildFn = (route, state) => {
    const authService = inject(AuthService);
    const router = inject(Router);

    /**
     *  Check the permission status
     */
    return authService.hasPermission(state.url).pipe(
        switchMap((isPermitted) => {
            // If the user is not permitted...
            if (!isPermitted) {
                console.warn('PermissionGuard: access denied');

                // Redirect to the home page
                return of(router.parseUrl('404'));
            }

            // Allow the access
            return of(true);
        })
    );
};
