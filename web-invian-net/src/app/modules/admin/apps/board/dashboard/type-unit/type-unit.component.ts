import { Component, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianProgressBarComponent } from '@invian/components/progress-bar/progress-bar.component';
import { BoardAvailabilityTypeUnits } from '@modules/admin/apps/board/dashboard/board-dashboard.model';
import { BoardDashboardService } from '@modules/admin/apps/board/dashboard/board-dashboard.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';

@Component({
    selector: 'board-dashboard-type-unit',
    templateUrl: './type-unit.component.html',
    imports: [MatTooltipModule, TranslateModule, InvianProgressBarComponent, FuseAlertComponent],
})
export class TypeUnitComponent implements OnInit, OnChanges {
    protected emptyData?: 'no_data' | 'no_segment';

    public cards: BoardAvailabilityTypeUnits[] = [];
    public loading = false;

    @Input() segment?: number | null;

    /**
     * Constructor
     */
    constructor(
        private boardDashboardService: BoardDashboardService,
        private translateService: TranslateService
    ) {}

    ngOnInit(): void {
        this.getBoardAvailabilityTypesUnits();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['segment'] && !changes['segment'].firstChange) {
            this.getBoardAvailabilityTypesUnits();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getBoardAvailabilityTypesUnits(): void {
        this.emptyData = undefined;

        if (!this.segment) {
            this.emptyData = 'no_segment';
            return;
        }

        this.loading = true;

        const params = {
            deprecated: false,
            segments: this.segment,
        };
        this.boardDashboardService.getBoardAvailabilityTypesUnits(params).subscribe({
            next: (response) => {
                if (response.data.length === 0) {
                    this.emptyData = 'no_data';
                    return;
                }

                const summary = response.data.reduce(
                    (acc, item) => {
                        acc.total += item.total;
                        acc.available_units += item.available_units;
                        return acc;
                    },
                    { total: 0, available_units: 0 } as BoardAvailabilityTypeUnits
                );

                summary.type_unit = {
                    id: 0,
                    name: this.translateService.instant('overview.label'),
                };

                this.cards = [summary, ...response.data];
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }
}
