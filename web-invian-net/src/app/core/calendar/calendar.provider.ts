import { EnvironmentProviders, Provider } from '@angular/core';
import { CalendarModule, DateAdapter } from 'angular-calendar';
import { adapterFactory } from 'angular-calendar/date-adapters/date-fns';

export const provideCalendar = (): (Provider | EnvironmentProviders)[] => {
    return [
        CalendarModule.forRoot({
            provide: DateAdapter,
            useFactory: adapterFactory,
        }).providers!,
    ];
};
