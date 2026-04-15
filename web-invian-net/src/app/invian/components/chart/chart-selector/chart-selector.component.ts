import { NgClass } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule, MatMenuTrigger } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ChartCategory, InvianChartType, Subtype } from '@invian/components/chart/chart.model';
import { TranslateModule } from '@ngx-translate/core';
import { find, flatMap } from 'lodash-es';

@Component({
    selector: 'invian-chart-selector',
    templateUrl: './chart-selector.component.html',
    imports: [MatButtonModule, TranslateModule, MatMenuModule, MatTooltipModule, NgClass, MatIconModule],
})
export class InvianChartSelectorComponent implements OnInit {
    /**
     * Input to set the available options in the selector.
     */
    @Input() chartOptions: InvianChartType[] = [];
    @Input() defaultChartSelected: InvianChartType = InvianChartType.Default;
    /**
     * Input to set the disabled state of the selector.
     */
    @Input() disabled = false;
    /**
     * Input to indicates if it is necessary to show the icon in the selector.
     */
    @Input() icon!: boolean;
    /**
     * Event that is emitted when a chart option is selected.
     * @remarks
     * This event emits an object that includes the label, icon, and selected chart type.
     */
    @Output() chartOptionSelected: EventEmitter<Subtype> = new EventEmitter<Subtype>();
    /**
     * Reference to the MatMenuTrigger component used to open and close the graphics menu.
     */
    @ViewChild('menuTrigger') menuTrigger!: MatMenuTrigger;

    /**
     * Array storing available options in graphics menu.
     */
    public chartSelectorOptions: ChartCategory[] = [
        {
            label: 'chart.line.label',
            icon: 'line-chart',
            subTypes: [
                {
                    label: 'chart.line.basic',
                    type: InvianChartType.LineBasic,
                    icon: 'line-chart',
                },
                {
                    label: 'chart.line.stepline',
                    type: InvianChartType.LineStepLine,
                    icon: 'line-chart',
                },

                {
                    label: 'chart.line.dashed',
                    type: InvianChartType.LineDashed,
                    icon: 'line-chart',
                },
            ],
        },
        {
            label: 'chart.area.label',
            icon: 'area-chart',
            subTypes: [
                {
                    label: 'chart.area.basic',
                    type: InvianChartType.AreaBasic,
                    icon: 'area-chart',
                },
                {
                    label: 'chart.area.straight',
                    type: InvianChartType.AreaStraight,
                    icon: 'area-chart',
                },
                {
                    label: 'chart.area.stacked',
                    type: InvianChartType.AreaStacked,
                    icon: 'area-chart',
                },
            ],
        },
        {
            label: 'chart.column.label',
            icon: 'column-chart',
            subTypes: [
                {
                    label: 'chart.column.basic',
                    type: InvianChartType.ColumnBasic,
                    icon: 'column-chart',
                },
                {
                    label: 'chart.column.stacked',
                    type: InvianChartType.ColumnStacked,
                    icon: 'column-chart-stacked',
                },
                {
                    label: 'chart.column.stacked-100',
                    type: InvianChartType.ColumnStacked100,
                    icon: 'column-chart-stacked-100',
                },
                {
                    label: 'chart.column.ranged',
                    type: InvianChartType.ColumnRanged,
                    icon: 'column-chart',
                },
            ],
        },
        {
            label: 'chart.bar.label',
            icon: 'bar-chart',
            subTypes: [
                {
                    label: 'chart.bar.basic',
                    type: InvianChartType.BarBasic,
                    icon: 'bar-chart',
                },
                {
                    label: 'chart.bar.stacked',
                    type: InvianChartType.BarStacked,
                    icon: 'bar-chart-stacked',
                },
                {
                    label: 'chart.bar.stacked-100',
                    type: InvianChartType.BarStacked100,
                    icon: 'bar-chart-stacked-100',
                },
            ],
        },
        {
            label: 'chart.range_area.label',
            icon: 'bar-chart',
            subTypes: [
                {
                    label: 'chart.range_area.basic',
                    type: InvianChartType.RangeAreaBasic,
                    icon: 'bar-chart',
                },
                {
                    label: 'chart.range_area.combo',
                    type: InvianChartType.RangeAreaCombo,
                    icon: 'area-chart',
                },
            ],
        },
        {
            label: 'chart.timeline.label',
            icon: 'bar-chart',
            subTypes: [
                {
                    label: 'chart.timeline.basic',
                    type: InvianChartType.TimeLineBasic,
                    icon: 'bar-chart',
                },
                {
                    label: 'chart.timeline.multiseries',
                    type: InvianChartType.TimeLineMulti,
                    icon: 'area-chart',
                },
            ],
        },
        {
            label: 'chart.circular.label',
            icon: 'circular-chart',
            subTypes: [
                {
                    label: 'chart.circular.pie',
                    type: InvianChartType.CircularPie,
                    icon: 'pie-chart',
                },
                {
                    label: 'chart.circular.donut',
                    type: InvianChartType.CircularDoughnut,
                    icon: 'doughnut-chart',
                },
                {
                    label: 'chart.circular.semi-donut',
                    type: InvianChartType.CircularSemiDoughnut,
                    icon: 'doughnut-chart',
                },
            ],
        },
        {
            label: 'chart.radar.label',
            icon: 'bar-chart',
            subTypes: [
                {
                    label: 'chart.radar.basic',
                    type: InvianChartType.RadarBasic,
                    icon: 'bar-chart',
                },
            ],
        },
        {
            label: 'chart.polar.label',
            icon: 'bar-chart',
            subTypes: [
                {
                    label: 'chart.polar.basic',
                    type: InvianChartType.PolarAreaBasic,
                    icon: 'bar-chart',
                },
            ],
        },
        {
            label: 'chart.bubble.label',
            icon: 'bar-chart',
            subTypes: [
                {
                    label: 'chart.bubble.basic',
                    type: InvianChartType.BubbleBasic,
                    icon: 'bubble-chart',
                },
            ],
        },
        {
            label: 'chart.scatter.label',
            icon: 'bar-chart',
            subTypes: [
                {
                    label: 'chart.scatter.basic',
                    type: InvianChartType.ScatterBasic,
                    icon: 'bar-chart',
                },
            ],
        },
        {
            label: 'chart.heatMap.label',
            icon: 'bar-chart',
            subTypes: [
                {
                    label: 'chart.heatMap.basic',
                    type: InvianChartType.HeatMapBasic,
                    icon: 'bar-chart',
                },
            ],
        },
    ];

    /**
     * Stores the selected option.
     * @remarks
     * Stores label, icon and type of the selected option.
     * By default, it shows a select option label.
     */
    public optionSelected: Subtype = {
        label: 'chart.type',
        icon: 'column-chart',
        type: InvianChartType.Default,
    };

    ngOnInit(): void {
        if (this.defaultChartSelected !== InvianChartType.Default) {
            const subTypesArray: Subtype[] = flatMap(this.chartSelectorOptions, (option) => option.subTypes ?? []);

            const optionSelectedDefault = this.optionSelected;

            this.optionSelected =
                find(subTypesArray, (option) => option.type === this.defaultChartSelected) ?? optionSelectedDefault;
        }

        if (!this.chartOptions || this.chartOptions.length === 0) {
            return;
        }

        const chartSelectorOptions = this.chartSelectorOptions.map((option: ChartCategory) => {
            if (!option.subTypes) {
                return null;
            }
            const groupedChartTypes: ChartCategory = {
                ...option,
                subTypes: option.subTypes.filter((subType) => {
                    return this.chartOptions.includes(subType.type);
                }),
            };
            return (groupedChartTypes.subTypes?.length ?? 0) > 0 ? groupedChartTypes : null;
        });

        this.chartSelectorOptions = chartSelectorOptions.filter((option) => option !== null) as ChartCategory[];
    }

    /**
     * Handle selection of option, close menu and emit value
     * @param option : Subtype - option selected
     */
    public selectOption(option: Subtype): void {
        this.optionSelected = option;
        this.menuTrigger.closeMenu();
        this.chartOptionSelected.emit(option);
    }
}
