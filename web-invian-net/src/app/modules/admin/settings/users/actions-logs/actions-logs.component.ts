/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { REPORT_REFERENCES } from '@invian/components/export/export.component';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { Files } from '@invian/components/media-files/media-files.models';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { ActionsLogService } from '@modules/admin/settings/users/actions-logs/actions-log.service';
import { ExportDialogComponent } from '@modules/admin/settings/users/actions-logs/export-dialog/export-dialog.component';
import { OverviewComponent } from '@modules/admin/settings/users/actions-logs/overview/overview.component';
import { RequestListComponent } from '@modules/admin/settings/users/actions-logs/request-list/request-list.component';
import { RequestPerUserComponent } from '@modules/admin/settings/users/actions-logs/request-per-user/request-per-user.component';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { Metadata } from '@shared/services/reports/reports.model';
import { ReportsService } from '@shared/services/reports/reports.service';
import { startOfDay, subMonths, subWeeks } from 'date-fns';
import { map, merge, set } from 'lodash-es';

@Component({
    selector: 'app-actions-logs',
    templateUrl: './actions-logs.component.html',
    imports: [
        ReactiveFormsModule,
        TranslateModule,
        NgClass,
        MatButtonModule,
        MatChipsModule,
        MatButtonModule,
        MatSelectModule,
        MatInputModule,
        MatTooltipModule,
        MatIconModule,
        MatTabsModule,
        MatProgressSpinner,
        InvianBreadCrumbComponent,
        InvianFilterSimpleMenusComponent,
        InvianFilterDateComponent,
        OverviewComponent,
        RequestPerUserComponent,
        RequestListComponent,
    ],
})
export class ActionsLogComponent implements OnInit {
    public loading = false;
    public selectedTabIndex = 0;
    public usersFilterConfig: SelectorConfig = {
        fieldConfig: {
            value: 'user.id',
            avatar: 'avatar_url',
            labels: (row) => `${row.name} ${row.lastname}`,
            captions: 'email',
        },
        serviceParams: {
            route: 'persons',
            params: {
                fields: ['id', 'name', 'lastname', 'email', 'avatar_url', 'user.id'],
                contains: { fields: ['fullname', 'email'] },
                sort: { name: SortDirection.ASC },
            },
        },
    };

    public methodsFilterConfig: SelectorConfig = {
        fieldConfig: {
            value: 'key',
            labels: 'name',
        },
        dataSource: [
            {
                key: 'GET',
                name: 'GET',
            },
            {
                key: 'POST',
                name: 'POST',
            },
            {
                key: 'PUT',
                name: 'PUT',
            },
            {
                key: 'DELETE',
                name: 'DELETE',
            },
        ],
    };

    public responseCodeFilterConfig: SelectorConfig = {
        fieldConfig: {
            value: 'response_code',
            labels: 'response_code',
        },
        serviceParams: {
            route: 'logger/custom/counts/responses',
            params: {
                fields: [],
                contains: { fields: ['response_code'] },
                sort: { response_code: SortDirection.ASC },
            },
        },
    };

    public fastDateRanges = new Map<string, DateRange<Date>>([
        [
            'time_system.today',
            {
                start: startOfDay(new Date()),
                end: new Date(),
            },
        ],
        [
            'time_system.last_week',
            {
                start: subWeeks(startOfDay(new Date()), 1),
                end: new Date(),
            },
        ],
        [
            'time_system.last_month',
            {
                start: subMonths(startOfDay(new Date()), 1),
                end: new Date(),
            },
        ],
    ]);

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private matDialog: MatDialog,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private actionsLogService: ActionsLogService,
        private reportsService: ReportsService,
        private invianFiltersService: InvianFiltersService
    ) {}

    ngOnInit(): void {
        this.recoverFilters();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private recoverFilters(): void {
        const savedFilters = this.invianFiltersService.getAll();

        if (!savedFilters) return;

        if (savedFilters.simpleFilterUsers) {
            set(this.actionsLogService.filters$, 'users', map(savedFilters.simpleFilterUsers, 'user.id'));
        }

        if (savedFilters.simpleFilterMethods) {
            set(this.actionsLogService.filters$, 'method', map(savedFilters.simpleFilterMethods, 'key'));
        }

        if (savedFilters.simpleFilterCodes) {
            set(this.actionsLogService.filters$, 'codes', map(savedFilters.simpleFilterCodes, 'response_code'));
        }

        if (savedFilters.dateRange) {
            this.onRangeDatesChange(savedFilters.dateRange);
        }
    }

    private generateReport(data: Metadata): void {
        const params = {
            reference: REPORT_REFERENCES.USER_ACTION_LOGS,
            metadata: data,
        };

        this.reportsService.createReport(params).subscribe({
            next: (response) => {
                if (response.data.url) {
                    Files.open(response.data.url);
                } else {
                    this.invianMessages.error('report.report_not_created');
                }

                this.loading = false;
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

                this.loading = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onTabChange(index: number): void {
        this.selectedTabIndex = index;
    }

    public onUsersSelection(value: any): void {
        const filters = set(this.actionsLogService.filters$, 'users', map(value, 'user.id'));
        this.actionsLogService.onFiltering(filters);
    }

    public onMethodsSelection(value: any): void {
        const filters = set(this.actionsLogService.filters$, 'method', map(value, 'key'));
        this.actionsLogService.onFiltering(filters);
    }

    public onCodesSelection(value: any): void {
        const filters = set(this.actionsLogService.filters$, 'codes', map(value, 'response_code'));
        this.actionsLogService.onFiltering(filters);
    }

    public onRangeDatesChange(value: DateRange<Date> | null): void {
        if (!value) {
            this.actionsLogService.onFiltering(merge(this.actionsLogService.filters$, undefined));
        } else {
            this.actionsLogService.onFiltering(
                merge(this.actionsLogService.filters$, {
                    start: Dates.format(value.start, DateFormat.DATETIME_01),
                    end: Dates.format(value.end, DateFormat.DATETIME_01),
                })
            );
        }
    }

    public exportDialog(): void {
        const metadata = {
            filters: {
                users: this.actionsLogService.filters$.users,
                method: this.actionsLogService.filters$.method,
                date: '',
            },
        };

        this.loading = true;
        this.matDialog
            .open(ExportDialogComponent)
            .afterClosed()
            .subscribe((data: string | null) => {
                if (data) {
                    metadata.filters.date = data;
                    this.generateReport(metadata);
                } else {
                    this.loading = false;
                }
            });
    }
}
