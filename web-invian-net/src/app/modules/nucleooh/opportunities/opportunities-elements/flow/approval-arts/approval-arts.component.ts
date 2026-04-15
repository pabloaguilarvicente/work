/* eslint-disable @typescript-eslint/no-explicit-any */
import { Clipboard } from '@angular/cdk/clipboard';
import { AsyncPipe, NgClass } from '@angular/common';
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
import { MatRippleModule } from '@angular/material/core';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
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
import { ChildrenTemporaryArt, GroupedArtTemporaryInput } from '@modules/admin/cms/arts/arts.model';
import { OpportunityArt } from '@modules/nucleooh/opportunities/opportunities-elements/arts/opportunities-arts.model';
import { OpportunitiesArtsService } from '@modules/nucleooh/opportunities/opportunities-elements/arts/opportunities-arts.service';
import { ApprovalArt } from '@modules/nucleooh/opportunities/opportunities-elements/flow/approval-arts/approval-arts.model';
import { NucleoohOpportunitiesFlowService } from '@modules/nucleooh/opportunities/opportunities-elements/flow/opportunities-flow.service';
import { OpportunitiesService } from '@modules/nucleooh/opportunities/opportunities.service';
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
import { filter, map, Observable, Subject, switchMap, take, takeUntil } from 'rxjs';

@Component({
    selector: 'nucleooh-opportunities-flows-approval-arts',
    templateUrl: './approval-arts.component.html',
    standalone: true,
    imports: [
        MatIconModule,
        TranslateModule,
        MatTooltipModule,
        MatRippleModule,
        InvianFileDecorationPipe,
        InvianTableComponent,
        InvianFileSizesPipe,
        NgClass,
        InvianMediaFilesComponent,
        InvianDurationPipe,
        MatMenuModule,
        InvianDatesPipe,
        InvianTimeAgoPipe,
        MatPaginatorModule,
        AsyncPipe,
    ],
})
export class ApprovalArtsComponent implements OnInit, OnDestroy, OnChanges {
    public loading = false;
    public revisionArts: ApprovalArt[] = [];
    public filteredRevisionArts: ApprovalArt[] = [];

    /**
     * If the user has not the required category to update the arts,
     * this variable is going to be setted with the category name needed
     * to update the arts.
     *
     * If undefined, the user can update the arts.
     */
    @Input() public cannotApproveReason?: string;
    @Input() public disabled = false;
    @Input() public flowId: number | null = null;
    @Output() public statusChange = new EventEmitter<ProcessStatus>();
    private onDestroy = new Subject<void>();

    private listenerUpload: ListenerUpload = {
        subscription: null,
        isDestroyed: false,
        waitingForUpload: false,
        route: this.router.routerState.snapshot.url + '#replace',
    };

    protected viewMode: 'grid' | 'list' = 'grid';

    public sort: Sort = {
        active: 'created_at',
        direction: SortDirection.DESC,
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
        ],
        opportunities_flows: this.flowId,
    };

    @ViewChild(MatPaginator) matPaginator!: MatPaginator;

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
        public pageSizeService: PageSizeService,
        private opportunitiesFlowsService: NucleoohOpportunitiesFlowService,
        private opportunityArtsService: OpportunitiesArtsService,
        private opportunityService: OpportunitiesService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if ('flowId' in changes && changes['flowId'].currentValue) {
            this.params = set(this.params, 'opportunities_flows', this.flowId);
        }
    }

    ngOnInit(): void {
        this.getArtsApproval();
        this.handleFileUploadCompletion();

        this.opportunityArtsService.onCreateTemporaryArt.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            this.getArtsApproval();
        });

        this.opportunityArtsService.onDeleteTemporaryArt.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            this.getArtsApproval();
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

    private getArtsApproval(): void {
        this.loading = true;
        this.opportunitiesFlowsService.getArtsApproval(this.params).subscribe((response) => {
            this.revisionArts = response.data;
            const statuses = response.data.map((art) => art.status);

            if (statuses.includes(ProcessStatus.REJECTED)) {
                this.statusChange.emit(ProcessStatus.OBSERVED);
            }

            if (statuses.every((status) => status === ProcessStatus.APPROVED)) {
                this.statusChange.emit(ProcessStatus.APPROVED);
            }

            if (statuses.every((status) => status === ProcessStatus.PENDING)) {
                this.statusChange.emit(ProcessStatus.PENDING);
            }

            if (statuses.every((status) => status === ProcessStatus.REJECTED)) {
                this.statusChange.emit(ProcessStatus.REJECTED);
            }

            this.loading = false;
        });
    }

    private handleFileUploadCompletion(): void {
        this.listenerUpload.subscription = this.invianUploadingService.uploadFinished$
            .pipe(filter((fileUploaded) => fileUploaded.id === this.listenerUpload.route))
            .subscribe((fileUploaded) => {
                const valuesWithoutParentId: (OpportunityArt & { replaceFor: number })[] = [];
                const artsGroupedByParentId = new Map<number, (OpportunityArt & { replaceFor: number })[]>();

                fileUploaded.filesUpload.forEach((fileUploaded) => {
                    if (!fileUploaded.response) return;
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

                        if (this.listenerUpload.isDestroyed) {
                            this.listenerUpload.subscription?.unsubscribe();
                            return;
                        }

                        this.invianMessages.success(responses[0].message);
                        this.opportunityArtsService.onCreateTemporaryArt = responses.map((response) => response.data);
                        this.getArtsApproval();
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
                    opportunities_arts_id: arts[0].replaceFor,
                    arts_temporary_id: parentId,
                    generate_dates: true,
                });
            })
        );
    }

    public updateArtStatus(art: ApprovalArt, status: 'approved' | 'rejected' | 'replace'): void {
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
                        this.opportunitiesFlowsService
                            .updateArtStatus(art.id, {
                                status,
                                observation,
                            })
                            .subscribe(() => {
                                this.loading = false;
                                this.getArtsApproval();
                            });
                    } else {
                        this.loading = false;
                    }
                });
            return;
        }

        if (status === 'replace') {
            this.openUploadArtDialog(art.opportunity_art.art_temporary.type)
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
                    this.uploadReplacementArt(parentId, arts, replaceFor);
                });

            return;
        }

        this.loading = true;
        this.opportunitiesFlowsService
            .updateArtStatus(art.id, {
                status,
            })
            .subscribe(() => {
                this.loading = false;

                this.getArtsApproval();
            });
    }

    private prepareArtForm(art: FormGroup, art_temporary_id: number): FormData {
        const formData = new FormData();
        const artValue = art.value;

        formData.append('rejected_id', art_temporary_id.toString());
        formData.append('file', artValue.file);
        formData.append('name', artValue.name.toString() || Files.getFilename(artValue.file.name).toString());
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
            .pipe(map((response) => response.data[0].id));
    }

    private openUploadArtDialog(type: FileTypes): Observable<UploadArtDialogResponse> {
        const customType = type !== FileTypes.sequence && type !== FileTypes.carousel ? 'simple' : type;
        return this.matDialog
            .open<UploadArtDialogComponent, UploadArtDialogData>(UploadArtDialogComponent, {
                autoFocus: false,
                width: '100%',
                maxWidth: '1000px',
                maxHeight: '90vh',
                data: {
                    type: customType,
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

    public copyToClipboard(data: OpportunityArt): void {
        if (!data) return;
        this.art2String(data).subscribe((texto) => {
            this.invianMessages.success('copy_to_clipboard.copied');
            this.clipboard.copy(texto);
        });
    }

    private art2String(obj: OpportunityArt): Observable<string> {
        return this.opportunityService.opportunity.pipe(
            take(1),
            map((opportunity) => {
                if (!opportunity) return '';
                let texto = '';
                texto += `** ${this.translateService.instant('art.label')} **\n`;
                texto += `${this.translateService.instant('opportunity.label')}: ${opportunity.name}\n`;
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
            })
        );
    }

    public download(row: OpportunityArt): void {
        if (!row.art_temporary.path) return;

        let path = row.art_temporary.path;

        if (row.type === FileTypes.html) path = Files.htmlToZip(path);

        Files.download(BaseUrl.format(path), row.art_temporary.name);
    }

    public onPageChange(): void {
        const pageSize = this.matPaginator.pageSize ?? this.pageSizeService.getPageSizeValue();
        this.filteredRevisionArts = this.revisionArts.slice(
            this.matPaginator.pageIndex * pageSize,
            this.matPaginator.pageIndex * pageSize + pageSize
        );
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();

        if (this.listenerUpload.subscription && !this.listenerUpload.waitingForUpload) {
            this.listenerUpload.subscription.unsubscribe();
        }

        this.listenerUpload.isDestroyed = true;
    }
}
