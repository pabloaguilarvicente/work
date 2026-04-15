/* eslint-disable @typescript-eslint/no-explicit-any */
import { Clipboard } from '@angular/cdk/clipboard';
import { LowerCasePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, Inject, inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { FaceBlockedTableData } from '@invian/components/lock-info/lock-info-dialog-v2/lock-info-dialog-v2.component';
import { LockInfoV2Service } from '@invian/components/lock-info/lock-info-v2.service';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { FacesErrorListComponent } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-list/faces-error-list/faces-error-list.component';
import { Opportunity } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { finalize } from 'rxjs';

export interface FlowErrorDialogData {
    faceIds?: number[];
    startDate?: string;
    endDate?: string;
    error: HttpErrorResponse;
    opportunity: Partial<Opportunity>;
}

interface VisibleContainer {
    tab: 'faces_list' | 'opportunities_list';
    metadata?: number;
}

@Component({
    selector: 'app-flow-error-dialog',
    templateUrl: './flow-error-dialog.component.html',
    styleUrls: ['./flow-error-dialog.component.scss'],
    imports: [
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatMenuModule,
        MatDialogModule,
        TranslateModule,
        InvianTableComponent,
        InvianDatesPipe,
        InvianTimeAgoPipe,
        FacesErrorListComponent,
    ],
})
export class FlowErrorDialogComponent implements OnInit {
    /**
     * Sort object of the table
     */
    public sort: Sort = { active: 'id', direction: SortDirection.DESC };

    protected datasource: any[] = [];

    public visible: VisibleContainer = {
        tab: 'faces_list',
        metadata: undefined,
    };

    public loading = false;

    private lockedFacesService = inject(LockInfoV2Service);

    public opportunities: Opportunity[] = [];

    public opportunityId: number | undefined = undefined;

    public columns: Columns[] = [
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'template',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'unit.type.name', label: 'unit_type.label' },
            cell: 'unit.type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'face_type.label', visible: true },
        },
        {
            header: { key: 'face.type_element', label: 'element_type.label' },
            cell: 'face.type_element',
            type: 'template',
            sortable: true,
            hide: { label: 'element_type.label', visible: true },
        },
        {
            header: { key: 'measure.name', label: 'measure.label' },
            cell: 'measure.name',
            type: 'template',
            sortable: true,
            hide: { label: 'measure.label', visible: true },
        },
        {
            header: { key: 'unit.address', label: 'address.label' },
            cell: 'unit.address',
            type: 'text',
            sortable: true,
            hide: { label: 'address.label', visible: true },
        },
        {
            header: { key: 'see_opportunities', label: '' },
            cell: 'see_opportunities',
            type: 'template',
            sortable: false,
            hide: { label: 'availability.label', visible: true },
        },
    ];

    /**
     * Constructor
     */
    constructor(
        private matDialogRef: MatDialogRef<FlowErrorDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: FlowErrorDialogData,
        private router: Router,
        private clipboard: Clipboard,
        private invianMessages: InvianMessagesService,
        private translateService: TranslateService
    ) {}

    ngOnInit(): void {
        if (!this.data.faceIds || this.data.faceIds.length === 0) {
            return;
        }
        this.getLockedFaces(this.data.faceIds);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getLockedFaces(facesIds: number[]): void {
        const params = {
            faces: facesIds,
            ranges: {
                start: this.data.startDate,
                end: this.data.endDate,
            },
        };
        this.lockedFacesService.getAll(params).subscribe({
            next: (response) => {
                this.datasource = response.data;
            },
            error: (error) => {
                console.error('Error fetching locked faces:', error);
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public goToOpportunitiesDetails(opportunityId: number): void {
        this.visible.tab = 'opportunities_list';
        this.visible.metadata = opportunityId;
    }

    /**
     * Sort the table
     * @param value : Sort - The sort object
     */
    public getSort(value: Sort): void {
        this.sort = value;
    }

    public onCopy(row: FaceBlockedTableData) {
        this.translateService
            .get([
                'opportunity.label',
                'status.label',
                'created_by.label',
                'name.label',
                'advertiser.label',
                'start_date.label',
                'end_date.label',
                'arts.label',
                'faces.label',
                'type.label',
                'expired_date.label',
                row.opportunity.status + '.label',
            ])
            .pipe(
                finalize(() => {
                    this.invianMessages.success('copy_to_clipboard.copied');
                })
            )
            .subscribe((resp: Record<string, string>) => {
                this.clipboard.copy(
                    `*${resp['opportunity.label']}*\n` +
                        `${resp['status.label']}: ${resp[row.opportunity.status + '.label']}\n` +
                        `${resp['name.label']}: ${row.opportunity.name}\n` +
                        `${resp['advertiser.label']}: ${row.opportunity.advertiser?.name}\n` +
                        `${resp['start_date.label']}: ${Dates.format(
                            row.opportunity.start_date!,
                            DateFormat.DATE_01
                        )}\n` +
                        `${resp['end_date.label']}: ${Dates.format(
                            row.opportunity.finish_date!,
                            DateFormat.DATE_01
                        )}\n` +
                        `${resp['expired_date.label']}: ${Dates.format(
                            row.opportunity.expired_at!,
                            DateFormat.DATETIME_01
                        )}\n` +
                        `${resp['type.label']}: ${row.opportunity.type?.name}`
                );
            });
    }

    public goToOpportunity(row: FaceBlockedTableData) {
        this.router.navigate(['/apps/nucleooh_v2/opportunities/details/', row.opportunity.id]);
        this.matDialogRef.close();
    }
}
