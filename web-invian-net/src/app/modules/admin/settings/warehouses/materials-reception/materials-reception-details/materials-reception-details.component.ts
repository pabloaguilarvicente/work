import { Clipboard } from '@angular/cdk/clipboard';
import { NgClass } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute } from '@angular/router';
import { InvianCreatorUpdaterInfoComponent } from '@invian/components/creator-updater-info/creator-updater-info.component';
import { CreatorUpdaterMap } from '@invian/components/creator-updater-info/creator-updater-info.model';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { Files } from '@invian/components/media-files/media-files.models';
import { InvianProgressBarComponent } from '@invian/components/progress-bar/progress-bar.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { InvianUserComponent } from '@invian/components/user/user.component';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { Duration } from '@invian/pipes/duration/duration.model';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { CampaignArt } from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.model';
import { CampaignsArtsService } from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.service';
import { CampaignsDistributionService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/campaigns-distribution.service';
import { CampaignFaceArtDates } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/distribution.model';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { CampaignsService } from '@modules/admin/cms/campaigns/campaigns.service';
import { TransactionsDialogComponent } from '@modules/admin/settings/warehouses/materials-reception/materials-reception-details/transactions-dialog/transactions-dialog.component';
import { TransactionMaterialDetail } from '@modules/admin/settings/warehouses/transactions/services/materials/materials-details/materials-details.model';
import { TransactionsMaterialsDetailsService } from '@modules/admin/settings/warehouses/transactions/services/materials/materials-details/materials-details.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';

@Component({
    selector: 'app-materials-reception-details',
    templateUrl: './materials-reception-details.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatMenuModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianDatesPipe,
        InvianCallbackPipe,
        InvianUserComponent,
        InvianCreatorUpdaterInfoComponent,
        InvianTableComponent,
        InvianMediaFilesComponent,
        InvianProgressBarComponent,
        InvianNumbersPipe,
    ],
})
export class MaterialsReceptionDetailsComponent implements OnInit {
    private id?: number;
    private campaignFacesArts: CampaignFaceArtDates[] = [];
    private transactionsMaterialsDetails: TransactionMaterialDetail[] = [];

    public campaign?: Campaign;
    public dataSource: CampaignArt[] = [];
    public artsMeasures = new Map<number, Set<string>>();
    public artsFaces = new Map<number, { static: number; digital: number }>();
    public artsTransactions = new Map<number, { in: number; out: number }>();

    public loading = {
        general: false,
        arts: false,
    };

    public columns: Columns[] = [
        {
            header: { key: 'status', label: 'status.label' },
            cell: 'status',
            type: 'template',
            sortable: false,
            hide: { label: 'status.label', visible: true },
        },
        {
            header: { key: 'art.path', label: 'art.label' },
            cell: 'art.path',
            type: 'template',
            sortable: false,
            hide: { label: 'art.label', visible: true },
        },
        {
            header: { key: 'art.media_id', label: 'code.label' },
            cell: 'art.media_id',
            type: 'text',
            sortable: true,
            hide: { label: 'code.label', visible: true },
        },
        {
            header: { key: 'art.name', label: 'name.label' },
            cell: 'art.name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'measures', label: 'measures.label' },
            cell: 'measures',
            type: 'template',
            sortable: false,
            hide: { label: 'measures.label', visible: true },
        },
        // {
        //     header: { key: 'faces_digital', label: 'faces.digital' },
        //     cell: 'faces_digital',
        //     type: 'template',
        //     sortable: false,
        //     hide: { label: 'faces.digital', visible: true },
        // },
        {
            header: { key: 'faces_static', label: 'faces.static' },
            cell: 'faces_static',
            type: 'template',
            sortable: false,
            hide: { label: 'faces.static', visible: true },
        },
        {
            header: { key: 'inbounds', label: 'inbounds.label' },
            cell: 'inbounds',
            type: 'template',
            sortable: false,
            hide: { label: 'inbounds.label', visible: true },
        },
        {
            header: { key: 'outbounds', label: 'outbounds.label' },
            cell: 'outbounds',
            type: 'template',
            sortable: false,
            hide: { label: 'outbounds.label', visible: true },
        },
        {
            header: { key: 'advance', label: 'advance.label' },
            cell: 'advance',
            type: 'template',
            sortable: true,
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

    /**
     * Constructor
     */
    constructor(
        private matDialog: MatDialog,
        private clipboard: Clipboard,
        private activatedRoute: ActivatedRoute,
        private translateService: TranslateService,
        private invianMessages: InvianMessagesService,
        private campaignsService: CampaignsService,
        private campaignsArtsService: CampaignsArtsService,
        private campaignDistributionService: CampaignsDistributionService,
        private transactionsMaterialsDetailsService: TransactionsMaterialsDetailsService
    ) {}

    ngOnInit(): void {
        this.activatedRoute.params.subscribe((params) => {
            if (!params['id']) return;

            this.id = parseInt(params['id']);

            this.getCampaign();
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getCampaign(): void {
        if (!this.id) return;

        this.loading.general = true;

        this.campaignsService.find(this.id).subscribe({
            next: (response) => {
                this.campaign = response.data;
                this.loading.general = false;

                this.getCampaignArts();
                this.getTransactionsMaterialsDetails();
            },
            error: () => {
                this.loading.general = false;
            },
        });
    }

    private getCampaignArts(): void {
        if (!this.id) return;

        this.loading.arts = true;

        const params = {
            fields: [],
            sort: { id: SortDirection.DESC },
            paginate: false,
            campaigns: this.id,
        };
        this.campaignsArtsService.get(params).subscribe({
            next: (response) => {
                this.dataSource = response.data;
                this.loading.arts = false;

                this.getCampaignDistributions();
            },
            error: () => {
                this.loading.arts = false;
            },
        });
    }

    private getCampaignDistributions(): void {
        if (!this.id) return;

        const params = {
            fields: [],
            sort: { id: SortDirection.DESC },
            paginate: false,
            campaigns: this.id,
        };
        this.campaignDistributionService.getAll(params).subscribe({
            next: (response) => {
                this.campaignFacesArts = response.data;

                this.setArtsMeasures();
                this.setArtsFaces();
            },
        });
    }

    private setArtsMeasures(): void {
        this.campaignFacesArts.forEach((item) => {
            const measures = this.artsMeasures.get(item.art.id) || new Set<string>();

            measures.add(`${item.face.measure.width} x ${item.face.measure.height} ${item.face.measure.unit}`);

            this.artsMeasures.set(item.art.id, measures);
        });
    }

    private setArtsFaces(): void {
        this.campaignFacesArts.forEach((item) => {
            const faces = this.artsFaces.get(item.art.id) || { static: 0, digital: 0 };

            faces.digital += item.face.type_element === 'digital' ? 1 : 0;
            faces.static += item.face.type_element === 'static' ? 1 : 0;

            this.artsFaces.set(item.art.id, faces);
        });
    }

    private getTransactionsMaterialsDetails(): void {
        if (!this.id) return;

        const params = {
            fields: [],
            sort: { id: SortDirection.DESC },
            paginate: false,
            campaigns: this.id,
        };

        this.transactionsMaterialsDetailsService.getAll(params).subscribe({
            next: (response) => {
                this.transactionsMaterialsDetails = response.data;

                this.setArtsTransactions();
            },
        });
    }

    private setArtsTransactions(): void {
        this.transactionsMaterialsDetails.forEach((item) => {
            const transactions = this.artsTransactions.get(item.art.id) || { in: 0, out: 0 };

            transactions.in += item.transaction.transactions_type === 'in' ? item.total : 0;
            transactions.out += item.transaction.transactions_type === 'out' ? item.total : 0;

            this.artsTransactions.set(item.art.id, transactions);
        });
    }

    // --------------------------------------------------------------------------------------------
    // @ Public methods
    // --------------------------------------------------------------------------------------------

    public getTimeInDays(start: string, end: string): string {
        return Duration.convertRangeToReadableTime(start, end, 1);
    }

    public getCreatorUpdater(value: Campaign): CreatorUpdaterMap {
        return {
            creator: {
                id: value.created_by,
                date: value.created_at,
            },
            updater: {
                id: value.updated_by,
                date: value.updated_at,
            },
        };
    }

    public getAdvance(inbound: number, outbound: number): number {
        if (inbound === 0) return 0;

        return (outbound / inbound) * 100;
    }

    public getStatus(inbound: number, outbound: number): string {
        if (outbound === 0) return 'pending';

        if (inbound > outbound) {
            return 'partial';
        }

        if (inbound === outbound) {
            return 'total';
        }

        return 'error';
    }

    public getColorByStatus(status: string, type: 'soft' | 'fill' | 'text' | 'circle'): string {
        switch (status) {
            case 'total':
                switch (type) {
                    case 'soft':
                        return 'bg-success-50 dark:bg-white dark:bg-opacity-5 border-success-500';
                    case 'fill':
                        return 'bg-success-500';
                    case 'text':
                        return 'text-success-500';
                    case 'circle':
                        return 'bg-success-500 shadow-success-500/50';
                    default:
                        return '';
                }
            case 'partial':
                switch (type) {
                    case 'soft':
                        return 'bg-warning-50 dark:bg-white dark:bg-opacity-5 border-warning-500';
                    case 'fill':
                        return 'bg-warning-500';
                    case 'text':
                        return 'text-warning-500';
                    case 'circle':
                        return 'bg-warning-500 shadow-warning-500/50';
                    default:
                        return '';
                }
            case 'pending':
                switch (type) {
                    case 'soft':
                        return 'bg-gray-50 dark:bg-white dark:bg-opacity-5 border-gray-500';
                    case 'fill':
                        return 'bg-gray-500';
                    case 'text':
                        return 'text-gray-500';
                    case 'circle':
                        return 'bg-gray-300 shadow-gray-500/50 dark:bg-gray-700';
                    default:
                        return '';
                }
            case 'error':
                switch (type) {
                    case 'soft':
                        return 'bg-error-50 dark:bg-white dark:bg-opacity-5 border-error-500';
                    case 'fill':
                        return 'bg-error-500';
                    case 'text':
                        return 'text-error-500';
                    case 'circle':
                        return 'bg-error-500 shadow-error-500/50';
                    default:
                        return '';
                }
            default:
                return '';
        }
    }

    public onSelectRow(data: CampaignArt): void {
        this.matDialog
            .open(TransactionsDialogComponent, {
                data: {
                    campaign: this.campaign,
                    art: data.art,
                    transactions: this.transactionsMaterialsDetails.filter((item) => item.art.id === data.art.id),
                },
                maxHeight: '90vh',
                autoFocus: false,
            })
            .afterClosed()
            .subscribe((result) => {
                if (result === 'deleted') {
                    this.getTransactionsMaterialsDetails();
                }
            });
    }

    public onCopy(data: CampaignArt): void {
        let text = '';

        const status = this.getStatus(
            this.artsTransactions.get(data.art.id)?.in ?? 0,
            this.artsTransactions.get(data.art.id)?.out ?? 0
        );

        this.translateService
            .get([
                'art.label',
                'code.label',
                'type.label',
                data.art.type + '.label',
                'size.label',
                'faces.label',
                'inbounds.label',
                'outbounds.label',
                'status.label',
                status + '.label',
            ])
            .subscribe((translations) => {
                text += `${translations['art.label']}: ${data.art.name}\n`;
                text += `${translations['code.label']}: ${data.art.media_id}\n`;
                text += `${translations['type.label']}: ${translations[data.art.type + '.label']}\n`;
                text += `URL: ${BaseUrl.format(data.art.path)}\n`;
                text += `${translations['size.label']}: ${Files.transformSize(data.art.size)}\n`;
                text += `${translations['faces.label']}: ${this.artsFaces.get(data.art.id) ?? 0}\n`;
                text += `${translations['inbounds.label']}: ${this.artsTransactions.get(data.art.id)?.in ?? 0}\n`;
                text += `${translations['outbounds.label']}: ${this.artsTransactions.get(data.art.id)?.out ?? 0}\n`;
                text += `${translations['status.label']}: ${translations[status + '.label']}\n`;
            });

        this.clipboard.copy(text);

        this.invianMessages.success('copy_to_clipboard.copied');
    }
}
