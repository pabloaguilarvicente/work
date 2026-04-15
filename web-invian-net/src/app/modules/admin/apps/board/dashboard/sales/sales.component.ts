import { Component, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { FuseAlertComponent } from '@fuse/components/alert';
import Numbers from '@invian/pipes/numbers/numbers.models';
import { BoardDashboardService } from '@modules/admin/apps/board/dashboard/board-dashboard.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ApexOptions, NgApexchartsModule } from 'ng-apexcharts';

@Component({
    selector: 'board-dashboard-sales',
    templateUrl: './sales.component.html',
    imports: [TranslateModule, NgApexchartsModule, FuseAlertComponent],
})
export class SalesComponent implements OnInit, OnChanges {
    protected emptyData: Record<string, 'no_data' | 'no_segment' | undefined> = {
        sales: undefined,
        operations: undefined,
    };

    public chartsOptions: Record<string, ApexOptions | undefined> = {
        sales: undefined,
        operations: undefined,
    };

    public loading = true;

    @Input() segment?: number | null;

    /**
     * Constructor
     */
    constructor(
        private boardDashboardService: BoardDashboardService,
        private translateService: TranslateService
    ) {}

    ngOnInit(): void {
        this.initCharts();
        this.getBoardFacesCount();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['segment'] && !changes['segment'].firstChange) {
            this.loading = true;
            this.getBoardFacesCount();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getBoardFacesCount(): void {
        this.emptyData['sales'] = undefined;
        this.emptyData['operations'] = undefined;

        if (!this.segment) {
            this.emptyData['sales'] = 'no_segment';
            this.emptyData['operations'] = 'no_segment';
            return;
        }

        const params = {
            segments: this.segment,
        };
        this.boardDashboardService.getBoardFacesCount(params).subscribe({
            next: (response) => {
                if (response.data.total === 0) {
                    this.emptyData['sales'] = 'no_data';
                    return;
                }

                if (this.chartsOptions['sales']) {
                    this.chartsOptions['sales'].series = [
                        response.data.total_faces,
                        response.data.total - response.data.total_faces,
                    ];
                    this.chartsOptions['sales'].labels = [
                        this.translateService.instant('faces.sales'),
                        this.translateService.instant('availability.label'),
                    ];
                }

                if (response.data.operations.length === 0) {
                    this.emptyData['operations'] = 'no_data';
                    return;
                }

                if (this.chartsOptions['operations']) {
                    this.chartsOptions['operations'].series = response.data.operations.map(
                        (operation) => operation.faces
                    );
                    this.chartsOptions['operations'].labels = response.data.operations.map(
                        (operation) => operation.name
                    );
                }

                this.chartsOptions = { ...this.chartsOptions };
            },
        });
    }

    private initCharts(): void {
        this.chartsOptions['sales'] = {
            series: [],
            chart: {
                type: 'donut',
            },
            labels: [],
            responsive: [
                {
                    breakpoint: 480,
                    options: {
                        chart: {
                            width: 300,
                        },
                        legend: {
                            position: 'bottom',
                        },
                    },
                },
            ],
            legend: {
                show: true,
                position: 'bottom',
            },
        };

        this.chartsOptions['operations'] = {
            series: [1],
            chart: {
                type: 'donut',
            },
            labels: [],
            responsive: [
                {
                    breakpoint: 480,
                    options: {
                        chart: {
                            width: 300,
                        },
                        legend: {
                            position: 'bottom',
                        },
                    },
                },
            ],
            legend: {
                show: true,
                position: 'bottom',
            },
            dataLabels: {
                enabled: false,
            },
            tooltip: {
                theme: 'dark',
                y: {
                    formatter: (value) => {
                        return Numbers.format(value);
                    },
                },
            },
        };
    }
}
