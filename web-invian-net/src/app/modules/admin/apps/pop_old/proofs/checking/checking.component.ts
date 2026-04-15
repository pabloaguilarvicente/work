/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTabChangeEvent, MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { DateRange } from '@invian/pipes/dates/dates.models';
import {
    PopBoardExportComponent,
    SelectedItemsExportData,
} from '@modules/admin/apps/pop_old/proofs/board/export/export.component';
import { CampaignsComponent } from '@modules/admin/apps/pop_old/proofs/checking/campaigns/campaigns.component';
import {
    CheckingLicence,
    CheckingProofLicence,
    ProofImage,
} from '@modules/admin/apps/pop_old/proofs/checking/proof-checking.model';
import { UnitsComponent } from '@modules/admin/apps/pop_old/proofs/checking/units/units.component';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { TranslateModule } from '@ngx-translate/core';
import { set } from 'lodash-es';

export interface SelectionProofChecking {
    licence: CheckingLicence | CheckingProofLicence;
    images: ProofImage[];
}

export interface LimitedPagination {
    offset: number;
    total: number;
}
@Component({
    selector: 'pop-v1-proofs-checking',
    templateUrl: './checking.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatTooltipModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatTabsModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        CampaignsComponent,
        UnitsComponent,
    ],
})
export class PopV1CheckingComponent {
    /**
     * Index of the selected tab
     * 0: Campaigns
     * 1: Units
     */
    public selectedTab = 0;

    /**
     * Search value
     */
    private _search: Record<'campaigns' | 'units', string | null> = {
        campaigns: null,
        units: null,
    };

    /**
     * Loading value
     */
    public loading: Record<string, boolean> = {
        export: false,
    };

    private _selectedItems: Record<'campaigns' | 'units', Map<number, SelectionProofChecking>> = {
        campaigns: new Map(),
        units: new Map(),
    };

    public exportData: SelectedItemsExportData = {
        selected: [],
        responsable: '',
        template: 0,
        campaign: null,
        segment: null,
        rangeDate: {
            start: new Date(),
            end: new Date(),
        },
    };

    constructor(private matDialog: MatDialog) {}

    public get selectedItems(): Map<number, SelectionProofChecking> {
        switch (this.selectedTab) {
            case 0:
                return this._selectedItems.campaigns;
            case 1:
                return this._selectedItems.units;
        }
        return new Map();
    }

    public set selectedItems(value: SelectionProofChecking) {
        switch (this.selectedTab) {
            case 0:
                if (value.images.length === 0) {
                    this._selectedItems.campaigns.delete(value.licence.id);
                    return;
                }
                this._selectedItems.campaigns.set(value.licence.id, value);
                break;
            case 1:
                if (value.images.length === 0) {
                    this._selectedItems.units.delete(value.licence.id);
                    return;
                }
                this._selectedItems.units.set(value.licence.id, value);
                break;
        }
    }

    public onSelectionChange(value: any): void {
        this.selectedItems = value;
    }

    public onCampaignChange(value: Campaign | null): void {
        set(this.exportData, 'campaign', value);
    }

    public onTemplateChange(value: number | null): void {
        set(this.exportData, 'template', value);
    }

    public onRangeDateChange(value: DateRange<Date> | null): void {
        set(this.exportData, 'rangeDate', value);
    }

    public get search(): string | null {
        switch (this.selectedTab) {
            case 0:
                return this._search.campaigns;
            case 1:
                return this._search.units;
        }
        return null;
    }

    /**
     * Search a value
     * @param value : string | null
     */
    public getSearch(value: string | null): void {
        switch (this.selectedTab) {
            case 0:
                this._search.campaigns = value;
                break;
            case 1:
                this._search.units = value;
                break;
        }
    }

    public openDialogToExport(): void {
        // Open dialog to export

        this.matDialog.open(PopBoardExportComponent, {
            data: {
                selected: this.transformDataToExport(),
                campaign: this.exportData.campaign,
                responsable: this.exportData.responsable,
                template: this.exportData.template,
                segment: this.exportData.segment,
                rangeDate: this.exportData.rangeDate,
            } as SelectedItemsExportData,
            width: '100%',
            maxWidth: '540px',
            autoFocus: false,
        });
    }

    private transformDataToExport(): any[] {
        // Transform data to export
        const newData: any[] = [];
        Array.from(this.selectedItems.values()).forEach((item) => {
            const files = item.images.map((image) => {
                return {
                    art: image.art,
                    captured: image.captured,
                    id: image.id,
                    path: image.path,
                };
            });

            newData.push({
                unit: {
                    ...item.licence.unit,
                    city: item.licence.city,
                    type: item.licence.unit.type_unit,
                    face: {
                        ...item.licence.face,
                        type: item.licence.face.type_face,
                    },
                },
                files: files,
            });
        });

        return newData;
    }

    public onTabChange(event: MatTabChangeEvent): void {
        this.selectedTab = event.index;
        this.exportData = {
            selected: [],
            responsable: '',
            template: 0,
            campaign: null,
            segment: null,
            rangeDate: undefined,
        };
        this._selectedItems = {
            campaigns: new Map(),
            units: new Map(),
        };
    }
}
