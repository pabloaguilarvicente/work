import { UpperCasePipe } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges } from '@angular/core';
import { FormControl } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import Numbers from '@invian/pipes/numbers/numbers.models';
import { OpportunityByCreator } from '@modules/admin/apps/nucleooh_v2/dashboard/opportunity-dashboard.model';
import { OpportunityDashboardService } from '@modules/admin/apps/nucleooh_v2/dashboard/opportunity-dashboard.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Currency } from '@shared/models/client-settings.models';
import { SortDirection } from '@shared/models/query-params';
import { ProfileService } from '@shared/services/profile.service';
import { subMonths } from 'date-fns';
import { cloneDeep, set } from 'lodash';
import { ApexOptions, NgApexchartsModule } from 'ng-apexcharts';

type VisibleDataType = 'opportunities' | 'total_amount' | 'units_faces' | 'campaigns';

@Component({
    selector: 'opportunity-dashboard-creators',
    templateUrl: './creators.component.html',
    imports: [
        UpperCasePipe,
        MatIconModule,
        MatTooltipModule,
        NgApexchartsModule,
        TranslateModule,
        InvianMediaFilesComponent,
        InvianFilterSimpleMenusComponent,
    ],
})
export class CreatorsComponent implements OnInit, OnChanges {
    @Input() rangeColumn = 'start_date';
    @Input() rangeFilter: DateRange<string> = {
        start: Dates.format(subMonths(new Date(), 1), DateFormat.DATE_01),
        end: Dates.format(new Date(), DateFormat.DATE_01),
    };
    @Output() groupedByChange = new EventEmitter<'creator' | 'responsible'>();

    public resultLength = 0;
    public loading = true;
    public chartOptions!: ApexOptions;
    public chartData: OpportunityByCreator[] = [];

    // CREADOR OR RESPONSIBLE
    public groupedByControl: FormControl = new FormControl<'creator' | 'responsible'>('responsible');
    public groupedBySelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'key',
            labels: 'label',
        },
        dataSource: [
            { key: 'responsible', label: 'sales_executive.label' },
            { key: 'creator', label: 'creators.label' },
        ],
    };

    // KPI
    public currency?: Currency = this.profileService.profile.client?.settings.currency;
    public kpiControl: FormControl = new FormControl<VisibleDataType>('opportunities');
    public kpiSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'key',
            labels: 'label',
        },
        dataSource: [
            { key: 'opportunities', label: 'opportunities.label' },
            { key: 'total_amount', label: this.currency?.name },
            { key: 'campaigns', label: 'campaigns.label' },
            { key: 'units_faces', label: 'faces.label' },
        ],
    };

    // RANKING CONTROL
    public rankingControl: FormControl = new FormControl('top10');
    public rankingSelectorConfig: SelectorConfig = {
        fieldConfig: { value: 'key', labels: 'label' },
        dataSource: [
            { key: 'top10', label: 'summary_ranking.top' },
            { key: 'low10', label: 'summary_ranking.low' },
            { key: 'all', label: 'summary_ranking.general' },
        ],
    };

    /**
     * Constructor
     */

    constructor(
        private opportunityDashboard: OpportunityDashboardService,
        private translateService: TranslateService,
        private profileService: ProfileService
    ) {
        this.initChartOptions();
    }

    ngOnInit(): void {
        this.loadData();
        this.groupedByChange.emit(this.groupedByControl.value);
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (
            (changes['rangeFilter']?.currentValue && !changes['rangeFilter'].firstChange) ||
            (changes['rangeColumn']?.currentValue && !changes['rangeColumn'].firstChange)
        ) {
            this.loadData();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private initChartOptions(): void {
        this.chartOptions = {
            series: [
                {
                    name: this.translateService.instant('total.label'),
                    data: [],
                },
            ],
            chart: {
                height: 350,
                type: 'bar',
                toolbar: {
                    show: false,
                },
                parentHeightOffset: 0,
                stacked: false,
                sparkline: { enabled: false },
            },
            plotOptions: {
                bar: {
                    columnWidth: '50%',
                    dataLabels: {
                        position: 'top',
                        hideOverflowingLabels: false,
                    },
                },
            },
            dataLabels: {
                enabled: true,
                formatter: (value) => {
                    return Numbers.formatWithUnit(Number(value)) + '';
                },
                offsetY: -20,
                style: {
                    fontSize: '12px',
                    colors: ['var(--fuse-text-secondary)'],
                },
            },
            xaxis: {
                categories: [],
                labels: {
                    style: {
                        colors: 'var(--fuse-text-secondary)',
                    },
                    rotateAlways: false,
                    rotate: 0,
                    trim: true,
                },
            },
            yaxis: {
                show: false,
            },
            legend: {
                show: false,
            },
            grid: {
                show: true,
                padding: {
                    left: 0,
                    right: 0,
                },
            },
            tooltip: {
                enabled: true,
                enabledOnSeries: undefined,
                shared: true,
                followCursor: true,
                intersect: false,
                theme: 'dark',
                y: {
                    formatter: (value) => {
                        return Numbers.format(Number(value));
                    },
                },
            },
        };
    }

    private loadData(): void {
        this.loading = true;

        const rankingType = this.rankingControl.value;
        const selectedKpiKey = this.kpiControl.value as VisibleDataType;

        let sortDirection = SortDirection.DESC;
        let paginate = false;
        let limit: number | undefined = undefined;
        let offset: number | undefined = undefined;

        switch (rankingType) {
            case 'top10':
                paginate = true;
                limit = 10;
                offset = 1;
                break;
            case 'low10':
                sortDirection = SortDirection.ASC;
                paginate = true;
                limit = 10;
                offset = 1;
                break;
        }

        const kpiSortingMap: Record<VisibleDataType, string> = {
            opportunities: 'summary.opportunities',
            total_amount: 'summary.total_amount',
            campaigns: 'summary.converted',
            units_faces: 'summary.opportunities',
        };

        const sortField = kpiSortingMap[selectedKpiKey] ?? 'summary.opportunities';

        const params = {
            range_column: this.rangeColumn,
            ranges: this.rangeFilter,
            sort: { [sortField]: sortDirection },
            paginate: paginate,
            limit: limit,
            offset: offset,
            opportunity_user_role: this.groupedByControl.value,
        };
        this.opportunityDashboard.getOpportunityByCreator(params).subscribe({
            next: (response) => {
                const data = this.sortProcessedData([...response.data]);

                this.chartData = data;
                this.resultLength = this.chartData.length;

                this.updateChart();
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private sortProcessedData(data: OpportunityByCreator[]): OpportunityByCreator[] {
        const selectedKpiKey = this.kpiControl.value as VisibleDataType;
        const sortDirection = this.rankingControl.value === 'low10' ? SortDirection.ASC : SortDirection.DESC;

        return data.sort((userA, userB) => {
            let valA = 0;
            let valB = 0;

            switch (selectedKpiKey) {
                case 'opportunities':
                    valA = userA.summary.opportunities || 0;
                    valB = userB.summary.opportunities || 0;
                    break;
                case 'total_amount':
                    valA = userA.summary.total_amount || 0;
                    valB = userB.summary.total_amount || 0;
                    break;
                case 'campaigns':
                    valA = userA.summary.converted || 0;
                    valB = userB.summary.converted || 0;
                    break;
                case 'units_faces':
                    valA = (userA.summary.total_faces_static || 0) + (userA.summary.total_faces_digital || 0);
                    valB = (userB.summary.total_faces_static || 0) + (userB.summary.total_faces_digital || 0);
                    break;
            }

            return sortDirection === SortDirection.DESC ? valB - valA : valA - valB;
        });
    }

    private updateChart(): void {
        this.chartData = this.sortProcessedData(this.chartData);

        let values: number[] = [];
        const currentKpi = this.kpiControl.value as VisibleDataType;

        switch (currentKpi) {
            case 'opportunities':
                values = this.chartData.map((item) => item.summary.opportunities || 0);
                break;
            case 'total_amount':
                values = this.chartData.map((item) => item.summary.total_amount || 0);
                break;
            case 'campaigns':
                values = this.chartData.map((item) => item.summary.converted || 0);
                break;
            case 'units_faces':
                values = this.chartData.map(
                    (item) => (item.summary.total_faces_static || 0) + (item.summary.total_faces_digital || 0)
                );
                break;
        }

        const kpiLabel = this.kpiSelectorConfig.dataSource?.find((opt) => opt.key === currentKpi)?.label ?? '';

        set(this.chartOptions, 'series[0]', {
            name: this.translateService.instant(kpiLabel),
            data: values,
        });

        set(
            this.chartOptions,
            'xaxis.categories',
            this.chartData.map((item) => [item.name, item.lastname])
        );

        this.chartOptions = cloneDeep(this.chartOptions);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public accept(type: 'grouping' | 'kpi' | 'ranking' = 'grouping'): void {
        const isRankingActive = this.rankingControl.value !== 'all';

        if (type === 'grouping') {
            this.groupedByChange.emit(this.groupedByControl.value);
        }

        if (type === 'kpi' && !isRankingActive) {
            this.updateChart();
        } else {
            this.loadData();
        }
    }
}
