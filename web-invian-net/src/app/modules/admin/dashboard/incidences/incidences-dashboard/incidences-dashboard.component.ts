import { Component, OnInit } from '@angular/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianChartSelectorComponent } from '@invian/components/chart/chart-selector/chart-selector.component';
import { InvianChartType, Subtype } from '@invian/components/chart/chart.model';
import { InvianUserComponent } from '@invian/components/user/user.component';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { UserWithResponseTime } from '@modules/admin/dashboard/incidences/incidence.model';
import { IncidencesGeneralComponent } from '@modules/admin/dashboard/incidences/incidences-dashboard/incidences-general/incidences-general.component';
import { IncidencesGraphsComponent } from '@modules/admin/dashboard/incidences/incidences-dashboard/incidences-graphs/incidences-graphs.component';
import { IncidencesFiltersComponent } from '@modules/admin/dashboard/incidences/incidences-filters/incidences-filters.component';
import { IncidencesService } from '@modules/admin/dashboard/incidences/incidences.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';

@Component({
    selector: 'incidences-dashboard',
    templateUrl: './incidences-dashboard.component.html',
    imports: [
        MatTooltipModule,
        TranslateModule,
        IncidencesFiltersComponent,
        InvianDurationPipe,
        InvianUserComponent,
        IncidencesGraphsComponent,
        IncidencesGeneralComponent,
        InvianChartSelectorComponent,
    ],
})
export class IncidencesDashboardComponent implements OnInit {
    public defaultChartSelected = InvianChartType.ColumnBasic;
    public chartSelected?: InvianChartType;
    public top5FasterSolvers: UserWithResponseTime[] = [];

    public chartAvailableOptions: InvianChartType[] = [
        InvianChartType.ColumnBasic,
        InvianChartType.CircularDoughnut,
        InvianChartType.CircularPie,
        InvianChartType.LineBasic,
        InvianChartType.BarBasic,
        InvianChartType.CircularSemiDoughnut,
        InvianChartType.LineDashed,
        InvianChartType.LineStepLine,
        InvianChartType.AreaBasic,
        InvianChartType.AreaStraight,
    ];

    /**
     * Constructor
     */
    constructor(private incidencesService: IncidencesService) {}

    ngOnInit(): void {
        this.getUserResponseTime();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getUserResponseTime(): void {
        const params = {
            sort: { seconds: SortDirection.ASC },
            limit: 5,
        };
        this.incidencesService.getUserResponseTime(params).subscribe({
            next: (response) => {
                this.top5FasterSolvers = response.data;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Handle chart option selected
     * @param option : Subtype - option selected
     */
    public onChartOptionSelected(option: Subtype): void {
        this.chartSelected = option.type;
    }
}
