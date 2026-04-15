import { AsyncPipe, NgClass } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginator } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InfoWindowData } from '@invian/components/google-map/google-map.model';
import { InvianUnitsMapComponent } from '@invian/components/google-map/invian-units-map/invian-units-map.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { CampaignFace } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { Campaign, CampaignFaceSettings } from '@modules/nucleooh/campaigns/campaigns.models';
import { NucleoohCampaignService } from '@modules/nucleooh/campaigns/nucleooh-campaigns.service';
import { TranslateModule } from '@ngx-translate/core';
import { QueryParams, ServiceParams, SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'campaign-faces-assigned',
    templateUrl: './assigned.component.html',
    imports: [
        NgClass,
        AsyncPipe,
        MatButtonModule,
        MatIconModule,
        MatPaginator,
        MatTooltipModule,
        TranslateModule,
        InvianUnitsMapComponent,
        InvianMediaFilesComponent,
        InvianTableComponent,
    ],
})
export class AssignedComponent implements OnChanges {
    @Input() campaign: Campaign | null = null;
    @Input() loading = false;
    @Input() params?: QueryParams;
    @Input() viewMode: 'map' | 'grid' | 'list' = 'list';
    @Input() faceSettings: CampaignFaceSettings = {
        editable: true,
        selectable_faces: '1',
    };
    @Output() loadData = new EventEmitter<number>();
    @Output() unassignFace = new EventEmitter<number[]>();
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    public campaignFaces: CampaignFace[] = [];

    public filteredCampaignFaces: CampaignFace[] = [];
    public sort: Sort = { active: 'unit.name', direction: SortDirection.DESC };

    public assignedColumns: Columns[] = [
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'face.type.name', label: 'face_type.label' },
            cell: 'face.type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'face_type.label', visible: true },
        },
        {
            header: { key: 'unit.type.name', label: 'unit_type.label' },
            cell: 'unit.type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'face_type.label', visible: true },
        },
        {
            header: { key: 'face.type_element', label: 'element_type.label' },
            cell: 'face.type_element',
            type: 'template',
            sortable: true,
            hide: { label: 'element_type.label', visible: true },
        },
        {
            header: { key: 'city.name', label: 'city.label' },
            cell: 'city.name',
            type: 'text',
            sortable: true,
            hide: { label: 'city.label', visible: true },
        },
    ];

    public formatterToFace = (data: CampaignFace) => {
        return {
            type_face: data.face.type,
            id: data.face.id,
            unit: data.unit,
            assignmentId: data.id,
        };
    };

    public serviceParamsMap: ServiceParams = {
        route: 'nucleooh/advertisers/campaigns/faces',
        params: {
            campaigns: this.campaign?.id,
            fields: ['id', 'unit', 'face.id', 'face.type', 'distance'],
        },
    };

    public infoWindowsSettings: InfoWindowData = {
        showAvailability: false,
        type: 'assigned',
        readonly: true,
    };

    /**
     * Constructor
     */
    constructor(
        public pageSizeService: PageSizeService,
        private nucleoohCampaignService: NucleoohCampaignService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['campaign']?.currentValue) {
            this.serviceParamsMap = cloneDeep(
                set(this.serviceParamsMap, 'params.campaigns', changes['campaign']?.currentValue.id)
            );
        }

        if (
            changes['params']?.currentValue ||
            (changes['loading']?.currentValue === false &&
                changes['loading'].previousValue === true &&
                this.campaignFaces.length === 0 &&
                this.viewMode !== 'map')
        ) {
            this.getUnitsFaces(this.params, changes['loading']?.currentValue === false);
        }

        if (changes['viewMode']?.currentValue !== 'map' && this.campaignFaces.length === 0) {
            this.getUnitsFaces(this.params);
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Sort the table
     * @param value : Sort - The sort object
     */
    public getSort(value: Sort): void {
        this.sort = value;
    }

    /**
     * Get faces of the page selected
     */
    public onPageChange(): void {
        this.filteredCampaignFaces = this.campaignFaces.slice(
            this.matPaginator.pageIndex * this.matPaginator.pageSize,
            this.matPaginator.pageIndex * this.matPaginator.pageSize + this.matPaginator.pageSize
        );
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get faces of the unit
     * @param search : string - search text
     * @param offset : number - offset of the pagination
     */
    private getUnitsFaces(params?: QueryParams, loadDistribution = false): void {
        if (this.loading) return;

        this.loading = true;
        const queryParams: QueryParams = {
            sort: {
                id: SortDirection.DESC,
            },
            ...params,
            campaigns: this.campaign?.id,

            fields: ['id', 'unit', 'face', 'city', 'description'],
            paginate: false,
        };

        this.nucleoohCampaignService.getCampaignsUnitsFaces(queryParams).subscribe({
            next: (response) => {
                this.campaignFaces = response.data;
                this.onPageChange();

                if (loadDistribution) {
                    this.nucleoohCampaignService.assignedFacesNext = response.data;
                }
                this.loading = false;
                this.loadData.emit(response.data.length);
            },
        });
    }
}
