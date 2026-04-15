import { NgClass } from '@angular/common';
import { Component, Inject, OnInit, ViewChild } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { CameraStatus } from '@modules/admin/apps/live/status/live-cards/camera-status/camera-status.model';
import { CameraStatusService } from '@modules/admin/apps/live/status/live-cards/camera-status/camera-status.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';
import { ApexOptions, ChartComponent, NgApexchartsModule } from 'ng-apexcharts';

interface CameraStatusData {
    licenceId: number;
    unitName: string;
    faceType: string;
}

interface ChartPoint {
    x: string;
    y: number | null;
}

@Component({
    selector: 'app-camera-status',
    templateUrl: './camera-status.component.html',
    imports: [
        NgClass,
        NgApexchartsModule,
        MatProgressSpinnerModule,
        TranslateModule,
        InvianFilterDateComponent,
        FuseAlertComponent,
    ],
})
export class CameraStatusComponent implements OnInit {
    @ViewChild('chart') chart!: ChartComponent;
    private params: QueryParams = {};
    private today = new Date();

    public chartOptions: ApexOptions = {};
    public cameraState: 'warning' | 'error' | 'ok' = 'warning';
    public loading = true;
    public hasData = false;
    public minDate = new Date((new Date().getFullYear(), new Date().getMonth() - 3, new Date().getDate()));
    public fastDateRanges = new Map<string, DateRange<Date>>([
        [
            'time_system.today',
            {
                start: new Date(this.today.getFullYear(), this.today.getMonth(), this.today.getDate(), 0, 0, 0),
                end: new Date(),
            } as DateRange<Date>,
        ],
        [
            'time_system.last_week',
            {
                start: new Date(this.today.getFullYear(), this.today.getMonth(), this.today.getDate() - 7, 0, 0, 0),
                end: new Date(),
            } as DateRange<Date>,
        ],
        [
            'time_system.last_month',
            {
                start: new Date(this.today.getFullYear(), this.today.getMonth() - 1, this.today.getDate(), 0, 0, 0),
                end: new Date(),
            } as DateRange<Date>,
        ],
    ]);

    constructor(
        @Inject(MAT_DIALOG_DATA) public data: CameraStatusData,
        private cameraStatusService: CameraStatusService,
        private translateService: TranslateService,
        private matDialogRef: MatDialogRef<CameraStatusComponent>
    ) {
        this.chartOptions = {
            series: [
                {
                    data: [],
                },
                {
                    data: [],
                },
            ],
            grid: {
                borderColor: 'var(--fuse-border)',
            },
            colors: ['#22c55e', '#ef4444'],
            chart: {
                height: 400,
                type: 'area',
                zoom: {
                    enabled: false,
                },
                toolbar: {
                    show: false,
                },
            },
            dataLabels: {
                enabled: false,
            },
            stroke: {
                curve: 'stepline',
            },
            xaxis: {
                type: 'datetime',
                axisTicks: {
                    color: 'var(--fuse-border)',
                },
                labels: {
                    style: {
                        colors: 'var(--fuse-text-secondary)',
                    },
                    datetimeFormatter: {
                        year: 'yyyy',
                        month: 'MMM yy',
                        day: 'dd MMM',
                        hour: 'HH:mm',
                    },
                },
            },
            legend: {
                labels: {
                    colors: 'var(--fuse-text-secondary)',
                },
            },
            yaxis: {
                labels: {
                    offsetX: -16,
                    style: {
                        colors: 'var(--fuse-text-secondary)',
                    },
                    formatter: function (val: number) {
                        if (val === 1.0) {
                            return '1';
                        } else if (val === 0.0) {
                            return '0';
                        }
                        return '';
                    },
                },
            },
            tooltip: {
                enabled: true,
                x: {
                    format: 'MMM d, yyyy HH:mm:ss',
                    show: false,
                },
                followCursor: false,
                theme: 'dark',
                cssClass: 'hidden',
                y: {
                    formatter: function () {
                        return '';
                    },
                    title: {
                        formatter: function () {
                            return '';
                        },
                    },
                },
                shared: true,
                marker: {
                    show: false,
                },
            },
            theme: {
                mode: 'dark',
            },
        };
    }

    ngOnInit(): void {
        const ranges = {
            start: new Date(this.today.getFullYear(), this.today.getMonth(), this.today.getDate(), 0, 0, 0),
            end: new Date(),
        };

        this.params = {
            ...this.params,
            ranges: {
                start: Dates.format(ranges.start, DateFormat.DATETIME_01),
                end: Dates.format(ranges.end, DateFormat.DATETIME_01),
            },
        };

        this.getCameraStatus();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get status of the camera from the API
     */
    private getCameraStatus(): void {
        this.loading = true;
        this.hasData = false;

        this.params = {
            ...this.params,
            licences: this.data.licenceId,
            fields: ['status', 'date_at'],
            sort: {
                date_at: SortDirection.ASC,
            },
        };

        this.cameraStatusService.getCameraStatus(this.params).subscribe({
            next: (response) => {
                if (response.data && response.data.length > 0) {
                    this.hasData = true;
                    this.chartOptions = this.setChartData(cloneDeep(this.chartOptions), response.data);
                } else {
                    this.hasData = false;
                }
                this.loading = false;
            },
            error: () => {
                this.hasData = false;
                this.loading = false;
                this.matDialogRef.close();
            },
        });
    }

    /**
     * Reduce the points of the chart to show only the changes of state of the camera
     * @param options : ApexOptions - Options of the chart
     * @param data : CameraStatus[] - Data to set on the chart
     * @returns ApexOptions - Options of the chart with the series data modified
     *
     */
    private setChartData(options: ApexOptions, data: CameraStatus[]): ApexOptions {
        const statusOff: ChartPoint[] = [];
        const statusOn: ChartPoint[] = [];

        if (data.length === 0) return options;

        if (data[0].status === 'ok') {
            statusOn.push({
                x: data[0].date_at ?? '',
                y: 1,
            });
        } else {
            statusOff.push({
                x: data[0].date_at ?? '',
                y: 0,
            });
        }

        let previousState = data[0].status;

        for (let i = 1; i < data.length; i++) {
            const obj = data[i];
            if (!obj.status) continue;
            if (obj.status !== previousState) {
                if (statusOff.length <= 1) {
                    statusOff.push({
                        x: obj.date_at ?? '',
                        y: 0,
                    });
                } else if (obj.status === 'error' || obj.status === 'warning') {
                    statusOn.push({
                        x: obj.date_at ?? '',
                        y: 1,
                    });
                    statusOff.push({
                        x: obj.date_at ?? '',
                        y: null,
                    });
                    statusOff.push({
                        x: obj.date_at ?? '',
                        y: 0,
                    });
                }

                if (statusOn.length <= 1) {
                    statusOn.push({
                        x: obj.date_at ?? '',
                        y: 1,
                    });
                } else if (obj.status === 'ok') {
                    statusOff.push({
                        x: obj.date_at ?? '',
                        y: 0,
                    });
                    statusOn.push({
                        x: obj.date_at ?? '',
                        y: null,
                    });
                    statusOn.push({
                        x: obj.date_at ?? '',
                        y: 1,
                    });
                }

                previousState = obj.status;
            }
        }

        if (previousState === 'ok') {
            statusOn.push({
                x: Dates.format(new Date(), DateFormat.DATETIME_01),
                y: 1,
            });
        } else if (previousState === 'error' || previousState === 'warning') {
            statusOff.push({
                x: Dates.format(new Date(), DateFormat.DATETIME_01),
                y: 0,
            });
        }
        this.cameraState = data[data.length - 1].status === 'ok' ? 'ok' : 'error';

        options = cloneDeep(set(options, 'series[0].name', this.translateService.instant('connection')));
        options = cloneDeep(set(options, 'series[0].data', statusOn));
        options = cloneDeep(set(options, 'series[1].name', this.translateService.instant('disconnection')));
        options = cloneDeep(set(options, 'series[1].data', statusOff));

        return options;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Set the ranges dates selected on the params property
     * @param value : DateRange<Date> - Range dates selected
     */
    public onRangeDatesChange(value: DateRange<Date>): void {
        const ranges = {
            start: Dates.format(value.start, DateFormat.DATETIME_01),
            end: Dates.format(value.end, DateFormat.DATETIME_01),
        };

        this.params = {
            ...this.params,
            ranges,
        };
        this.getCameraStatus();
    }
}
