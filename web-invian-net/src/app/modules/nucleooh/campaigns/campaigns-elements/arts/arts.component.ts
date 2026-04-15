/* eslint-disable @typescript-eslint/no-explicit-any */
import { Clipboard } from '@angular/cdk/clipboard';
import { AsyncPipe, NgClass, NgTemplateOutlet } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { FileTypes, Files } from '@invian/components/media-files/media-files.models';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Art, ArtFilters } from '@modules/admin/cms/arts/arts.model';
import { CampaignArt } from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.model';
import { Campaign, NucleoohStepTab } from '@modules/nucleooh/campaigns/campaigns.models';
import { NucleoohCampaignService } from '@modules/nucleooh/campaigns/nucleooh-campaigns.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ArtTypesDialogComponent } from '@shared/components/dialogs/art-types/art-types.component';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { PaginatedResponse } from '@shared/models/response.models';
import { PageSizeService } from '@shared/services/page-size.service';

@Component({
    selector: 'campaigns-arts',
    templateUrl: './arts.component.html',
    imports: [
        AsyncPipe,
        NgClass,
        NgTemplateOutlet,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatMenuModule,
        MatPaginatorModule,
        TranslateModule,
        InvianFileSizesPipe,
        InvianFileDecorationPipe,
        InvianDurationPipe,
        InvianMediaFilesComponent,
        InvianTableComponent,
    ],
})
export class ArtsComponent implements OnInit {
    @Input() campaign: Campaign | null = null;
    @Output() fullfilled = new EventEmitter<NucleoohStepTab>();

    private artsLength = 0;
    private params: ArtFilters = {};

    public loading = false;
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public viewMode: 'grid' | 'list' = 'grid';
    public dataSource: CampaignArt[] = [];
    public skeleton = new Array(8).fill(0);
    public fileTypes: typeof FileTypes = FileTypes;

    public columns: Columns[] = [
        {
            header: { key: 'art.path', label: 'art.label' },
            cell: 'art.path',
            type: 'template',
            sortable: false,
            hide: { label: 'file.label', visible: true },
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
            header: { key: 'art.type', label: 'type.label' },
            cell: 'art.type',
            type: 'template',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'art.size', label: 'size.label' },
            cell: 'art.size',
            type: 'template',
            sortable: false,
            hide: { label: 'size.label', visible: true },
        },
        {
            header: { key: 'art.duration', label: 'duration.label' },
            cell: 'art.duration',
            type: 'template',
            sortable: false,
            hide: { label: 'duration.label', visible: true },
        },
        {
            header: { key: 'art.origin', label: 'origin.label' },
            cell: 'art.origin',
            type: 'template',
            sortable: true,
            hide: { label: 'origin.label', visible: true },
        },
        {
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'created_date.label', visible: true },
        },
        {
            header: { key: 'options', label: '' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    /**
     * Constructor
     */
    constructor(
        private clipboard: Clipboard,
        private invianMessages: InvianMessagesService,
        private translateService: TranslateService,
        private nucleoohCampaignsService: NucleoohCampaignService,
        public pageSizeService: PageSizeService,
        private matDialog: MatDialog
    ) {}

    ngOnInit(): void {
        if (!this.campaign) return;
        this.getArts();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getArts(): void {
        this.loading = true;
        this.nucleoohCampaignsService.getCampaignsArts(this.getParams()).subscribe({
            next: (response) => {
                this.setArts(response);
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private getParams(): QueryParams {
        const queryParams = {
            fields: ['id', 'art', 'created_at'],
            contains: {
                fields: ['name'],
                text: '',
            },
            sort: { [this.sort.active || 'created_at']: this.sort.direction || SortDirection.DESC },
            paginate: false,
            campaigns: this.campaign?.id,
        };

        return setParams(queryParams, this.params);
    }

    private setArts(response: PaginatedResponse<CampaignArt[]>): void {
        this.dataSource = response.data;
        this.loading = false;
        this.artsLength = response.data.length;

        this.emitFullfilled();
    }

    /**
     * Emit fullfilled event
     * @param direction : 'next' | 'back' | 'stay'
     */
    private emitFullfilled(): void {
        this.fullfilled.emit({
            resultLength: this.artsLength,
            index: 'arts',
        });
    }

    private art2String(obj: Art): string {
        let texto = '';
        if (!this.campaign) return '';
        texto += `${this.translateService.instant('campaign.label')}: ${this.campaign.name}\n`;
        texto += `${this.translateService.instant('art.label')}: ${obj.name}\n`;

        if (obj.media_id) {
            texto += `${this.translateService.instant('code.label')}: ${obj.media_id}\n`;
        }

        if (obj.type) {
            texto += `${this.translateService.instant('type.label')}: ${this.translateService.instant(
                obj.type + '.label'
            )}\n`;
        }

        if (obj.path) {
            texto += `URL: ${BaseUrl.format(obj.path)}\n`;
        }

        if (obj.size) {
            texto += `${this.translateService.instant('size.label')}: ${Files.transformSize(obj.size)}\n`;
        }

        return texto;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Sort table
     * @param sort : Sort - sort object
     */
    public getSort(value: Sort): void {
        this.sort.active = value.active;
        this.sort.direction = value.direction;
        this.getArts();
    }

    public onPageChange(): void {
        this.getArts();
    }

    /***
     * Copy to clipboard
     */
    public copyToClipboard(data: Art): void {
        if (!data) return;
        const texto = this.art2String(data);
        this.invianMessages.success('copy_to_clipboard.copied');
        this.clipboard.copy(texto);
    }

    /**
     * Download file
     */
    public download(row: any): void {
        if (!row?.art?.path) return;

        let path = row.art.path;

        if (row.art.type === FileTypes.html) path = Files.htmlToZip(path);

        Files.download(BaseUrl.format(path), row.art.name);
    }

    public goToDetails(data: CampaignArt): void {
        if (data.art.type !== FileTypes.sequence && data.art.type !== FileTypes.carousel) return;

        this.matDialog.open(ArtTypesDialogComponent, {
            maxWidth: '900px',
            width: '100%',
            maxHeight: '90vh',
            data: {
                art: data.art,
                editable: false,
                type: 'nucleooh_art',
            },
            autoFocus: false,
        });
    }
}
