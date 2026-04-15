/* eslint-disable @typescript-eslint/no-explicit-any */
import { animate, state, style, transition, trigger } from '@angular/animations';
import { AsyncPipe, NgClass, NgTemplateOutlet } from '@angular/common';
import { Component, EventEmitter, Input, OnDestroy, OnInit, Output, ViewChild, ViewEncapsulation } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginator } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianPreviewArtInFaceComponent } from '@invian/components/preview-art-in-face/preview-art-in-face.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { CampaignArt } from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.model';
import { CampaignFace } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import {
    Campaign,
    CampaignDistribution,
    DistributionType,
    NucleoohStepTab,
} from '@modules/nucleooh/campaigns/campaigns.models';
import { NucleoohCampaignService } from '@modules/nucleooh/campaigns/nucleooh-campaigns.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';
import { cloneDeep, differenceBy, groupBy, map, mapValues, pick } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

interface MissingArtsFromFaceOpts {
    indexDatasource: number;
    arts: CampaignArt[];
}

@Component({
    selector: 'campaigns-distribution',
    templateUrl: './distribution.component.html',
    styleUrls: ['distribution.component.scss'],
    encapsulation: ViewEncapsulation.None,
    animations: [
        trigger('expandCollapse', [
            state('void', style({ height: '0', opacity: '0' })),
            state('*', style({ height: '*', opacity: '1' })),
            transition('void <=> *', animate('300ms ease-in-out')),
        ]),
    ],
    imports: [
        AsyncPipe,
        NgClass,
        NgTemplateOutlet,
        MatButtonModule,
        MatIconModule,
        MatPaginator,
        MatTooltipModule,
        MatChipsModule,
        TranslateModule,
        InvianTableComponent,
        InvianPreviewArtInFaceComponent,
    ],
})
export class DistributionComponent implements OnInit, OnDestroy {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    /**
     * Campaign to be updated
     */
    @Input() campaign: Campaign | null = null;

    /**
     * Event emitted when the user clicks on the next button. Only enable on create mode
     */
    @Output() fullfilled = new EventEmitter<NucleoohStepTab>();

    /**
     * Length of the faces assigned to the campaign
     */
    private distributionLength = 0;

    /**
     * Indicates if the component is loading or not
     */
    public loading = false;

    /**
     * View mode of the table
     */
    public viewMode: 'grid' | 'list' | 'preview' = 'list';

    /**
     * Current distribution type selected
     */
    public currentDistributionType = DistributionType.FACE;

    public dataSource: CampaignDistribution[] = [];
    public filteredDataSource: CampaignDistribution[] = [];
    public artsBeingDeleted: Set<number> = new Set<number>();
    public selectedDistribution = 0;
    public arts: CampaignArt[] = [];

    /**
     * Columns of the table
     */
    public columns: Columns[] = [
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
            sortable: false,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'face.type_element', label: 'element_type.label' },
            cell: 'face.type_element',
            type: 'template',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'city.name', label: 'city.label' },
            cell: 'city.name',
            type: 'text',
            sortable: true,
            hide: { label: 'city.label', visible: true },
        },
        {
            header: { key: 'arts', label: 'art.label' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'art.label', visible: true },
        },
        {
            header: { key: 'type.name', label: 'type.label' },
            cell: 'type.name',
            type: 'text',
            sortable: false,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'available.seconds', label: 'available.seconds' },
            cell: 'available.seconds',
            type: 'text',
            sortable: false,
            hide: { label: 'available.seconds', visible: true },
        },
        {
            header: { key: 'available.reproductions', label: 'available.reproductions' },
            cell: 'available.reproductions',
            type: 'text',
            sortable: false,
            hide: { label: 'available.reproductions', visible: true },
        },
        {
            header: { key: 'available.cpm', label: 'available.cpm' },
            cell: 'available.cpm',
            type: 'text',
            sortable: false,
            hide: { label: 'available.cpm', visible: true },
        },
        {
            header: { key: 'shopping.reproductions', label: 'shopping.reproductions' },
            cell: 'shopping.reproductions',
            type: 'text',
            sortable: false,
            hide: { label: 'shopping.reproductions', visible: true },
        },
        {
            header: { key: 'shopping.impression', label: 'available.impression' },
            cell: 'shopping.impression',
            type: 'text',
            sortable: false,
            hide: { label: 'shopping.impression', visible: true },
        },
        {
            header: { key: 'shopping.currency', label: 'available.currency' },
            cell: 'shopping.currency',
            type: 'text',
            sortable: false,
            hide: { label: 'shopping.currency', visible: true },
        },
    ];

    /**
     * Sort object of the table
     */
    public sort: Sort = {
        active: 'id',
        direction: SortDirection.DESC,
    };

    /**
     * Preview arts array used on the preview mode of the table
     */
    public previewArts: any[] = [];

    /**
     * Map of arts that are not being used for each face
     * key: faceId
     * value: { indexDatasource: number; arts: CampaignFaceArt[] }
     */
    public missingArtsFromFaceMap = new Map<number, MissingArtsFromFaceOpts>();

    /**
     * Indicates if the user have VSP or not
     */
    //TODO: This property will change according if the campaign has VSP
    private haveVSP = false;

    private distributionAlreadyLoaded = false;
    private onDestroy = new Subject<void>();

    /**
     * Constructor
     */
    constructor(
        private nucleoohCampaignService: NucleoohCampaignService,
        public pageSizeService: PageSizeService
    ) {}

    ngOnInit(): void {
        // Load faces assigned to the campaign. This only recovers the faces that are already assigned to the campaign, and
        // not the faces that are being assigned and unassigned
        this.nucleoohCampaignService.assignedFacesValue$.pipe(takeUntil(this.onDestroy)).subscribe((faces) => {
            this.distributionLength = faces.length;
            this.getDistribution(cloneDeep(faces));
        });

        //TODO: Get if the campaign has VSP
        if (!this.haveVSP) {
            this.columns = this.columns.slice(0, 6);
        }
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Emit the fullfilled event
     */
    private emitFullfilled() {
        this.fullfilled.emit({
            resultLength: this.distributionLength,
            index: 'distribution',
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
     * Get distribution data source of the page selected
     */
    public onPageChange(): void {
        this.filteredDataSource = this.dataSource.slice(
            this.matPaginator.pageIndex * this.matPaginator.pageSize,
            this.matPaginator.pageIndex * this.matPaginator.pageSize + this.matPaginator.pageSize
        );
    }

    /**
     * Loads the preview array
     */
    public loadPreviewArray() {
        const previewArts: any[] = [];
        this.dataSource.forEach((item) => {
            if (item.arts) {
                item.arts.forEach((art) => {
                    previewArts.push({
                        title: item.unit.name + ' - ' + item.face?.type?.name,
                        imgUrl: art.art?.path,
                        artName: art.art?.name,
                        measure: item.face.measure,
                    });
                });
            }
        });
        this.previewArts = cloneDeep(previewArts);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Request the list of assigned arts and their respective faces
     * @param campaignFaces : CampaignFace[] - faces assigned to the campaign
     */
    private getDistribution(campaignFaces: CampaignFace[]): void {
        if (!this.campaign || campaignFaces.length === 0 || this.distributionAlreadyLoaded) return;
        this.loading = true;
        this.nucleoohCampaignService
            .getCampaignFaceArt({
                campaigns: this.campaign?.id,
                fields: ['id', 'face', 'art'],
                sort: {
                    [this.sort.active]: this.sort.direction,
                },
                paginate: false,
            })
            .subscribe((response) => {
                this.loading = false;

                const { distribution, missingArtsFromFaceMap } = this.getRemainingArtsAndDistribution(
                    response.data,
                    campaignFaces
                );

                this.dataSource = distribution;

                this.onPageChange();
                this.missingArtsFromFaceMap = missingArtsFromFaceMap;

                this.distributionLength = this.dataSource.length;
                this.distributionAlreadyLoaded = true;
                this.emitFullfilled();
            });
    }

    /**
     * Get remaining arts and distribution of the campaign
     * @param campaignFaceArt : CampaignFaceArt[] - Stores an array where each row is a relation
     * between an art assigned to which face and the id of this relation.
     * @param campaignFaces : CampaignFace[] - faces of the campaign
     * @returns : { distribution: CampaignDistribution[]; missingArtsFromFaceMap: Map<number, CampaignFaceArt[]> } - distribution
     * of the campaign and map of arts that are not being used for each face
     */
    private getRemainingArtsAndDistribution(
        artsAssignedToFaces: CampaignArt[],
        campaignFaces: CampaignFace[]
    ): { distribution: CampaignDistribution[]; missingArtsFromFaceMap: Map<number, MissingArtsFromFaceOpts> } {
        const distribution: CampaignDistribution[] = [];
        const missingArtsFromFaceMap = new Map<number, MissingArtsFromFaceOpts>();

        if (campaignFaces.length === 0) {
            return {
                distribution,
                missingArtsFromFaceMap,
            };
        }

        if (artsAssignedToFaces.length === 0) {
            return {
                distribution: campaignFaces,
                missingArtsFromFaceMap: new Map<number, MissingArtsFromFaceOpts>(
                    campaignFaces.map((face, index) => [
                        face.face.id,
                        {
                            indexDatasource: index,
                            arts: this.arts,
                        },
                    ])
                ),
            };
        }

        const artsGroupedByFaceId = groupBy(artsAssignedToFaces, 'face.id');

        const facesWithArtsAssignedMap = mapValues(artsGroupedByFaceId, (group) =>
            map(group, (obj) => pick(obj, ['id', 'art']))
        );

        campaignFaces.forEach((campaignFace, index) => {
            const campaignFaceArts = facesWithArtsAssignedMap[campaignFace.face.id];

            distribution.push({
                ...campaignFace,
                arts: campaignFaceArts,
            });

            if (!campaignFaceArts) {
                missingArtsFromFaceMap.set(campaignFace.face.id, {
                    indexDatasource: index,
                    arts: this.arts,
                });
            } else {
                const arts = differenceBy(this.arts, campaignFaceArts, 'art.id');
                missingArtsFromFaceMap.set(campaignFace.face.id, {
                    indexDatasource: index,
                    arts,
                });
            }
        });

        return {
            distribution,
            missingArtsFromFaceMap,
        };
    }
}
