import { Component, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { FuseAlertComponent } from '@fuse/components/alert';
import Numbers from '@invian/pipes/numbers/numbers.models';
import { BoardDashboardService } from '@modules/admin/apps/board/dashboard/board-dashboard.service';
import { CHART_COLORS } from '@modules/admin/cms/availability/availability.component';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ApexOptions, NgApexchartsModule } from 'ng-apexcharts';

@Component({
    selector: 'board-dashboard-cities',
    templateUrl: './cities.component.html',
    imports: [TranslateModule, NgApexchartsModule, FuseAlertComponent],
})
export class CitiesComponent implements OnInit, OnChanges {
    protected emptyData?: 'no_data' | 'no_segment';

    public chartOptions!: ApexOptions;

    @Input() segment?: number | null;

    /**
     * Constructor
     */
    constructor(
        private boardDashboardService: BoardDashboardService,
        private translateService: TranslateService
    ) {}

    ngOnInit(): void {
        this.initChart();
        this.getBoardAvailabilityStates();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['segment'] && !changes['segment'].firstChange) {
            this.getBoardAvailabilityStates();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getBoardAvailabilityStates(): void {
        this.emptyData = undefined;

        if (!this.segment) {
            this.emptyData = 'no_segment';
            return;
        }

        const params = {
            segments: this.segment,
        };
        this.boardDashboardService.getBoardAvailabilityStates(params).subscribe({
            next: (response) => {
                if (!response.data.length) {
                    this.emptyData = 'no_data';
                    return;
                }

                this.chartOptions.series = [
                    {
                        name: this.translateService.instant('available.label'),
                        data: response.data.map((state) => state.city.availables),
                        color: CHART_COLORS.light.green1,
                    },
                    {
                        name: this.translateService.instant('occupied.label'),
                        data: response.data.map((state) => state.city.total - state.city.availables),
                        color: CHART_COLORS.light.gray,
                    },
                ];

                this.chartOptions.xaxis = {
                    categories: response.data.map((state) => state.city.name.split(' ')),
                    labels: {
                        style: {
                            colors: 'var(--fuse-text-secondary)',
                        },
                    },
                };
                this.chartOptions = { ...this.chartOptions };
            },
        });
    }

    private initChart(): void {
        this.chartOptions = {
            series: [],
            chart: {
                height: '100%',
                type: 'bar',
                toolbar: {
                    show: false,
                },
                stacked: true,
                stackType: '100%',
            },
            plotOptions: {
                bar: {
                    columnWidth: '50%',
                    dataLabels: {
                        position: 'top',
                    },
                },
            },
            dataLabels: {
                enabled: false,
            },
            xaxis: {
                categories: [],
                labels: {
                    style: {
                        colors: 'var(--fuse-text-secondary)',
                    },
                },
                crosshairs: {
                    show: false,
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
                        return Numbers.format(Number(value)) + ' ' + this.translateService.instant('faces.label');
                    },
                },
            },
        };
    }
}
