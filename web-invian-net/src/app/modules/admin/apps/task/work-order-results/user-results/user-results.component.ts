import { AfterViewInit, Component, OnDestroy, ViewChild } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseAlertComponent } from '@fuse/components/alert';
import { ChartOptions } from '@invian/components/chart/chart.model';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { DateRange, Dates } from '@invian/pipes/dates/dates.models';
import {
    BreaksUser,
    WorkOrdersUser,
} from '@modules/admin/apps/task/work-order-results/user-results/user-results.model';
import { WorkOrderResultsService } from '@modules/admin/apps/task/work-order-results/work-order-results.service';
import { TranslateModule } from '@ngx-translate/core';
import { QueryParams } from '@shared/models/query-params';
import { ThemeService } from '@shared/services/theme.service';
import { subMonths } from 'date-fns';
import { cloneDeep, groupBy, map, set, union, uniq } from 'lodash-es';
import { ChartComponent, NgApexchartsModule } from 'ng-apexcharts';
import { Observable, Subject, forkJoin, map as mapRxjs, takeUntil } from 'rxjs';

@Component({
    selector: 'user-results',
    templateUrl: './user-results.component.html',
    imports: [
        ReactiveFormsModule,
        MatPaginatorModule,
        MatMenuModule,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatRadioModule,
        MatFormFieldModule,
        MatInputModule,
        MatDatepickerModule,
        TranslateModule,
        InvianFilterDateComponent,
        InvianFilterSimpleMenusComponent,
        FuseAlertComponent,
        NgApexchartsModule,
    ],
})
export class UserResultsComponent implements AfterViewInit, OnDestroy {
    @ViewChild('chart') chart!: ChartComponent;

    private chartOptionsDefault!: Partial<ChartOptions>;
    private onDestroy = new Subject<void>();

    public resultLength = 0;
    public loading = true;
    public chartOptions!: Partial<ChartOptions>;

    public filterGroupControl = new FormGroup({
        ranges: new FormGroup({
            start: new FormControl(subMonths(new Date(), 1)),
            end: new FormControl(new Date()),
        }),
        filter_by_time: new FormControl('day'),
    });

    public timesFilter: SelectorConfig = {
        fieldConfig: {
            value: 'key',
            labels: 'name',
        },
        dataSource: [
            {
                key: 'day',
                name: 'time_system.day',
            },
            {
                key: 'week',
                name: 'time_system.week',
            },
            {
                key: 'month',
                name: 'time_system.month',
            },
            {
                key: 'year',
                name: 'time_system.year',
            },
        ],
    };

    /**
     * Constructor
     */
    constructor(
        private workOrderResultsService: WorkOrderResultsService,
        private themeService: ThemeService
    ) {
        this.setChartOptions();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngAfterViewInit(): void {
        this.themeChange();
        this.getDataByUsers();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private setChartOptions(): void {
        this.chartOptionsDefault = {
            series: [],
            grid: {
                show: false,
            },
            chart: {
                type: 'bar',
                height: '100%',
                stacked: true,
                toolbar: {
                    show: false,
                },
                zoom: {
                    enabled: true,
                },
            },
            dataLabels: {
                enabled: true,
                formatter: function (value) {
                    const tiempoComoString = value.toString().padStart(6, '0');
                    const horas = tiempoComoString.substr(0, 2);
                    const minutos = tiempoComoString.substr(2, 2);
                    const segundos = tiempoComoString.substr(4, 2);
                    return `${horas}:${minutos}:${segundos}`;
                },
            },
            responsive: [
                {
                    breakpoint: 480,
                    options: {
                        legend: {
                            position: 'bottom',
                            offsetX: -10,
                            offsetY: 0,
                        },
                    },
                },
            ],
            plotOptions: {
                bar: {
                    horizontal: false,
                },
            },
            yaxis: {
                labels: {
                    offsetX: -16,
                    style: {
                        colors: 'var(--fuse-text-secondary)',
                    },
                },
                show: false,
            },
            theme: {
                palette: 'palette1',
                mode: this.themeService.isDarkTheme ? 'dark' : 'light',
            },
            tooltip: {
                followCursor: true,
                theme: 'dark',
                y: {
                    formatter: function (val: number) {
                        const tiempoComoString = val.toString().padStart(6, '0');
                        const horas = tiempoComoString.substr(0, 2);
                        const minutos = tiempoComoString.substr(2, 2);
                        const segundos = tiempoComoString.substr(4, 2);
                        return `${horas}:${minutos}:${segundos}`;
                    },
                },
            },
            xaxis: {
                axisBorder: {
                    show: false,
                },
                axisTicks: {
                    color: 'var(--fuse-border)',
                },
                labels: {
                    show: true,
                    style: {
                        colors: 'var(--fuse-text-secondary)',
                    },
                },
                tooltip: {
                    enabled: false,
                },
                type: 'category',
                categories: [],
            },
            legend: {
                position: 'right',
                offsetY: 40,
            },
        };
    }

    private themeChange(): void {
        this.themeService.themeChange.pipe(takeUntil(this.onDestroy)).subscribe((isDarkTheme) => {
            if (this.chart && this.loading === false) {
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
    }

    private getDataByUsers(): void {
        this.loading = true;

        forkJoin([this.getBreaksUsers(), this.getWorkOrdersUsers()]).subscribe({
            next: ([breaksUsers, workOrdersUsers]) => {
                const data = union(workOrdersUsers, breaksUsers);

                this.resultLength = data.length;

                const groupedData = groupBy(data, 'category');

                const series = map(groupedData, (values, key) => {
                    const users = uniq(map(values, 'user'));
                    return {
                        name: key,
                        data: map(users, (user) => ({
                            x: user,
                            y: this.convertStringToNumber(values.find((objeto) => objeto.user === user)!.time),
                        })),
                    };
                });

                const xaxis = uniq(map(data, 'user'));

                let chartOptionsCopy = cloneDeep(this.chartOptionsDefault);

                if (data.length === 0) {
                    chartOptionsCopy = cloneDeep(set(chartOptionsCopy, 'xaxis.labels.show', false));
                }

                chartOptionsCopy = cloneDeep(set(chartOptionsCopy, 'xaxis.categories', xaxis));
                chartOptionsCopy = cloneDeep(set(chartOptionsCopy, 'series', series));

                this.chartOptionsDefault = chartOptionsCopy;
                this.chartOptions = chartOptionsCopy;

                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private getBreaksUsers(): Observable<BreaksUser[]> {
        return this.workOrderResultsService.getBreaksUsers(this.getParams()).pipe(mapRxjs((response) => response.data));
    }

    private getWorkOrdersUsers(): Observable<WorkOrdersUser[]> {
        return this.workOrderResultsService
            .getWorkOrdersUsers(this.getParams())
            .pipe(mapRxjs((response) => response.data));
    }

    private getParams(): QueryParams {
        return {
            paginate: false,
            ranges: {
                start: Dates.startOrEnd('start', this.filterGroupControl.get('ranges.start')!.value),
                end: Dates.startOrEnd('end', this.filterGroupControl.get('ranges.end')!.value),
            },
            filter_by_time: this.filterGroupControl.get('filter_by_time')!.value,
        };
    }

    private convertStringToNumber(tiempo: string): number {
        const tiempoSinDosPuntos = tiempo.replace(/:/g, '');
        return Number(tiempoSinDosPuntos);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onRangeDatesChange(value: DateRange<Date>): void {
        this.filterGroupControl.controls['ranges'].setValue(value);
        this.getDataByUsers();
    }

    public onTimesSelectionChange(): void {
        this.getDataByUsers();
    }
}
