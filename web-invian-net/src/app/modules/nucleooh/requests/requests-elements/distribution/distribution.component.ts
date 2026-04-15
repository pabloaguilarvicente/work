/* eslint-disable @typescript-eslint/no-explicit-any */
import { AsyncPipe, NgClass, NgTemplateOutlet } from '@angular/common';
import { Component, OnDestroy, OnInit, ViewChild, effect, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipListbox, MatChipsModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectChange } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FileTypes } from '@invian/components/media-files/media-files.models';
import { InvianPreviewArtInFaceComponent } from '@invian/components/preview-art-in-face/preview-art-in-face.component';
import { InvianPreviewerSelectorComponent } from '@invian/components/previewer-selector/previewer-selector.component';
import { PreviewConfig } from '@invian/components/previewer-selector/previewer-selector.model';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { Duration } from '@invian/pipes/duration/duration.model';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { RequestSettings } from '@modules/admin/apps/nucleooh/requests/requests.model';
import { FaceGroupingType } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { GROUPING_TYPES, RequestsAddArtBody } from '@modules/nucleooh/campaigns/campaigns.models';
import { NucleoohRequestsService } from '@modules/nucleooh/requests/nucleooh-requests.service';
import { DistributionCriteriaComponent } from '@modules/nucleooh/requests/requests-elements/distribution/distribution-criteria/distribution-criteria.component';
import {
    NucleoohRequest,
    NucleoohRequestArtTemporary,
    RequestDistributedArt,
    RequestDistribution,
    RequestFace,
    RequestsFaceArts,
} from '@modules/nucleooh/requests/requests.model';
import { TranslateModule } from '@ngx-translate/core';
import { NucleoohClient } from '@shared/models/nucleooh-profile.model';
import { SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { PageSizeService } from '@shared/services/page-size.service';
import { StepperService } from '@shared/services/stepper.service';
import { cloneDeep, concat, differenceBy, groupBy, isUndefined, map, mapValues, pick, set } from 'lodash-es';
import { Subject, combineLatest, filter, take, takeUntil } from 'rxjs';

interface MissingArtsFromFaceOpts {
    indexDatasource: number;
    arts: NucleoohRequestArtTemporary[];
}

@Component({
    selector: 'nucleooh-requests-distribution',
    templateUrl: './distribution.component.html',
    styleUrls: ['./distribution.component.scss'],
    imports: [
        AsyncPipe,
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatPaginatorModule,
        NgTemplateOutlet,
        MatChipListbox,
        MatProgressSpinnerModule,
        MatChipsModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        TranslateModule,
        InvianTableComponent,
        InvianPreviewArtInFaceComponent,
        InvianPreviewerSelectorComponent,
        InvianCallbackPipe,
        InvianFileDecorationPipe,
        InvianFileSizesPipe,
        InvianDurationPipe,
    ],
})
export class DistributionComponent implements OnInit, OnDestroy {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    public fileTypes: typeof FileTypes = FileTypes;

    /**
     * Form group of the component used to handle the filters
     */
    public formGroup!: FormGroup;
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
     * A filter by Grouping types of the table
     */
    private groupingTypes = GROUPING_TYPES;
    /**
     * Current distribution type selected
     */
    public currentDistributionType = FaceGroupingType.FACE;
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
            sortable: true,
            hide: { label: 'unit_type.label', visible: true },
        },
        {
            header: { key: 'face.type_element', label: 'element_type.label' },
            cell: 'face.type_element',
            type: 'template',
            sortable: true,
            hide: { label: 'element_type.label', visible: true },
        },
        {
            header: { key: 'unit.city.name', label: 'city.label' },
            cell: 'unit.city.name',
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
    ];
    /**
     * Sort object of the table
     */
    public sort: Sort = {
        active: 'id',
        direction: SortDirection.ASC,
    };
    /**
     * Preview arts array used on the preview mode of the table
     */
    public previewArts: any[] = [];
    /**
     * Indicates if the user have VSP or not
     */
    //TODO: This property will change according if the campaign has VSP
    private haveVSP = false;

    public dataSource: RequestDistribution[] = [];
    public filteredDataSource: RequestDistribution[] = [];

    public artsBeingDeleted: Set<number> = new Set<number>();

    public previewConfig: PreviewConfig = {
        path: 'path',
        type: 'type',
        label: 'name',
    };

    private onDestroy = new Subject<void>();
    private arts: NucleoohRequestArtTemporary[] = [];

    /**
     * Map of arts that are not being used for each face
     * key: faceId
     * value: { indexDatasource: number; arts: RequestArtTemporary[] }
     */
    public missingArtsFromFaceMap = signal(new Map<number, MissingArtsFromFaceOpts>());
    public timeInDays = '';
    private facelessArtsIsEmpty = true;

    private distributionAlreadyLoaded = false;
    private disableQuickArtAssign = false;

    public request!: NucleoohRequest;
    public requestSettings!: RequestSettings;

    /**
     * Constructor
     */
    constructor(
        private requestService: NucleoohRequestsService,
        public pageSizeService: PageSizeService,
        private matDialog: MatDialog,
        private invianMessages: InvianMessagesService,
        public stepperService: StepperService
    ) {
        this.formGroup = new FormGroup({
            range_dates: new FormControl(''),
            suggested_duration: new FormControl(''),
            secuencial_arts: new FormControl(''),
            distribution_type: new FormControl('faces'),
        });

        this.formGroup.controls['range_dates'].disable();
        this.formGroup.controls['suggested_duration'].disable();
        this.formGroup.controls['secuencial_arts'].disable();

        effect(() => {
            const options = Array.from(this.missingArtsFromFaceMap().values());
            let disableQuickArtAssign = true;
            for (const option of options) {
                const { face, arts } = this.dataSource[option.indexDatasource];

                if (face.type_element === 'static' && (!arts || arts.length === 0)) {
                    // If the static face does not have arts
                    disableQuickArtAssign = false;
                    break;
                }

                if (face.type_element === 'digital' && option.arts.length > 0) {
                    // If the digital face have missing arts
                    disableQuickArtAssign = false;
                    break;
                }
            }

            this.disableQuickArtAssign = disableQuickArtAssign;
        });
    }

    ngOnInit(): void {
        this.requestService.setRequestSettingsByKey('fullfilled.distribution', true);

        this.requestService.requestValue$.pipe(takeUntil(this.onDestroy)).subscribe((request) => {
            if (!request || !this.newRequestHaveRelevantChanges(request)) return;
            this.request = request;

            if (this.request?.start_date && this.request?.finish_date) {
                const startDate = Dates.format(
                    new Date(this.request?.start_date + DateFormat.START_HOUR),
                    DateFormat.DATE_03
                );
                const finishDate = Dates.format(
                    new Date(this.request?.finish_date + DateFormat.END_HOUR),
                    DateFormat.DATE_03
                );
                this.formGroup.controls['range_dates'].setValue(`${startDate} - ${finishDate}`);

                this.timeInDays = Duration.convertRangeToReadableTime(
                    this.request?.start_date,
                    this.request?.finish_date,
                    1
                );
            }
        });

        this.requestService.requestSettingsValue$.pipe(takeUntil(this.onDestroy)).subscribe((requestSettings) => {
            this.requestSettings = requestSettings;

            if (this.requestSettings.mode === 'create' && this.columns.length === 6) {
                this.columns.splice(this.columns.length - 1, 0, {
                    header: { key: 'client.name', label: 'media_owner.label' },
                    cell: 'client.name',
                    type: 'text',
                    sortable: false,
                    hide: { label: 'media_owner.label', visible: true },
                });

                this.columns = cloneDeep(this.columns);
            }
        });

        combineLatest([this.requestService.assignedFacesValue$, this.requestService.assignedArtsValue$])
            .pipe(
                takeUntil(this.onDestroy),
                filter(([faces, arts]) => {
                    return !!faces && !!arts;
                })
            )
            .subscribe(([faces, arts]) => {
                if (!faces || !arts) return;

                this.arts = cloneDeep(arts);
                this.getDistribution(faces);
            });

        this.loadMissingData();

        this.handleFaceControllers();
        this.handleArtsControllers();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hook methods
    // -----------------------------------------------------------------------------------------------------

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Add art selected to the faceless arts map
     * @param faceId : number - Id of the face
     * @param art : RequestArtTemporary - Art to be added to the faceless arts map
     * @returns
     */
    private addArtToFacelessArts(faceId?: number, art?: NucleoohRequestArtTemporary): void {
        if (!faceId || !art) return;
        const currentMissingArtsFromFaceMapOpts = this.missingArtsFromFaceMap().get(faceId);

        if (currentMissingArtsFromFaceMapOpts) {
            this.missingArtsFromFaceMap.update((map) =>
                map.set(faceId, {
                    indexDatasource: currentMissingArtsFromFaceMapOpts.indexDatasource,
                    arts: [...currentMissingArtsFromFaceMapOpts.arts, art],
                })
            );
        }
    }

    /**
     * NucleoohRequest the list of assigned arts and their respective faces
     * @param campaignFaces : CampaignFace[] - faces assigned to the campaign
     */
    private getDistribution(campaignFaces: RequestFace[]): void {
        if (!this.request || campaignFaces.length === 0) return;
        this.loading = true;
        this.requestService
            .getNucleoohRequestsFaceArt({
                requests: this.request?.id,
                fields: [],
                sort: {
                    [this.sort.active]: this.sort.direction,
                },
                paginate: false,
            })
            .subscribe((response) => {
                const { distribution, missingArtsFromFaceMap } = this.getRemainingArtsAndDistribution(
                    response.data,
                    campaignFaces
                );

                this.dataSource = distribution;

                this.onPageChange();
                this.missingArtsFromFaceMap.set(missingArtsFromFaceMap);

                this.loading = false;
            });
    }

    /**
     * Get remaining arts and distribution of the campaign
     * @param campaignFaceArt : RequestArtTemporary[] - Stores an array where each row is a relation
     * between an art assigned to which face and the id of this relation.
     * @param requestsFaces : CampaignFace[] - faces of the campaign
     * @returns : { distribution: RequestDistribution[]; missingArtsFromFaceMap: Map<number, RequestArtTemporary[]> } - distribution
     * of the campaign and map of arts that are not being used for each face
     */
    private getRemainingArtsAndDistribution(
        artsAssignedToFaces: RequestsFaceArts[],
        requestsFaces: RequestFace[]
    ): { distribution: RequestDistribution[]; missingArtsFromFaceMap: Map<number, MissingArtsFromFaceOpts> } {
        const distribution: RequestDistribution[] = [];
        const missingArtsFromFaceMap = new Map<number, MissingArtsFromFaceOpts>();

        if (requestsFaces.length === 0) {
            return {
                distribution,
                missingArtsFromFaceMap,
            };
        }

        const clientArtsMap = groupBy(this.arts, 'client.id');

        if (artsAssignedToFaces.length === 0) {
            return {
                distribution: requestsFaces,
                missingArtsFromFaceMap: new Map<number, MissingArtsFromFaceOpts>(
                    requestsFaces.map((face, index) => [
                        face.face.id,
                        {
                            indexDatasource: index,
                            arts: clientArtsMap[face.client.id] ?? [],
                        },
                    ])
                ),
            };
        }

        const artsGroupedByFaceId = groupBy(artsAssignedToFaces, 'request_face.face.id');

        const facesWithArtsAssignedMap = mapValues(artsGroupedByFaceId, (group) =>
            map(group, (obj) => pick(obj, ['id', 'request_art']))
        );

        requestsFaces.forEach((face, index) => {
            const campaignFaceArts = facesWithArtsAssignedMap[face.face.id] ?? [];

            distribution.push({
                ...face,
                arts: campaignFaceArts,
            });

            if (campaignFaceArts.length === 0) {
                missingArtsFromFaceMap.set(face.face.id, {
                    indexDatasource: index,
                    arts: clientArtsMap[face.client.id] ?? [],
                });
            } else {
                const arts = differenceBy(
                    clientArtsMap[face.client.id] ?? [],
                    campaignFaceArts.map((cfa) => cfa.request_art),
                    'id'
                );
                missingArtsFromFaceMap.set(face.face.id, {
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

    /**
     * Handle the assign all arts to all faces event
     */
    private onDistributionCriteriaSelected(): void {
        if (!this.request || this.dataSource.length === 0 || !this.requestSettings.editable.distribution) return;

        let state;

        if (this.dataSource.every((face) => !face.arts || face.arts.length === 0)) {
            state = 'no_arts_assigned';
        }

        if (this.disableQuickArtAssign) {
            state = 'all_faces_occupied';
        }

        this.matDialog
            .open(DistributionCriteriaComponent, {
                width: '100%',
                maxWidth: '900px',
                data: {
                    campaign: this.request,
                    arts: this.arts,
                    state,
                },
            })
            .afterClosed()
            .subscribe((response) => {
                if (isUndefined(response)) return;

                this.invianMessages.success(response);

                this.requestService.assignedFacesValue$.pipe(take(1)).subscribe((faces) => {
                    if (!faces) return;
                    this.getDistribution(faces);
                });
            });
    }

    /**
     * Fetch again the distribution of the campaign if the users selectes the face distribution type
     * @param event : MatSelectChange - The distribution type selected
     */
    private onDistributionTypeSelected(event: MatSelectChange): void {
        if (event.value === FaceGroupingType.FACE) {
            this.requestService.assignedFacesValue$.pipe(take(1)).subscribe((faces) => {
                if (!faces) return;

                this.getDistribution(faces);
            });
        }
        this.currentDistributionType = event.value;
    }

    /**
     * Removes art selected from the faceless arts map
     * @param faceId : number - Id of the face
     * @param artId  : number - Id of the art
     */
    private removeArtFromFacelessArts(faceId?: number, artId?: number): void {
        if (!faceId || !artId) return;
        const currentMissingArtsFromFaceMapOpts = this.missingArtsFromFaceMap().get(faceId);

        if (!currentMissingArtsFromFaceMapOpts) return;

        const missingArtsFromFaceMapOpts: MissingArtsFromFaceOpts = {
            indexDatasource: currentMissingArtsFromFaceMapOpts.indexDatasource,
            arts: currentMissingArtsFromFaceMapOpts.arts.filter((art) => art.id !== artId),
        };

        this.missingArtsFromFaceMap.update((map) => map.set(faceId, missingArtsFromFaceMapOpts));
    }

    private handleArtsControllers(): void {
        //arts assigned to the request
        this.requestService.artAssign$.pipe(takeUntil(this.onDestroy)).subscribe((artAssign) => {
            if (this.loading || artAssign.length === 0) return;

            const newMissingArtsFromFace: [number, MissingArtsFromFaceOpts][] = [];

            const clientArtsMap = groupBy(artAssign, 'client.id');

            for (const [key, opts] of Array.from(this.missingArtsFromFaceMap().entries())) {
                const client: NucleoohClient = this.dataSource[opts.indexDatasource].client;

                newMissingArtsFromFace.push([
                    key,
                    {
                        indexDatasource: opts.indexDatasource,
                        arts: concat(opts.arts, clientArtsMap[client!.id] ?? []),
                    },
                ]);
            }

            this.arts.push(...artAssign);
            this.missingArtsFromFaceMap.set(new Map<number, MissingArtsFromFaceOpts>(newMissingArtsFromFace));
        });

        //arts unassigned to the request
        this.requestService.artUnassign$.pipe(takeUntil(this.onDestroy)).subscribe((artUnassign) => {
            if (this.loading || artUnassign.length === 0) return;

            const newMissingArtsFromFace: [number, MissingArtsFromFaceOpts][] = [];

            for (const [key, opts] of Array.from(this.missingArtsFromFaceMap().entries())) {
                newMissingArtsFromFace.push([
                    key,
                    {
                        indexDatasource: opts.indexDatasource,
                        arts: opts.arts.filter((art) => !artUnassign.includes(art.id)),
                    },
                ]);
            }
            this.dataSource.forEach((face) => {
                face.arts = face.arts?.filter((art) => !artUnassign.includes(art.request_art.id));
            });

            this.arts = this.arts.filter((art) => !artUnassign.includes(art.id));
            this.missingArtsFromFaceMap.set(new Map<number, MissingArtsFromFaceOpts>(newMissingArtsFromFace));
        });
    }

    private updateIndexDatasource(newDataSource: RequestDistribution[]): Map<number, MissingArtsFromFaceOpts> {
        const updatedMissingArtsFromFaceMap = new Map<number, MissingArtsFromFaceOpts>();

        newDataSource.forEach((face, index) => {
            const missingArtsFromFaceOpts = this.missingArtsFromFaceMap().get(face.face.id);
            if (missingArtsFromFaceOpts) {
                updatedMissingArtsFromFaceMap.set(face.face.id, {
                    indexDatasource: index,
                    arts: missingArtsFromFaceOpts.arts,
                });
            }
        });

        return updatedMissingArtsFromFaceMap;
    }

    private handleFaceControllers(): void {
        // faces assigned to the request
        this.requestService.facesUnassign$.pipe(takeUntil(this.onDestroy)).subscribe((facesUnassign) => {
            if (this.loading || facesUnassign.length === 0) return;

            const dataSourceCopy = cloneDeep(this.dataSource);

            for (const faceId of facesUnassign) {
                const index = this.missingArtsFromFaceMap().get(faceId)?.indexDatasource;

                if (!isUndefined(index)) {
                    dataSourceCopy.splice(index, 1);
                }
            }

            this.missingArtsFromFaceMap.set(this.updateIndexDatasource(dataSourceCopy));
            this.dataSource = cloneDeep(dataSourceCopy);

            this.onPageChange();
        });

        // faces unassigned to the request
        this.requestService.facesAssign$.pipe(takeUntil(this.onDestroy)).subscribe((facesAssign) => {
            //Load faces assigned to the campaign
            if (this.loading || facesAssign.length === 0) return;

            const entries = Array.from(this.missingArtsFromFaceMap().entries());
            const clientArtsMap = groupBy(this.arts, 'client.id');

            facesAssign.forEach((faceAssign, index) => {
                entries.push([
                    faceAssign.face.id,
                    {
                        indexDatasource: this.dataSource.length + index,
                        arts: clientArtsMap[faceAssign.client.id] ?? [],
                    },
                ]);
            });

            this.missingArtsFromFaceMap.set(new Map<number, MissingArtsFromFaceOpts>(entries));

            this.dataSource = concat(
                this.dataSource,
                facesAssign.map((face) => ({
                    id: face.id,
                    face: face.face,
                    city: face.face.city!,
                    unit: face.unit,
                    client: face.client,
                    arts: [],
                }))
            );
            this.onPageChange();
        });
    }

    private loadMissingData(): void {
        // Load faces assigned to the request if not loaded
        this.requestService.assignedFacesValue$.pipe(takeUntil(this.onDestroy)).subscribe((faces) => {
            if (faces) return;

            this.requestService
                .getRequestsFaces({
                    sort: { created_at: SortDirection.DESC },
                    requests: this.request?.id,
                    paginate: false,
                })
                .subscribe((response) => {
                    this.requestService.assignedFacesNext = response.data;
                    this.requestService.setRequestSettingsByKey('fullfilled.faces', response.data.length);
                });
        });

        // Load arts assigned to the request if not loaded
        this.requestService.assignedArtsValue$.pipe(takeUntil(this.onDestroy)).subscribe((arts) => {
            if (arts) return;
            this.requestService
                .getRequestArt({
                    fields: [
                        'id',
                        'path',
                        'name',
                        'type',
                        'size',
                        'created_at',
                        'status',
                        'duration',
                        'observation',
                        'client',
                        'arts_temporary_id',
                    ],
                    sort: { created_at: SortDirection.DESC },
                    paginate: false,
                    requests: this.request?.id,
                })
                .subscribe((response) => {
                    this.requestService.assignedArtsNext = response.data;
                    this.requestService.setRequestSettingsByKey('fullfilled.arts', response.data.length);
                });
        });
    }

    private newRequestHaveRelevantChanges(newRequest: NucleoohRequest): boolean {
        if (!this.request) return true;

        const requestKeys: string[] = ['start_date', 'finish_date', 'id'];

        return requestKeys.some((key) => (this.request as any)[key] !== (newRequest as any)[key]);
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
    }

    /**
     * Loads the preview array
     */
    public loadPreviewArray(): void {
        const previewArts: any[] = [];
        this.dataSource.forEach((item) => {
            if (item.arts) {
                item.arts.forEach((art) => {
                    previewArts.push({
                        title: item.unit.name + ' - ' + item.face?.type?.name,
                        imgUrl: art.request_art.path,
                        artName: art?.request_art.name,
                        measure: item.face.measure,
                    });
                });
            }
        });
        this.previewArts = cloneDeep(previewArts);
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
     * Assign the selected arts to the selected face
     * @param event : number - Ids of the arts selected
     */
    public onSelectedChange(event: any[], distributionId: number): void {
        if (event.length === 0) return;

        const body: RequestsAddArtBody[] = [];

        event.forEach((campaignArt) => {
            if (!campaignArt.id) return;

            body.push({
                request_units_faces_id: distributionId,
                request_arts_id: campaignArt.id,
            });
        });

        this.requestService.addArtToCampaignFace(body).subscribe({
            next: (responses) => {
                (responses as ResponseI<RequestsFaceArts[]>).data.forEach((item: RequestsFaceArts) => {
                    const modifiedRowIndex = this.filteredDataSource.findIndex(
                        (face) => face.face.id === item?.request_face.face?.id
                    );

                    if (modifiedRowIndex === -1) return;

                    let modifiedRow = this.dataSource[modifiedRowIndex];

                    modifiedRow = set(
                        modifiedRow,
                        'arts',
                        concat(modifiedRow.arts ?? [], [pick(item, ['id', 'request_art'])])
                    );

                    this.dataSource.splice(modifiedRowIndex, 1, modifiedRow);
                    this.removeArtFromFacelessArts(item?.request_face.face?.id, item?.request_art.id);
                });
            },
        });
    }

    /**
     * Remove art from the face and add it to the faceless arts map
     * @param distribution : RequestDistribution - The distribution to be expanded
     * @param campaignArt : RequestArtTemporary - The art to be removed from the face
     */
    public removeArtFromFace(distribution: RequestDistribution, campaignArt: RequestDistributedArt): void {
        this.artsBeingDeleted.add(campaignArt.id);
        this.requestService.deleteCampaignFaceArt(campaignArt.id).subscribe({
            next: () => {
                this.artsBeingDeleted.delete(campaignArt.id);

                const modifiedIndex = this.dataSource.findIndex((item) => item.id === distribution.id);
                if (modifiedIndex > -1) {
                    const modified = this.dataSource[modifiedIndex];
                    modified.arts = modified.arts?.filter((art) => art.id !== campaignArt.id);
                    this.dataSource.splice(modifiedIndex, 1, modified);
                }

                this.addArtToFacelessArts(
                    distribution.face.id,
                    this.arts.find((art) => art.id === campaignArt.request_art.id)
                );
            },
            error: () => {
                this.artsBeingDeleted.delete(campaignArt.id);
            },
        });
    }

    public getAddTooltip({ editable, row, dataSource }: any): string {
        if (!editable) {
            return 'requests.not_editable';
        }

        if (dataSource && dataSource.length === 0) {
            return 'campaigns.no_arts_to_assign';
        }

        if (row.face.type_element === 'static' && row.arts && row.arts.length > 0) {
            return 'campaigns.is_static';
        }

        return 'add';
    }

    public disableAddButton(row: any): boolean {
        return (
            (this.missingArtsFromFaceMap().get(row.face.id)?.arts ?? []).length === 0 ||
            this.loading ||
            (row.face.type_element === 'static' && row.arts?.length > 0)
        );
    }
}
