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
import { Files, FileTypes } from '@invian/components/media-files/media-files.models';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { FormDataUpload, ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';
import { InvianUploadingService } from '@invian/services/uploading-list/uploading-list.service';
import {
    Request,
    RequestArtTemporary,
    RequestSettings,
    RequestType,
} from '@modules/admin/apps/nucleooh/requests/requests.model';
import { RequestsService } from '@modules/admin/apps/nucleooh/requests/requests.service';
import { GeneralSettingsNucleoohService } from '@modules/admin/apps/nucleooh/settings/general/general.service';
import { Art, ChildrenTemporaryArt, GroupedArtTemporaryInput } from '@modules/admin/cms/arts/arts.model';
import { ArtsService } from '@modules/admin/cms/arts/arts.service';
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
} from '@shared/components/dialogs/upload-art-dialog/upload-art-dialog.component';
import { setInMapArray } from '@shared/functions/map-process';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { PageSizeService } from '@shared/services/page-size.service';
import { ProfileService } from '@shared/services/profile.service';
import { StepperService } from '@shared/services/stepper.service';
import { cloneDeep, forIn, get, map, set } from 'lodash-es';
import { Observable, map as rxjsmap, Subject, switchMap, take, takeUntil } from 'rxjs';

@Component({
    selector: 'requests-arts',
    templateUrl: './arts.component.html',
    imports: [
        MatButtonModule,
        TranslateModule,
        MatIconModule,
        NgTemplateOutlet,
        MatTooltipModule,
        NgClass,
        MatPaginatorModule,
        MatMenuModule,
        AsyncPipe,
        InvianFileDecorationPipe,
        InvianFileSizesPipe,
        InvianDurationPipe,
        MatProgressSpinnerModule,
        InvianTableComponent,
        InvianMediaFilesComponent,
    ],
})
export class ArtsComponent implements OnInit, OnDestroy {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    private onDestroy = new Subject<void>();

    public fileTypes: typeof FileTypes = FileTypes;
    public dataSource: RequestArtTemporary[] = [];
    public filteredDatasource: RequestArtTemporary[] = [];
    public loading = false;
    public request: Request | null = null;
    public requestSettings!: RequestSettings;
    public skeleton = new Array(4).fill(0);
    public viewMode: 'grid' | 'list' = 'grid';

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
            'arts_temporary_id',
        ],
        contains: { fields: ['name'] },
        sort: { created_at: SortDirection.DESC },
        paginate: false,
    };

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
        private requestService: RequestsService,
        public profileService: ProfileService,
        public stepperService: StepperService,
        public pageSizeService: PageSizeService,
        private generalSettingsNucleoohService: GeneralSettingsNucleoohService,
        private artsService: ArtsService
    ) {}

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
                } else if (this.requestSettings.mode === 'create') {
                    this.dataSource = [];
                    this.loading = false;
                }
            });
        });

        this.getSettingsNucleooh();
        this.handleFileUploadCompletion();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private handleFileUploadCompletion(): void {
        this.invianUploadingService.uploadFinished$.pipe(takeUntil(this.onDestroy)).subscribe((fileUploaded) => {
            if (!fileUploaded || fileUploaded.id !== this.router.routerState.snapshot.url + '#arts') return;

            const valuesWithoutParentId: RequestArtTemporary[] = [];
            const artsGroupedByParentId = new Map<number, RequestArtTemporary[]>();
            const artsBeingAddedToExistingParent = new Map<number, RequestArtTemporary[]>();

            fileUploaded.filesUpload.forEach((fileUploaded) => {
                if (!fileUploaded.response) return;
                const requestArtTemporary: RequestArtTemporary = fileUploaded.response.data;

                if (fileUploaded.meta && fileUploaded.meta['parentArtId']) {
                    const parentArtId = fileUploaded.meta['parentArtId'] as number;

                    if (this.dataSource.find((art) => art.arts_temporary_id === parentArtId)) {
                        setInMapArray(artsBeingAddedToExistingParent, parentArtId, requestArtTemporary);
                    } else {
                        setInMapArray(artsGroupedByParentId, parentArtId, requestArtTemporary);
                    }
                } else {
                    valuesWithoutParentId.push(requestArtTemporary);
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
                    requests_id: this.request!.id,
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
            });
        });
    }

    /**
     * Assign the arts to the parent art and then assign the parent art.
     * @param parentId : number - Id of the art of type sequence or carousel
     * @param arts : RequestArtTemporary[] - Array of arts to be grouped and belongs to the parent art
     * @returns Observable<ResponseI<any>> - Response of the grouped arts
     */
    private addGroupedArts$(
        parentId: number,
        arts: RequestArtTemporary[],
        startPosition = 1
    ): Observable<ResponseI<any>> {
        const groupedArts$: Observable<ResponseI<ChildrenTemporaryArt>>[] = arts.map((art, index) => {
            const body: GroupedArtTemporaryInput = {
                parent_arts_temporary_id: parentId,
                arts_temporary_id: art.id,
                position: index + startPosition,
            };
            return this.artsService.groupTemporaryArts(body);
        });

        return sendObservablesInSequence(groupedArts$).pipe(
            switchMap(() => {
                return this.requestService.addRequestArtTemporary({
                    arts_temporary_id: parentId,
                    requests_id: this.request!.id,
                });
            })
        );
    }

    private addMoreArtsTo(
        artsBeingAddedToExistingParent: Map<number, RequestArtTemporary[]>
    ): Observable<ResponseI<ChildrenTemporaryArt>>[] {
        const totalRequests$: Observable<ResponseI<ChildrenTemporaryArt>>[] = [];
        for (const [key, value] of artsBeingAddedToExistingParent) {
            const groupedArts$: Observable<ResponseI<ChildrenTemporaryArt>>[] = value.map((art) => {
                const body: GroupedArtTemporaryInput = {
                    parent_arts_temporary_id: key,
                    arts_temporary_id: art.id,
                };
                return this.artsService.groupTemporaryArts(body);
            });

            totalRequests$.push(...groupedArts$);
        }

        return totalRequests$;
    }

    private newRequestHaveRelevantChanges(newRequest: Request): boolean {
        if (!this.request) return true;

        const requestKeys: string[] = ['type', 'id'];

        return requestKeys.some((key) => (this.request as any)[key] !== (newRequest as any)[key]);
    }

    /**
     * Call the upload files service to upload the arts and group them if necessary
     * @param parentArtId : number | null - Id of the parent art
     * @param formGroups : FormGroup[] - Array of form groups with the arts to be uploaded
     */
    private uploadAndGroupChildrenArts(parentArtId: number | null, formGroups: FormGroup[]): void {
        const formDatas: FormData[] = [];
        formGroups.forEach((artForm: FormGroup) => {
            formDatas.push(this.prepareArtForm(artForm));
        });

        const body: FormDataUpload = {
            route: '/nucleooh/arts/temporary',
            formData: formDatas,
            listenerRoute: this.router.routerState.snapshot.url + '#arts',
        };

        if (parentArtId) set(body, 'meta', { parentArtId });

        this.invianUploadingService.uploadFilesNext = body;
    }

    private getParentId(formGroup?: FormGroup): Observable<number | null> {
        if (!formGroup?.get('type') || formGroup?.get('type')?.value === 'simple') {
            return new Observable((observer) => observer.next(null));
        }

        return this.artsService
            .createTemporaryArt({
                name: formGroup.get('name')?.value,
                type: formGroup.get('type')?.value,
            })
            .pipe(rxjsmap((response) => response.data.id));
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
                    this.requestService.editRequestArt(element.id, params).subscribe({
                        next: (response) => {
                            element.loading = false;
                            element.status = response.data.status;
                            this.invianMessages.success(response.message);

                            if (this.request!.type !== RequestType.APPROVAL_ART) return;

                            const newState = this.computeNewRequestState(element.id, ProcessStatus.APPROVED);

                            if (newState === ProcessStatus.PENDING) return;

                            this.requestService.requestNext = {
                                ...this.request!,
                                status: newState,
                            };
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
                this.requestService.editRequestArt(element.id, params).subscribe({
                    next: (response) => {
                        element.loading = false;
                        element.status = response.data.status;
                        element.observation = response.data.observation;

                        if (this.request!.type !== RequestType.APPROVAL_ART) return;

                        const newState = this.computeNewRequestState(element.id, ProcessStatus.REJECTED);

                        if (newState === ProcessStatus.PENDING) return;

                        this.requestService.requestNext = {
                            ...this.request!,
                            status: newState,
                        };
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

    private computeNewRequestState(idArt: number, newState: ProcessStatus): ProcessStatus {
        let state: ProcessStatus = ProcessStatus.PENDING;
        let rejectedCounter = 0;
        let approvedCounter = 0;

        const dataSource = cloneDeep(this.dataSource);
        dataSource.forEach((element) => {
            if (element.id === idArt) {
                element.status = newState;
            }

            if (element.status === 'pending') {
                state = ProcessStatus.PENDING;
                return;
            }

            if (element.status === 'rejected') {
                rejectedCounter++;
            }

            if (element.status === 'approved') {
                approvedCounter++;
            }
        });

        if (rejectedCounter === this.dataSource.length) {
            state = ProcessStatus.REJECTED;
        }

        if (approvedCounter === this.dataSource.length) {
            state = ProcessStatus.APPROVED;
        }

        if (rejectedCounter > 0 && approvedCounter > 0) {
            state = ProcessStatus.OBSERVED;
        }

        return state;
    }

    private art2String(obj: RequestArtTemporary): string {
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

    private getArts(sendArtsAssignedNext = true): void {
        this.loading = true;
        this.requestService.getRequestArt(this.params).subscribe({
            next: (response) => {
                if (sendArtsAssignedNext || !this.requestSettings.fullfilled.distribution) {
                    this.requestService.assignedArtsNext = response.data;
                }

                this.dataSource = response.data;
                this.onPageChange();
                this.loading = false;

                this.requestService.setRequestSettingsByKey('fullfilled.arts', response.data.length);
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private getSettingsNucleooh(): void {
        this.generalSettingsNucleoohService.getSettings().subscribe({
            next: (response) => {
                if (response.data?.length > 0) {
                    const approval_categories = get(response.data[0], 'options.requests.approval_categories');
                    const personCategoriesIds = map(this.profileService.profile.categories, (category) => category.id);

                    forIn(approval_categories, (value: number[], key) => {
                        if (value?.length > 0) {
                            this.approvalPermissions[key] = personCategoriesIds.includes(value[0]);
                        }
                    });
                }
            },
        });
    }

    private prepareArtForm(art: FormGroup): FormData {
        const formData = new FormData();
        const artValue = art.value;

        formData.append('file', artValue.file);
        formData.append('name', artValue.name.toString() || Files.getFilename(artValue.file.name).toString());
        formData.append('duration', artValue.duration);

        return formData;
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

        this.getArts(false);
    }

    public onPageChange(): void {
        const pageSize = this.matPaginator.pageSize ?? this.pageSizeService.getPageSizeValue();
        this.filteredDatasource = this.dataSource.slice(
            this.matPaginator.pageIndex * pageSize,
            this.matPaginator.pageIndex * pageSize + pageSize
        );
    }

    public editSimpleArt(art: RequestArtTemporary): void {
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

    public goToDetails(art: RequestArtTemporary): void {
        if (art.type !== FileTypes.sequence && art.type !== FileTypes.carousel) return;
        this.matDialog
            .open(ArtTypesDialogComponent, {
                maxWidth: '900px',
                width: '100%',
                maxHeight: '90vh',
                data: {
                    art: art,
                    editable: this.requestSettings.editable['arts'],
                    type: 'temporary',
                },
                autoFocus: false,
            })
            .afterClosed()
            .subscribe((reload: boolean) => {
                if (!reload) return;
                this.getArts(false);
            });
    }

    public openDialogToAddArt(artToReplace?: RequestArtTemporary, parentArt?: RequestArtTemporary): void {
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

                if (parentArt) {
                    this.uploadAndGroupChildrenArts(parentArt.arts_temporary_id, arts);
                    return;
                }

                this.getParentId(formGroup).subscribe((id) => {
                    this.uploadAndGroupChildrenArts(id, arts);
                });

                if (artToReplace) {
                    this.requestService.deleteRequestArt(artToReplace.id).subscribe();
                }

                this.loading = false;
            });
    }

    public updateArtsTemporary(element: any, status: string): void {
        if (!this.requestSettings.editable.arts && this.request?.type.toString() !== RequestType.APPROVAL_ART) return;

        if (!this.approvalPermissions[this.request!.type]) {
            this.invianConfirmation.withoutPermission();
            return;
        }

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

        if (status === 'replaced' && this.request?.generated?.id === this.profileService.profile.id) {
            this.openDialogToAddArt(element);
        }
    }

    public copyToClipboard(data: RequestArtTemporary): void {
        if (!data) return;
        const texto = this.art2String(data);
        this.invianMessages.success('copy_to_clipboard.copied');
        this.clipboard.copy(texto);
    }

    public download(row: Art): void {
        if (!row.path) return;

        let path = row.path;

        if (row.type === FileTypes.html) path = Files.htmlToZip(path);

        Files.download(BaseUrl.format(path), row.name);
    }

    public deleteArt(artId: number): void {
        if (!this.requestSettings.editable.arts) return;
        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe({
                next: (response) => {
                    if (response === 'confirmed') {
                        this.requestService.deleteRequestArt(artId).subscribe({
                            next: (response) => {
                                this.invianMessages.success(response.message);

                                if (this.filteredDatasource.length - 1 >= 0) {
                                    this.skeleton = new Array(this.filteredDatasource.length - 1).fill(0);
                                }

                                this.getArts(false);
                                this.requestService.artUnassignNext = [artId];
                            },
                        });
                    }
                },
            });
    }
}
