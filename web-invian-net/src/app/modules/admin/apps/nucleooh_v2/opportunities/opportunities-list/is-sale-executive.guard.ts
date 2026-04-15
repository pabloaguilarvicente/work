import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ProfileService } from '@shared/services/profile.service';

/**
 * Check if the client has a sale executive user category
 * TODO: It may be deleted if it is not necessary in the near future
 */
export const SaleExecutiveGuard: CanActivateFn = () => {
    const profileService = inject(ProfileService);
    const router = inject(Router);
    const isSalesExecutive = profileService.userIsSalesExecutive();

    if (!isSalesExecutive) {
        return router.parseUrl('/apps/nucleooh_v2/opportunities');
    }
    return true;
};
