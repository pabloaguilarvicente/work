/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, Inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianMapToArrayPipe } from '@invian/pipes/mapToArray/map-to-array.pipe';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { CampaignsFacesService } from '@modules/admin/cms/campaigns/campaigns-elements/faces/campaigns-faces.service';
import { CampaignFace } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { CampaignsService } from '@modules/admin/cms/campaigns/campaigns.service';
import { IFace } from '@modules/admin/settings/inventory/faces/face.model';
import { IUnit } from '@modules/admin/settings/inventory/units/unit.model';
import { TranslateModule } from '@ngx-translate/core';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, keyBy } from 'lodash-es';
import { switchMap } from 'rxjs';

interface CollisionFace {
    advertiser: Advertiser;
    campaign: Campaign;
    face: IFace;
    id: number;
    unit: IUnit;
}

@Component({
    selector: 'app-collisions',
    templateUrl: './collisions.component.html',
    imports: [
        MatButtonModule,
        MatDialogModule,
        MatIconModule,
        TranslateModule,
        InvianMapToArrayPipe,
        InvianTableComponent,
    ],
})
export class CollisionsComponent implements OnInit {
    assignedColumns: Columns[] = [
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
            header: { key: 'campaign.name', label: 'campaign.label' },
            cell: 'campaign.name',
            type: 'text',
            sortable: true,
            hide: { label: 'campaign.label', visible: true },
        },
        {
            header: { key: 'advertiser.name', label: 'advertiser.label' },
            cell: 'advertiser.name',
            type: 'template',
            sortable: true,
            hide: { label: 'advertiser.label', visible: true },
        },
    ];
    public collisions = new Map<number, CollisionFace[]>();
    public facesWithCollisions: Record<number, CampaignFace> = {};
    public loading = false;
    /**
     * Sort object of the table
     */
    public sort: Sort = { active: 'face.type_element', direction: SortDirection.DESC };

    constructor(
        @Inject(MAT_DIALOG_DATA) public data: any,
        private campaignService: CampaignsService,
        private campaignFaceService: CampaignsFacesService
    ) {}

    ngOnInit(): void {
        this.getUnitsFaces();
    }

    /**
     * Sort the table
     * @param value : Sort - The sort object
     */
    getSort(value: Sort): void {
        this.sort = value;
    }

    private getUnitsFaces(): void {
        const params: QueryParams = {
            fields: ['id', 'unit', 'face', 'advertiser', 'collisions'],
            sort: {
                [this.sort.active]: this.sort.direction,
            },
            campaigns: this.data.campaign!.id,
            paginate: false,
        };
        this.loading = true;

        let facesWithCollision: CampaignFace[] = [];

        this.campaignFaceService
            .getCampaignsUnitsFaces(params)
            .pipe(
                switchMap((response) => {
                    facesWithCollision = response.data.filter((face) => face.collisions && face.collisions.length > 0);

                    if (facesWithCollision.length === 0) {
                        this.loading = false;
                        return [];
                    }

                    this.facesWithCollisions = keyBy(facesWithCollision, 'id');

                    return this.campaignFaceService.getCampaignsUnitsFaces({
                        fields: ['id', 'unit', 'face', 'advertiser', 'collisions', 'campaign'],
                        sort: {
                            id: SortDirection.ASC,
                        },
                        ids: Array.from(
                            new Set(facesWithCollision.map((face: CampaignFace) => face.collisions).flat())
                        ),
                    });
                })
            )
            .subscribe({
                next: (response) => {
                    if (!response.data || response.data.length === 0) {
                        return;
                    }
                    const groupByCampaignFaceId = keyBy(response.data, 'id');

                    this.loading = false;

                    facesWithCollision.forEach((face) => {
                        face.collisions?.map((collisionId) => {
                            const collision = groupByCampaignFaceId[collisionId];

                            if (!this.collisions.has(face.id)) {
                                this.collisions.set(face.id, []);
                            }

                            this.collisions.get(face.id)?.push({
                                id: collision.id,
                                unit: collision.unit,
                                face: collision.face,
                                advertiser: collision.advertiser,
                                campaign: collision.campaign,
                            });
                        });
                    });

                    this.collisions = cloneDeep(this.collisions);
                },
            });
    }
}
