import { NgClass } from '@angular/common';
import { AfterViewInit, Component } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTabChangeEvent, MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { CampaignsComponent } from '@modules/admin/apps/board/installations/dashboard/campaigns/campaigns.component';
import { CitiesComponent } from '@modules/admin/apps/board/installations/dashboard/cities/cities.component';
import { RoutesComponent } from '@modules/admin/apps/board/installations/dashboard/routes/routes.component';
import { InstallationsService } from '@modules/admin/apps/board/installations/installations/installations.service';
import { Segment } from '@modules/admin/settings/general/periods/period.model';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

interface PeriodAndSegment {
    periods: number | null | undefined;
    segments: number | null | undefined;
    segmentValue: {
        currentValue: Segment | null | undefined;
        nextValue: Segment | null | undefined;
    };
}

@Component({
    selector: 'app-dashboard',
    templateUrl: './dashboard.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatMenuModule,
        MatTabsModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianCallbackPipe,
        InvianFormSelectFieldComponent,
        InvianNumbersPipe,
        CampaignsComponent,
        RoutesComponent,
        CitiesComponent,
    ],
})
export class DashboardComponent implements AfterViewInit {
    private selectedTab = 0;

    public search: string | null = null;

    public searchValueTab: Record<string, string | null> = {
        campaigns: null,
        routes: null,
        cities: null,
    };

    public resultsData: Record<string, number> = {
        campaigns: 0,
        routes: 0,
        cities: 0,
    };

    public counterData: [string, number][] = [];

    public formGroup: FormGroup = new FormGroup({
        periods: new FormControl(null, [Validators.required]),
        segments: new FormControl({ value: null, disabled: true }, [Validators.required]),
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
        serviceParams: null,
    };

    public currentSegmentData: PeriodAndSegment = {
        periods: null,
        segments: null,
        segmentValue: {
            currentValue: null,
            nextValue: null,
        },
    };

    /**
     * Constructor
     */
    constructor(
        private invianFiltersService: InvianFiltersService,
        private installationsService: InstallationsService
    ) {}

    ngAfterViewInit(): void {
        this.recoverFilters();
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
                    this.getInstallationsStatus();
                }
            }
        }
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

    private getInstallationsStatus(): void {
        if (!this.formGroup.controls['segments'].value) return;

        const params = {
            segments: this.formGroup.controls['segments'].value,
            grouped_by: 'all',
            paginate: false,
            deprecated: false,
        };
        this.installationsService.getStatus(params).subscribe({
            next: (response) => {
                if (response.data && response.data.length > 0) {
                    const statesToFilter: string[] = ['total', 'installed', 'verified', 'uninstalled'];

                    this.counterData = Object.entries(response.data[0]).filter(
                        (item) => statesToFilter.includes(item[0]) && item[1] !== 0 && item[1] !== null
                    );
                }
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onSearch(value: string | null) {
        this.search = value;

        switch (this.selectedTab) {
            case 0:
                this.searchValueTab['campaigns'] = value;
                break;
            case 1:
                this.searchValueTab['routes'] = value;
                break;
            case 2:
                this.searchValueTab['cities'] = value;
                break;
        }
    }

    public onTabChange(event: MatTabChangeEvent) {
        this.selectedTab = event.index;

        switch (event.index) {
            case 0:
                this.search = this.searchValueTab['campaigns'];
                break;
            case 1:
                this.search = this.searchValueTab['routes'];
                break;
            case 2:
                this.search = this.searchValueTab['cities'];
                break;
        }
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

    public onSegmentChange(value: Segment | null): void {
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
        this.currentSegmentData.periods = this.formGroup.controls['periods'].value;
        this.currentSegmentData.segments = this.formGroup.controls['segments'].value;
        this.currentSegmentData.segmentValue.currentValue = this.currentSegmentData.segmentValue.nextValue;
        this.invianFiltersService.set('currentSegmentData', this.currentSegmentData);
        this.formGroup.markAsPristine();

        this.getInstallationsStatus();
    }

    public getBackgroundColorStatus(status: string) {
        switch (status) {
            case 'installed':
                return 'bg-success-50 text-success-800 dark:bg-white dark:bg-opacity-5 dark:text-success-500';
            case 'verified':
                return 'bg-gray-50 text-gray-800 dark:bg-white dark:bg-opacity-5 dark:text-gray-200';
            case 'uninstalled':
                return 'bg-warning-50 text-warning-800 dark:bg-white dark:bg-opacity-5 dark:text-warning-500';
            case 'total':
                return 'bg-slate-700  text-gray-100 dark:bg-white dark:bg-opacity-5 dark:text-slate-500';
            default:
                return '';
        }
    }

    public getAdvance(value: number, counterData: [string, number][]): number {
        const total = counterData.find((item) => item[0] === 'total')?.[1] || 0;

        if (total === 0) return 0;

        return Math.round((value / total) * 100);
    }
}
