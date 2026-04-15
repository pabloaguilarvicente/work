import { UpperCasePipe } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { FormControl } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianUserComponent } from '@invian/components/user/user.component';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { RequestByCreator } from '@modules/admin/apps/nucleooh/dashboard/nucleooh-dashboard.model';
import { NucleoohDashboardService } from '@modules/admin/apps/nucleooh/dashboard/nucleooh-dashboard.service';
import { TranslateModule } from '@ngx-translate/core';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { subYears } from 'date-fns';

@Component({
    selector: 'dashboard-creator',
    templateUrl: 'creator.component.html',
    imports: [UpperCasePipe, MatTooltipModule, MatIconModule, TranslateModule, InvianUserComponent, InvianNumbersPipe],
})
export class CreatorComponent implements OnChanges {
    @Input() rangeFilter: DateRange<string> = {
        start: Dates.format(subYears(new Date(), 1), DateFormat.DATE_01),
        end: Dates.format(new Date(), DateFormat.DATE_01),
    };

    public formControl: FormControl = new FormControl('week');
    public persons: RequestByCreator[] = [];
    public maxTotal = 0;

    public loading = true;

    constructor(private nucleoohDashboardService: NucleoohDashboardService) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['rangeFilter']?.currentValue) {
            this.getRequestByCreator({
                ranges: this.rangeFilter,
                sort: {
                    total: SortDirection.DESC,
                },
            });
        }
    }

    private getRequestByCreator(params?: QueryParams): void {
        this.loading = true;
        this.nucleoohDashboardService.getRequestByCreator(params).subscribe((response) => {
            this.persons = response.data;
            this.maxTotal = Math.max(...this.persons.map((item) => item.total));
            this.loading = false;
        });
    }
}
