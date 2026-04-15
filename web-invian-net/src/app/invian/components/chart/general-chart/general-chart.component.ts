import {
    Component,
    EventEmitter,
    Input,
    OnChanges,
    OnDestroy,
    OnInit,
    Output,
    SimpleChanges,
    ViewChild,
} from '@angular/core';
import {
    ChartOptions,
    ChartTypeMetadata,
    ErrorChangeChart,
    InvianChartType,
    LabelGrouped,
    LabelsToTranslate,
} from '@invian/components/chart/chart.model';
import { TranslateService } from '@ngx-translate/core';
import { ThemeService } from '@shared/services/theme.service';
import { cloneDeep, flatMap, map, set, split } from 'lodash-es';
import { ChartComponent, NgApexchartsModule } from 'ng-apexcharts';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'invian-general-chart',
    templateUrl: './general-chart.component.html',
    imports: [NgApexchartsModule],
})
export class InvianGeneralChartComponent implements OnInit, OnDestroy, OnChanges {
    /**
     * Stores the current chart type
     */
    private currentChartType: InvianChartType | null = null;
    private localesOptions = [
        {
            name: 'en',
        },
        {
            name: 'es',
        },
        {
            name: 'pt',
        },
    ];
    private onDestroy = new Subject<void>();

    /**
     * Type of the chart
     */
    @Input() chartType?: InvianChartType;
    /**
     * Indicates if the chart is loading
     */
    @Input() isLoading = true;
    /**
     * Basic configuration for the chart
     */
    @Input() options!: Partial<ChartOptions>;
    /**
     * Labels to translate
     */
    @Input() translations: LabelsToTranslate | null = null;
    @Output() cannotChangeChartType = new EventEmitter<ErrorChangeChart>();
    /**
     * Chart component
     */
    @ViewChild('chart') chart!: ChartComponent;

    /**
     * Full configuration for the chart
     */
    public chartOptions!: Partial<ChartOptions>;

    /**
     * Constructor
     */
    constructor(
        private themeService: ThemeService,
        private translateService: TranslateService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (!this.chartType) {
            this.chartType = InvianChartType.Default;
        }

        // When new options, updates value
        if (changes['options'] && !this.isLoading && this.chartType) {
            const theme = this.themeService.isDarkTheme ? 'dark' : 'light';
            this.chartOptions = this.fillChartOptions(this.chartType, changes['options'].currentValue, theme, false);
        }

        // When stop loading, initializes the chart
        if (changes['isLoading'] && changes['isLoading'].currentValue === false && !changes['isLoading'].firstChange) {
            this.initChart(this.chartType);
        }

        // Determines what would be the default data
        if (changes['chartType'] && this.isLoading) {
            this.initChartWithEmptyData(changes['chartType'].currentValue);
        }

        // When the chart type changes, transforms the chart
        if (
            changes['chartType'] &&
            changes['chartType'].currentValue !== changes['chartType'].previousValue &&
            !changes['chartType'].firstChange &&
            this.chartOptions
        ) {
            const theme = this.themeService.isDarkTheme ? 'dark' : 'light';
            this.chartOptions = this.fillChartOptions(changes['chartType'].currentValue, this.options, theme);
        }
    }

    ngOnInit(): void {
        this.themeService.themeChange.pipe(takeUntil(this.onDestroy)).subscribe((isDarkTheme) => {
            if (this.chart && this.isLoading === false) {
                this.chart.updateOptions(
                    {
                        theme: {
                            mode: isDarkTheme ? 'dark' : 'light',
                        },
                    },
                    false,
                    false
                );
            }
        });

        this.translateService.onLangChange.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            this.chartOptions = this.onLanguageChange(this.chartOptions);
        });
        // If it is not loading, initializes the chart
        if (!this.isLoading) {
            if (!this.chartType) {
                this.chartType = InvianChartType.Default;
            }
            this.initChart(this.chartType);
        }
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    /**
     * Check if chart type can be changed depending on chart type and chart options
     * @param chartOptions : Partial<ChartOptions> : chart options
     * @param changeToType : InvianChartType : chart type to change to
     * @returns boolean : true if chart type can be changed, false otherwise
     */
    private canChangeChartType(chartOptions: Partial<ChartOptions>, changeToType: InvianChartType): boolean {
        if (
            !this.currentChartType ||
            this.currentChartType === changeToType ||
            this.isLoading ||
            !chartOptions.series ||
            !this.chartType ||
            changeToType === InvianChartType.Default
        ) {
            // this.cannotChangeChartType.emit({
            //     metadata: null,
            //     series: chartOptions?.series ?? null,
            // });
            return false;
        }

        const chartTypeMetadata = this.getChartTypeMetadata(this.chartType);

        if (!chartTypeMetadata) {
            this.cannotChangeChartType.emit({
                metadata: null,
                series: chartOptions.series,
            });
            return false;
        }

        // Expects an array of numbers
        if (chartTypeMetadata.seriesType === '01') {
            if (!chartOptions.series || typeof chartOptions.series[0] === 'object') {
                this.cannotChangeChartType.emit({
                    metadata: chartTypeMetadata,
                    series: chartOptions.series,
                });
                return false;
            }
        }

        // Expects an array of objects and objects has a property called data wich is an array of numbers
        if (chartTypeMetadata.seriesType === '02' && !chartTypeMetadata.subSeriesType) {
            if (
                !chartOptions.series ||
                !chartOptions.series[0].data ||
                (typeof chartOptions.series[0].data[0] !== 'number' && !Array.isArray(chartOptions.series[0].data[0]))
            ) {
                this.cannotChangeChartType.emit({
                    metadata: chartTypeMetadata,
                    series: chartOptions.series,
                });
                return false;
            }
        }

        // Expects an array of objects and objects has a property called data wich is an array of numbers
        if (chartTypeMetadata.seriesType === '02' && chartTypeMetadata.subSeriesType === 'grouped') {
            if (
                !chartOptions.series ||
                !chartOptions.series[0].data ||
                (typeof chartOptions.series[0].data[0] !== 'number' &&
                    !Array.isArray(chartOptions.series[0].data[0])) ||
                chartOptions.series.length === 1
            ) {
                this.cannotChangeChartType.emit({
                    metadata: chartTypeMetadata,
                    series: chartOptions.series,
                });
                return false;
            }
        }

        // Expects an array of objects and objects has a property called data wich is an array of objects
        if (chartTypeMetadata.seriesType === '03' && !chartTypeMetadata.subSeriesType) {
            if (
                !chartOptions.series ||
                !chartOptions.series[0].data ||
                typeof chartOptions.series[0].data[0] !== 'object'
            ) {
                this.cannotChangeChartType.emit({
                    metadata: chartTypeMetadata,
                    series: chartOptions.series,
                });
                return false;
            }
        }

        // Expects an array of objects and each object has a property called data wich is an array of objects
        if (chartTypeMetadata.seriesType === '03' && chartTypeMetadata.subSeriesType === 'grouped') {
            if (
                !chartOptions.series ||
                !chartOptions.series[0].data ||
                typeof chartOptions.series[0].data[0] !== 'object' ||
                chartOptions.series.length === 1
            ) {
                this.cannotChangeChartType.emit({
                    metadata: chartTypeMetadata,
                    series: chartOptions.series,
                });
                return false;
            }
        }

        return true;
    }

    /**
     * Fill chart options with translations, theme colors and chart type
     * @param type : InvianChartType - type of the chart
     * @param options : Partial<ChartOptions> - chart options to fill
     * @param theme : 'dark' | 'light' - dark or light theme
     * @returns : Partial<ChartOptions> - filled chart options
     *
     */
    private fillChartOptions(
        type: InvianChartType,
        options: Partial<ChartOptions>,
        theme: 'dark' | 'light',
        chartTypeHasChanged = true
    ): Partial<ChartOptions> {
        options = this.onLanguageChange(options);
        options = this.onChartTypeChange(type, options, chartTypeHasChanged);
        options = cloneDeep(set(options, 'theme.mode', theme));
        options = cloneDeep(set(options, 'theme.palette', 'palette1'));
        options = cloneDeep(set(options, 'xaxis.labels.style.colors', 'var(--fuse-text-secondary)'));
        options = cloneDeep(set(options, 'yaxis.labels.style.colors', 'var(--fuse-text-secondary)'));
        options = cloneDeep(set(options, 'chart.toolbar.show', false));
        this.currentChartType = type;

        return options;
    }

    /**
     * Get metadata of chart type
     * @param type : InvianChartType : chart type
     * @returns ChartTypeMetadata | boolean : chart type metadata or false if chart type is not valid
     */
    private getChartTypeMetadata(type: InvianChartType): ChartTypeMetadata | null {
        if (!type) {
            return null;
        }

        const chartTypeSplitted = type.split('.');

        if (chartTypeSplitted.length !== 3) {
            return null;
        }

        const ChartTypeMetadata: ChartTypeMetadata = {
            chartType: type,
            id: chartTypeSplitted[2],
            category: chartTypeSplitted[0].split('-')[0],
            subcategory: chartTypeSplitted[0].split('-')[1],
            seriesType: chartTypeSplitted[1].split('-')[0],
            subSeriesType: chartTypeSplitted[1].split('-')[1],
        };

        return ChartTypeMetadata;
    }

    /**
     * Initializes the chart
     * @param chartType : InvianChartType - Type of the chart
     */
    private initChart(chartType: InvianChartType): void {
        const theme = this.themeService.isDarkTheme ? 'dark' : 'light';
        this.chartOptions = this.fillChartOptions(chartType, this.options, theme);
    }

    /**
     * Init chart with empty data
     * @param chartType : InvianChartType - Chart type
     */
    private initChartWithEmptyData(chartType: InvianChartType): void {
        const chartTypeMetadata = this.getChartTypeMetadata(chartType);

        if (!chartTypeMetadata) {
            return;
        } else {
            const seriesType = chartTypeMetadata.seriesType.split('-')[0];

            const chartOptions: Partial<ChartOptions> = {};
            if (seriesType === '01') {
                chartOptions.series = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
            } else if (seriesType === '02') {
                chartOptions.series = [
                    {
                        name: '-',
                        data: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                    },
                ];
            } else if (seriesType === '03') {
                chartOptions.series = [
                    {
                        name: '',
                        data: [
                            {
                                x: '',
                                y: [0, 1],
                            },
                            {
                                x: '',
                                y: [0, 1],
                            },
                        ],
                    },
                ];
            }
            const theme = this.themeService.isDarkTheme ? 'dark' : 'light';
            this.chartOptions = this.fillChartOptions(chartType, chartOptions, theme, false);
        }
    }

    /**
     * Change colors of chart options according to theme
     * @param chartType : InvianChartType - Chart type
     * @param chartOptions : Partial<ChartOptions> - chart options
     * @returns : Partial<ChartOptions> - chart options with theme colors
     */
    private onChartTypeChange(
        chartType: InvianChartType,
        options: Partial<ChartOptions>,
        checkCanChangeChartType = true
    ): Partial<ChartOptions> {
        // If the chart type is not changeable, returns the options
        if (checkCanChangeChartType && !this.canChangeChartType(options, chartType)) {
            return this.chartOptions || options;
        }

        // If the chart type is not found, returns the options
        const chartTypeMetadata = this.getChartTypeMetadata(chartType);
        if (!chartTypeMetadata) {
            return options;
        }

        // Configuration for line category
        if (chartTypeMetadata.category === 'line') {
            options = cloneDeep(set(options, 'chart.type', 'line'));

            if (chartTypeMetadata.id === 'stepline') {
                options = cloneDeep(set(options, 'stroke.curve', 'stepline'));
            } else if (chartTypeMetadata.id === 'dashed') {
                options = cloneDeep(set(options, 'stroke.curve', 'straight'));
                const dashArray = new Array(options.series?.length || 1).fill(5);
                options = cloneDeep(set(options, 'stroke.dashArray', dashArray));
            } else if (chartTypeMetadata.id === 'basic') {
                options = cloneDeep(set(options, 'stroke.curve', 'smooth'));
            }
        }
        // Configuration for area category
        else if (chartTypeMetadata.category === 'area') {
            options = cloneDeep(set(options, 'chart.type', 'area'));
            if (chartTypeMetadata.id === 'stacked') {
                options = cloneDeep(set(options, 'chart.stacked', true));
                const fill = {
                    type: 'gradient',
                    gradient: {
                        opacityFrom: 0.6,
                        opacityTo: 0.8,
                    },
                };
                options = cloneDeep(set(options, 'fill', fill));
            } else if (chartTypeMetadata.id === 'basic') {
                options = cloneDeep(set(options, 'stroke.curve', 'smooth'));
            } else if (chartTypeMetadata.id === 'straight') {
                options = cloneDeep(set(options, 'stroke.curve', 'straight'));
            }
        }
        // Configuration for bar category
        else if (chartTypeMetadata.category === 'bar') {
            // In case the chart type is a bar, we check if it is a column or a bar
            if (chartTypeMetadata.subcategory && chartTypeMetadata.subcategory === 'column') {
                if (typeof options.xaxis?.categories[0] === 'string') {
                    const splitted = map(options.xaxis?.categories, (str) => split(str, ' '));
                    options = cloneDeep(set(options, 'xaxis.categories', splitted));
                }

                options = cloneDeep(set(options, 'plotOptions.bar.horizontal', false));
                // If the chart type is ranged, we set the chart type to rangeBar
                if (chartTypeMetadata.id === 'ranged') {
                    options = cloneDeep(set(options, 'chart.type', 'rangeBar'));
                } else {
                    options = cloneDeep(set(options, 'chart.type', 'bar'));
                }
            } else {
                //Check if the categories are splitted strings to join them
                options = cloneDeep(set(options, 'chart.type', 'bar'));
                if (options.xaxis?.categories[0].length > 1) {
                    const flattened = flatMap(options.xaxis?.categories, (element) => {
                        return element.join(' ');
                    });

                    options = cloneDeep(set(options, 'xaxis.categories', flattened));
                }

                options = cloneDeep(set(options, 'plotOptions.bar.horizontal', true));
            }

            // If the chart type is stacked, we set the stacked option to true
            if (chartTypeMetadata.id === 'stacked' || chartTypeMetadata.id === 'stacked-100') {
                options = cloneDeep(set(options, 'plotOptions.bar.stacked', true));
                if (chartTypeMetadata.id === 'stacked-100') {
                    options = cloneDeep(set(options, 'plotOptions.bar.stacked', '100%'));
                }
            } else {
                options = cloneDeep(set(options, 'plotOptions.bar.stacked', false));
            }
        }
        // Configuration for rangeBar category
        else if (chartTypeMetadata.category === 'rangeBar') {
            options = cloneDeep(set(options, 'chart.type', 'rangeBar'));
            options = cloneDeep(set(options, 'plotOptions.bar.horizontal', true));
        }
        // Configuration for pie and donut category
        else if (chartTypeMetadata.category === 'pie' || chartTypeMetadata.category === 'donut') {
            options = cloneDeep(set(options, 'chart.type', chartTypeMetadata.category));
            //Check if the labels are splitted strings to join them
            if (options.labels && options.labels[0] && Array.isArray(options.labels[0])) {
                const flattened = flatMap(options.labels, (element) => {
                    return element.join(' ');
                });

                options = cloneDeep(set(options, 'labels', flattened));
            }
            //Check if the category is semi donut
            if (chartTypeMetadata.category === 'donut' && chartTypeMetadata.id === 'semi') {
                const pie = {
                    startAngle: -90,
                    endAngle: 90,
                    offsetY: 10,
                };
                options = cloneDeep(set(options, 'plotOptions.pie', pie));
            }
        }
        // Configuration for others categories
        else {
            options = cloneDeep(set(options, 'chart.type', chartTypeMetadata.category));
        }
        options = cloneDeep(set(options, 'chart.zoom.enabled', false));
        if (!options.chart?.height) {
            options = cloneDeep(set(options, 'chart.height', '400px'));
        }
        return options;
    }

    /**
     * Translate chart labels
     * @param chartOptions : Partial<ChartOptions> : chart options
     * @returns : Partial<ChartOptions> : chart options with language translations
     */
    private onLanguageChange(chartOptions: Partial<ChartOptions>): Partial<ChartOptions> {
        if (!chartOptions || !this.translations || Object.keys(this.translations).length === 0) {
            return chartOptions;
        }

        if (this.translations?.tooltip && chartOptions.series && chartOptions.series[0].data) {
            const labels: string[] = this.translations['series'] as string[];
            labels.forEach((label, index) => {
                chartOptions = cloneDeep(
                    set(chartOptions, `series[${index}].name`, this.translateService.instant(label))
                );
            });
        }

        if (this.translations?.grouped && chartOptions.series && chartOptions.series[0].data) {
            const labels: LabelGrouped[] = this.translations['series'] as LabelGrouped[];

            labels.forEach((label, index) => {
                label.data.forEach((value, i) => {
                    chartOptions = cloneDeep(
                        set(chartOptions, `series[${index}].data[${i}].x`, this.translateService.instant(value))
                    );
                });
            });
        }

        if (this.translations?.title) {
            chartOptions = cloneDeep(
                set(chartOptions, 'title.text', this.translateService.instant(this.translations['title']))
            );
        }

        if (this.translations?.subtitle) {
            chartOptions = cloneDeep(
                set(chartOptions, 'subtitle.text', this.translateService.instant(this.translations['subtitle']))
            );
        }

        return chartOptions;
    }
}
