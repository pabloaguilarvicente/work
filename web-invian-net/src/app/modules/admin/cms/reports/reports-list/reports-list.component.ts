import { LowerCasePipe, NgClass } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { Files } from '@invian/components/media-files/media-files.models';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { ReportsFiltersComponent } from '@modules/admin/cms/reports/reports-list/reports-filters/reports-filters.component';
import { FacesTableComponent } from '@modules/admin/cms/reports/reports-list/tables/faces-table/faces-table.component';
import { Filters } from '@modules/admin/cms/reports/reports.model';
import { ReportsService as ReportsServiceI } from '@modules/admin/cms/reports/reports.service';
import { TranslateModule } from '@ngx-translate/core';
import { ReportsService } from '@shared/services/reports/reports.service';

@Component({
    selector: 'app-reports-list',
    templateUrl: './reports-list.component.html',
    imports: [
        NgClass,
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianNumbersPipe,
        ReportsFiltersComponent,
        FacesTableComponent,
    ],
})
export class ReportsListComponent {
    public resultsLength = 0;
    public filters?: Filters;
    public searchText: string | null = null;
    public exportLoading = false;

    /**
     * constructor
     */
    constructor(
        private router: Router,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private reportsServiceI: ReportsServiceI,
        private reportsService: ReportsService
    ) {}

    // --------------------------------------------------------------------------------------------
    // @ Public methods
    // --------------------------------------------------------------------------------------------

    public onSearch(text: string | null): void {
        this.searchText = text;
    }

    public onSelectionChange(filters: Filters): void {
        this.filters = filters;
    }

    public generateReport() {
        this.exportLoading = true;

        const template = this.reportsServiceI.template;

        let ranges: DateRange<string> | null = null;

        if (this.filters?.ranges) {
            ranges = {
                start: Dates.format(this.filters.ranges.start, DateFormat.DATE_01),
                end: Dates.format(this.filters.ranges.end, DateFormat.DATE_01),
            };
        }

        const params = {
            reference: template?.reference,
            template: this.filters?.template,
            metadata: {
                timestamp: Dates.format(new Date(), DateFormat.DATETIME_01),
                filters: {
                    campaigns: this.filters?.campaign ? [this.filters.campaign] : [],
                    ranges: ranges,
                },
            },
        };

        this.reportsService.createReport(params).subscribe({
            next: (response) => {
                if (response.data.url) {
                    Files.open(response.data.url);
                } else {
                    this.invianMessages.error('report.report_not_created');
                }

                this.exportLoading = false;
            },
            error: (error: HttpErrorResponse) => {
                // In case the report falls due to Gateway Timeout, open the moda
                if (error.status === 504) {
                    this.invianConfirmation
                        .queueReport()
                        .afterClosed()
                        .subscribe((result) => {
                            if (result === 'confirmed') {
                                this.router.navigate(['dashboard/reports-log']);
                            }
                        });
                }

                this.exportLoading = false;
            },
        });
    }
}
