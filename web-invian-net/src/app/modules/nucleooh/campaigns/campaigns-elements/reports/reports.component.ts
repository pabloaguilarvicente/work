import { Clipboard } from '@angular/cdk/clipboard';
import { NgClass } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Files } from '@invian/components/media-files/media-files.models';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { EmailDialogComponent } from '@modules/nucleooh/campaigns/campaigns-elements/reports/email-dialog/email-dialog.component';
import { Campaign, CampaignReport, NucleoohStepTab } from '@modules/nucleooh/campaigns/campaigns.models';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'campaigns-reports',
    templateUrl: './reports.component.html',
    imports: [
        NgClass,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        MatMenuModule,
        TranslateModule,
        InvianFileSizesPipe,
        InvianFileDecorationPipe,
        InvianTableComponent,
    ],
})
export class ReportsComponent implements OnInit {
    public reportsLength = 0;

    @Input() campaign: Campaign | null = null;
    @Input() mode: 'create' | 'update' = 'create';

    @Output() fullfilled = new EventEmitter<NucleoohStepTab>();

    public columns: Columns[] = [
        {
            header: { key: 'created_by', label: 'created_by.label' },
            cell: 'created_by.avatar_url',
            type: 'avatar',
            sortable: false,
            hide: { label: 'created_by.label', visible: true },
            settings: {
                tooltip: (row) => {
                    return row.created_by ? row.created_by.name + ' ' + row.created_by.lastname : 'Invian';
                },
                avatar: (row) => {
                    if (row.created_by) {
                        return {
                            id: row.created_by.id,
                            name: row.created_by.name,
                            lastname: row.created_by.lastname,
                            avatar_url:
                                row.created_by.avatar_url === 'invian-sources/images/profile.png'
                                    ? undefined
                                    : row.created_by.avatar_url,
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
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'template', label: 'template.label' },
            cell: 'template.name',
            type: 'text',
            sortable: true,
            hide: { label: 'template.label', visible: true },
        },
        {
            header: { key: 'service.name', label: 'service.label' },
            cell: 'service.name',
            type: 'text',
            sortable: true,
            hide: { label: 'service.label', visible: true },
        },

        {
            header: { key: 'campaign', label: 'campaign.label' },
            cell: 'campaign.name',
            type: 'text',
            sortable: true,
            hide: { label: 'campaign.label', visible: true },
        },
        {
            header: { key: 'type', label: 'type.label' },
            cell: 'type',
            type: 'template',
            sortable: true,
            hide: { label: 'type.label', visible: true },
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

    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };

    public serviceParams: ServiceParams = {
        route: 'nucleooh/advertisers/reports',
        params: {
            fields: [
                'status',
                'created_by',
                'name',
                'template',
                'service',
                'advertiser',
                'campaign',
                'type',
                'created_at',
                'id',
                'size',
                'is_published',
                'url',
            ],
            sort: {
                [this.sort.active]: this.sort.direction,
            },
            paginate: false,
        },
    };

    constructor(
        private clipboard: Clipboard,
        private translateService: TranslateService,
        private matDialog: MatDialog,
        private invianMessages: InvianMessagesService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hook methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        if (!this.campaign?.id) return;
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.campaigns', this.campaign.id));
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public emitFullfilled() {
        this.fullfilled.emit({
            resultLength: this.reportsLength,
            index: 'reports',
        });
    }

    public copyToClipboard(row: CampaignReport) {
        this.clipboard.copy(this.reportToString(row));
        this.invianMessages.success('copy_to_clipboard.copied');
    }

    public openFile(row: CampaignReport) {
        if (!row.url) return;
        Files.open(BaseUrl.format(row.url));
    }

    public openSenEmailDialog(row: CampaignReport) {
        if (!this.campaign) return;

        this.matDialog.open(EmailDialogComponent, {
            data: {
                reportId: row.id,
                campaign: this.campaign,
            },
            width: '100%',
            maxWidth: '600px',
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private reportToString(report: CampaignReport): string {
        let text = `*${this.translateService.instant('report.label')}*\n`;

        if (report.campaign) {
            text += `${this.translateService.instant('campaign.label')}: `;
            text += `${report.campaign.name} \n`;
        }

        if (report.name) {
            text += `${this.translateService.instant('name.label')}: `;
            text += `${report.name} \n`;
        }

        if (report.created_by) {
            text += `${this.translateService.instant('created_by.label')}: `;
            text += `${report.created_by.name} ${report.created_by.lastname} \n`;
        }

        if (report.service) {
            text += `${this.translateService.instant('service.label')}: `;
            text += `${report.service.name} \n`;
        }

        if (report.advertiser) {
            text += `${this.translateService.instant('advertiser.label')}: `;
            text += `${report.advertiser.name} \n`;
        }

        if (report.url) {
            text += `URL: ${BaseUrl.format(report.url)} \n`;
        }

        if (report.type) {
            text += `${this.translateService.instant('type.label')}: `;
            text += `${report.type} \n`;
        }

        if (report.created_at) {
            text += `${this.translateService.instant('created_date.label')}: `;
            text += `${Dates.format(report.created_at, DateFormat.DATETIME_06)} \n`;
        }

        return text;
    }

    private getSort(sort: Sort) {
        this.sort = sort;
    }
}
