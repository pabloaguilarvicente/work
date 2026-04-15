/* eslint-disable @typescript-eslint/no-explicit-any */
import { Clipboard } from '@angular/cdk/clipboard';
import { AsyncPipe, NgClass, NgTemplateOutlet } from '@angular/common';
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
import { FileTypes, Files } from '@invian/components/media-files/media-files.models';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { FormDataUpload } from '@invian/services/uploading-list/uploading-list.model';
import { InvianUploadingService } from '@invian/services/uploading-list/uploading-list.service';
import { RequestSettings } from '@modules/admin/apps/nucleooh/requests/requests.model';
import { Art, ChildrenTemporaryArt, GroupedArtTemporaryInput } from '@modules/admin/cms/arts/arts.model';
import { ArtsService } from '@modules/admin/cms/arts/arts.service';
import { NucleoohRequestsService } from '@modules/nucleooh/requests/nucleooh-requests.service';
import { NucleoohRequest, NucleoohRequestArtTemporary } from '@modules/nucleooh/requests/requests.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ArtTypesDialogComponent } from '@shared/components/dialogs/art-types/art-types.component';
import {
    EditSimpleArtData,
    EditSimpleArtDialogComponent,
} from '@shared/components/dialogs/edit-simple-art-dialog/edit-simple-art-dialog.component';
import {
    UploadArtDialogComponent,
    UploadArtDialogData,
} from '@shared/components/dialogs/upload-art-dialog/upload-art-dialog.component';
import { setInMapArray } from '@shared/functions/map-process';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { PageSizeService } from '@shared/services/page-size.service';
import { ProfileService } from '@shared/services/profile.service';
import { StepperService } from '@shared/services/stepper.service';
import { chunk, cloneDeep, indexOf, set } from 'lodash-es';
import { Observable, Subject, forkJoin, map as rxjsmap, switchMap, take, takeUntil } from 'rxjs';

@Component({
    selector: 'nucleooh-requests-arts',
    templateUrl: './arts.component.html',
    imports: [
        AsyncPipe,
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatPaginatorModule,
        NgTemplateOutlet,
        MatProgressSpinnerModule,
        MatMenuModule,
        TranslateModule,
        InvianMediaFilesComponent,
        InvianFileDecorationPipe,
        InvianTableComponent,
        InvianFileSizesPipe,
        InvianDurationPipe,
    ],
})
export class ArtsComponent implements OnInit, OnDestroy {
    private onDestroy = new Subject<void>();
    private params: QueryParams = {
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
        contains: { fields: ['name'] },
        sort: { created_at: SortDirection.DESC },
        paginate: false,
    };
    public fileTypes: typeof FileTypes = FileTypes;

    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    public approvalPermissions: Record<string, boolean> = {
        approval_art: false,
        approval_campaign: false,
        quote: false,
        business_proposal: false,
    };
    public columns: Columns[] = [
        {
            header: { key: 'status', label: 'status.label' },
            cell: 'status',
            type: 'template',
            sortable: false,
            hide: { label: 'status.label', visible: true },
        },
        {
            header: { key: 'path', label: 'art.label' },
            cell: 'path',
            type: 'template',
            sortable: false,
            hide: { label: 'art.label', visible: true },
        },
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: false,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'type', label: 'type.label' },
            cell: 'type',
            type: 'template',
            sortable: false,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'size', label: 'size.label' },
            cell: 'size',
            type: 'template',
            sortable: false,
            hide: { label: 'size.label', visible: true },
        },
        {
            header: { key: 'duration', label: 'duration.label' },
            cell: 'duration',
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
            header: { key: 'client.name', label: 'media_owner.label' },
            cell: 'client.name',
            type: 'text',
            sortable: false,
            hide: { label: 'media_owner.label', visible: true },
        },
        {
            header: { key: 'options', label: '' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];
    public dataSource: NucleoohRequestArtTemporary[] = [];
    public filteredDatasource: NucleoohRequestArtTemporary[] = [];
    public loading = false;
    public request: NucleoohRequest | null = null;
    public requestSettings!: RequestSettings;
    public skeleton = new Array(4).fill(0);
    public sort: Sort = {
        active: 'created_at',
        direction: SortDirection.DESC,
    };
    public viewMode: 'grid' | 'list' = 'grid';

    private artsWithCopy = new Map<number, number[]>();

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private clipboard: Clipboard,
        private matDialog: MatDialog,
        private translateService: TranslateService,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private invianUploadingService: InvianUploadingService,
        public pageSizeService: PageSizeService,
        public profileService: ProfileService,
        public stepperService: StepperService,
        private requestService: NucleoohRequestsService,
        private artsService: ArtsService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hook methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.requestService.requestSettingsValue$.pipe(takeUntil(this.onDestroy)).subscribe((requestSettings) => {
            this.requestSettings = requestSettings;
        });

        this.requestService.requestValue$.pipe(takeUntil(this.onDestroy)).subscribe((request) => {
            if (!request || !this.newRequestHaveRelevantChanges(request)) return;

            this.request = request;
            this.params = set(this.params, 'requests', request.id);

            this.requestService.assignedArtsValue$.pipe(take(1)).subscribe((arts) => {
                if (arts) {
                    this.dataSource = arts;
                    this.onPageChange();
                    this.loading = false;
                    this.requestService.setRequestSettingsByKey('fullfilled.arts', arts.length);
                } else if (this.requestSettings.mode === 'update') {
                    this.getArts();
                }
            });
        });

        this.handleFileUploadCompletion();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------
    public copyToClipboard(data: NucleoohRequestArtTemporary): void {
        if (!data) return;
        const texto = this.art2String(data);
        this.invianMessages.success('copy_to_clipboard.copied');
        this.clipboard.copy(texto);
    }

    public deleteArt(art: number): void {
        if (!this.requestSettings.editable.arts) return;
        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe({
                next: (response) => {
                    if (response === 'confirmed') {
                        const arts = this.artsWithCopy.get(art) ?? [art];
                        const deletes$ = arts.map((id) => this.requestService.deleteRequestArt(id));

                        sendObservablesInSequence(deletes$).subscribe({
                            next: (response) => {
                                this.invianMessages.success(response[0].message);

                                if (this.requestSettings.fullfilled.distribution) {
                                    this.requestService.artUnassignNext = arts;
                                }
                                this.getArts(false);
                            },
                            error: () => {
                                this.loading = false;
                            },
                        });
                    }
                },
            });
    }

    public download(row: Art): void {
        if (!row.path) return;

        let path = row.path;

        if (row.type === FileTypes.html) path = Files.htmlToZip(path);

        Files.download(BaseUrl.format(path), row.name);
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

    public onPageChange(): void {
        const pageSize = this.matPaginator.pageSize ?? this.pageSizeService.getPageSizeValue();
        this.filteredDatasource = this.dataSource.slice(
            this.matPaginator.pageIndex * pageSize,
            this.matPaginator.pageIndex * pageSize + pageSize
        );
    }

    public openDialogToAddArt(
        artToReplace?: NucleoohRequestArtTemporary,
        parentArt?: NucleoohRequestArtTemporary
    ): void {
        const data: UploadArtDialogData = {};

        if (parentArt && (parentArt.type === FileTypes.sequence || parentArt.type === FileTypes.carousel)) {
            data['addMoreArtsTo'] = {
                id: parentArt.id,
                name: parentArt.name,
                description: parentArt.description,
                type: parentArt.type,
            };
        }

        if (artToReplace) {
            data['replaceArt'] = artToReplace;
        }

        this.matDialog
            .open<UploadArtDialogComponent, UploadArtDialogData>(UploadArtDialogComponent, {
                autoFocus: false,
                width: '100%',
                maxWidth: '1000px',
                maxHeight: '90vh',
                data: data,
            })
            .afterClosed()
            .subscribe((response) => {
                if (!response) return;

                const { arts, formGroup } = response;

                // If parent art exists, means that the arts has to be grouped to this parent art
                if (parentArt) {
                    this.uploadAndGroupChildrenArts([parentArt.arts_temporary_id], arts);
                    return;
                }

                this.getParentId(formGroup).subscribe((ids) => {
                    this.uploadAndGroupChildrenArts(ids, arts);
                });

                if (artToReplace) {
                    this.requestService.deleteRequestArt(artToReplace.id).subscribe();
                }

                this.loading = false;
            });
    }

    public goToDetails(art: NucleoohRequestArtTemporary): void {
        if (art.type !== FileTypes.sequence && art.type !== FileTypes.carousel) return;
        this.matDialog
            .open(ArtTypesDialogComponent, {
                maxWidth: '900px',
                width: '100%',
                maxHeight: '90vh',
                data: {
                    art: art,
                    editable: this.requestSettings.editable['arts'] && this.requestSettings.mode === 'update',
                    type: 'nucleooh_temporary',
                },
                autoFocus: false,
            })
            .afterClosed()
            .subscribe((reload: boolean) => {
                if (!reload) return;
                this.getArts(false);
            });
    }

    public editSimpleArt(art: NucleoohRequestArtTemporary): void {
        this.matDialog
            .open<EditSimpleArtDialogComponent, EditSimpleArtData>(EditSimpleArtDialogComponent, {
                data: {
                    name: art.name,
                    description: art.description,
                    duration: art.duration,
                    path: art.path,
                    size: art.size,
                    type: art.type,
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

                this.requestService.editRequestArt(art.id, response).subscribe({
                    next: (response) => {
                        this.invianMessages.success(response.message);

                        this.getArts(false);
                    },
                });
            });
    }

    public updateArtsTemporary(element: any, status: string): void {
        if (!this.requestSettings.editable.arts) return;

        if (status === 'replaced') {
            this.openDialogToAddArt(element);
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------
    private art2String(obj: NucleoohRequestArtTemporary): string {
        if (!this.request) return '';

        let texto = '';
        texto += `** ${this.translateService.instant('art.label')} **\n`;
        texto += `${this.translateService.instant('request.label')}: ${this.request.name}\n`;
        texto += `${this.translateService.instant('art.label')}: ${obj.name}\n`;

        if (obj.status) {
            texto += `${this.translateService.instant('status.label')}: ${this.translateService.instant(
                obj.status + '.label'
            )}\n`;
        }

        if (obj.type) {
            texto += `${this.translateService.instant('type.label')}: ${this.translateService.instant(
                obj.type + '.label'
            )}\n`;
        }

        if (obj.path) {
            texto += `URL: ${BaseUrl.format(obj.path)}\n`;
        }

        if (obj.size) {
            texto += `${this.translateService.instant('size.label')}: ${Files.transformSize(obj.size)}\n`;
        }

        return texto;
    }

    private handleFileUploadCompletion(): void {
        this.invianUploadingService.uploadFinished$.pipe(takeUntil(this.onDestroy)).subscribe((fileUploaded) => {
            if (!fileUploaded || fileUploaded.id !== this.router.routerState.snapshot.url + '#arts') return;

            const valuesWithoutParentId: NucleoohRequestArtTemporary[] = [];
            const artsGroupedByParentId = new Map<number, NucleoohRequestArtTemporary[]>();
            const artsBeingAddedToExistingParent = new Map<number, NucleoohRequestArtTemporary[]>();

            const clients = this.getClientsIds();

            fileUploaded.filesUpload.forEach((fileUploaded) => {
                if (!fileUploaded.response) return;
                const arts: NucleoohRequestArtTemporary[] = fileUploaded.response.data;

                if (fileUploaded.meta && fileUploaded.meta['parentArtIds'][0]) {
                    const parentArtsId = fileUploaded.meta['parentArtIds'] as number[];
                    for (const art of arts) {
                        const index = indexOf(clients, art.client?.id);
                        if (index !== -1) {
                            if (this.dataSource.find((art) => art.arts_temporary_id === parentArtsId[index])) {
                                setInMapArray(artsBeingAddedToExistingParent, parentArtsId[index], art);
                            } else {
                                setInMapArray(artsGroupedByParentId, parentArtsId[index], art);
                            }
                        }
                    }
                } else {
                    valuesWithoutParentId.push(...arts);
                }
            });

            // If there are arts to be grouped to an existing parent art, group them and then assign the parent art
            if (artsBeingAddedToExistingParent.size > 0) {
                sendObservablesInSequence(this.addMoreArtsTo(artsBeingAddedToExistingParent)).subscribe({
                    next: () => {
                        this.getArts(false);
                    },
                    error: () => {
                        this.loading = false;
                    },
                });
            }

            if (valuesWithoutParentId.length === 0 && artsGroupedByParentId.size === 0) return;

            const requests$ = valuesWithoutParentId.map((file) => {
                return this.requestService.addRequestArtTemporary({
                    arts_temporary_id: file.id,
                    requests_id: this.requestService.multipleRequestValue[file.client!.id] ?? this.request!.id,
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
                    this.invianMessages.success(responses[0].message);

                    if (this.filteredDatasource.length + responses.length <= this.matPaginator.pageSize) {
                        this.skeleton = new Array(this.filteredDatasource.length + responses.length).fill(1);
                    }

                    this.getArts(false);

                    if (this.requestSettings.fullfilled.distribution) {
                        this.requestService.artAssignNext = responses.map((res) => res.data);
                    }
                },
                error: () => {
                    this.loading = false;
                },
            });
        });
    }

    private addMoreArtsTo(
        artsBeingAddedToExistingParent: Map<number, NucleoohRequestArtTemporary[]>
    ): Observable<ResponseI<ChildrenTemporaryArt>>[] {
        const totalRequests$: Observable<ResponseI<ChildrenTemporaryArt>>[] = [];
        for (const [key, value] of artsBeingAddedToExistingParent) {
            const groupedArts$: Observable<ResponseI<ChildrenTemporaryArt>>[] = value.map((art) => {
                const body: GroupedArtTemporaryInput = {
                    parent_arts_temporary_id: key,
                    arts_temporary_id: art.id,
                };
                return this.artsService.groupTemporaryNucleoohArts(body);
            });

            totalRequests$.push(...groupedArts$);
        }

        return totalRequests$;
    }

    /**
     * Assign the arts to the parent art and then assign the parent art.
     * @param parentId : number - Id of the art of type sequence or carousel
     * @param arts : RequestArtTemporary[] - Array of arts to be grouped and belongs to the parent art
     * @returns Observable<ResponseI<any>> - Response of the grouped arts
     */
    private addGroupedArts$(parentId: number, arts: NucleoohRequestArtTemporary[]): Observable<ResponseI<any>> {
        const groupedArts$: Observable<ResponseI<ChildrenTemporaryArt>>[] = arts.map((art, index) => {
            const body: GroupedArtTemporaryInput = {
                parent_arts_temporary_id: parentId,
                arts_temporary_id: art.id,
                position: index + 1,
            };
            return this.artsService.groupTemporaryNucleoohArts(body);
        });

        return forkJoin(groupedArts$).pipe(
            switchMap((response) => {
                return this.requestService.addRequestArtTemporary({
                    arts_temporary_id: parentId,
                    requests_id:
                        this.requestService.multipleRequestValue[response[0].data.client!.id] ?? this.request!.id,
                });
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
            route: '/nucleooh/advertisers/arts/temporary',
            formData: formDatas,
            listenerRoute: this.router.routerState.snapshot.url + '#arts',
        };

        if (parentArtIds) set(body, 'meta', { parentArtIds });

        this.invianUploadingService.uploadFilesNext = body;
    }

    private getParentId(formGroup?: FormGroup): Observable<number[] | null[]> {
        const clients = this.getClientsIds();

        if (!formGroup?.get('type') || formGroup?.get('type')?.value === 'simple') {
            return new Observable((observer) => observer.next(Array(clients.length).fill(null)));
        }

        const body = clients.map((client) => {
            return {
                name: formGroup.get('name')?.value,
                type: formGroup.get('type')?.value,
                clients_id: client,
            };
        });

        return this.artsService
            .createTemporaryNucleoohArt(body)
            .pipe(rxjsmap((response) => response.data.map((art) => art.id)));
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
        if (this.requestSettings.mode === 'create') {
            return this.requestService.getMultipleMediaOwners();
        }

        if (!this.request) return [];

        return [this.request.client.id];
    }

    private newRequestHaveRelevantChanges(newRequest: NucleoohRequest): boolean {
        if (!this.request) return true;

        const requestKeys: string[] = ['type', 'name', 'id'];

        return requestKeys.some((key) => (this.request as any)[key] !== (newRequest as any)[key]);
    }

    private getArts(sendArtsAssignedNext = true): void {
        this.loading = true;
        const params = cloneDeep(this.params);
        if (this.requestSettings.mode === 'create') {
            set(params, 'requests', this.requestService.getMultipleRequestValue());
        }

        this.requestService.getRequestArt(params).subscribe({
            next: (response) => {
                if (sendArtsAssignedNext || !this.requestSettings.fullfilled.distribution) {
                    this.requestService.assignedArtsNext = response.data;
                }

                if (this.requestSettings.mode === 'create') {
                    const artsChunked = chunk(response.data, this.requestService.getMultipleRequestValue().length);

                    this.dataSource = artsChunked.map((arts) => arts[0]);
                    this.artsWithCopy = new Map<number, number[]>(
                        artsChunked.map((arts) => [arts[0].id, arts.map((art) => art.id)])
                    );
                } else {
                    this.dataSource = response.data;
                }

                this.onPageChange();
                this.loading = false;

                this.requestService.setRequestSettingsByKey('fullfilled.arts', this.dataSource.length);
            },
            error: () => {
                this.loading = false;
            },
        });
    }
}
