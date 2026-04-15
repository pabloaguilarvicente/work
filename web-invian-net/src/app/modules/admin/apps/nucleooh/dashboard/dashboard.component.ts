import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { ClosureReasonComponent } from '@modules/admin/apps/nucleooh/dashboard/closure-reason/closure-reason.component';
import { ConvertedComponent } from '@modules/admin/apps/nucleooh/dashboard/converted/converted.component';
import { CreatorComponent } from '@modules/admin/apps/nucleooh/dashboard/creator/creator.component';
import { RangeTimeComponent } from '@modules/admin/apps/nucleooh/dashboard/range-time/range-time.component';
import { StateComponent } from '@modules/admin/apps/nucleooh/dashboard/state/state.component';
import { TypeComponent } from '@modules/admin/apps/nucleooh/dashboard/type/type.component';
import { TranslateModule } from '@ngx-translate/core';
import { subYears } from 'date-fns';

@Component({
    selector: 'app-dashboard',
    templateUrl: 'dashboard.component.html',
    imports: [
        MatButtonModule,
        MatTooltipModule,
        MatIconModule,
        TranslateModule,
        CreatorComponent,
        StateComponent,
        TypeComponent,
        RangeTimeComponent,
        ConvertedComponent,
        ClosureReasonComponent,
        InvianBreadCrumbComponent,
        InvianFilterDateComponent,
    ],
})
export class DashboardComponent {
    public rangeFilter: DateRange<string> = {
        start: `${Dates.format(subYears(new Date(), 1), DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
        end: `${Dates.format(new Date(), DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
    };

    onRangeDatesChange(event: unknown): void {
        if (typeof event === 'object' && event !== null && 'start' in event && 'end' in event) {
            const dateEvent = event as { start: Date; end: Date };
            this.rangeFilter = {
                start: `${Dates.format(dateEvent.start, DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
                end: `${Dates.format(dateEvent.end, DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
            };
        }
    }
}
