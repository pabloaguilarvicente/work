/* eslint-disable @typescript-eslint/no-explicit-any */
import { Clipboard } from '@angular/cdk/clipboard';
import { CurrencyPipe, LowerCasePipe } from '@angular/common';
import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { InvianHideOptionComponent } from '@invian/components/filter-menu/hide-option-menu/hide-option-menu.component';
import { InvianOrderOptionComponent } from '@invian/components/filter-menu/order-option-menu/order-option-menu.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianProgressBarComponent } from '@invian/components/progress-bar/progress-bar.component';
import { InvianProgressDateComponent } from '@invian/components/progress-date/progress-date.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { StatusHistoryDialogComponent } from '@modules/admin/apps/mercadooh/campaigns/campaigns-list/status-history-dialog/status-history-dialog.component';
import { MercadoohService } from '@modules/admin/apps/mercadooh/mercadooh.service';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { isAfter, isBefore, isSameDay } from 'date-fns';
import { cloneDeep, set } from 'lodash-es';
import { finalize } from 'rxjs';

@Component({
    selector: 'app-campaigns-list',
    templateUrl: './campaigns-list.component.html',
    imports: [
        MatProgressSpinnerModule,
        MatMenuModule,
        CurrencyPipe,
        LowerCasePipe,
        MatTooltipModule,
        MatIconModule,
        MatButtonModule,
        TranslateModule,
        InvianCallbackPipe,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianFilterDateComponent,
        InvianFilterSimpleMenusComponent,
        InvianOrderOptionComponent,
        InvianHideOptionComponent,
        InvianTableComponent,
        InvianProgressDateComponent,
        InvianProgressBarComponent,
        InvianNumbersPipe,
    ],
})
export class CampaignsListComponent {
    public resultsLength = 0;
    public campaignsLoading = new Map<number, boolean>();
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };

    public settingsStatusFilter: SelectorConfig = {
        fieldConfig: {
            value: 'key',
            labels: 'name',
        },
        dataSource: [
            {
                key: 'pending',
                name: 'pending.label',
            },
            {
                key: 'approved',
                name: 'approved.label',
            },
            {
                key: 'observed',
                name: 'observed.label',
            },
            {
                key: 'published',
                name: 'published.label',
            },
            {
                key: 'finalized',
                name: 'finalized.label',
            },
        ],
    };

    public columns: Columns[] = [
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
            settings: {
                tooltip: (row) => {
                    return row.description;
                },
            },
        },
        {
            header: { key: 'advertiser.name', label: 'advertiser.label' },
            cell: 'advertiser.name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
            settings: {
                tooltip: (row) => {
                    return row.advertiser.email;
                },
            },
        },
        {
            header: { key: 'range_dates', label: 'range_dates.label' },
            cell: 'start_date',
            type: 'template',
            sortable: false,
            hide: { label: 'range_dates.label', visible: true },
        },
        {
            header: { key: 'row.payment.transaction_id', label: 'payment.code' },
            cell: 'row.payment.transaction_id',
            type: 'template',
            sortable: true,
            hide: { label: 'payment.code', visible: true },
        },
        {
            header: { key: 'status', label: 'status.label' },
            cell: 'status',
            type: 'template',
            sortable: true,
            hide: { label: 'status.label', visible: true },
        },
        {
            header: { key: 'total.arts', label: 'arts.label' },
            cell: 'total.arts',
            type: 'template',
            sortable: false,
            hide: { label: 'arts.label', visible: true },
        },
        {
            header: { key: 'total.licences', label: 'faces.label' },
            cell: 'total.licences',
            type: 'text',
            sortable: true,
            hide: { label: 'faces.label', visible: true },
        },
        {
            header: { key: 'payment.amount', label: 'payment.total_amount' },
            cell: [{ value: 'payment.currency.code', after: ' ' }, { value: 'payment.amount' }],
            type: 'text',
            sortable: true,
            hide: { label: 'payment.total_amount', visible: true },
            settings: {
                tooltip: (row) => {
                    return row.payment.currency.code !== 'USD' ? '$' + row.payment.amount_usd : '';
                },
            },
        },
        {
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'payment.code', visible: true },
        },
        {
            header: { key: 'options', label: '' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public serviceParams: ServiceParams = {
        route: 'mercadooh/campaigns',
        params: {
            fields: [
                'id',
                'campaign_id',
                'name',
                'description',
                'advertiser',
                'start_date',
                'finish_date',
                'status',
                'payment',
                'total',
                'created_at',
            ],
            contains: { fields: ['name'] },
            ranges: undefined,
        },
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private invianMessages: InvianMessagesService,
        private clipboard: Clipboard,
        private translateService: TranslateService,
        private mercadoohService: MercadoohService,
        private matDialog: MatDialog
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    public onRangeDatesChange($event: any) {
        if (!$event) {
            this.serviceParams = cloneDeep(set(this.serviceParams, 'params.ranges', undefined));
        } else {
            this.serviceParams = cloneDeep(
                set(this.serviceParams, 'params.ranges', {
                    start: `${Dates.format($event.start, DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
                    end: `${Dates.format($event.end, DateFormat.DATETIME_01)}${Dates.getTimeZone()}`,
                })
            );
        }
    }

    public onSelectionChange(value: any): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.status', value?.key));
    }

    /**
     * Sort table
     * @param value : Sort - sort value
     */
    public getSort(value: Sort): void {
        this.sort = value;
    }

    /**
     * Get current columns of the table
     * @param value : Colums[] - columns of the table
     */
    public getColumns(value: Columns[]): void {
        this.columns = value;
    }

    public onSelectRow(campaign: Campaign): void {
        this.mercadoohService.campaignSelected = campaign;
        this.router.navigate([`/apps/mercadooh/campaigns/details/${campaign.id}`]);
    }

    public copyToClipboard(code: string): void {
        this.clipboard.copy(code);
        this.invianMessages.success('copy_to_clipboard.copied');
    }

    public getStatus(row: any) {
        const start = new Date(row.start_date + DateFormat.START_HOUR);
        const end = new Date(row.finish_date + DateFormat.END_HOUR);
        const current = new Date(Dates.format(new Date(), DateFormat.DATE_01) + DateFormat.START_HOUR);

        if (row.status === 'pending' && isAfter(current, start)) {
            row.status = 'finalized_time';
        }

        if (
            row.status === 'published' &&
            (isAfter(current, start) || isSameDay(current, start)) &&
            (isBefore(current, end) || isSameDay(current, end))
        ) {
            row.published_status = true;
        }

        return row.status;
    }

    public updateCampaign(row: any, status: string) {
        this.campaignsLoading.set(row.id, true);

        const params = {
            status: status,
        };

        this.mercadoohService.updateCampaign(row.id, params).subscribe({
            next: (response) => {
                this.campaignsLoading.set(row.id, false);

                this.invianMessages.success(response.message);

                this.serviceParams = cloneDeep(this.serviceParams);
            },
            error: () => {
                this.campaignsLoading.set(row.id, false);
            },
        });
    }

    public onCopy(data: Campaign): void {
        this.translateService
            .get([
                'services.mercadooh',
                'campaign.label',
                'name.label',
                'advertiser.label',
                'start_date.label',
                'end_date.label',
                'payment.total_amount',
                'status.label',
                `${data.status}.label`,
            ])
            .pipe(
                finalize(() => {
                    this.invianMessages.success('copy_to_clipboard.copied');
                })
            )
            .subscribe((resp: Record<string, string>) => {
                const message = [
                    `*${resp['services.mercadooh']} ${resp['campaign.label']}*\n`,
                    `${resp['name.label']}: ${data.name}\n`,
                    `${resp['advertiser.label']}: ${data.advertiser.name}\n`,
                    `${resp['start_date.label']}: ${data.start_date}\n`,
                    `${resp['end_date.label']}: ${data.finish_date}\n`,
                    `${resp['payment.total_amount']}: ${data.payment?.amount}\n`,
                    `${resp['status.label']}: ${resp[data.status + '.label']}\n`,
                ].join('');

                this.clipboard.copy(message);
            });
    }

    public openDialog(row: any, option: 'status_history'): void {
        switch (option) {
            case 'status_history':
                this.matDialog.open(StatusHistoryDialogComponent, {
                    data: row,
                });
                break;
        }
    }

    public getAdvance(temporary: number, total: number): number {
        if (temporary === 0) return 0;
        return (total / temporary) * 100;
    }

    public getStatusAdvance(temporary: number, total: number): 'pending' | 'partial' | 'total' | 'error' {
        if (temporary === 0) return 'pending';
        if (total === 0) return 'pending';
        if (total >= temporary) return 'total';
        return 'partial';
    }
}
