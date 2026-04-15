import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { EnvironmentProviders, Provider } from '@angular/core';
import { authInterceptor } from '@core/auth/interceptors/auth.interceptor';
import { handleErrorInterceptor } from '@core/auth/interceptors/handle-error.interceptor';
import { permissionInterceptor } from '@core/auth/interceptors/permission.interceptor';
import { prepareUrlInterceptor } from '@core/auth/interceptors/prepare-url.interceptor';

export const provideAuth = (): (Provider | EnvironmentProviders)[] => {
    return [
        provideHttpClient(
            withInterceptors([prepareUrlInterceptor, authInterceptor, permissionInterceptor, handleErrorInterceptor])
        ),
    ];
};
