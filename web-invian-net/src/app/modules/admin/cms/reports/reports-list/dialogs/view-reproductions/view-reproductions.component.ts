/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, Inject } from '@angular/core';
import { FormControl } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { Playlog } from '@modules/admin/apps/smart_player/services/playlogs/playlogs.model';
import { PlaylogsService } from '@modules/admin/apps/smart_player/services/playlogs/playlogs.service';
import { CampaignFace } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { ViewReproductionsTableComponent } from '@modules/admin/cms/reports/reports-list/dialogs/view-reproductions/view-reproductions-table/view-reproductions-table.component';
import { Filters } from '@modules/admin/cms/reports/reports.model';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';

interface ViewReproductionsDialogData {
    campaignFace: CampaignFace;
    filters?: Filters;
}

@Component({
    selector: 'app-view-reproductions',
    templateUrl: './view-reproductions.component.html',
    imports: [
        MatDialogModule,
        MatButtonModule,
        MatIconModule,
        TranslateModule,
        InvianMediaFilesComponent,
        InvianFormSelectFieldComponent,
        ViewReproductionsTableComponent,
    ],
})
export class ViewReproductionsDialogComponent {
    public arts: any[] = [];
    public artIdsReproductions = new Map<number, number>();
    public viewTypeFormControl = new FormControl<'days' | 'hours'>('days');
    public viewTypesSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'value',
            labels: 'label',
        },
        dataSource: [
            {
                value: 'days',
                label: 'reproductions.per_day',
            },
            {
                value: 'hours',
                label: 'reproductions.per_hour',
            },
        ],
    };
    public reproductions: Playlog[] = [];

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: ViewReproductionsDialogData,
        private playlogsService: PlaylogsService
    ) {
        this.getReproductions();
    }

    // --------------------------------------------------------------------------------------------
    // @ Private methods
    // --------------------------------------------------------------------------------------------

    private getReproductions(): void {
        if (!this.data || !this.data.campaignFace.campaign || !this.data.campaignFace.face.id) return;

        let ranges: DateRange<string> | null = null;

        if (this.data.filters?.ranges) {
            ranges = {
                start: Dates.format(this.data.filters.ranges.start, DateFormat.DATE_01),
                end: Dates.format(this.data.filters.ranges.end, DateFormat.DATE_01),
            };
        }

        const params = {
            fields: [],
            sort: { date_at: SortDirection.ASC },
            paginate: false,
            campaigns: this.data.campaignFace.campaign.id,
            faces: this.data.campaignFace.face.id,
            ranges: ranges,
        };

        this.playlogsService.getAll(params).subscribe({
            next: (response) => {
                const arts: any[] = [];

                response.data.forEach((item) => {
                    this.artIdsReproductions.set(item.art.id, 0);

                    if (arts.find((art) => art.id === item.art.id)) return;

                    arts.push(item.art);
                });

                this.arts = arts;

                this.reproductions = response.data;
            },
        });
    }
}
