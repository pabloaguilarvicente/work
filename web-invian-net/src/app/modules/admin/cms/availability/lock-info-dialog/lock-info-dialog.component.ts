/* eslint-disable @typescript-eslint/no-explicit-any */
import { Clipboard } from '@angular/cdk/clipboard';
import { LowerCasePipe, NgClass } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { LockInfoV2Service } from '@invian/components/lock-info/lock-info-v2.service';
import { LockedFaceData } from '@invian/components/lock-info/lock-info.model';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Opportunity } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { PlatformRole } from '@modules/auth/sign-in/sign-in.models';
import { Opportunity as NucOpportunity } from '@modules/nucleooh/opportunities/opportunity.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { startOfDay } from 'date-fns';
import { finalize } from 'rxjs';

export interface LockInfoDialogData {
    opportunity: Partial<Opportunity> | Partial<NucOpportunity>;
    faceLocked: LockedFaceData[];
    typeService: PlatformRole;
    date?: Date;
}

export interface FaceBlockedTableData {
    priority: number;
    opportunity: Partial<Opportunity>;
    advertiser: Partial<Advertiser>;
}

@Component({
    selector: 'app-lock-info-dialog',
    imports: [
        NgClass,
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        MatMenuModule,
        MatTooltipModule,
        TranslateModule,
        InvianTableComponent,
        InvianDatesPipe,
        InvianTimeAgoPipe,
        RouterLink,
        InvianCallbackPipe,
    ],
    templateUrl: './lock-info-dialog.component.html',
})
export class LockInfoDialogComponent implements OnInit {
    public loading = false;

    public columns: Columns[] = [
        {
            header: { key: 'priority', label: 'ordering.label' },
            cell: 'priority',
            type: 'text',
            sortable: true,
            hide: { label: 'ordering.label', visible: true },
        },
        {
            header: { key: 'status', label: 'status.label' },
            cell: 'status',
            type: 'template',
            sortable: true,
            hide: { label: 'status.label', visible: true },
        },
        {
            header: { key: 'opportunity', label: 'opportunity.label' },
            cell: 'opportunity.name',
            type: 'template',
            sortable: true,
            hide: { label: 'opportunity.label', visible: true },
        },
        {
            header: { key: 'faces_lock_type', label: 'opportunity_type.label' },
            cell: 'opportunity.type.options.faces_lock_type',
            type: 'template',
            sortable: true,
            hide: { label: 'opportunity_type.label', visible: true },
        },
        {
            header: { key: 'expired_date', label: 'expired_date.label' },
            cell: 'opportunity.expired_at',
            type: 'template',
            sortable: true,
            hide: { label: 'expired_date.label', visible: true },
        },
        {
            header: { key: 'options', label: '' },
            cell: 'priority',
            type: 'template',
            sortable: true,
            hide: { label: '', visible: true },
        },
    ];

    public sort: Sort = { active: 'priority', direction: SortDirection.ASC };

    public dataSource: FaceBlockedTableData[] = [];

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: LockInfoDialogData,
        private lockedFacesService: LockInfoV2Service,
        private clipboard: Clipboard,
        private translateService: TranslateService,
        private invianMessages: InvianMessagesService,
        private router: Router,
        private matDialogRef: MatDialogRef<LockInfoDialogComponent>
    ) {}

    ngOnInit(): void {
        if (this.data.date && this.data.faceLocked.length > 0) {
            this.fromLockedData();
            return;
        }

        const start = new Date(this.data.opportunity.start_date + DateFormat.START_HOUR);
        const end = new Date(this.data.opportunity.finish_date + DateFormat.END_HOUR);

        this.getOpportunityWhereFaceBelongsTo(this.data.faceLocked[0].face.id, {
            start_date: start,
            finish_date: end,
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private fromLockedData(): void {
        const dataSource = new Array<FaceBlockedTableData>(this.data.faceLocked.length);

        this.data.faceLocked.forEach((lockedFace, index) => {
            dataSource[index] = {
                priority: index + 1,
                opportunity: lockedFace.opportunity as Partial<Opportunity>,
                advertiser: lockedFace.advertiser as Partial<Advertiser>,
            };
        });

        this.dataSource = dataSource;
    }

    private getOpportunityWhereFaceBelongsTo(faceId: number, value: any): void {
        this.loading = true;

        const params = {
            fields: [],
            sort: { 'generated.at': SortDirection.ASC },
            paginate: false,
            faces: faceId,
            ranges: {
                start: Dates.format(value.start_date, DateFormat.DATE_01),
                end: Dates.format(value.finish_date, DateFormat.DATE_01),
            },
        };
        this.lockedFacesService.getAll(params).subscribe({
            next: (response) => {
                const dataSource = new Array<FaceBlockedTableData>(response.data.length);

                response.data.forEach((opportunity, index) => {
                    dataSource[index] = {
                        priority: index + 1,
                        opportunity: opportunity.opportunity,
                        advertiser: opportunity.advertiser,
                    };
                });

                this.dataSource = dataSource;

                this.loading = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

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
                        `${resp['advertiser.label']}: ${row.advertiser.name}\n` +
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

    public closeDialog(): void {
        this.matDialogRef.close();
    }

    public getQueryParams(date: Date, faceId: number): { date: string; face_id: number } {
        return {
            date: Dates.format(startOfDay(date), DateFormat.DATE_01),
            face_id: faceId,
        };
    }
}
