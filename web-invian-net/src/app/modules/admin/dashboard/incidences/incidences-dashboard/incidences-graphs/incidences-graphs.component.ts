/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, Input, OnChanges, OnDestroy, OnInit, SimpleChanges, ViewChild } from '@angular/core';
import { FuseAlertComponent } from '@fuse/components/alert';
import {
    ChartTypeMetadata,
    ErrorChangeChart,
    InvianChartType,
    LabelsToTranslate,
} from '@invian/components/chart/chart.model';
import { InvianGeneralChartComponent } from '@invian/components/chart/general-chart/general-chart.component';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { IncidencesService } from '@modules/admin/dashboard/incidences/incidences.service';
import { TranslateModule } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { subYears } from 'date-fns';
import { assign, cloneDeep, filter, map, omit, set, split } from 'lodash-es';
import {
    ApexAxisChartSeries,
    ApexChart,
    ApexDataLabels,
    ApexGrid,
    ApexLegend,
    ApexPlotOptions,
    ApexTitleSubtitle,
    ApexTooltip,
    ApexYAxis,
    ChartComponent,
} from 'ng-apexcharts';
import { Subject, takeUntil } from 'rxjs';

interface ApexXAxis {
    type?: 'category' | 'datetime' | 'numeric';
    categories?: any;
    labels?: {
        style?: {
            colors?: string | string[];
            fontSize?: string;
        };
    };
}

interface ChartOptions {
    series: ApexAxisChartSeries;
    chart: ApexChart;
    dataLabels: ApexDataLabels;
    plotOptions: ApexPlotOptions;
    yaxis: ApexYAxis;
    xaxis: ApexXAxis;
    grid: ApexGrid;
    colors: string[];
    legend: ApexLegend;
    tooltip?: ApexTooltip;
    title: ApexTitleSubtitle;
    subtitle: ApexTitleSubtitle;
}

@Component({
    selector: 'incidences-graphs',
    templateUrl: './incidences-graphs.component.html',
    imports: [TranslateModule, InvianGeneralChartComponent, FuseAlertComponent],
})
export class IncidencesGraphsComponent implements OnInit, OnDestroy, OnChanges {
    @ViewChild('chart') chart!: ChartComponent;

    @Input() chartType?: InvianChartType;

    private onDestroy = new Subject<void>();
    private MAX_COLUMNS = 15;

    private originalSeries: any = [
        {
            data: [],
        },
    ];

    private params: QueryParams = {
        ranges: {
            start: Dates.format(subYears(new Date(), 1), DateFormat.DATE_01),
            end: Dates.format(new Date(), DateFormat.DATE_01),
        },
        indicator: true,
    };

    public chartTypeSelected!: InvianChartType;
    public isLoading = true;
    public chartOptionsDefault: Partial<ChartOptions>;
    public chartOptions!: Partial<ChartOptions>;
    public canChangeChart = true;
    public chartTypeMetadata?: ChartTypeMetadata;

    public translations: LabelsToTranslate = {
        tooltip: true,
        series: ['incidences.label'],
    };

    /**
     * Constructor
     */
    constructor(private incidencesService: IncidencesService) {
        this.chartOptionsDefault = {
            series: [
                {
                    name: '',
                    data: [],
                },
            ],
            chart: {
                type: 'bar',
                height: 400,
            },
            plotOptions: {
                bar: {
                    barHeight: '100%',
                    distributed: true,
                    horizontal: true,
                    dataLabels: {
                        position: 'bottom',
                    },
                },
            },
            dataLabels: {
                enabled: true,
                style: {
                    fontSize: '12px',
                    colors: ['var(--fuse-text-default)'],
                },
            },
            legend: {
                show: false,
            },
            grid: {
                show: true,
            },
            yaxis: {
                labels: {
                    style: {
                        colors: [],
                        fontSize: '12px',
                    },
                },
            },
            xaxis: {
                categories: [],
                labels: {
                    style: {
                        fontSize: '12px',
                    },
                },
            },
            title: {
                align: 'left',
            },
            subtitle: {
                align: 'left',
            },
        };
    }

    ngOnInit(): void {
        this.incidencesService.params$.pipe(takeUntil(this.onDestroy)).subscribe((params) => {
            if (params?.['tab'] === 'graphs') {
                assign(this.params, omit(params, 'tab'));
                this.getIncidencesGraphicsData();
            }
        });

        this.getIncidencesGraphicsData();
    }

    ngOnChanges(changes: SimpleChanges): void {
        // Trasform data based on chartSelected

        if (changes['chartType']) {
            let newSeries = [];
            let chartOptions = cloneDeep(this.chartOptionsDefault);

            if (!chartOptions || !chartOptions.series) {
                return;
            }

            if (chartOptions.series[0] && chartOptions.series[0].data) {
                newSeries = chartOptions.series[0].data;
            } else {
                newSeries = chartOptions.series;
            }

            switch (changes['chartType'].currentValue) {
                case InvianChartType.ColumnBasic:
                    this.chartOptions = cloneDeep(set(chartOptions, 'series', this.originalSeries));
                    break;
                case InvianChartType.BarBasic:
                    this.chartOptions = cloneDeep(set(chartOptions, 'series', this.originalSeries));
                    break;
                case InvianChartType.LineBasic:
                    this.chartOptions = cloneDeep(set(chartOptions, 'series', this.originalSeries));
                    break;
                case InvianChartType.LineDashed:
                    this.chartOptions = cloneDeep(set(chartOptions, 'series', this.originalSeries));
                    break;
                case InvianChartType.LineStepLine:
                    this.chartOptions = cloneDeep(set(chartOptions, 'series', this.originalSeries));
                    break;
                case InvianChartType.AreaBasic:
                    this.chartOptions = cloneDeep(set(chartOptions, 'series', this.originalSeries));
                    break;
                case InvianChartType.AreaStraight:
                    this.chartOptions = cloneDeep(set(chartOptions, 'series', this.originalSeries));
                    break;
                case InvianChartType.CircularPie:
                    chartOptions = cloneDeep(set(chartOptions, 'series', newSeries));
                    if (chartOptions.xaxis && chartOptions.xaxis.categories) {
                        chartOptions = cloneDeep(set(chartOptions, 'labels', chartOptions.xaxis.categories));
                    }

                    this.chartOptions = chartOptions;
                    break;
                case InvianChartType.CircularDoughnut:
                    chartOptions = cloneDeep(set(chartOptions, 'series', newSeries));
                    if (chartOptions.xaxis && chartOptions.xaxis.categories) {
                        chartOptions = cloneDeep(set(chartOptions, 'labels', chartOptions.xaxis.categories));
                    }
                    this.chartOptions = chartOptions;
                    break;
                case InvianChartType.CircularSemiDoughnut:
                    chartOptions = cloneDeep(set(chartOptions, 'series', newSeries));
                    if (chartOptions.xaxis && chartOptions.xaxis.categories) {
                        chartOptions = cloneDeep(set(chartOptions, 'labels', chartOptions.xaxis.categories));
                    }
                    this.chartOptions = chartOptions;
                    break;
            }
            //It is IMPORTANT to set the chartTypeSelected after the changes
            this.chartTypeSelected = changes['chartType'].currentValue || InvianChartType.ColumnBasic;
        }
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get incidences graphics data
     */
    private getIncidencesGraphicsData(): void {
        if (!this.chartOptionsDefault) {
            return;
        }

        const defaultParams = {
            filterBy: 'diagnostics',
            sort: { value: SortDirection.DESC },
            limit: 10,
        };

        const params = setParams(defaultParams, this.params);

        this.incidencesService.getIncidencesGraphics(params).subscribe({
            next: (response: ResponseI) => {
                const cutResponseData = response.data.slice(0, this.MAX_COLUMNS);
                const filteredGraphicData = filter(cutResponseData, (obj) => obj.value > 0);

                const categories = map(filteredGraphicData, 'key');
                const values = map(filteredGraphicData, 'value');

                const xaxis = map(categories, (str) => split(str, ' '));

                let chartOptionsCopy = cloneDeep(this.chartOptionsDefault);

                chartOptionsCopy = cloneDeep(set(chartOptionsCopy, 'xaxis.categories', xaxis));
                chartOptionsCopy = cloneDeep(set(chartOptionsCopy, 'series[0].data', values));
                this.originalSeries[0].data = values;
                this.chartOptionsDefault = chartOptionsCopy;
                this.chartOptions = chartOptionsCopy;

                this.isLoading = false;
            },
            error: () => {
                this.isLoading = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get the event emmited by the chart component when the chart type cannot change
     * @param event : any - Contains chart type metadata and chart series data
     */
    public cannotChangeChartType(event: ErrorChangeChart) {
        this.canChangeChart = false;
        if (event.metadata) {
            this.chartTypeMetadata = event.metadata;
        }
    }
}
