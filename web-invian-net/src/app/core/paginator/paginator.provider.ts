import { EnvironmentProviders, Provider } from '@angular/core';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { PaginatorService } from '@core/paginator/paginator.service';

export const providePaginator = (): (Provider | EnvironmentProviders)[] => {
    return [
        {
            provide: MatPaginatorIntl,
            useClass: PaginatorService,
        },
    ];
};
