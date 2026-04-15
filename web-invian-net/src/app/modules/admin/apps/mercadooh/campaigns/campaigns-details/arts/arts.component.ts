/* eslint-disable @typescript-eslint/no-explicit-any */
import { Clipboard } from '@angular/cdk/clipboard';
import { NgClass, NgTemplateOutlet } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { Files, FileTypes } from '@invian/components/media-files/media-files.models';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { ArtDetailsComponent } from '@modules/admin/apps/mercadooh/campaigns/campaigns-details/arts/art-details/art-details.component';
import { ArtService } from '@modules/admin/apps/mercadooh/campaigns/campaigns-details/arts/arts.service';
import { StepTab } from '@modules/admin/apps/mercadooh/campaigns/mercadooh-campaigns';
import { MercadoohService } from '@modules/admin/apps/mercadooh/mercadooh.service';
import { Art } from '@modules/admin/cms/arts/arts.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ArtRejectDialogComponent } from '@shared/components/art-reject-dialog/arts-reject-dialog.component';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, ServiceParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'campaign-arts',
    templateUrl: './arts.component.html',
    imports: [
        NgTemplateOutlet,
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatMenuModule,
        TranslateModule,
        InvianFileSizesPipe,
        InvianFileDecorationPipe,
        InvianDurationPipe,
        InvianMediaFilesComponent,
        InvianTableComponent,
    ],
})
export class ArtsComponent implements OnChanges {
    @Input() campaign?: any;
    @Output() fullfilled = new EventEmitter<StepTab<number>>();

    public loading = true;
    private artsLength = 0;
    public fileTypes: typeof FileTypes = FileTypes;
    public viewMode: 'grid' | 'list' = 'grid';
    private search: string | null = '';

    public skeleton = new Array(10).fill(0);

    public serviceParams: ServiceParams = {
        route: 'mercadooh/custom/arts/temporary',
        params: {
            contains: { fields: ['id', 'campaign.art.name'] },
            mercadooh_campaigns: 0,
            status: ['pending', 'rejected', 'approved'],
        },
    };

    public dataSource: any[] = [];

    private params: any = {};

    public columns: Columns[] = [
        {
            header: { key: 'row.campaign.art.path', label: 'file.label' },
            cell: 'row.campaign.art.path',
            type: 'template',
            sortable: false,
            hide: { label: 'file.label', visible: true },
        },
        {
            header: { key: 'campaign.art.media_id', label: 'code.label' },
            cell: 'campaign.art.media_id',
            type: 'text',
            sortable: false,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'campaign.art.name', label: 'name.label' },
            cell: 'campaign.art.name',
            type: 'text',
            sortable: false,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'campaign.art.type', label: 'type.label' },
            cell: 'campaign.art.type',
            type: 'template',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'campaign.art.size', label: 'size.label' },
            cell: 'campaign.art.size',
            type: 'template',
            sortable: false,
            hide: { label: 'size.label', visible: true },
        },
        {
            header: { key: 'details', label: 'details.label' },
            cell: '',
            type: 'template',
            sortable: false,
            hide: { label: 'details.label', visible: true },
        },
        {
            header: { key: 'campaign.art.status', label: 'status.label' },
            cell: 'campaign.art.status',
            type: 'template',
            sortable: false,
            hide: { label: 'status.label', visible: true },
        },
        {
            header: { key: 'options', label: '' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];
    public sort: Sort = { active: 'id', direction: SortDirection.DESC };

    /**
     * constructor
     */
    constructor(
        private matDialog: MatDialog,
        private mercadoohService: MercadoohService,
        private invianMessages: InvianMessagesService,
        private ArtService: ArtService,
        private clipboard: Clipboard,
        private invianConfirmation: InvianConfirmationService,
        private translationService: TranslateService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['campaign'].currentValue) {
            this.serviceParams = cloneDeep(
                set(this.serviceParams, 'params.mercadooh_campaigns', changes['campaign'].currentValue.id)
            );
            this.getArts();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private emitFullfilled(direction: 'next' | 'back' | 'stay'): void {
        this.fullfilled.emit({
            value: this.artsLength,
            index: 2,
            direction,
        });
    }

    private getParams(): QueryParams {
        const queryParams = {
            fields: ['id', 'campaign.art', 'campaign.licence'],
            contains: {
                fields: ['id', 'campaign.art.name'],
                text: this.search,
            },
            sort: { [this.sort.active || 'created_at']: this.sort.direction || SortDirection.DESC },
            paginate: false,
            status: ['pending', 'approved', 'rejected'],
            mercadooh_campaigns: this.campaign.id,
        };

        return setParams(queryParams, this.params);
    }

    private getArts(): void {
        this.loading = true;
        this.mercadoohService.getLicencesArts(this.getParams()).subscribe({
            next: (response) => {
                this.dataSource = response.data;
                this.artsLength = response.data.length;
                this.emitFullfilled('stay');
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private art2String(obj: any): string {
        let texto = '';
        if (!this.campaign) return '';
        texto += `${this.translationService.instant('campaign.label')}: ${this.campaign.name}\n`;
        texto += `${this.translationService.instant('art.label')}: ${obj.campaign.art.name}\n`;

        if (obj.campaign.art.media_id) {
            texto += `${this.translationService.instant('code.label')}: ${obj.campaign.art.media_id}\n`;
        }

        if (obj.campaign.art.type) {
            texto += `${this.translationService.instant('type.label')}: ${this.translationService.instant(
                obj.campaign.art.type + '.label'
            )}\n`;
        }

        if (obj.campaign.art.path) {
            texto += `URL: ${BaseUrl.format(obj.campaign.art.path)}\n`;
        }

        if (obj.size) {
            texto += `${this.translationService.instant('size.label')}: ${Files.transformSize(
                obj.campaign.art.size
            )}\n`;
        }

        return texto;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSort(value: Sort): void {
        this.sort.active = value.active;
        this.sort.direction = value.direction;
        this.getArts();
    }

    public openDialog(row: any) {
        this.matDialog.open(ArtDetailsComponent, {
            width: '100%',
            maxWidth: '475px',
            data: row,
        });
    }

    public copyToClipboard(data: Art): void {
        if (!data) return;
        const texto = this.art2String(data);
        this.invianMessages.success('copy_to_clipboard.copied');
        this.clipboard.copy(texto);
    }

    public updateArtsTemporary(element: any, status: string): void {
        element.loading = true;

        const params = {
            status: status,
            observation: null,
        };

        if (status === 'approved') {
            this.invianConfirmation
                .ensureAction()
                .afterClosed()
                .subscribe((response) => {
                    if (response === 'confirmed') {
                        this.ArtService.editArtsTemporary(element.id, params).subscribe({
                            next: (response) => {
                                element.loading = false;
                                element.campaign.art.status = response.data.status;
                            },
                            error: () => {
                                element.loading = false;
                            },
                        });
                    }
                });
        }

        if (status === 'rejected') {
            const dialogRef = this.matDialog.open(ArtRejectDialogComponent, {
                width: '100%',
                maxWidth: '512px',
                panelClass: 'p-0-dialog',
                autoFocus: false,
            });
            dialogRef.afterClosed().subscribe((result) => {
                if (result && result !== '') {
                    params.observation = result;
                    this.ArtService.editArtsTemporary(element.id, params).subscribe({
                        next: (response) => {
                            element.loading = false;
                            element.campaign.art.status = response.data.status;
                        },
                        error: () => {
                            element.loading = false;
                        },
                    });
                } else {
                    element.loading = false;
                }
            });
        }
    }

    public download(row: any): void {
        if (!row?.campaign?.art?.path) return;

        let path = row.campaign.art.path;

        if (row.campaign.art.type === FileTypes.html) path = Files.htmlToZip(path);

        Files.download(BaseUrl.format(path), row.campaign.art.name);
    }
}
