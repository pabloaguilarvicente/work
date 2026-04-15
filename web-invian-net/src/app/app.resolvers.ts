import { inject } from '@angular/core';
import { NavigationService } from '@core/navigation/navigation.service';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { forkJoin } from 'rxjs';

export const initialDataResolver = () => {
    const navigationService = inject(NavigationService);

    // temporary
    const role = inject(InvianFiltersService).get('role', 'global') ?? 'media_owner';
    if (role === 'media_owner') {
        navigationService.getNavigation().subscribe();
    }

    // Fork join multiple API endpoint calls to wait all of them to finish
    return forkJoin([navigationService.get()]);
};
