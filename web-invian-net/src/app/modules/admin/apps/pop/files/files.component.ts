import { LowerCasePipe, NgClass } from '@angular/common';
import { Component } from '@angular/core';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { ReportPreviewComponent } from '@modules/admin/apps/pop/files/dialogs/report-preview/report-preview.component';
import { FilesFiltersComponent } from '@modules/admin/apps/pop/files/files-filters/files-filters.component';
import { FilesTableComponent } from '@modules/admin/apps/pop/files/files-table/files-table.component';
import { ITableFileContent, ITableSelectedLicences } from '@modules/admin/apps/pop/files/files-table/files-table.model';
import { Filters } from '@modules/admin/apps/pop/files/files.model';
import { FilesService } from '@modules/admin/apps/pop/files/files.service';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { TranslateModule } from '@ngx-translate/core';
import { Report, ReportElement } from '@shared/services/reports/reports.model';

@Component({
    selector: 'app-files',
    templateUrl: 'files.component.html',
    imports: [
        NgClass,
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatBadgeModule,
        TranslateModule,
        FilesFiltersComponent,
        FilesTableComponent,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianNumbersPipe,
    ],
})
export class FilesComponent {
    private selectedLicences!: ITableSelectedLicences;
    public resultsLength = 0;
    public viewMode: 'grid' | 'list' = 'list';
    public filters!: Filters;
    public searchText: string | null = null;
    public totalFilesSelected = 0;

    /**
     * constructor
     */
    constructor(
        private matDialog: MatDialog,
        private router: Router,
        private filesService: FilesService
    ) {}

    // --------------------------------------------------------------------------------------------
    // @ Public methods
    // --------------------------------------------------------------------------------------------

    public onGetSelectedLicences(licences: ITableSelectedLicences): void {
        this.selectedLicences = licences;
        this.totalFilesSelected = Object.values(licences).reduce((accumulator, licence) => {
            return accumulator + licence.files.length;
        }, 0);
    }

    public goToAddFiles(): void {
        this.router.navigate(['/apps/pop/reports/details']);
    }

    public onSearch(text: string | null): void {
        this.searchText = text;
    }

    public onSelectionChange(filters: Filters): void {
        this.filters = filters;

        // Reset selected licences
        this.selectedLicences = {};
        this.totalFilesSelected = 0;
    }

    public async onReportPreview() {
        const data = await this.formatReportPreviewData(this.selectedLicences);
        this.openReportPreviewDialog(data);
    }

    // --------------------------------------------------------------------------------------------
    // @ Private methods
    // --------------------------------------------------------------------------------------------

    private openReportPreviewDialog(data: Report): void {
        this.matDialog.open(ReportPreviewComponent, {
            width: '95%',
            maxWidth: '600px',
            maxHeight: '90vh',
            disableClose: true,
            autoFocus: false,
            data: data,
        });
    }

    private async formatReportPreviewData(licences: ITableSelectedLicences): Promise<Report> {
        const template = this.filesService.template;
        let campaign: Campaign = {} as Campaign;

        if (this.filters.campaign) {
            campaign = this.filesService.campaign ?? ({} as Campaign);
        }

        const data = this.formatLicences(licences);

        return {
            reference: template?.reference,
            template: this.filters.template,
            actions: {
                email: {
                    subject: 'Asunto',
                    to: [],
                },
            },
            metadata: {
                timestamp: Dates.format(new Date(), DateFormat.DATETIME_01),
                title: '',
                campaign: {
                    id: campaign?.id,
                    name: campaign?.name,
                    description: campaign?.description,
                    start_date: campaign?.id
                        ? Dates.format(campaign?.start_date, DateFormat.DATE_01)
                        : this.filters.start,
                    finish_date: campaign?.id
                        ? Dates.format(campaign?.finish_date, DateFormat.DATE_01)
                        : this.filters.end,
                    advertiser: campaign?.advertiser,
                    period: `${this.filters.start} - ${this.filters.end}`,
                    responsable: campaign?.responsable,
                    contract_code: campaign?.contract_code,
                    operation: campaign?.operation,
                    created_by: campaign?.created_by,
                },
                faces: 1,
                responsable:
                    campaign?.id && campaign?.responsable
                        ? `${campaign?.responsable?.name} ${campaign?.responsable?.lastname}`
                        : '',
            },
            data: data,
        };
    }

    private formatLicences(licences: ITableSelectedLicences): ReportElement[] {
        return Object.values(licences).map((licence) => {
            return {
                unit: licence.unit,
                files: licence.files.map((file: ITableFileContent) => {
                    return {
                        id: file.id,
                        captured: {
                            timestamp: Dates.format(file.captured_at, DateFormat.DATETIME_01),
                            date: Dates.format(file.captured_at, DateFormat.DATE_01),
                        },
                        path: file.path,
                        duration: file.duration,
                        art: {
                            id: file.art.id,
                            name: file.art.name,
                            description: file.art.description,
                            media_id: file.art.media_id,
                            type: file.art.type,
                            path: file.art.path,
                            duration: file.art.duration,
                        },
                        instruction: {
                            id: file.instruction.id,
                            name: file.instruction.name,
                        },
                    };
                }),
            };
        });
    }
}
