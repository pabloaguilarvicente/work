import { EnvironmentProviders, inject, provideEnvironmentInitializer, Provider } from '@angular/core';
import { DateFnsAdapter, provideDateFnsAdapter } from '@angular/material-date-fns-adapter';
import { DateAdapter, MAT_DATE_LOCALE } from '@angular/material/core';
import { DatesService } from '@core/dates/dates.service';
import { enGB } from 'date-fns/locale';

const FORMATS = {
    parse: {
        dateInput: 'dd/MM/yyyy',
    },
    display: {
        dateInput: 'dd/MM/yyyy',
        monthYearLabel: 'MMM yyyy',
        dateA11yLabel: 'LL',
        monthYearA11yLabel: 'MMMM yyyy',
    },
};

export const provideDates = (): (Provider | EnvironmentProviders)[] => {
    return [
        {
            provide: MAT_DATE_LOCALE,
            useValue: enGB,
        },
        provideDateFnsAdapter(FORMATS),
        {
            provide: DateAdapter,
            useClass: DateFnsAdapter,
            deps: [MAT_DATE_LOCALE],
        },
        provideEnvironmentInitializer(() => inject(DatesService)),
    ];
};
