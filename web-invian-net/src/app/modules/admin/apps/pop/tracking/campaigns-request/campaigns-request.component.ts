import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianProgressBarComponent } from '@invian/components/progress-bar/progress-bar.component';
import { InvianProgressDateComponent } from '@invian/components/progress-date/progress-date.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { CampaignRequest } from '@modules/admin/apps/pop/tracking/campaigns-request/campaign-request.model';
import { TrackingService } from '@modules/admin/apps/pop/tracking/tracking.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { ServiceId } from '@shared/models/services.model';
import { CampaignsServicesService } from '@shared/services/campaigns/services/services.service';
import { cloneDeep, isEmpty, isUndefined, set, unset } from 'lodash-es';

interface Filters {
    advertisers?: number;
    created_by?: number[];
    responsables?: number;
}

@Component({
    selector: 'pop-tracking-campaigns-request',
    templateUrl: 'campaigns-request.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        TranslateModule,
        InvianTableComponent,
        InvianProgressDateComponent,
        InvianProgressBarComponent,
        InvianCallbackPipe,
    ],
})
export class CampaignsRequestComponent implements OnChanges {
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };

    public serviceParams: ServiceParams = {
        route: 'campaigns/services',
        params: {
            fields: ['id', 'campaign', 'summary', 'status', 'created_at'],
            contains: { fields: ['campaign.name'] },
            services: ServiceId.POP_V2,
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
            header: { key: 'campaign.responsable.name', label: 'sales_executive.label' },
            cell: 'campaign.responsable.name',
            type: 'avatar',
            sortable: true,
            hide: { label: 'sales_executive.label', visible: true },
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
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'created_date.label', visible: true },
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
            header: { key: 'summary.finalized', label: 'work_orders.finalizeds' },
            cell: 'summary.finalized',
            type: 'text',
            sortable: true,
            hide: { label: 'work_orders.finalizeds', visible: true },
        },
        {
            header: { key: 'advance', label: 'advance.label' },
            cell: 'advance',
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
    @Input() filters?: Filters = {};

    @Output() loadData = new EventEmitter<number>();

    /**
     * Constructor
     */
    constructor(
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private campaignsServicesService: CampaignsServicesService,
        private trackingService: TrackingService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if ('search' in changes) {
            this.serviceParams = cloneDeep(
                set(this.serviceParams, 'params.contains.text', changes['search']?.currentValue)
            );
        }

        if ('rangeDate' in changes && changes['rangeDate']?.currentValue) {
            const range: DateRange<Date> = changes['rangeDate']?.currentValue;
            this.serviceParams = cloneDeep(
                set(this.serviceParams, 'params.ranges', {
                    start: Dates.format(range.start, 'DATE_01'),
                    end: Dates.format(range.end, 'DATE_01'),
                })
            );
        }

        if ('filters' in changes) {
            this.applyFilters(changes['filters']?.currentValue);
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private applyFilters(filters: Filters): void {
        let updatedParams = cloneDeep(this.serviceParams);

        // Filtro de anunciantes
        if (filters?.advertisers) {
            updatedParams = set(updatedParams, 'params.advertisers', filters.advertisers);
        } else {
            unset(updatedParams, 'params.advertisers');
        }

        // Filtro de creadores
        if (!isEmpty(filters?.created_by)) {
            updatedParams = set(updatedParams, 'params.created_by', filters.created_by);
        } else {
            unset(updatedParams, 'params.created_by');
        }

        // Filtro de ejecutivo de ventas
        if (filters?.responsables) {
            updatedParams = set(updatedParams, 'params.responsables', filters.responsables);
        } else {
            unset(updatedParams, 'params.responsables');
        }

        this.serviceParams = updatedParams;
    }

    private cancelRequest(id: number): void {
        const params = {
            status: 'cancelled',
        };
        this.campaignsServicesService.editCampaignRequest(id, params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.serviceParams = cloneDeep(this.serviceParams);
                this.trackingService.updateLists.next();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getAdvance(data: CampaignRequest): number {
        if (
            isUndefined(data.summary?.finalized) ||
            data.summary?.finalized === 0 ||
            isUndefined(data.summary?.total) ||
            data.summary?.total === 0
        )
            return 0;

        return (data.summary?.finalized / data.summary?.total) * 100;
    }

    public openDialogToConfirm(row: CampaignRequest): void {
        this.invianConfirmation
            .delete({
                title: 'work_orders.cancel',
                template: [
                    {
                        label: 'span',
                        text: 'work_orders.cancel_confirmation',
                        translation_values: {
                            pending: row.summary?.pending ?? 0,
                            name: row.campaign?.name,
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
