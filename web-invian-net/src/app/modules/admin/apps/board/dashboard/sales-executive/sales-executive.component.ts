/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import { Component, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import Numbers from '@invian/pipes/numbers/numbers.models';
import { BoardOwners } from '@modules/admin/apps/board/dashboard/board-dashboard.model';
import { BoardDashboardService } from '@modules/admin/apps/board/dashboard/board-dashboard.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Currency } from '@shared/models/client-settings.models';
import { ProfileService } from '@shared/services/profile.service';
import { cloneDeep, set } from 'lodash-es';
import { ApexOptions, NgApexchartsModule } from 'ng-apexcharts';

@Component({
    selector: 'board-dashboard-sales-executive',
    templateUrl: './sales-executive.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        TranslateModule,
        NgApexchartsModule,
        FuseAlertComponent,
        InvianMediaFilesComponent,
    ],
})
export class SalesExecutiveComponent implements OnInit, OnChanges {
    private _visibleData: 'total_amount' | 'units_faces' | 'campaigns' = 'total_amount';

    protected emptyData?: 'no_data' | 'no_segment';

    public chartOptions!: ApexOptions;
    public currency?: Currency = this.profileService.profile.client?.settings.currency;
    public data: BoardOwners[] = [];

    @Input() segment?: number | null;

    /**
     * Constructor
     */
    constructor(
        private boardDashboardService: BoardDashboardService,
        private translateService: TranslateService,
        private profileService: ProfileService
    ) {}

    ngOnInit(): void {
        this.initChart();
        this.getBoardOwnersSummary();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['segment'] && !changes['segment'].firstChange) {
            this.getBoardOwnersSummary();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private computeSeries(name: string, values: number[]): any {
        return [
            {
                name: name,
                data: values,
            },
        ];
    }

    private getBoardOwnersSummary(): void {
        this.emptyData = undefined;

        if (!this.segment) {
            this.emptyData = 'no_segment';
            return;
        }

        const params = {
            segments: this.segment,
        };
        this.boardDashboardService.getBoardOwnersSummary(params).subscribe({
            next: (response) => {
                if (response.data.length === 0) {
                    this.emptyData = 'no_data';
                    return;
                }

                this.data = response.data;
                this.updateChart();
            },
        });
    }

    private updateChart(): void {
        let series = [];

        switch (this._visibleData) {
            case 'total_amount':
                series = this.computeSeries(
                    this.translateService.instant('amount.label'),
                    this.data.map((item) => item.summary.total_amount)
                );
                break;
            case 'units_faces':
                series = this.computeSeries(
                    this.translateService.instant('faces.label'),
                    this.data.map((item) => item.summary.units_faces)
                );
                break;
            case 'campaigns':
                series = this.computeSeries(
                    this.translateService.instant('campaigns.label'),
                    this.data.map((item) => item.summary.campaigns)
                );
                break;
        }

        set(this.chartOptions, 'series', series);

        set(
            this.chartOptions,
            'xaxis.categories',
            this.data.map((item) => [item.name, item.lastname])
        );

        this.chartOptions = cloneDeep(this.chartOptions);
    }

    private initChart(): void {
        this.chartOptions = {
            series: [],
            chart: {
                height: 350,
                type: 'bar',
                toolbar: {
                    show: false,
                },
                stacked: true,
                stackType: 'normal',
                parentHeightOffset: 0,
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

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    get visibleData(): 'total_amount' | 'units_faces' | 'campaigns' {
        return this._visibleData;
    }

    set visibleData(value: 'total_amount' | 'units_faces' | 'campaigns') {
        this._visibleData = value;
        this.updateChart();
    }
}
