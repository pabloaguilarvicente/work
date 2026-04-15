/* eslint-disable @typescript-eslint/no-explicit-any */
import { Clipboard } from '@angular/cdk/clipboard';
import { AsyncPipe, NgClass } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
    Component,
    EventEmitter,
    Input,
    OnChanges,
    OnDestroy,
    OnInit,
    Output,
    SimpleChanges,
    ViewChild,
} from '@angular/core';
import { FormGroup } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatRippleModule } from '@angular/material/core';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { FuseConfirmationDialogComponent } from '@fuse/services/confirmation/dialog/dialog.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { Files, FileTypes } from '@invian/components/media-files/media-files.models';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { Duration } from '@invian/pipes/duration/duration.model';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { FormDataUpload, ListenerUpload, ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';
import { InvianUploadingService } from '@invian/services/uploading-list/uploading-list.service';
import {
    OpportunityArt,
    TemporaryArt,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/arts/opportunities-arts.model';
import { OpportunitiesArtsService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/arts/opportunities-arts.service';
import { ApprovalArt } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/approval-arts/approval-arts.model';
import {
    FlowErrorDialogComponent,
    FlowErrorDialogData,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/flow-header/flow-error-dialog/flow-error-dialog.component';
import { OpportunityFlow } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/opportunities-flow.model';
import { OpportunitiesFlowService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/flow/opportunities-flow.service';
import { OpportunitiesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities.service';
import { ChildrenTemporaryArt, GroupedArtTemporaryInput } from '@modules/admin/cms/arts/arts.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ArtObserveDialogComponent } from '@shared/components/art-observe-dialog/art-observe-dialog.component';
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
import { set } from 'lodash-es';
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
    selector: 'opportunities-flows-approval-arts',
    templateUrl: './approval-arts.component.html',
    imports: [
        MatTooltipModule,
        TranslateModule,
        MatButtonModule,
        MatRippleModule,
        MatIconModule,
        InvianMediaFilesComponent,
        InvianTimeAgoPipe,
        InvianDatesPipe,
        InvianDurationPipe,
        InvianFileSizesPipe,
        InvianFileDecorationPipe,
        NgClass,
        MatPaginatorModule,
        AsyncPipe,
        MatMenuModule,
        InvianTableComponent,
    ],
})
export class ApprovalArtsComponent implements OnInit, OnChanges, OnDestroy {
    public loading = false;
    public revisionArts: ApprovalArt[] = [];
    public filteredRevisionArts: ApprovalArt[] = [];
    public skeleton: number[] = [0, 1, 2, 3];

    /**
     * If the user has not the required category to update the arts,
     * this variable is going to be setted with the category name needed
     * to update the arts.
     *
     * If undefined, the user can update the arts.
     */
    @Input() public cannotApproveReason?: string;
    @Input() public flow: OpportunityFlow | null = null;
    @Input() public disabled = false;
    @Input() public canReplace = false;
    @Input() public flowResponsable? = '';
    @Output() public allApproved = new EventEmitter<OpportunityFlow>();
    @Output() public artRejected = new EventEmitter<ProcessStatus.OBSERVED | ProcessStatus.REJECTED>();
    /**
     * PENDING: All arts have an status pending
     * REJECTED: All arts have a status rejected
     * APPROVED: All arts have a status approved
     * OBSERVED: Arts have at least 1 art rejected and 1 with another status
     */
    @Output() public currentStatus = new EventEmitter<ProcessStatus>();
    @Output() public flowChange = new EventEmitter<OpportunityFlow>();

    private onDestroy = new Subject<void>();

    public cannotReplaceMsg = '';

    private listenerUpload: ListenerUpload = {
        subscription: null,
        isDestroyed: false,
        waitingForUpload: false,
        route: this.router.routerState.snapshot.url + '#replace',
    };

    private artBeingReplaced: ApprovalArt | null = null;

    public sort: Sort = {
        active: 'created_at',
        direction: SortDirection.DESC,
    };

    private params: QueryParams = {
        contains: { fields: ['name'] },
        sort: { created_at: SortDirection.DESC },
        paginate: false,
        fields: [
            'id',
            'opportunity_art',
            'opportunity_flow.status',
            'opportunity_flow.verified',
            'status',
            'updated_at',
            'created_at',
        ],
        opportunities_flows: this.flow?.id,
    };

    public viewMode: 'grid' | 'list' = 'grid';

    @ViewChild(MatPaginator) matPaginator!: MatPaginator;

    public columns: Columns[] = [
        {
            header: { key: 'status', label: 'status.label' },
            cell: 'status',
            type: 'template',
            sortable: false,
            hide: { label: 'status.label', visible: true },
        },
        {
            header: { key: 'opportunity_art.art_temporary.path', label: 'art.label' },
            cell: 'opportunity_art.art_temporary.path',
            type: 'template',
            sortable: false,
            hide: { label: 'art.label', visible: true },
        },
        {
            header: { key: 'opportunity_art.art_temporary.name', label: 'name.label' },
            cell: 'opportunity_art.art_temporary.name',
            type: 'text',
            sortable: false,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'opportunity_art.art_temporary.description', label: 'description.label' },
            cell: 'opportunity_art.art_temporary.description',
            type: 'text',
            sortable: false,
            hide: { label: 'description.label', visible: true },
        },
        {
            header: { key: 'opportunity_art.art_temporary.type', label: 'type.label' },
            cell: 'opportunity_art.art_temporary.type',
            type: 'template',
            sortable: false,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'opportunity_art.art_temporary.size', label: 'size.label' },
            cell: 'opportunity_art.art_temporary.size',
            type: 'template',
            sortable: false,
            hide: { label: 'size.label', visible: true },
        },
        {
            header: { key: 'opportunity_art.art_temporary.duration', label: 'duration.label' },
            cell: 'opportunity_art.art_temporary.duration',
            type: 'template',
            sortable: false,
            hide: { label: 'duration.label', visible: true },
        },
        {
            header: { key: 'options', label: '' },
            cell: 'options',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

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
        public pageSizeService: PageSizeService,
        private opportunitiesFlowService: OpportunitiesFlowService,
        private opportunityArtsService: OpportunitiesArtsService,
        private opportunitiesService: OpportunitiesService
    ) {}

    ngOnInit(): void {
        this.getArtsApproval(true);
        this.handleFileUploadCompletion();

        merge(
            this.opportunityArtsService.onCreateTemporaryArt,
            this.opportunityArtsService.onDeleteTemporaryArt,
            this.opportunityArtsService.onUpdateTemporaryArt
        )
            .pipe(debounceTime(300), distinctUntilChanged(), takeUntil(this.onDestroy))
            .subscribe(() => {
                this.getArtsApproval();
            });
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['flow'] && !changes['flow'].firstChange) {
            this.getArtsApproval();
        }

        if (changes['canReplace'] || changes['flowResponsable']) {
            if (this.canReplace) {
                this.cannotReplaceMsg = '';
                return;
            }

            this.cannotReplaceMsg = this.translateService.instant('flows.can_replace', {
                value: this.flowResponsable,
            });
        }
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();

        if (this.listenerUpload.subscription && !this.listenerUpload.waitingForUpload) {
            this.listenerUpload.subscription.unsubscribe();
        }

        this.listenerUpload.isDestroyed = true;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getArtsApproval(emit = true): void {
        this.loading = true;

        const params = {
            fields: [
                'id',
                'opportunity_art',
                'opportunity_flow.status',
                'opportunity_flow.verified',
                'status',
                'updated_at',
            ],
            opportunities_flows: this.flow?.id,
            paginate: false,
        };
        this.opportunitiesFlowService.getArtsApproval(params).subscribe({
            next: (response) => {
                this.revisionArts = response.data;
                this.loading = false;
                this.skeleton = new Array(this.revisionArts.length).fill(1);
                this.onPageChange();

                if (emit) {
                    this.emitCurrentRevisionArtsStatus();
                }
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private emitCurrentRevisionArtsStatus(): void {
        // Si al menos un arte está rechazado, el estado del formulario es observado
        if (this.revisionArts.length > 0 && this.revisionArts.some((art) => art.status === ProcessStatus.REJECTED)) {
            this.currentStatus.emit(ProcessStatus.OBSERVED);
            return;
        }

        // Si todas las artes están aprobados, el estado del formulario es aprobado
        if (this.revisionArts.length > 0 && this.revisionArts.every((art) => art.status === ProcessStatus.APPROVED)) {
            this.currentStatus.emit(ProcessStatus.APPROVED);
            return;
        }

        this.currentStatus.emit(ProcessStatus.PENDING);
    }

    private handleFileUploadCompletion(): void {
        this.listenerUpload.subscription = this.invianUploadingService.uploadFinished$
            .pipe(filter((fileUploaded) => fileUploaded.id === this.listenerUpload.route))
            .subscribe((fileUploaded) => {
                const valuesWithoutParentId: (OpportunityArt & { replaceFor: number })[] = [];
                const artsGroupedByParentId = new Map<number, (OpportunityArt & { replaceFor: number })[]>();

                fileUploaded.filesUpload.forEach((fileUploaded) => {
                    if (!fileUploaded.response || fileUploaded.status !== 'success') return;
                    const opportunityArt: OpportunityArt & { replaceFor: number } = {
                        ...fileUploaded.response.data,
                        replaceFor: fileUploaded.meta?.['replaceFor'],
                    };

                    if (fileUploaded.meta && fileUploaded.meta['parentArtId']) {
                        const parentArtId = fileUploaded.meta['parentArtId'] as number;

                        setInMapArray(artsGroupedByParentId, parentArtId, opportunityArt);
                    } else {
                        valuesWithoutParentId.push(opportunityArt);
                    }
                });

                if (valuesWithoutParentId.length === 0 && artsGroupedByParentId.size === 0) {
                    this.listenerUpload.waitingForUpload = false;
                    if (this.listenerUpload.isDestroyed) {
                        this.listenerUpload.subscription?.unsubscribe();
                    }
                    return;
                }

                const requests$ = valuesWithoutParentId.map((file) => {
                    return this.opportunityArtsService.replace({
                        opportunities_arts_id: file.replaceFor,
                        arts_temporary_id: file.id,
                        generate_dates: true,
                    });
                });

                if (artsGroupedByParentId.size > 0) {
                    for (const [key, value] of artsGroupedByParentId) {
                        if (value.length === 0) return;
                        requests$.push(this.addGroupedArts$(key, value));
                    }
                }

                sendObservablesInSequence(requests$).subscribe({
                    next: (responses) => {
                        this.listenerUpload.waitingForUpload = false;
                        this.loading = false;
                        if (this.listenerUpload.isDestroyed) {
                            this.listenerUpload.subscription?.unsubscribe();
                            return;
                        }

                        this.invianMessages.success(responses[0].message);
                        this.opportunityArtsService.onCreateTemporaryArt = responses.map((response) => response.data);
                        this.opportunityArtsService.onDeleteTemporaryArt = this.artBeingReplaced
                            ? [this.artBeingReplaced.opportunity_art.id]
                            : [];

                        this.artBeingReplaced = null;
                    },
                    error: () => {
                        this.listenerUpload.waitingForUpload = false;
                        if (this.listenerUpload.isDestroyed) {
                            this.listenerUpload.subscription?.unsubscribe();
                            return;
                        }
                    },
                });
            });
    }

    /**
     * Assign the arts to the parent art and then assign the parent art.
     * @param parentId : number - Id of the art of type sequence or carousel
     * @param arts : OpportunityArt[] - Array of arts to be grouped and belongs to the parent art
     * @returns Observable<ResponseI<any>> - Response of the grouped arts
     */
    private addGroupedArts$(
        parentId: number,
        arts: (OpportunityArt & { replaceFor: number })[],
        startPosition = 1
    ): Observable<ResponseI<any>> {
        const groupedArts$: Observable<ResponseI<ChildrenTemporaryArt>>[] = arts.map((art, index) => {
            const body: GroupedArtTemporaryInput = {
                parent_arts_temporary_id: parentId,
                arts_temporary_id: art.id,
                position: index + startPosition,
            };
            return this.opportunityArtsService.createTemporaryGroupedArt(body);
        });

        return sendObservablesInSequence(groupedArts$).pipe(
            switchMap(() => {
                return this.opportunityArtsService.replace({
                    opportunities_arts_id: this.artBeingReplaced!.opportunity_art.id,
                    arts_temporary_id: parentId,
                    generate_dates: true,
                });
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
                formDatas.push(this.prepareArtForm(artForm, parentArtId!));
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
            listenerRoute: this.router.routerState.snapshot.url + '#replace',
        };

        if (parentArtId) set(body, 'meta', { parentArtId });

        this.listenerUpload.waitingForUpload = true;
        this.invianUploadingService.uploadFilesNext = body;
    }

    private prepareArtForm(art: FormGroup, art_temporary_id: number): FormData {
        const formData = new FormData();
        const artValue = art.value;

        formData.append('rejected_id', art_temporary_id.toString());
        formData.append('file', artValue.file);
        formData.append('name', artValue.name?.toString() || Files.getFilename(artValue.file.name)?.toString());
        formData.append('description', artValue.description?.toString() || '');
        formData.append('duration', artValue.duration);

        return formData;
    }

    /**
     * Call the upload files service to upload the arts and group them if necessary
     * @param parentArtId : number | null - Id of the parent art
     * @param formGroups : FormGroup[] - Array of form groups with the arts to be uploaded
     */
    private uploadReplacementArt(
        parentArtId: number | null,
        formGroups: FormGroup[],
        replaceFor: OpportunityArt
    ): void {
        const formDatas: FormData[] = [];
        formGroups.forEach((artForm: FormGroup) => {
            formDatas.push(this.prepareArtForm(artForm, replaceFor.art_temporary.id));
        });

        const body: FormDataUpload = {
            route: '/nucleooh/v2/arts/temporary/replace',
            formData: formDatas,
            listenerRoute: this.router.routerState.snapshot.url + '#replace',
        };

        if (parentArtId) set(body, 'meta.parentArtId', parentArtId);

        set(body, 'meta.replaceFor', replaceFor.id);

        this.listenerUpload.waitingForUpload = true;
        this.invianUploadingService.uploadFilesNext = body;
    }

    private getParentId(formGroup?: FormGroup): Observable<number | null> {
        const rawValue = formGroup?.getRawValue();

        if (!rawValue.type || rawValue.type === 'simple') {
            return new Observable((observer) => observer.next(null));
        }

        return this.opportunityArtsService
            .createTemporaryArt({
                name: rawValue.name,
                type: rawValue.type,
            })
            .pipe(map((response) => response.data.id));
    }

    private openUploadArtDialog(type: FileTypes, art: TemporaryArt): Observable<UploadArtDialogResponse> {
        const customType = type !== FileTypes.sequence && type !== FileTypes.carousel ? 'simple' : type;
        return this.matDialog
            .open<UploadArtDialogComponent, UploadArtDialogData>(UploadArtDialogComponent, {
                autoFocus: false,
                width: '100%',
                maxWidth: '1000px',
                maxHeight: '90vh',
                data: {
                    type: customType,
                    composedArt: art,
                    viewDescription: true,
                },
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

    private art2String(obj: ApprovalArt): Observable<string> {
        return this.opportunitiesService.opportunity.pipe(
            take(1),
            map((opportunity) => {
                if (!opportunity) return '';
                let texto = '';
                texto += `** ${this.translateService.instant('art.label')} **\n`;
                texto += `${this.translateService.instant('opportunity.label')}: ${opportunity.name}\n`;
                texto += `${this.translateService.instant('art.label')}: ${obj.opportunity_art.art_temporary.name}\n`;

                if (obj.opportunity_art.art_temporary.type) {
                    texto += `${this.translateService.instant('type.label')}: ${this.translateService.instant(
                        obj.opportunity_art.art_temporary.type + '.label'
                    )}\n`;
                }

                if (obj.opportunity_art.art_temporary.path) {
                    texto += `URL: ${BaseUrl.format(obj.opportunity_art.art_temporary.path)}\n`;
                }

                if (obj.opportunity_art.art_temporary.size) {
                    texto += `${this.translateService.instant('size.label')}: ${Files.transformSize(obj.opportunity_art.art_temporary.size)}\n`;
                }

                if (
                    obj.opportunity_art.art_temporary.duration &&
                    (obj.opportunity_art.art_temporary.type === 'video' ||
                        obj.opportunity_art.art_temporary.type === 'carousel' ||
                        obj.opportunity_art.art_temporary.type === 'sequence')
                ) {
                    texto += `${this.translateService.instant('duration.label')}: ${Duration.convertSecondsToReadableTime(
                        obj.opportunity_art.art_temporary.duration
                    )}\n`;
                }

                return texto;
            })
        );
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public updateArtStatus(art: ApprovalArt, status: 'approved' | 'rejected' | 'replace' | 'pending'): void {
        // Si el estado del arte se cambia a pendiente y el flujo no está aprobado
        if (status === 'pending' && this.flow?.status !== 'approved') {
            this.matDialog
                .open(FuseConfirmationDialogComponent, {
                    autoFocus: false,
                    disableClose: true,
                    data: {
                        title: 'disapprove.dialog_title',
                        template: [
                            {
                                label: 'span',
                                text: 'disapprove.information',
                            },
                        ],
                        icon: {
                            show: true,
                            name: 'heroicons_outline:exclamation-triangle',
                            color: 'warn',
                        },
                        actions: {
                            confirm: { show: true, label: 'disapprove.label', color: 'warn' },
                            cancel: { show: true, label: 'cancel.label' },
                        },
                        dismissible: true,
                    },
                    panelClass: 'fuse-confirmation-dialog-panel',
                })
                .afterClosed()
                .subscribe((response) => {
                    if (response === 'confirmed') {
                        this.loading = true;

                        const body = {
                            status: status,
                        };
                        this.opportunitiesFlowService.updateArtStatus(art.id, body).subscribe({
                            next: (response) => {
                                this.loading = false;
                                this.flowChange.emit(response.data.opportunity_flow);
                                this.getArtsApproval();
                            },
                            error: () => {
                                this.loading = false;
                            },
                        });
                    }
                });
            return;
        }

        // Si el estado del arte se cambia a rechazado
        if (status === 'rejected') {
            this.matDialog
                .open(ArtObserveDialogComponent, {
                    width: '100%',
                    maxWidth: '512px',
                    panelClass: 'p-0-dialog',
                    autoFocus: false,
                })
                .afterClosed()
                .subscribe((observation: string) => {
                    if (observation) {
                        this.loading = true;

                        const body = {
                            status: status,
                            observation: observation,
                        };
                        this.opportunitiesFlowService.updateArtStatus(art.id, body).subscribe({
                            next: (response) => {
                                this.loading = false;
                                this.artRejected.emit(ProcessStatus.OBSERVED);
                                this.flowChange.emit(response.data.opportunity_flow);
                                this.getArtsApproval();
                            },
                            error: () => {
                                this.loading = false;
                            },
                        });
                    } else {
                        this.loading = false;
                    }
                });

            return;
        }

        // Si el estado del arte se cambia a reemplazado
        if (status === 'replace') {
            this.openUploadArtDialog(art.opportunity_art.art_temporary.type, art.opportunity_art.art_temporary)
                .pipe(
                    switchMap((response) =>
                        this.getParentId(response.formGroup).pipe(
                            map((parentId) => ({
                                parentId,
                                arts: response.arts,
                                replaceFor: art.opportunity_art,
                            }))
                        )
                    )
                )
                .subscribe(({ parentId, arts, replaceFor }) => {
                    this.loading = true;
                    this.artBeingReplaced = art;

                    if (
                        art.opportunity_art.art_temporary.type === FileTypes.sequence ||
                        art.opportunity_art.art_temporary.type === FileTypes.carousel
                    ) {
                        this.uploadAndGroupChildrenArts(parentId, arts);
                        return;
                    }

                    this.uploadReplacementArt(parentId, arts, replaceFor);
                });

            return;
        }

        // Si el estado del arte se cambia a aprobado

        this.loading = true;

        const body = {
            status: status,
        };
        this.opportunitiesFlowService.updateArtStatus(art.id, body).subscribe({
            next: (response) => {
                this.loading = false;

                this.revisionArts = this.revisionArts.map((revisionArt) => {
                    if (revisionArt.id === art.id) {
                        return response.data;
                    }
                    return revisionArt;
                });

                if (this.revisionArts.every((art) => art.status === 'approved')) {
                    this.allApproved.emit(response.data.opportunity_flow);
                }

                this.flowChange.emit(response.data.opportunity_flow);

                this.getArtsApproval();
            },
            error: (error: HttpErrorResponse) => {
                this.loading = false;

                if (error.error.code !== 406) {
                    return;
                }

                this.matDialog.open(FlowErrorDialogComponent, {
                    width: '100%',
                    maxWidth: '1000px',
                    autoFocus: false,
                    data: {
                        faceIds: error.error.data?.units_faces,
                        startDate: this.flow!.opportunity.start_date,
                        endDate: this.flow!.opportunity.finish_date,
                        opportunity: this.flow!.opportunity || 0,
                        error: error,
                    } as FlowErrorDialogData,
                });
            },
        });
    }

    /**
     * Sort table
     * @param sort : Sort - sort object
     */
    public getSort(value: Sort): void {
        this.params = set(this.params, 'sort', {
            [value.active]: value.direction,
        });

        this.getArtsApproval();
    }

    public onPageChange(): void {
        const pageSize = this.matPaginator.pageSize ?? this.pageSizeService.getPageSizeValue();
        this.filteredRevisionArts = this.revisionArts.slice(
            this.matPaginator.pageIndex * pageSize,
            this.matPaginator.pageIndex * pageSize + pageSize
        );

        if (this.filteredRevisionArts.length > this.pageSizeService.getPageSizeValue()) {
            this.skeleton = new Array(this.pageSizeService.getPageSizeValue()).fill(0);
        } else {
            this.skeleton = new Array(this.filteredRevisionArts.length).fill(0);
        }
    }

    public copyToClipboard(data: ApprovalArt): void {
        if (!data) return;
        this.art2String(data).subscribe((texto) => {
            this.invianMessages.success('copy_to_clipboard.copied');
            this.clipboard.copy(texto);
        });
    }

    public download(row: OpportunityArt): void {
        if (!row.art_temporary.path) return;

        let path = row.art_temporary.path;

        if (row.type === FileTypes.html) path = Files.htmlToZip(path);

        Files.download(BaseUrl.format(path), row.art_temporary.name);
    }
}
