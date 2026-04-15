/* eslint-disable @typescript-eslint/no-explicit-any */
import { Clipboard } from '@angular/cdk/clipboard';
import { LowerCasePipe, NgClass } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { LockInfoV2Service } from '@invian/components/lock-info/lock-info-v2.service';
import { LockedFaceData } from '@invian/components/lock-info/lock-info.model';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { Duration } from '@invian/pipes/duration/duration.model';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Opportunity } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { PlatformRole } from '@modules/auth/sign-in/sign-in.models';
import { Opportunity as NucOpportunity } from '@modules/nucleooh/opportunities/opportunity.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { addDays } from 'date-fns';
import { cloneDeep, debounce, set } from 'lodash-es';
import { finalize } from 'rxjs';

export interface LockInfoDialogData {
    opportunity: Partial<Opportunity> | Partial<NucOpportunity>;
    faceLocked: LockedFaceData[];
    typeService: PlatformRole;
}

export interface FaceBlockedTableData {
    priority: number;
    opportunity: Partial<Opportunity>;
    advertiser: Partial<Advertiser>;
}

@Component({
    selector: 'app-lock-info-dialog-v2',
    templateUrl: './lock-info-dialog-v2.component.html',
    imports: [
        NgClass,
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        MatMenuModule,
        MatTooltipModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatDatepickerModule,
        TranslateModule,
        InvianTableComponent,
        InvianDatesPipe,
        InvianTimeAgoPipe,
    ],
})
export class LockInfoDialogV2Component implements OnInit {
    /*
     * Form group to control range dates
     */
    public formGroup!: FormGroup;

    public loading = false;

    public timeInDays = '';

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
        private matDialogRef: MatDialogRef<LockInfoDialogV2Component>
    ) {}

    ngOnInit(): void {
        this.data = cloneDeep(
            set(this.data, 'face.created_at', new Date(this.data.faceLocked[0].face.created_at + ''))
        );

        const start = new Date(this.data.opportunity.start_date + DateFormat.START_HOUR);
        const end = new Date(this.data.opportunity.finish_date + DateFormat.END_HOUR);

        this.initForm(start, end);

        this.getOpportunityWhereFaceBelongsTo(this.data.faceLocked[0].face.id, {
            start_date: start,
            finish_date: end,
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private initForm(start: Date, end: Date) {
        this.formGroup = new FormGroup({
            start_date: new FormControl(start),
            finish_date: new FormControl(end),
        });

        this.timeInDays = Duration.convertRangeToReadableTime(start, end, 1);

        this.formGroup.valueChanges.subscribe((value) => {
            this.timeInDays = Duration.convertRangeToReadableTime(value.start_date, addDays(value.finish_date, 1));

            this.debounceGetOpportunityWhereFaceBelongsTo(this.data.faceLocked[0].face.id, value);
        });
    }

    private debounceGetOpportunityWhereFaceBelongsTo = debounce(this.getOpportunityWhereFaceBelongsTo, 150, {
        leading: false,
        trailing: true,
    });

    private getOpportunityWhereFaceBelongsTo(faceId: number, value: any) {
        this.loading = true;

        let params = {};

        if (this.data.typeService === 'media_owner') {
            params = {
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
            return;
        }

        params = {
            fields: [],
            sort: { 'generated.at': SortDirection.ASC },
            paginate: false,
            faces: faceId,
            ranges: {
                start: Dates.format(value.start_date, DateFormat.DATE_01),
                end: Dates.format(value.finish_date, DateFormat.DATE_01),
            },
        };
        this.lockedFacesService.getAllNucleooh(params).subscribe({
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
}
