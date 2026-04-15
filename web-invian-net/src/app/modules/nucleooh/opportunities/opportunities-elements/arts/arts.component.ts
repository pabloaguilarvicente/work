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
import { MatPaginator } from '@angular/material/paginator';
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
import { ChildrenTemporaryArt, GroupedArtTemporaryInput } from '@modules/admin/cms/arts/arts.model';
import {
    OpportunityArt,
    TemporaryArt,
    TemporaryArtCreate,
} from '@modules/nucleooh/opportunities/opportunities-elements/arts/opportunities-arts.model';
import { OpportunitiesArtsService } from '@modules/nucleooh/opportunities/opportunities-elements/arts/opportunities-arts.service';
import { OpportunitiesService } from '@modules/nucleooh/opportunities/opportunities.service';
import { Opportunity, OpportunitySettings } from '@modules/nucleooh/opportunities/opportunity.model';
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
import { chunk, indexOf, set } from 'lodash-es';
import { catchError, filter, map, Observable, Subject, switchMap, take, takeUntil, throwError } from 'rxjs';

@Component({
    selector: 'nucleooh-opportunities-arts',
    templateUrl: './arts.component.html',
    imports: [
        AsyncPipe,
        NgClass,
        NgTemplateOutlet,
        MatButtonModule,
        MatIconModule,
        MatMenuModule,
        MatProgressSpinnerModule,
        MatTooltipModule,
        MatPaginator,
        TranslateModule,
        InvianFileDecorationPipe,
        InvianDurationPipe,
        InvianFileSizesPipe,
        InvianMediaFilesComponent,
        InvianTableComponent,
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
            hide: { label: 'art_temporary.name.label', visible: true },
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

    public skeleton = Array(5).fill(0);

    private listenerUpload: ListenerUpload = {
        subscription: null,
        isDestroyed: false,
        waitingForUpload: false,
        route: this.router.routerState.snapshot.url + '#arts',
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private matDialog: MatDialog,
        private clipboard: Clipboard,
        private translateService: TranslateService,
        private invianUploadingService: InvianUploadingService,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        public stepperService: StepperService,
        public pageSizeService: PageSizeService,
        public profileService: ProfileService,
        private opportunitiesArtsService: OpportunitiesArtsService,
        private opportunitiesService: OpportunitiesService
    ) {}

    ngOnInit(): void {
        this.opportunitiesService.opportunitiesSettings.pipe(takeUntil(this.onDestroy)).subscribe((requestSettings) => {
            this.opportunitySettings = requestSettings;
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

                if (this.opportunitySettings.mode === 'create') return;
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
     * Sort table
     * @param sort : Sort - sort object
     */
    public getSort(value: Sort): void {
        this.params = set(this.params, 'sort', {
            [value.active]: value.direction,
        });

        this.getArts();
    }

    private handleFileUploadCompletion(): void {
        this.listenerUpload.subscription = this.invianUploadingService.uploadFinished$
            .pipe(filter((fileUploaded) => fileUploaded.id === this.listenerUpload.route))
            .subscribe((fileUploaded) => {
                const valuesWithoutParentId: TemporaryArt[] = [];
                const artsGroupedByParentId = new Map<number, TemporaryArt[]>();
                const artsBeingAddedToExistingParent = new Map<number, TemporaryArt[]>();
                const clients = this.getClientsIds();
                fileUploaded.filesUpload.forEach((fileUploaded) => {
                    if (!fileUploaded.response) return;
                    const opportunityArts: TemporaryArt[] = fileUploaded.response.data;

                    if (fileUploaded.meta && fileUploaded.meta['parentArtIds'][0]) {
                        const parentArtsId = fileUploaded.meta['parentArtIds'] as number[];
                        for (const art of opportunityArts) {
                            const index = indexOf(clients, art.client?.id);
                            if (index !== -1) {
                                if (this.arts.find((art) => art.art_temporary.id === parentArtsId[index])) {
                                    setInMapArray(artsBeingAddedToExistingParent, parentArtsId[index], art);
                                } else {
                                    setInMapArray(artsGroupedByParentId, parentArtsId[index], art);
                                }
                            }
                        }
                    } else {
                        valuesWithoutParentId.push(...opportunityArts);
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
                        opportunities_id: this.opportunitiesService.mediaOwnerRequestRlValue[file.client.id],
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

                        const artStore: Record<number, number>[] = [];
                        const groupedBySameArt = chunk(responses, 2);

                        groupedBySameArt.forEach((sameArt) => {
                            const obj: Record<number, number> = {};
                            sameArt.forEach((art) => {
                                obj[art.data.opportunity.id] = art.data.art_temporary.id;
                            });
                            artStore.push(obj);
                        });

                        this.opportunitiesArtsService.artStore = artStore;
                        this.opportunitiesArtsService.onCreateTemporaryArt = responses.map((response) => response.data);
                        this.invianMessages.success(responses[0].message);

                        this.getArts();
                    },
                });
            });
    }

    private getArts(): void {
        this.loading = true;

        this.opportunitiesArtsService
            .getAll(this.params)
            .pipe(takeUntil(this.onDestroy))
            .subscribe((response) => {
                this.arts = response.data;
                this.loading = false;
                this.opportunitiesService.setSettingsByKey('fullfilled.arts', response.data.length);
                this.onPageChange();
            });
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
                    editMode: 'partial',
                },
                width: '100%',
                maxWidth: '800px',
                autoFocus: false,
                disableClose: true,
            })
            .afterClosed()
            .subscribe((response) => {
                if (!response) return;

                this.opportunitiesArtsService.update(art.id, response).subscribe({
                    next: (response) => {
                        this.invianMessages.success(response.message);

                        this.getArts();
                    },
                });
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
                    type: 'nucleooh_temporary_v2',
                },
                autoFocus: false,
            })
            .afterClosed()
            .subscribe((reload: boolean) => {
                if (!reload) return;

                this.getArts();
            });
    }

    private addMoreArtsTo(
        artsBeingAddedToExistingParent: Map<number, TemporaryArt[]>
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

                                this.getArts();
                                this.opportunitiesArtsService.onDeleteTemporaryArt = [artId];
                            },
                        });
                    }
                },
            });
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

    public copyToClipboard(data: OpportunityArt): void {
        if (!data) return;
        const texto = this.art2String(data);
        this.invianMessages.success('copy_to_clipboard.copied');
        this.clipboard.copy(texto);
    }

    private art2String(obj: OpportunityArt): string {
        if (!this.opportunity) return '';

        let texto = '';
        texto += `** ${this.translateService.instant('art.label')} **\n`;
        texto += `${this.translateService.instant('opportunity.label')}: ${this.opportunity.name}\n`;
        texto += `${this.translateService.instant('art.label')}: ${obj.art_temporary.name}\n`;

        if (obj.art_temporary.duration) {
            texto += `${this.translateService.instant('duration.label')}: ${Duration.convertSecondsToReadableTime(
                obj.art_temporary.duration
            )}\n`;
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

        return texto;
    }

    public download(row: OpportunityArt): void {
        if (!row.art_temporary.path) return;

        let path = row.art_temporary.path;

        if (row.type === FileTypes.html) path = Files.htmlToZip(path);

        Files.download(BaseUrl.format(path), row.art_temporary.name);
    }

    /**
     * Assign the arts to the parent art and then assign the parent art.
     * @param parentId : number - Id of the art of type sequence or carousel
     * @param arts : OpportunityArt[] - Array of arts to be grouped and belongs to the parent art
     * @returns Observable<ResponseI<any>> - Response of the grouped arts
     */
    private addGroupedArts$(parentId: number, arts: TemporaryArt[], startPosition = 1): Observable<ResponseI<any>> {
        const groupedArts$: Observable<ResponseI<ChildrenTemporaryArt>>[] = arts.map((art, index) => {
            const body: GroupedArtTemporaryInput = {
                parent_arts_temporary_id: parentId,
                arts_temporary_id: art.id,
                position: index + startPosition,
            };
            return this.opportunitiesArtsService.createTemporaryGroupedArt(body);
        });

        return sendObservablesInSequence(groupedArts$).pipe(
            switchMap((response) => {
                return this.opportunitiesArtsService.create({
                    arts_temporary_id: parentId,
                    opportunities_id: this.opportunitiesService.mediaOwnerRequestRlValue[response[0].data.client!.id],
                    generate_dates: true,
                });
            })
        );
    }

    /**
     * Manage the opening of the upload art dialog
     * @param reason : 'add' | 'replace' | 'addToGroup' - Reason to open the upload art dialog
     * @param art : OpportunityArt - Art to be replaced or to be added to a group
     */
    public switchOpenUploadArtDialog(reason: 'add' | 'replace' | 'addToGroup', art?: OpportunityArt): void {
        if (reason === 'add') {
            this.openUploadArtDialog({})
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

        if (reason === 'replace' && art) {
            this.openUploadArtDialog({
                replaceArt: art.art_temporary,
            })
                .pipe(
                    switchMap((response) =>
                        this.opportunitiesArtsService.delete(art.id).pipe(
                            map(() => response),
                            catchError((error: HttpErrorResponse) => {
                                return throwError(() => new Error(error.message));
                            })
                        )
                    ),
                    switchMap((response) =>
                        this.getParentId(response.formGroup).pipe(
                            map((parentId) => ({
                                parentId,
                                arts: response.arts,
                            }))
                        )
                    )
                )
                .subscribe({
                    next: (response) => {
                        this.uploadAndGroupChildrenArts(response.parentId, response.arts);
                    },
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
            }).subscribe((response) => {
                this.uploadAndGroupChildrenArts([art.art_temporary.id], response.arts);
            });

            return;
        }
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
    private uploadAndGroupChildrenArts(parentArtIds: number[] | null[], formGroups: FormGroup[]): void {
        const formDatas: FormData[] = [];
        formGroups.forEach((artForm: FormGroup) => {
            formDatas.push(this.prepareArtForm(artForm));
        });

        const body: FormDataUpload = {
            route: '/nucleooh/v2/advertiser/arts/temporary',
            formData: formDatas,
            listenerRoute: this.router.routerState.snapshot.url + '#arts',
        };

        if (parentArtIds) set(body, 'meta', { parentArtIds });

        this.listenerUpload.waitingForUpload = true;
        this.invianUploadingService.uploadFilesNext = body;
    }

    private getParentId(formGroup?: FormGroup): Observable<number[] | null[]> {
        const clients = this.getClientsIds();

        if (!formGroup?.get('type') || formGroup?.get('type')?.value === 'simple') {
            return new Observable((observer) => observer.next(Array(clients.length).fill(null)));
        }

        const body: Partial<TemporaryArtCreate>[] = [];

        this.getClientsIds().forEach((client) => {
            body.push({
                clients_id: client,
                name: formGroup?.get('name')?.value,
                type: formGroup?.get('type')?.value,
            });
        });

        return this.opportunitiesArtsService
            .createTemporaryArt(body)
            .pipe(map((response) => response.data.map((art) => art.id)));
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

    private prepareArtForm(art: FormGroup): FormData {
        const formData = new FormData();
        const artValue = art.value;

        formData.append('file', artValue.file);
        formData.append('name', artValue.name.toString() || Files.getFilename(artValue.file.name).toString());
        formData.append('duration', artValue.duration);

        const clients = this.getClientsIds();

        clients.forEach((client) => {
            formData.append('clients_id[]', client.toString());
        });

        return formData;
    }

    private getClientsIds(): number[] {
        if (this.opportunitySettings.mode === 'create') {
            return this.opportunitiesService.getMediaOwnerIds();
        }

        if (!this.opportunity) return [];

        return [this.opportunity.client.id];
    }
}
