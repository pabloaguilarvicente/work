import { EnvironmentProviders, inject, provideAppInitializer, Provider } from '@angular/core';
import { provideAuth } from '@core/auth/auth.provider';
import { provideDates } from '@core/dates/dates.provider';
import { provideIcons } from '@core/icons/icons.provider';
import { providePaginator } from '@core/paginator/paginator.provider';
import { provideTranslate } from '@core/translate/translate.provider';
import { BrandingService } from '@modules/pages/organization/branding/branding.service';
import { ProfileService } from '@shared/services/profile.service';

export const provideCore = (): (Provider | EnvironmentProviders)[] => {
    return [
        provideAuth(),
        provideIcons(),
        provideDates(),
        providePaginator(),
        provideTranslate(),
        provideAppInitializer(() => {
            const profileService = inject(ProfileService);
            const brandingService = inject(BrandingService);

            // Set Theme
            if (profileService.profile?.client?.brand?.platform_colors?.primary) {
                brandingService.updateLayoutColor(profileService.profile.client.brand.platform_colors.primary);
            } else {
                brandingService.updateTheme('theme-default');
            }

            // Set Scheme and Layout
            return profileService.updateAppearance();
        }),
    ];
};
