/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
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
import { InvianProgressBarComponent } from '@invian/components/progress-bar/progress-bar.component';
import { InvianProgressDateComponent } from '@invian/components/progress-date/progress-date.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { ServiceId } from '@shared/models/services.model';
import { CampaignsServicesService } from '@shared/services/campaigns/services/services.service';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'task-status-campaigns-request',
    templateUrl: './campaigns-request.component.html',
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
        InvianTableComponent,
        InvianProgressDateComponent,
        InvianProgressBarComponent,
    ],
})
export class CampaignsRequestComponent implements OnChanges {
    public sort: Sort = { active: 'id', direction: SortDirection.DESC };

    public serviceParams: ServiceParams = {
        route: 'campaigns/services',
        params: {
            fields: ['id', 'campaign', 'summary', 'status'],
            contains: { fields: ['campaign.name'] },
            services: ServiceId.TASK,
        },
    };

    public columns: Columns[] = [
        {
            header: { key: 'status', label: 'status.label' },
            cell: 'status',
            type: 'status',
            sortable: false,
            hide: { label: 'status.label', visible: true },
        },
        {
            header: { key: 'campaign.responsable.name', label: 'responsible.label' },
            cell: 'campaign.responsable.name',
            type: 'avatar',
            sortable: true,
            hide: { label: 'responsible.label', visible: true },
            settings: {
                tooltip: (row) => {
                    return row.campaign.responsable
                        ? row.campaign.responsable.name + ' ' + row.campaign.responsable.lastname
                        : 'Invian';
                },
                avatar: (row) => {
                    if (row.campaign.responsable) {
                        return {
                            id: row.campaign.responsable.id,
                            name: row.campaign.responsable.name,
                            lastname: row.campaign.responsable.lastname,
                            avatar_url:
                                row.campaign.responsable.avatar_url === 'invian-sources/images/profile.png'
                                    ? undefined
                                    : row.campaign.responsable.avatar_url,
                        };
                    } else {
                        return {
                            id: 0,
                            name: 'Invian',
                        };
                    }
                },
            },
        },
        {
            header: { key: 'campaign.name', label: 'campaign.label' },
            cell: 'campaign.name',
            type: 'text',
            sortable: true,
            hide: { label: 'campaign.label', visible: true },
        },
        {
            header: { key: 'campaign.advertiser.name', label: 'advertiser.label' },
            cell: 'campaign.advertiser.name',
            type: 'text',
            sortable: true,
            hide: { label: 'advertiser.label', visible: true },
        },
        {
            header: { key: 'campaign.start_date', label: 'range_dates.label' },
            cell: 'campaign.start_date',
            type: 'template',
            sortable: true,
            hide: { label: 'range_dates.label', visible: true },
        },
        {
            header: { key: 'campaign.total_faces', label: 'faces.total' },
            cell: 'campaign.total_faces',
            type: 'text',
            sortable: true,
            hide: { label: 'faces.total', visible: true },
        },
        {
            header: { key: 'summary.total', label: 'work_orders.total' },
            cell: 'summary.total',
            type: 'text',
            sortable: true,
            hide: { label: 'work_orders.total', visible: true },
        },
        {
            header: { key: 'summary.finalized', label: 'advance.label' },
            cell: 'summary.finalized',
            type: 'template',
            sortable: false,
            hide: { label: 'advance.label', visible: true },
        },
        {
            header: { key: 'options', label: '' },
            cell: 'options',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    @Input() search?: string | null = null;
    @Input() rangeDate: DateRange<Date> | null = null;

    @Output() loadData = new EventEmitter<number>();

    /**
     * Constructor
     */
    constructor(
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private campaignsServicesService: CampaignsServicesService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['search']?.currentValue !== changes['search']?.previousValue) {
            this.serviceParams = cloneDeep(
                set(this.serviceParams, 'params.contains.text', changes['search']?.currentValue)
            );
        }

        if (changes['rangeDate']?.currentValue) {
            const range: DateRange<Date> = changes['rangeDate']?.currentValue;
            this.serviceParams = cloneDeep(
                set(this.serviceParams, 'params.ranges', {
                    start: Dates.format(range.start, 'DATE_01'),
                    end: Dates.format(range.end, 'DATE_01'),
                })
            );
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private cancelRequest(id: number): void {
        const params = {
            status: 'cancelled',
        };
        this.campaignsServicesService.editCampaignRequest(id, params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public openDialogToConfirm(row: any): void {
        this.invianConfirmation
            .delete({
                title: 'work_orders.cancel',
                template: [
                    {
                        label: 'span',
                        text: 'work_orders.cancel_confirmation',
                        translation_values: {
                            pending: row.summary.pending,
                            name: row.campaign.name,
                        },
                    },
                ],
                icon: {
                    show: true,
                    name: 'heroicons_outline:exclamation-triangle',
                    color: 'warn',
                },
                actions: {
                    confirm: { show: true, label: 'accept.label', color: 'warn' },
                    cancel: { show: true, label: 'cancel.label' },
                },
                dismissible: true,
            })
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    this.cancelRequest(row.id);
                }
            });
    }
}
