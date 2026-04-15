import { differenceInDays } from 'date-fns';
import {
    ApexAxisChartSeries,
    ApexChart,
    ApexDataLabels,
    ApexGrid,
    ApexLegend,
    ApexMarkers,
    ApexNonAxisChartSeries,
    ApexPlotOptions,
    ApexResponsive,
    ApexStates,
    ApexStroke,
    ApexTheme,
    ApexTitleSubtitle,
    ApexTooltip,
    ApexXAxis,
    ApexYAxis,
} from 'ng-apexcharts';

/**
 * The structure follow the rule:
 * [0].[1].[2]
 * 0. Category of the chart, if it has a - it means that it have a subcategory
 * 1. Type of serie of the chart, if it has a - it means that it have a subserie
 * 2. Identifier of the chart
 *
 * Example:
 * bar-column.02-grouped.stacked
 * 0 =  bar-column, and its subcategory is column
 * 1 = .02-grouped, and its subserie is grouped
 * 2 = stacked
 *
 * The type of serie could be:
 * 01. It means that the serie property of this chart follows the structure:
 * series : number[]
 * Example: series: [0,5,6,8,...]
 *
 * 02. It means that the serie property of this chart follows the structure:
 * series : {
 *  name?: string,
 *  data: number[]
 * }
 * Example: series: [
 *   {
 *      name: 'serie1',
 *      data: [0,5,6,8,...]
 *   },
 * ]
 *
 * And if it is grouped, series property has more than one value in the array.
 *
 * 03. It means that the serie property of this chart follows the structure:
 * series : {
 *  name?: string,
 *  data: {
 *     x: string,
 *    y: number[]
 *  }
 * }
 *
 * Example: series: [
 *  {
 *   name: 'serie1',
 *   data: [
 *      {
 *          x: '2020-01-01',
 *          y: [0,5]
 *      },
 *      {
 *         x: '2020-01-02',
 *         y: [0,5]
 *      }, {...}
 *    ]
 *  }
 *
 *  And if it is grouped, series property has more than one value in the array.
 */

export enum InvianChartType {
    LineBasic = 'line.02.basic',
    LineStepLine = 'line.02.stepline',
    LineDashed = 'line.02.dashed',
    AreaBasic = 'area.02.basic',
    AreaStacked = 'area.02-grouped.stacked',
    AreaStraight = 'area.02.straight',
    ColumnBasic = 'bar-column.02.basic',
    ColumnStacked = 'bar-column.02-grouped.stacked',
    ColumnStacked100 = 'bar-column.02-grouped.stacked-100',
    ColumnRanged = 'bar-column.03-grouped.ranged',
    BarBasic = 'bar.02.basic',
    BarStacked = 'bar.02-grouped.stacked',
    BarStacked100 = 'bar.02-grouped.stacked-100',
    RangeAreaBasic = 'rangeArea.03.basic',
    RangeAreaCombo = 'rangeArea.03-grouped.combo',
    TimeLineBasic = 'rangeBar.03.basic',
    TimeLineMulti = 'rangeBar.03-grouped.multi',
    CircularPie = 'pie.01.pie',
    CircularDoughnut = 'donut.01.donut',
    CircularSemiDoughnut = 'donut.01.semi',
    RadarBasic = 'radar.02.basic',
    PolarAreaBasic = 'polarArea.01.basic',
    BubbleBasic = 'bubble.02-grouped.basic',
    ScatterBasic = 'scatter.02-grouped.basic',
    HeatMapBasic = 'heatmap.02-grouped.basic',
    Default = 'default',
}

export interface ChartTypeMetadata {
    /**
     * Type of chart
     */
    chartType: InvianChartType;
    /**
     * Chart type id
     */
    id: string;
    /**
     * Chart type category
     */
    category: string;

    /**
     * Chart type subcategory, 'column' is the only possible value
     */
    subcategory?: string;
    /**
     * Type of the serie. Explained above.
     */
    seriesType: string;
    /**
     * Type of the serie. Indicates if it is grouped or not
     */
    subSeriesType?: string;
}
export interface ChartCategory {
    label: string;
    icon: string;
    subTypes?: Subtype[];
}

export interface Subtype {
    label: string;
    icon: string;
    type: InvianChartType;
}

export type ChartOptions = {
    series: any;
    chart?: ApexChart;
    dataLabels?: ApexDataLabels;
    plotOptions?: ApexPlotOptions;
    yaxis?: ApexYAxis;
    xaxis?: ApexXAxis;
    grid?: ApexGrid;
    colors?: string[];
    legend?: ApexLegend;
    tooltip?: ApexTooltip;
    title?: ApexTitleSubtitle;
    subtitle?: ApexTitleSubtitle;
    labels?: any;
    responsive?: ApexResponsive[];
    markers?: ApexMarkers;
    stroke?: ApexStroke;
    theme?: ApexTheme;
    states: ApexStates;
};

export interface LabelsToTranslate {
    /**
     * Indicates if tooltips should be translated
     */
    tooltip?: boolean;

    /**
     * Indicates if data is grouped and should be translated
     */
    grouped?: boolean;
    /**
     * Texts to translate
     */
    series?: string[] | LabelGrouped[];

    /**
     * Chart title to translate
     */
    title?: string;
    /**
     * Chart subtitle to translate
     */
    subtitle?: string;
}

export interface LabelGrouped {
    /**
     * Label of a grouped data
     */
    label: string;
    /**
     *  List of names of the grouped data
     */
    data: string[];
}

export interface Theme {
    colors: string[];
    text: string;
    grid: string;
}

export interface ErrorChangeChart {
    metadata: ChartTypeMetadata | null;
    series: ApexAxisChartSeries | ApexNonAxisChartSeries | null;
}

/**
 * Use the start date and end date to calcular the best period to show the chart.
 * The best period is the period that the chart will be more readable.
 * @param start : string | Date | null | undefined - Start date
 * @param end : string | Date | null | undefined - End date
 * @returns 'day' | 'week' | 'month' - The best period to show the chart
 */
export const computeBestPeriod = (
    start: string | Date | null | undefined,
    end: string | Date | null | undefined
): 'day' | 'week' | 'month' => {
    if (!start || !end) return 'day';

    const diffDays = differenceInDays(new Date(end), new Date(start));

    let period: 'day' | 'week' | 'month' = 'day';
    if (diffDays <= 14) {
        period = 'day';
    } else if (diffDays <= 90 && diffDays > 14) {
        period = 'week';
    } else {
        period = 'month';
    }
    return period;
};
