import { EnvironmentProviders, inject, provideEnvironmentInitializer, Provider } from '@angular/core';
import { IconsService } from '@core/icons/icons.service';

export const provideIcons = (): (Provider | EnvironmentProviders)[] => {
    return [provideEnvironmentInitializer(() => inject(IconsService))];
};
