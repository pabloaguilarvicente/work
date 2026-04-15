import { animate, state, style, transition, trigger } from '@angular/animations';
import { LowerCasePipe, NgClass } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { AfterViewInit, Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator } from '@angular/material/paginator';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { PeriodAndSegment } from '@invian/components/filter-menu/filter-date/filter-date.model';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { Files } from '@invian/components/media-files/media-files.models';
import { InvianProgressDateComponent } from '@invian/components/progress-date/progress-date.component';
import { Sort } from '@invian/components/table/table.models';
import { InvianUserComponent } from '@invian/components/user/user.component';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import {
    InstallationStatus,
    LicenceCampaignSummary,
} from '@modules/admin/apps/board/installations/installations/installations.model';
import { InstallationsService } from '@modules/admin/apps/board/installations/installations/installations.service';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { Segment } from '@modules/admin/settings/general/periods/period.model';
import { TranslateModule } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';
import { ReportsService } from '@shared/services/reports/reports.service';
import { cloneDeep, set } from 'lodash-es';
import { Subject, filter, takeUntil } from 'rxjs';

@Component({
    selector: 'app-installations',
    templateUrl: './installations.component.html',
    styleUrls: ['./installations.component.scss'],
    animations: [
        trigger('detailExpand', [
            state('collapsed,void', style({ height: '0px', minHeight: '0' })),
            state('expanded', style({ height: '*' })),
            transition('expanded <=> collapsed', animate('225ms cubic-bezier(0.4, 0.0, 0.2, 1)')),
        ]),
    ],
    imports: [
        LowerCasePipe,
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatMenuModule,
        MatProgressSpinner,
        MatTableModule,
        MatPaginator,
        MatSortModule,
        TranslateModule,
        InvianSearchOptionComponent,
        InvianBreadCrumbComponent,
        InvianFormSelectFieldComponent,
        InvianFilterSimpleMenusComponent,
        InvianFilterOptionMenusComponent,
        InvianMediaFilesComponent,
        InvianUserComponent,
        InvianProgressDateComponent,
        InvianTimeAgoPipe,
        InvianDatesPipe,
    ],
})
export class InstallationsComponent implements OnInit, AfterViewInit, OnDestroy {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;
    @ViewChild(MatSort, { static: true }) matSort!: MatSort;

    private onDestroy = new Subject<void>();

    public dataSource = new MatTableDataSource<LicenceCampaignSummary>([]);
    public exportLoading = false;
    public loading = false;
    public pageSize!: number;
    public resultsLength = 0;
    public search: string | null = null;
    public sort: Sort = { active: 'id', direction: SortDirection.DESC };
    public licenceExpanded = new Map<LicenceCampaignSummary, boolean>();
    public expandedAll = false;

    public formGroup: FormGroup = new FormGroup({
        periods: new FormControl<number | null>(null, [Validators.required]),
        segments: new FormControl<number | null>({ value: null, disabled: true }, [Validators.required]),
        campaign_id: new FormControl<number | null>(null),
        routes: new FormControl<number | null>(null),
    });

    public periodSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: (row) =>
                ` ${Dates.formatRange({
                    start: new Date(row.start_date + DateFormat.START_HOUR),
                    end: new Date(row.finish_date + DateFormat.END_HOUR),
                })}`,
        },
        serviceParams: {
            route: 'periods',
            params: {
                fields: ['id', 'name', 'start_date', 'finish_date'],
                contains: { fields: ['name'] },
                sort: { id: SortDirection.DESC },
            },
        },
    };

    public segmentsFieldConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: (row) =>
                ` ${Dates.formatRange({
                    start: new Date(row.start_date + DateFormat.START_HOUR),
                    end: new Date(row.finish_date + DateFormat.END_HOUR),
                })}`,
            status: (row) => {
                if (!row?.start_date || !row?.finish_date) return null;

                const today = new Date();
                const start = new Date(row.start_date + DateFormat.START_HOUR);
                const end = new Date(row.finish_date + DateFormat.END_HOUR);

                if (today > end) {
                    return 'gray';
                }

                if (today > start && today < end) {
                    return 'success';
                }

                return 'slate';
            },
        },
        serviceParams: undefined,
    };

    public currentSegmentData: PeriodAndSegment = {
        periods: null,
        segments: null,
        segmentValue: {
            currentValue: null,
            nextValue: null,
        },
    };

    public campaignSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row: Campaign | null) => row?.name + (row?.contract_code ? ` (${row?.contract_code})` : ''),
            captions: (row: Campaign | null) => {
                return `${Dates.formatRange({
                    start: new Date(row?.start_date + DateFormat.START_HOUR),
                    end: new Date(row?.finish_date + DateFormat.END_HOUR),
                })} `;
            },
            status: (row: Campaign | null) => {
                if (!row?.start_date || !row?.finish_date) return null;

                const today = new Date();
                const start = new Date(row.start_date + DateFormat.START_HOUR);
                const end = new Date(row.finish_date + DateFormat.END_HOUR);

                if (today > end) {
                    return 'gray';
                }

                if (today > start && today < end) {
                    return 'success';
                }

                return 'slate';
            },
        },
        serviceParams: {
            route: 'board/campaigns',
            params: {
                fields: ['id', 'name', 'contract_code', 'start_date', 'finish_date'],
                contains: { fields: ['name', 'contract_code'] },
                sort: { id: SortDirection.DESC },
            },
        },
    };

    public filterColumns: FilterColumns[] = [
        {
            type: 'fast',
            filter: 'routes',
            label: 'routes.label',
            cleanable: true,
            multiple: false,
            fieldConfig: {
                value: 'route.id',
                labels: 'route.name',
                captions: (row) => `${row.installed}/${row.total}`,
            },
            serviceParams: {
                route: 'board/custom/installations/status',
                params: {
                    fields: [],
                    contains: { fields: ['route.name'] },
                    paginate: false,
                    group_by: 'routes',
                },
            },
        },
    ];

    public displayedColumns = [
        'status',
        'unit.name',
        'city.name',
        'route.name',
        'campaign.name',
        'advertiser.name',
        'campaign.start_date',
        'art.image_url',
    ];

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private invianFiltersService: InvianFiltersService,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private reportsService: ReportsService,
        private installationService: InstallationsService,
        public pageSizeService: PageSizeService
    ) {}

    ngOnInit(): void {
        this.recoverFilters();
        this.getPageSize();
    }

    ngAfterViewInit(): void {
        this.initEvents();

        setTimeout(() => {
            this.getDataSource();
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private recoverFilters(): void {
        const savedFilters = this.invianFiltersService.getAll();

        if (!savedFilters) return;

        if (savedFilters.currentSegmentData && savedFilters.currentSegmentData.periods) {
            this.currentSegmentData = savedFilters.currentSegmentData;

            if (this.currentSegmentData.periods) {
                this.formGroup.controls['periods'].setValue(this.currentSegmentData.periods);
                this.onPeriodChange(this.currentSegmentData.periods);

                if (this.currentSegmentData.segments) {
                    this.formGroup.controls['segments'].setValue(this.currentSegmentData.segments);

                    set(
                        this.campaignSelectorConfig,
                        'serviceParams.params.segments',
                        this.formGroup.controls['segments'].value
                    );

                    set(
                        this.filterColumns[0],
                        'serviceParams.params.segments',
                        this.formGroup.controls['segments'].value
                    );
                }
            }
        }

        if (savedFilters.simpleFilter) {
            set(this.filterColumns[0], 'serviceParams.params.campaigns', savedFilters.simpleFilter.id);
        }

        if (this.matPaginator) {
            if (savedFilters.offset) {
                this.matPaginator.pageIndex = (savedFilters.offset ?? 1) - 1;
            }

            if (savedFilters.limit) {
                this.matPaginator.pageSize = savedFilters.limit;
            }
        }

        this.sort = savedFilters.sort ?? this.sort;
        this.search = savedFilters.search ?? this.search;
    }

    private getPageSize(): void {
        this.pageSizeService
            .getPageSize()
            .pipe(
                takeUntil(this.onDestroy),
                filter((pageSize) => pageSize !== this.pageSize)
            )
            .subscribe((pageSize) => {
                this.pageSize = pageSize;
            });
    }

    private initEvents(): void {
        this.matSort.sortChange.subscribe(() => {
            this.sort = {
                active: this.matSort.direction ? this.matSort.active : 'id',
                direction: (this.matSort.direction as SortDirection) || SortDirection.DESC,
            };
            this.getDataSource(true);
        });

        this.matPaginator.page.subscribe(() => this.getDataSource());
    }

    private getDataSource(reloadPagination?: boolean): void {
        if (this.formGroup.invalid) {
            return;
        }

        if (reloadPagination) {
            this.matPaginator.pageIndex = 0;
        }

        this.loading = true;

        this.installationService.getSummary(this.getParams()).subscribe({
            next: (response) => {
                response.data.forEach((item) => {
                    this.licenceExpanded.set(item, this.expandedAll);
                });

                this.dataSource.data = response.data;

                this.resultsLength = response.meta.total;
                this.loading = false;
            },
        });
    }

    private getParams(): QueryParams {
        const defaultParams: QueryParams = {
            fields: [],
            contains: {
                fields: ['unit.name'],
                text: this.search,
            },
            sort: { [this.sort.active]: this.sort.direction },
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
        };

        const params = {
            segments: this.formGroup.controls['segments'].value,
            campaigns: this.formGroup.controls['campaign_id'].value,
            routes: this.formGroup.controls['routes'].value,
        };

        this.invianFiltersService.set('sort', this.sort);
        this.invianFiltersService.set('offset', this.matPaginator.pageIndex + 1);
        this.invianFiltersService.set('limit', this.matPaginator.pageSize);

        return setParams(defaultParams, params);
    }

    private getSegments(): void {
        this.segmentsFieldConfig = cloneDeep(
            set(this.segmentsFieldConfig, 'serviceParams', {
                route: `/periods/${this.formGroup.controls['periods'].value}/segments`,
                params: {
                    fields: ['id', 'name', 'start_date', 'finish_date'],
                    contains: { fields: ['name'] },
                    sort: { id: Dates.isAfterMidYear() ? SortDirection.DESC : SortDirection.ASC },
                },
            })
        );
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.search = value;
        this.getDataSource(true);
    }

    public generateReport(type: 'arts' | 'installations' | 'availabilities'): void {
        this.exportLoading = true;

        const params = {
            reference: `board.${type}.xlsx`,
            metadata: {
                timestamp: Dates.format(new Date(), DateFormat.DATETIME_01),
                filters: {
                    segments: this.formGroup.controls['segments'].value,
                    campaigns: [this.formGroup.controls['campaign_id'].value],
                    routes: this.formGroup.controls['routes'].value,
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

    public toggleExpandAll(): void {
        this.expandedAll = !this.expandedAll;
        this.licenceExpanded.forEach((value, key) => this.licenceExpanded.set(key, this.expandedAll));
    }

    public onPeriodChange(id: number | null): void {
        if (!id) {
            this.formGroup.controls['segments'].disable();
            this.formGroup.controls['segments'].setValue(null);
            this.formGroup.controls['segments'].markAsPristine();
            return;
        }

        this.formGroup.controls['segments'].enable();
        this.formGroup.controls['segments'].setValue(null);

        this.getSegments();
    }

    public onSegmentChange(value: Segment): void {
        this.currentSegmentData.segmentValue.nextValue = value;
    }

    public onCancelSegment(): void {
        this.formGroup.controls['periods'].reset(this.currentSegmentData.periods);

        if (!this.currentSegmentData.segmentValue.currentValue) {
            this.formGroup.controls['segments'].reset(this.currentSegmentData.segments);
            this.formGroup.controls['segments'].disable();
        } else {
            this.getSegments();

            this.formGroup.controls['segments'].setValue(this.currentSegmentData.segments);
            this.formGroup.controls['segments'].enable();
        }
        this.formGroup.markAsPristine();
    }

    public onAcceptSegment(): void {
        this.formGroup.controls['campaign_id'].setValue(null);

        set(this.campaignSelectorConfig, 'serviceParams.params.segments', this.formGroup.controls['segments'].value);
        this.campaignSelectorConfig = cloneDeep(this.campaignSelectorConfig);

        this.formGroup.controls['routes'].setValue(null);

        set(this.filterColumns[0], 'serviceParams.params.segments', this.formGroup.controls['segments'].value);
        this.filterColumns = cloneDeep(this.filterColumns);

        this.currentSegmentData.periods = this.formGroup.controls['periods'].value;
        this.currentSegmentData.segments = this.formGroup.controls['segments'].value;
        this.currentSegmentData.segmentValue.currentValue = this.currentSegmentData.segmentValue.nextValue;
        this.invianFiltersService.set('currentSegmentData', this.currentSegmentData);

        this.formGroup.markAsPristine();

        this.getDataSource(true);
    }

    public onCampaignChange(): void {
        this.formGroup.controls['routes'].setValue(null);

        set(this.filterColumns[0], 'serviceParams.params.campaigns', this.formGroup.controls['campaign_id'].value);
        this.filterColumns = cloneDeep(this.filterColumns);

        this.getDataSource(true);
    }

    public onFilterSelected(): void {
        this.getDataSource(true);
    }

    public expandRow(row: LicenceCampaignSummary): void {
        const expanded = this.licenceExpanded.get(row) ?? false;
        this.licenceExpanded.set(row, !expanded);
    }

    public getCurrentSegment(startDate: string, finishDate: string): boolean {
        if (!startDate || !finishDate) {
            return false;
        }

        const today = new Date();
        const start = new Date(startDate + DateFormat.START_HOUR);
        const end = new Date(finishDate + DateFormat.END_HOUR);

        if (today >= start && today <= end) {
            return true;
        }

        return false;
    }

    public deleteDialog(type: InstallationStatus, installationId: number, element: LicenceCampaignSummary): void {
        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    this.updateInstallation(type, installationId, element);
                }
            });
    }

    public updateInstallation(type: InstallationStatus, installationId: number, element: LicenceCampaignSummary): void {
        this.loading = true;

        const updateData = { [type]: null };

        this.installationService.updateInstallation(updateData, installationId).subscribe({
            next: (response) => {
                if (element.installation) {
                    element.installation[type] = null;
                }
                this.invianMessages.success(response.message);
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }
}
