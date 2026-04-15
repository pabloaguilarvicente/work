/* eslint-disable @typescript-eslint/no-explicit-any */
import { Clipboard } from '@angular/cdk/clipboard';
import { AsyncPipe, NgClass, NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { Files, FileTypes } from '@invian/components/media-files/media-files.models';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Duration } from '@invian/pipes/duration/duration.model';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { FormDataUpload, ListenerUpload } from '@invian/services/uploading-list/uploading-list.model';
import { InvianUploadingService } from '@invian/services/uploading-list/uploading-list.service';
import {
    OpportunityArt,
    TemporaryArt,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/arts/opportunities-arts.model';
import { OpportunitiesArtsService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/arts/opportunities-arts.service';
import { OpportunityFaceArtDates } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/distribution.model';
import { OpportunitiesDistributionService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/opportunities-distribution.service';
import { OpportunitiesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities.service';
import { Opportunity, OpportunitySettings } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { ChildrenTemporaryArt, GroupedArtTemporaryInput } from '@modules/admin/cms/arts/arts.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ArtObserveDialogComponent } from '@shared/components/art-observe-dialog/art-observe-dialog.component';
import { ArtTypesDialogComponent } from '@shared/components/dialogs/art-types/art-types.component';
import {
    EditSimpleArtData,
    EditSimpleArtDialogComponent,
} from '@shared/components/dialogs/edit-simple-art-dialog/edit-simple-art-dialog.component';
import {
    UploadArtDialogComponent,
    UploadArtDialogData,
    UploadArtDialogResponse,
} from '@shared/components/dialogs/upload-art-dialog/upload-art-dialog.component';
import { setInMapArray } from '@shared/functions/map-process';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { PageSizeService } from '@shared/services/page-size.service';
import { ProfileService } from '@shared/services/profile.service';
import { StepperService } from '@shared/services/stepper.service';
import { groupBy, isNull, set } from 'lodash-es';
import {
    debounceTime,
    distinctUntilChanged,
    filter,
    map,
    merge,
    Observable,
    Subject,
    switchMap,
    take,
    takeUntil,
} from 'rxjs';

@Component({
    selector: 'opportunities-arts',
    templateUrl: './arts.component.html',
    imports: [
        NgClass,
        NgTemplateOutlet,
        AsyncPipe,
        InvianFileDecorationPipe,
        MatButtonModule,
        MatIconModule,
        TranslateModule,
        InvianMediaFilesComponent,
        MatTooltipModule,
        InvianFileSizesPipe,
        MatProgressSpinnerModule,
        MatMenuModule,
        InvianDurationPipe,
        InvianTableComponent,
        MatPaginatorModule,
    ],
})
export class ArtsComponent implements OnInit, OnDestroy {
    @ViewChild(MatPaginator) matPaginator!: MatPaginator;

    public viewMode: 'grid' | 'list' = 'grid';

    private params: QueryParams = {
        fields: ['id', 'art_temporary', 'created_at'],
        contains: { fields: ['name'] },
        sort: { created_at: SortDirection.DESC },
        paginate: false,
    };

    public columns: Columns[] = [
        {
            header: { key: 'art_temporary.status', label: 'status.label' },
            cell: 'art_temporary.status',
            type: 'template',
            sortable: false,
            hide: { label: 'status.label', visible: true },
        },
        {
            header: { key: 'art_temporary.path', label: 'art.label' },
            cell: 'art_temporary.path',
            type: 'template',
            sortable: false,
            hide: { label: 'art.label', visible: true },
        },
        {
            header: { key: 'art_temporary.name', label: 'name.label' },
            cell: 'art_temporary.name',
            type: 'text',
            sortable: false,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'art_temporary.description', label: 'description.label' },
            cell: 'art_temporary.description',
            type: 'text',
            sortable: false,
            hide: { label: 'description.label', visible: true },
        },
        {
            header: { key: 'art_temporary.type', label: 'type.label' },
            cell: 'art_temporary.type',
            type: 'template',
            sortable: false,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'art_temporary.size', label: 'size.label' },
            cell: 'art_temporary.size',
            type: 'template',
            sortable: false,
            hide: { label: 'size.label', visible: true },
        },
        {
            header: { key: 'art_temporary.duration', label: 'duration.label' },
            cell: 'art_temporary.duration',
            type: 'template',
            sortable: false,
            hide: { label: 'duration.label', visible: true },
        },
        {
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: false,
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

    public sort: Sort = {
        active: 'created_at',
        direction: SortDirection.DESC,
    };

    private onDestroy = new Subject<void>();
    public loading = false;

    public opportunity: Opportunity | null = null;
    public opportunitySettings!: OpportunitySettings;
    protected filteredArts: OpportunityArt[] = [];
    protected arts: OpportunityArt[] = [];

    public skeleton = Array(0).fill(0);

    private listenerUpload: ListenerUpload = {
        subscription: null,
        isDestroyed: false,
        waitingForUpload: false,
        route: this.router.routerState.snapshot.url + '#arts',
    };

    /**
     * Map that store the face distribution. Used to avoid error when deleting faces with arts assigned
     * key: number - The campaign face id
     */
    protected faceDistribution = new Map<number, OpportunityFaceArtDates[]>();

    public undeletableArts = new Set<number>();

    public loadingDistribution = false;

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private clipboard: Clipboard,
        private matDialog: MatDialog,
        private translateService: TranslateService,
        private invianUploadingService: InvianUploadingService,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        public stepperService: StepperService,
        public pageSizeService: PageSizeService,
        public profileService: ProfileService,
        private opportunitiesArtsService: OpportunitiesArtsService,
        private opportunitiesService: OpportunitiesService,
        private opportunitiesDistributionService: OpportunitiesDistributionService
    ) {}

    ngOnInit(): void {
        this.opportunitiesService.opportunitiesSettings
            .pipe(takeUntil(this.onDestroy))
            .subscribe((opportunitySettings) => {
                this.opportunitySettings = opportunitySettings;
            });

        this.opportunitiesService.opportunity
            .pipe(
                filter((response) => response !== null),
                take(1)
            )
            .subscribe((opportunity) => {
                if (!opportunity) return;

                this.opportunity = opportunity;

                this.params = set(this.params, 'opportunities', opportunity.id);

                if (this.opportunitySettings.mode === 'create' && this.skeleton.length === 0) return;

                this.getArts();
            });

        this.opportunitiesDistributionService.distribution.pipe(takeUntil(this.onDestroy)).subscribe((value) => {
            this.loadingDistribution = true;
            if (!isNull(value)) {
                this.faceDistribution = value;

                this.undeletableArts = new Set<number>(
                    Array.from(this.faceDistribution.values())
                        .flat()
                        .map((art) => art.opportunity.art.id)
                );

                this.loadingDistribution = false;
                return;
            }

            if (this.opportunitySettings.mode === 'create') {
                this.opportunitiesDistributionService.distribution = new Map();
                return;
            }

            this.getDistribution$().subscribe((distribution) => {
                this.opportunitiesDistributionService.distribution = distribution;
            });
        });

        merge(this.opportunitiesArtsService.onCreateTemporaryArt, this.opportunitiesArtsService.onDeleteTemporaryArt)
            .pipe(debounceTime(300), distinctUntilChanged(), takeUntil(this.onDestroy))
            .subscribe(() => {
                this.getArts();
            });

        this.handleFileUploadCompletion();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
        if (this.listenerUpload.subscription && !this.listenerUpload.waitingForUpload) {
            this.listenerUpload.subscription.unsubscribe();
        }
        this.listenerUpload.isDestroyed = true;
    }

    /**
     * Used to avoid deleting faces with arts assigned
     * @returns : Observable<Map<number, OpportunityFaceArtDates[]> - The distribution of the faces
     */
    private getDistribution$(): Observable<Map<number, OpportunityFaceArtDates[]>> {
        return this.opportunitiesDistributionService
            .getAll({
                opportunities: this.opportunity!.id,
                fields: [
                    'id',
                    'opportunity.art',
                    'opportunity.face',
                    'sale_value',
                    'date',
                    'art_temporary',
                    'duration',
                    'with_schedule',
                    'with_reproductions',
                ],
                sort: {
                    id: SortDirection.ASC,
                },
                paginate: false,
            })
            .pipe(
                map((response) => {
                    const faceDistribution = new Map<number, OpportunityFaceArtDates[]>();
                    const valueGrouped = groupBy(response.data, 'opportunity.face.id');

                    Object.entries(valueGrouped).forEach((entries) => {
                        const [key, value] = entries;
                        faceDistribution.set(Number(key), value as any);
                    });
                    return faceDistribution;
                })
            );
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private handleFileUploadCompletion(): void {
        this.listenerUpload.subscription = this.invianUploadingService.uploadFinished$
            .pipe(filter((fileUploaded) => fileUploaded.id === this.listenerUpload.route))
            .subscribe((fileUploaded) => {
                const valuesWithoutParentId: OpportunityArt[] = [];
                const artsGroupedByParentId = new Map<number, OpportunityArt[]>();
                const artsBeingAddedToExistingParent = new Map<number, OpportunityArt[]>();

                fileUploaded.filesUpload.forEach((fileUploaded) => {
                    if (!fileUploaded.response || fileUploaded.status !== 'success') return;
                    const OpportunityArt: OpportunityArt = fileUploaded.response.data;

                    if (fileUploaded.meta && fileUploaded.meta['parentArtId']) {
                        const parentArtId = fileUploaded.meta['parentArtId'] as number;

                        if (this.arts.find((art) => art.art_temporary.id === parentArtId)) {
                            setInMapArray(artsBeingAddedToExistingParent, parentArtId, OpportunityArt);
                        } else {
                            setInMapArray(artsGroupedByParentId, parentArtId, OpportunityArt);
                        }
                    } else {
                        valuesWithoutParentId.push(OpportunityArt);
                    }
                });

                // If there are arts to be grouped to an existing parent art, group them and then assign the parent art

                if (artsBeingAddedToExistingParent.size > 0) {
                    sendObservablesInSequence(this.addMoreArtsTo(artsBeingAddedToExistingParent)).subscribe({
                        next: () => {
                            this.getArts();
                        },
                        error: () => {
                            this.loading = false;
                        },
                    });
                }

                if (valuesWithoutParentId.length === 0 && artsGroupedByParentId.size === 0) {
                    this.listenerUpload.waitingForUpload = false;

                    if (this.listenerUpload.isDestroyed) {
                        this.listenerUpload.subscription?.unsubscribe();
                    }
                    return;
                }

                const requests$ = valuesWithoutParentId.map((file) => {
                    return this.opportunitiesArtsService.create({
                        arts_temporary_id: file.id,
                        opportunities_id: this.opportunity!.id,
                        generate_dates: true,
                    });
                });

                if (artsGroupedByParentId.size > 0) {
                    for (const [key, value] of artsGroupedByParentId) {
                        if (value.length === 0) return;
                        requests$.push(this.addGroupedArts$(key, value));
                    }
                }

                if (this.filteredArts.length + requests$.length > this.pageSizeService.getPageSizeValue()) {
                    this.skeleton = new Array(this.pageSizeService.getPageSizeValue()).fill(0);
                } else {
                    this.skeleton = new Array(this.filteredArts.length + requests$.length).fill(0);
                }

                sendObservablesInSequence(requests$).subscribe({
                    next: (responses) => {
                        this.listenerUpload.waitingForUpload = false;

                        if (this.listenerUpload.isDestroyed) {
                            this.listenerUpload.subscription?.unsubscribe();
                            return;
                        }
                        this.invianMessages.success(responses[0].message);
                        this.opportunitiesArtsService.onCreateTemporaryArt = responses.map((response) => response.data);
                    },
                });
            });
    }

    private getArts(emits?: { emitArtEdition?: TemporaryArt[] }): void {
        this.loading = true;

        if (this.skeleton.length === 0) {
            this.skeleton = new Array(this.pageSizeService.getPageSizeValue()).fill(0);
        }

        this.opportunitiesArtsService
            .getAll(this.params)
            .pipe(takeUntil(this.onDestroy))
            .subscribe((response) => {
                this.arts = response.data;
                this.loading = false;
                this.opportunitiesService.setSettingsByKey('fullfilled.arts', response.data.length);
                this.onPageChange();
                if (emits?.emitArtEdition) this.emitArtEdition(emits.emitArtEdition);
            });
    }

    private emitArtEdition(arts: TemporaryArt[]): void {
        this.opportunitiesArtsService.onUpdateTemporaryArt = arts;
    }

    private addMoreArtsTo(
        artsBeingAddedToExistingParent: Map<number, OpportunityArt[]>
    ): Observable<ResponseI<ChildrenTemporaryArt>>[] {
        const totalRequests$: Observable<ResponseI<ChildrenTemporaryArt>>[] = [];
        for (const [key, value] of artsBeingAddedToExistingParent) {
            const groupedArts$: Observable<ResponseI<ChildrenTemporaryArt>>[] = value.map((art) => {
                const body: GroupedArtTemporaryInput = {
                    parent_arts_temporary_id: key,
                    arts_temporary_id: art.id,
                };
                return this.opportunitiesArtsService.createTemporaryGroupedArt(body);
            });

            totalRequests$.push(...groupedArts$);
        }

        return totalRequests$;
    }

    private approveArt(element: any, params: any): void {
        element.loading = true;
        this.invianConfirmation
            .ensureAction({
                title: 'ensure_action.label',
                template: [
                    {
                        label: 'strong',
                        text: '',
                    },
                    {
                        label: 'span',
                        text: 'approve.information',
                    },
                ],
                icon: {
                    show: true,
                    name: 'heroicons_outline:exclamation-triangle',
                    color: 'warning',
                },
                actions: {
                    confirm: { show: true, label: 'approve.label', color: 'primary' },
                    cancel: { show: true, label: 'cancel.label' },
                },
                dismissible: true,
            })
            .afterClosed()
            .subscribe((result) => {
                if (result === 'confirmed') {
                    params.observation = result;
                    this.opportunitiesService.update(element.id, params).subscribe({
                        next: (response) => {
                            element.loading = false;
                            element.status = response.data.status;
                            this.invianMessages.success(response.message);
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

    private rejectArt(element: any, params: any): void {
        element.loading = true;

        const dialogRef = this.matDialog.open(ArtObserveDialogComponent, {
            width: '100%',
            maxWidth: '512px',
            panelClass: 'p-0-dialog',
            autoFocus: false,
        });
        dialogRef.afterClosed().subscribe((result) => {
            if (result && result !== '') {
                params.observation = result;
                this.opportunitiesArtsService.update(element.id, params).subscribe({
                    next: (response: ResponseI) => {
                        element.loading = false;
                        element.status = response.data.status;
                        element.observation = response.data.observation;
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

    private art2String(obj: OpportunityArt): string {
        if (!this.opportunity) return '';

        let texto = '';
        texto += `** ${this.translateService.instant('art.label')} **\n`;
        texto += `${this.translateService.instant('request.label')}: ${this.opportunity.name}\n`;
        texto += `${this.translateService.instant('art.label')}: ${obj.art_temporary.name}\n`;

        if (obj.art_temporary.description) {
            texto += `${this.translateService.instant('description.label')}: ${obj.art_temporary.description}\n`;
        }

        if (obj.art_temporary.type) {
            texto += `${this.translateService.instant('type.label')}: ${this.translateService.instant(
                obj.art_temporary.type + '.label'
            )}\n`;
        }

        if (obj.art_temporary.path) {
            texto += `URL: ${BaseUrl.format(obj.art_temporary.path)}\n`;
        }

        if (obj.art_temporary.size) {
            texto += `${this.translateService.instant('size.label')}: ${Files.transformSize(obj.art_temporary.size)}\n`;
        }

        if (
            obj.art_temporary.duration &&
            (obj.art_temporary.type === 'video' ||
                obj.art_temporary.type === 'carousel' ||
                obj.art_temporary.type === 'sequence')
        ) {
            texto += `${this.translateService.instant('duration.label')}: ${Duration.convertSecondsToReadableTime(
                obj.art_temporary.duration
            )}\n`;
        }

        return texto;
    }

    /**
     * Assign the arts to the parent art and then assign the parent art.
     * @param parentId : number - Id of the art of type sequence or carousel
     * @param arts : OpportunityArt[] - Array of arts to be grouped and belongs to the parent art
     * @returns Observable<ResponseI<any>> - Response of the grouped arts
     */
    private addGroupedArts$(parentId: number, arts: OpportunityArt[], startPosition = 1): Observable<ResponseI<any>> {
        const groupedArts$: Observable<ResponseI<ChildrenTemporaryArt>>[] = arts.map((art, index) => {
            const body: GroupedArtTemporaryInput = {
                parent_arts_temporary_id: parentId,
                arts_temporary_id: art.id,
                position: index + startPosition,
            };
            return this.opportunitiesArtsService.createTemporaryGroupedArt(body);
        });

        return sendObservablesInSequence(groupedArts$).pipe(
            switchMap(() => {
                return this.opportunitiesArtsService.create({
                    arts_temporary_id: parentId,
                    opportunities_id: this.opportunity!.id,
                    generate_dates: true,
                });
            })
        );
    }

    private openUploadArtDialog(data: UploadArtDialogData): Observable<UploadArtDialogResponse> {
        return this.matDialog
            .open<UploadArtDialogComponent, UploadArtDialogData>(UploadArtDialogComponent, {
                autoFocus: false,
                width: '100%',
                maxWidth: '1000px',
                maxHeight: '90vh',
                data: data,
            })
            .afterClosed()
            .pipe(
                filter((response) => response !== undefined),
                map((response: UploadArtDialogResponse) => {
                    const { arts, formGroup } = response;
                    return { arts, formGroup };
                })
            );
    }

    /**
     * Call the upload files service to upload the arts and group them if necessary
     * @param parentArtId : number | null - Id of the parent art
     * @param formGroups : FormGroup[] - Array of form groups with the arts to be uploaded
     */
    private uploadAndGroupChildrenArts(parentArtId: number | null, formGroups: FormGroup[]): void {
        const formDatas: FormData[] = [];
        const data: any[] = [];

        formGroups.forEach((artForm: FormGroup) => {
            if (artForm.get('file')?.value) {
                formDatas.push(this.prepareArtForm(artForm));
            } else {
                const value = artForm.getRawValue();
                const params = {
                    name: value.name,
                    description: value.description,
                    duration: value.duration,
                };
                data.push(params);
            }
        });

        const body: FormDataUpload = {
            route: '/nucleooh/v2/arts/temporary',
            formData: formDatas,
            data: data,
            listenerRoute: this.router.routerState.snapshot.url + '#arts',
        };

        if (parentArtId) set(body, 'meta', { parentArtId });

        this.listenerUpload.waitingForUpload = true;
        this.invianUploadingService.uploadFilesNext = body;
    }

    private getParentId(formGroup?: FormGroup): Observable<number | null> {
        if (!formGroup?.get('type') || formGroup?.get('type')?.value === 'simple') {
            return new Observable((observer) => observer.next(null));
        }

        return this.opportunitiesArtsService
            .createTemporaryArt({
                name: formGroup.get('name')?.value,
                type: formGroup.get('type')?.value,
            })
            .pipe(map((response) => response.data.id));
    }

    private prepareArtForm(art: FormGroup): FormData {
        const formData = new FormData();
        const artValue = art.value;

        formData.append('file', artValue.file);
        formData.append('name', artValue.name.toString() || Files.getFilename(artValue.file.name).toString());
        formData.append('description', artValue.description ?? '');
        formData.append('duration', artValue.duration);

        return formData;
    }

    private updateTemporaryArt(id: number, data: any): void {
        this.opportunitiesArtsService.updateTemporaryArt(id, data).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.getArts({
                    emitArtEdition: [response.data],
                });
            },
        });
    }

    private updateUploadTemporaryArt(id: number, data: any): void {
        const formData = new FormData();

        formData.append('file', data.file);
        formData.append('name', data.name);
        formData.append('description', data.description ?? '');
        formData.append('duration', data.duration.toString());

        this.opportunitiesArtsService.updateUploadTemporaryArt(id, formData).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.getArts({
                    emitArtEdition: [response.data],
                });
            },
            error: (error: HttpErrorResponse) => {
                this.invianMessages.error(error.error?.message || error.message);
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Sort table
     * @param sort : Sort - sort object
     */
    public getSort(value: Sort): void {
        this.params = set(this.params, 'sort', {
            [value.active]: value.direction,
        });

        this.getArts();
    }

    public editSimpleArt(art: OpportunityArt): void {
        this.matDialog
            .open<EditSimpleArtDialogComponent, EditSimpleArtData>(EditSimpleArtDialogComponent, {
                data: {
                    name: art.art_temporary.name,
                    description: art.art_temporary.description,
                    duration: art.art_temporary.duration,
                    path: art.art_temporary.path,
                    size: art.art_temporary.size,
                    type: art.art_temporary.type,
                    editMode: 'total',
                    viewDescription: true,
                },
                width: '100%',
                maxWidth: '800px',
                autoFocus: false,
                disableClose: true,
            })
            .afterClosed()
            .subscribe((response) => {
                if (!response) return;

                if (response.file) {
                    this.updateUploadTemporaryArt(art.art_temporary.id, response);
                } else {
                    this.updateTemporaryArt(art.art_temporary.id, response);
                }
            });
    }

    public goToDetails(art: OpportunityArt): void {
        if (art.art_temporary.type !== FileTypes.sequence && art.art_temporary.type !== FileTypes.carousel) return;
        this.matDialog
            .open(ArtTypesDialogComponent, {
                maxWidth: '900px',
                width: '100%',
                maxHeight: '90vh',
                data: {
                    art: {
                        id: art.id,
                        name: art.art_temporary.name,
                        arts_temporary_id: art.art_temporary.id,
                        campaigns: 0,
                    },
                    editable: this.opportunitySettings.editable['arts'],
                    type: 'temporary_v2',
                    viewDescription: true,
                },
                autoFocus: false,
            })
            .afterClosed()
            .subscribe((reload: boolean) => {
                if (!reload) return;

                this.getArts();
            });
    }

    public updateArtsTemporary(element: any, status: string): void {
        if (!this.opportunitySettings.editable.arts) return;

        const params = {
            status: status,
            observation: null,
        };

        if (status === 'approved') {
            this.approveArt(element, params);
        }

        if (status === 'rejected') {
            this.rejectArt(element, params);
        }
    }

    public deleteArt(artId: number): void {
        if (!this.opportunitySettings.editable.arts) return;

        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe({
                next: (response) => {
                    if (response === 'confirmed') {
                        this.opportunitiesArtsService.delete(artId).subscribe({
                            next: (response) => {
                                this.invianMessages.success(response.message);

                                if (this.filteredArts.length - 1 >= 0) {
                                    this.skeleton = new Array(this.filteredArts.length - 1).fill(0);
                                }

                                this.opportunitiesArtsService.onDeleteTemporaryArt = [artId];
                            },
                        });
                    }
                },
            });
    }

    public copyToClipboard(data: OpportunityArt): void {
        if (!data) return;
        const texto = this.art2String(data);
        this.invianMessages.success('copy_to_clipboard.copied');
        this.clipboard.copy(texto);
    }

    public download(row: OpportunityArt): void {
        if (!row.art_temporary.path) return;

        let path = row.art_temporary.path;

        if (row.type === FileTypes.html) path = Files.htmlToZip(path);

        Files.download(BaseUrl.format(path), row.art_temporary.name);
    }

    /**
     * Manage the opening of the upload art dialog
     * @param reason : 'add' | 'replace' | 'addToGroup' - Reason to open the upload art dialog
     * @param art : OpportunityArt - Art to be replaced or to be added to a group
     */
    public switchOpenUploadArtDialog(reason: 'add' | 'addToGroup', art?: OpportunityArt): void {
        if (reason === 'add') {
            this.openUploadArtDialog({
                viewDescription: true,
            })
                .pipe(
                    switchMap((response) =>
                        this.getParentId(response.formGroup).pipe(
                            map((parentId) => ({
                                parentId,
                                arts: response.arts,
                            }))
                        )
                    )
                )
                .subscribe(({ parentId, arts }) => {
                    this.uploadAndGroupChildrenArts(parentId, arts);
                });
            return;
        }

        if (
            reason === 'addToGroup' &&
            art &&
            (art.art_temporary.type === FileTypes.sequence || art.art_temporary.type === FileTypes.carousel)
        ) {
            this.openUploadArtDialog({
                addMoreArtsTo: {
                    id: art.id,
                    name: art.art_temporary.name,
                    description: art.art_temporary.description,
                    type: art.art_temporary.type as 'sequence' | 'carousel',
                },
                viewDescription: true,
            }).subscribe((response) => {
                this.uploadAndGroupChildrenArts(art.art_temporary.id, response.arts);
            });

            return;
        }
    }

    public onPageChange(): void {
        const pageSize = this.matPaginator.pageSize ?? this.pageSizeService.getPageSizeValue();
        this.filteredArts = this.arts.slice(
            this.matPaginator.pageIndex * pageSize,
            this.matPaginator.pageIndex * pageSize + pageSize
        );

        if (this.filteredArts.length > this.pageSizeService.getPageSizeValue()) {
            this.skeleton = new Array(this.pageSizeService.getPageSizeValue()).fill(0);
        } else {
            this.skeleton = new Array(this.filteredArts.length).fill(0);
        }
    }
}
