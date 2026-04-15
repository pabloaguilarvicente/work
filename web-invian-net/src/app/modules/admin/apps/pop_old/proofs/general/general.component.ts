/* eslint-disable @typescript-eslint/no-explicit-any */
import { LowerCasePipe, NgClass } from '@angular/common';
import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { Columns } from '@invian/components/table/table.models';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { ITableSelectedLicences } from '@modules/admin/apps/pop/files/files-table/files-table.model';
import {
    PopBoardExportComponent,
    SelectedItemsExportData,
} from '@modules/admin/apps/pop_old/proofs/board/export/export.component';
import { FilesFiltersComponent } from '@modules/admin/apps/pop_old/proofs/general/files-filters/files-filters.component';
import { FilesTableComponent } from '@modules/admin/apps/pop_old/proofs/general/files-table/files-table.component';
import { PopV1Filters } from '@modules/admin/apps/pop_old/proofs/general/proof-general.model';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'app-general',
    templateUrl: './general.component.html',
    imports: [
        LowerCasePipe,
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        TranslateModule,
        InvianSearchOptionComponent,
        InvianBreadCrumbComponent,
        InvianNumbersPipe,
        FilesFiltersComponent,
        FilesTableComponent,
    ],
})
export class PopV1GeneralComponent {
    public selectedLicences!: ITableSelectedLicences;

    public columns: Columns[] = [
        {
            header: { key: 'check', label: '' },
            cell: 'check',
            type: 'template',
            sortable: false,
            hide: { label: '', visible: true },
        },
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'type_face.name', label: 'face_type.label' },
            cell: 'type_face.name',
            type: 'text',
            sortable: true,
            hide: { label: 'face_type.label', visible: true },
        },
        {
            header: { key: 'city.name', label: 'city.label' },
            cell: 'city.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit_type.label', visible: true },
        },
        {
            header: { key: 'id', label: '' },
            cell: 'photo',
            type: 'template',
            sortable: false,
            hide: { label: '', visible: true },
        },
    ];
    public filters!: PopV1Filters;
    public loading = {
        table: true,
        export: false,
    };
    public resultsLength = 0;
    public search: string | null = null;
    public totalFilesSelected = 0;

    public campaignData: Campaign | null = null;

    /**
     * constructor
     */
    constructor(
        private matDialog: MatDialog,
        private router: Router
    ) {}

    // --------------------------------------------------------------------------------------------
    // @ Private methods
    // --------------------------------------------------------------------------------------------

    private transformDataToExport(): any[] {
        // Transform data to export
        const newData: any[] = [];

        Array.from(Object.values(this.selectedLicences)).forEach((proof: any) => {
            const item = {
                unit: {
                    id: proof.unit.id,
                    name: proof.unit.name,
                    address: proof.unit?.address,
                    city: proof.unit?.city,
                    coordinates: proof.unit?.coordinates,
                    type_element: proof.unit.type_element,
                    face: {
                        id: proof.unit.face?.id,
                        type: {
                            id: proof.unit.face?.type.id,
                            name: proof.unit.face?.type.name,
                        },
                        image_url: proof.unit.face?.image_url,
                        measure: {
                            id: proof.unit.face?.measure!.id,
                            width: proof.unit.face?.measure!.width,
                            height: proof.unit.face?.measure!.height,
                            unit: proof.unit.face?.measure!.unit,
                        },
                    },
                    type: {
                        id: proof.unit.type?.id,
                        name: proof.unit.type?.name,
                    },
                },
                files: proof.files.map((file: any) => {
                    return {
                        captured: {
                            date: Dates.format(file.captured_at, DateFormat.DATETIME_01),
                            timestamp: Dates.format(file.captured_at, DateFormat.DATETIME_01),
                        },
                        path: file.path ? BaseUrl.format(file.path) : '',
                        art: file.art,
                    };
                }),
            };

            newData.push(item);
        });

        return newData;
    }

    // --------------------------------------------------------------------------------------------
    // @ Public methods
    // --------------------------------------------------------------------------------------------

    public addProof(): void {
        this.router.navigate(['/apps/pop_v1/proofs/general/details']);
    }

    public getSearch(value: string | null): void {
        this.search = value;
    }

    public onGetSelectedLicences(licences: ITableSelectedLicences): void {
        this.selectedLicences = licences;
        this.totalFilesSelected = Object.values(licences).reduce((accumulator, licence) => {
            return accumulator + licence.files.length;
        }, 0);
    }

    public onCampaignChange(campaign: Campaign | null): void {
        this.campaignData = campaign;
    }

    public onSelectionChange(filters: any): void {
        this.filters = filters;
    }

    public openDialogToExport(): void {
        const data = {
            template: this.filters.template,
            campaign: this.campaignData,
            rangeDate: {
                start: new Date(this.filters['start'] + DateFormat.START_HOUR),
                end: new Date(this.filters['end'] + DateFormat.END_HOUR),
            },
            selected: this.transformDataToExport(),
        } as SelectedItemsExportData;

        this.matDialog.open(PopBoardExportComponent, {
            width: '100%',
            maxWidth: '540px',
            autoFocus: false,
            data: data,
        });
    }
}
