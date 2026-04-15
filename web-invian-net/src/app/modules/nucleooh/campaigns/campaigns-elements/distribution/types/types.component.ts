/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
import { NgClass, NgTemplateOutlet } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { FileTypes } from '@invian/components/media-files/media-files.models';
import { InvianPreviewArtInFaceComponent } from '@invian/components/preview-art-in-face/preview-art-in-face.component';
import { InvianPreviewerSelectorComponent } from '@invian/components/previewer-selector/previewer-selector.component';
import { PreviewConfig } from '@invian/components/previewer-selector/previewer-selector.model';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { CampaignArt } from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.model';
import { FaceGroupingType } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { UnitFacesService } from '@modules/admin/settings/inventory/faces/unit-faces.service';
import { Measure } from '@modules/admin/settings/inventory/measures/measures.model';
import { DistributionTypeResponse } from '@modules/nucleooh/campaigns/campaigns.models';
import { NucleoohCampaignService } from '@modules/nucleooh/campaigns/nucleooh-campaigns.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { cloneDeep, groupBy, map, mapValues, pick, set } from 'lodash-es';

@Component({
    selector: 'distribution-types',
    templateUrl: './types.component.html',
    standalone: true,
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        NgTemplateOutlet,
        MatTooltipModule,
        MatChipsModule,
        TranslateModule,
        InvianTableComponent,
        InvianMediaFilesComponent,
        InvianPreviewArtInFaceComponent,
        InvianPreviewerSelectorComponent,
        InvianCallbackPipe,
        InvianFileDecorationPipe,
        InvianDurationPipe,
        InvianFileSizesPipe,
        InvianNumbersPipe,
    ],
})
export class TypesComponent implements OnChanges {
    /**
     * Type of distribution to show
     */
    @Input() type: FaceGroupingType | null = null;
    /**
     * Campaign id
     */
    @Input() campaignId!: number;
    /**
     * List of assigned arts
     */
    @Input() arts: CampaignArt[] = [];

    /**
     * Indicates if the campaign is editable
     */
    @Input() editable = true;
    /**
     * View mode
     */
    @Input() viewMode: 'grid' | 'list' | 'preview' = 'list';

    public dataSource: DistributionTypeResponse[] = [];
    public loading = false;
    public fileTypes: typeof FileTypes = FileTypes;
    public artsBeingDeleted: Set<number> = new Set<number>();
    public expanded: Set<string> = new Set<string>();
    public selectedFace = 0;

    public previewConfig: PreviewConfig = {
        path: 'art.path',
        type: 'art.type',
        label: 'art.name',
    };

    public rowlessArts = new Map<string, CampaignArt[]>();
    public artsAmountPerRow = new Map<string, number[]>();

    public columns: Columns[] = [
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'template',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'total', label: 'total.label' },
            cell: 'total',
            type: 'text',
            sortable: true,
            hide: { label: 'total.label', visible: true },
        },

        {
            header: { key: 'arts', label: 'art.label' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'art.label', visible: true },
        },
    ];

    public sort: Sort = {
        active: 'unit.name',
        direction: SortDirection.ASC,
    };

    /**
     * Constructor
     */
    constructor(
        private nucleoohCampaignService: NucleoohCampaignService,
        private unitsFacesService: UnitFacesService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['type']?.currentValue && changes['type'].currentValue !== changes['type'].previousValue) {
            this.onDistributionTypeSelected(changes['type'].currentValue);
        }

        if (changes['arts']?.currentValue) {
            if (this.dataSource.length > 0) {
                const { distribution, rowlessArts } = this.getDistributionAndRowlessArts(
                    changes['arts'].currentValue,
                    this.dataSource
                );
                this.dataSource = distribution;
                this.rowlessArts = rowlessArts;
            }
        }
    }

    /**
     * It maps the distributed arts to their corresponding rows and calculates the
     * unassigned arts for each row to display these in the arts selector for each row.
     * @param campaignFaceArt : CampaignFaceArt[] - List of distribution of arts
     * @param campaignFaces : DistributionTypeResponse[] - List of row based on the distribution type
     * @returns
     */
    private getDistributionAndRowlessArts(
        campaignFaceArt: CampaignArt[],
        campaignFaces: DistributionTypeResponse[]
    ): { distribution: DistributionTypeResponse[]; rowlessArts: Map<string, CampaignArt[]> } {
        const artsGroupedByFaceId = groupBy(campaignFaceArt, 'face.id');

        const dataSource = mapValues(artsGroupedByFaceId, (group) => map(group, (obj) => pick(obj, ['id', 'art'])));

        const distribution: DistributionTypeResponse[] = [];
        const rowlessArts = new Map<string, CampaignArt[]>();

        // campaignFaces.forEach((campaignFace) => {
        //     const campaignFaceArts = dataSource[campaignFace.id ?? 0];
        //     distribution.push({
        //         ...campaignFace,
        //         arts: campaignFaceArts,
        //     });

        //     if (!campaignFaceArts) {
        //         rowlessArts.set(campaignFace.id?.toString() ?? '0', this.arts);
        //     } else {
        //         rowlessArts.set(
        //             campaignFace.id?.toString() ?? '0',
        //             differenceBy(this.arts, campaignFaceArts, 'art.id')
        //         );
        //     }
        // });

        return { distribution, rowlessArts };
    }

    /**
     * Handle the change of the distribution type
     * @param event : MatSelectChange - Event emitted when the user selects a distribution type
     */
    private onDistributionTypeSelected(type: FaceGroupingType): void {
        if (!this.campaignId && type === FaceGroupingType.FACE) return;
        this.loading = true;
        this.unitsFacesService
            .getGroupedFaces({
                campaign: this.campaignId,
                grouped_by: type,
            })
            .subscribe((response) => {
                const { distribution, rowlessArts } = this.getDistributionAndRowlessArts(this.arts, response.data);
                this.dataSource = distribution;
                this.rowlessArts = rowlessArts;

                this.loading = false;
            });
    }

    /**
     * Sort table
     * @param sort : Sort - sort object
     */
    public getSort(value: Sort): void {
        this.sort.active = value.active;
        this.sort.direction = value.direction;
    }

    /**
     * Handle the remove event
     * @param art : CampaignFaceArt - Art to remove
     * @param row : DistributionTypeResponse - Row where the art is
     */
    public removeArt(art: CampaignArt, row: DistributionTypeResponse): void {
        if (!row.id) return;
        this.artsBeingDeleted.add(art.id);
        this.removeArtFromRow(row.id.toString(), art.id);
        this.addArtToRowlessArts(row.id.toString(), art);
    }

    /**
     * Handle the add event
     * @param event : any[] - List of arts added to the row
     * @param row : DistributionTypeResponse - Row where the arts were added
     */
    public addArt(event: any[], row: DistributionTypeResponse): void {
        if (event.length === 0) return;

        //TODO: Implement add service
    }

    /**
     * Remove the art added to the row from the rowlessArts
     * @param id : string - id of the row
     * @param artId : number - id of the art
     * @returns
     */
    private removeArtFromRowlessArts(id?: string, artId?: number): void {
        if (!id || !artId) return;
        const currentFacelessArts = this.rowlessArts.get(id) ?? [];
        const missingArtsFromFaceMap = currentFacelessArts.filter((art) => art.art.id !== artId);

        if (missingArtsFromFaceMap) {
            this.rowlessArts.set(id, missingArtsFromFaceMap);
        }
    }

    /**
     * Add the art deleted from the row to the rowlessArts
     * @param id : string - id of the row
     * @param art : CampaignFaceArt - art to add
     */
    private addArtToRowlessArts(id?: string, art?: CampaignArt): void {
        if (!id || !art) return;
        const missingArtsFromFaceMap = this.rowlessArts.get(id);

        if (missingArtsFromFaceMap) {
            this.rowlessArts.set(id, [...missingArtsFromFaceMap, art]);
        }
    }

    /**
     * Add art to row on the dataSource
     * @param rowId : string - id of the row
     * @param art : CampaignFaceArt - art to add
     */
    private addArtToRow(rowId: string, art: CampaignArt): void {
        const modifiedIndex = this.dataSource.findIndex((dtr) => dtr.id?.toString() === rowId);
        // if (modifiedIndex > -1) {
        //     const modified = this.dataSource[modifiedIndex];
        //     modified.arts = modified.arts ? [...modified.arts, art] : [art];
        //     this.dataSource.splice(modifiedIndex, 1, modified);
        // }
    }

    /**
     * Remove art from row on the dataSource
     * @param rowId : string - id of the row
     * @param artId : number - id of the art
     */
    private removeArtFromRow(rowId: string, artId: number): void {
        const modifiedIndex = this.dataSource.findIndex((item) => item.id === rowId);
        if (modifiedIndex > -1) {
            const modified = this.dataSource[modifiedIndex];
            modified.arts = modified.arts?.filter((art: any) => art.id !== artId);
            this.dataSource.splice(modifiedIndex, 1, modified);
        }
    }

    /**
     * Transform the measure from string to Measure object
     * @param measureRaw : string - Measure in string format
     * @returns : Measure - Measure object
     */
    public getMeasure(measureRaw: string): Pick<Measure, 'width' | 'height' | 'unit'> {
        const arr = measureRaw.split('x');
        const unit = arr[2].split(' ')[2];

        return {
            width: Number(arr[0]),
            height: Number(arr[1]),
            unit,
        };
    }

    /**
     * Map the distribution id to its amount of each arts
     * @param event : Event - Event emitted when the user changes the amount of an art
     * @param row : DistributionTypeResponse - Row of the table
     * @param index : number - Index of the art in the row
     */
    public onChangeArtAmount(event: Event, row: DistributionTypeResponse, index: number): void {
        const target = event.target as HTMLInputElement;
        let amount = Number(target.value);

        if (amount > row.total) amount = row.total;

        if (row.arts?.length === 1) {
            this.artsAmountPerRow.set(row.id.toString(), [amount]);
            return;
        }

        const currentRowArtsAmount = this.artsAmountPerRow.get(row.id.toString());
        if (currentRowArtsAmount) {
            const newAmounts = cloneDeep(set(currentRowArtsAmount, index, amount));
            this.artsAmountPerRow.set(row.id.toString(), newAmounts);
            return;
        }

        const newRowArtsAmount = Array(row.arts?.length).fill(0);
        newRowArtsAmount[index] = amount;

        if (index === newRowArtsAmount.length - 1) {
            newRowArtsAmount[newRowArtsAmount.length - 2] = row.total - amount;
        } else {
            newRowArtsAmount[newRowArtsAmount.length - 1] = row.total - amount;
        }

        this.artsAmountPerRow.set(row.id.toString(), newRowArtsAmount);
    }
}
