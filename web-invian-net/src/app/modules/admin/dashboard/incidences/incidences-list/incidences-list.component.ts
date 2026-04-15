import { Clipboard } from '@angular/cdk/clipboard';
import { Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { InvianHideOptionComponent } from '@invian/components/filter-menu/hide-option-menu/hide-option-menu.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { Files } from '@invian/components/media-files/media-files.models';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { ConvertInTaskDialogComponent } from '@modules/admin/dashboard/incidences/dialogs/convert-in-task-dialog/convert-in-task-dialog.component';
import { MarkAsResolvedDialogComponent } from '@modules/admin/dashboard/incidences/dialogs/mark-as-resolved-dialog/mark-as-resolved-dialog.component';
import { ObservationsDialogComponent } from '@modules/admin/dashboard/incidences/dialogs/observations-dialog/observations-dialog.component';
import { Incidence } from '@modules/admin/dashboard/incidences/incidence.model';
import { IncidencesFiltersComponent } from '@modules/admin/dashboard/incidences/incidences-filters/incidences-filters.component';
import { IncidencesService } from '@modules/admin/dashboard/incidences/incidences.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { subYears } from 'date-fns';
import { assign, cloneDeep, omit, set } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'incidences-list',
    templateUrl: './incidences-list.component.html',
    styleUrls: ['./incidences-list.component.scss'],
    imports: [
        MatTooltipModule,
        MatMenuModule,
        MatIconModule,
        MatButtonModule,
        TranslateModule,
        InvianDatesPipe,
        InvianDurationPipe,
        InvianTableComponent,
        InvianHideOptionComponent,
        InvianMediaFilesComponent,
        IncidencesFiltersComponent,
    ],
})
export class IncidencesListComponent implements OnInit, OnChanges, OnDestroy {
    @Input() search: string | null = null;

    @Output() loadData = new EventEmitter<number>();

    private onDestroy = new Subject<void>();

    public sort: Sort = { active: 'captured.at', direction: SortDirection.DESC };
    public incidencesLoading = new Set<number>();

    public serviceParams: ServiceParams = {
        route: 'incidences',
        params: {
            fields: [
                'id',
                'image_url',
                'type',
                'category.name',
                'status',
                'duration',
                'finalized',
                'diagnosed',
                'captured',
                'unit.id',
                'unit.name',
                'unit.type_element',
                'type_face.name',
                'type_unit.name',
                'type_measure.height',
                'diagnostic.name',
            ],
            contains: {
                fields: ['unit.name'],
            },
            ranges: {
                start: Dates.format(subYears(new Date(), 1), DateFormat.DATE_01),
                end: Dates.format(new Date(), DateFormat.DATE_01),
            },
            indicator: true,
        },
    };

    public columns: Columns[] = [
        {
            header: { key: 'status', label: 'status.label' },
            cell: 'status',
            type: 'status',
            sortable: false,
            hide: { label: 'status.label', visible: true },
        },
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'template',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'category.name', label: 'incidence_category.label' },
            cell: 'category.name',
            type: 'text',
            sortable: true,
            hide: { label: 'incidence_category.label', visible: true },
        },
        {
            header: { key: 'image_url', label: 'image.initial' },
            cell: 'image_url',
            type: 'template',
            sortable: true,
            hide: { label: 'image.initial', visible: true },
        },
        {
            header: { key: 'captured.by.name', label: 'captured.by' },
            cell: 'captured.by.name',
            type: 'avatar',
            sortable: true,
            hide: { label: 'captured.by', visible: true },
            settings: {
                tooltip: (row: Incidence) => {
                    if (!row.captured.by) return null;

                    if (!row.captured.by.id) return 'Invian';

                    return row.captured.by.name + ' ' + row.captured.by.lastname;
                },
                hidden: (row: Incidence) => {
                    return !row.captured?.by;
                },
                avatar: (row: Incidence) => {
                    if (!row.captured.by) return null;

                    if (!row.captured.by.id) {
                        return {
                            id: 0,
                            name: 'Invian',
                        };
                    }

                    return {
                        id: row.captured.by.id,
                        name: row.captured.by.name,
                        lastname: row.captured.by.lastname,
                        avatar_url:
                            row.captured.by.avatar_url === 'invian-sources/images/profile.png'
                                ? undefined
                                : row.captured.by.avatar_url,
                    };
                },
            },
        },
        {
            header: { key: 'captured.at', label: 'capture_date.label' },
            cell: 'captured.at',
            type: 'template',
            sortable: true,
            hide: { label: 'capture_date.label', visible: true },
        },
        {
            header: { key: 'diagnosed.by.name', label: 'diagnosed.by' },
            cell: 'diagnosed.by.name',
            type: 'avatar',
            sortable: true,
            hide: { label: 'diagnosed.by', visible: true },
            settings: {
                tooltip: (row: Incidence) => {
                    if (!row.diagnosed?.by) return null;

                    if (!row.diagnosed.by.id) return 'Invian';

                    return row.diagnosed.by.name + ' ' + row.diagnosed.by.lastname;
                },
                hidden: (row: Incidence) => {
                    return !row.diagnosed?.by;
                },
                avatar: (row: Incidence) => {
                    if (!row.diagnosed?.by) return null;

                    if (!row.diagnosed.by.id) {
                        return {
                            id: 0,
                            name: 'Invian',
                        };
                    }

                    return {
                        id: row.diagnosed.by.id,
                        name: row.diagnosed.by.name,
                        lastname: row.diagnosed.by.lastname,
                        avatar_url:
                            row.diagnosed.by.avatar_url === 'invian-sources/images/profile.png'
                                ? undefined
                                : row.diagnosed.by.avatar_url,
                    };
                },
            },
        },
        {
            header: { key: 'diagnosed.at', label: 'diagnostic_date.label' },
            cell: 'diagnosed.at',
            type: 'template',
            sortable: true,
            hide: { label: 'diagnostic_date.label', visible: true },
        },
        {
            header: { key: 'diagnostic.name', label: 'diagnostic.label' },
            cell: 'diagnostic.name',
            type: 'text',
            sortable: true,
            hide: { label: 'diagnostic.label', visible: true },
        },
        {
            header: { key: 'finalized.path', label: 'image.final' },
            cell: 'finalized.path',
            type: 'template',
            sortable: true,
            hide: { label: 'image.final', visible: false },
        },
        {
            header: { key: 'finalized.by.name', label: 'finalized.by' },
            cell: 'finalized.by.name',
            type: 'avatar',
            sortable: true,
            hide: { label: 'finalized.by', visible: false },
            settings: {
                tooltip: (row: Incidence) => {
                    if (!row.finalized?.by) return null;

                    if (!row.finalized.by.id) return 'Invian';

                    return row.finalized.by.name + ' ' + row.finalized.by.lastname;
                },
                hidden: (row: Incidence) => {
                    return !row.finalized?.by;
                },
                avatar: (row: Incidence) => {
                    if (!row.finalized?.by) return null;

                    if (!row.finalized.by.id) {
                        return {
                            id: 0,
                            name: 'Invian',
                        };
                    }

                    return {
                        id: row.finalized.by.id,
                        name: row.finalized.by.name,
                        lastname: row.finalized.by.lastname,
                        avatar_url:
                            row.finalized.by.avatar_url === 'invian-sources/images/profile.png'
                                ? undefined
                                : row.finalized.by.avatar_url,
                    };
                },
            },
        },
        {
            header: { key: 'finalized.at', label: 'end_date.label' },
            cell: 'finalized.at',
            type: 'template',
            sortable: true,
            hide: { label: 'end_date.label', visible: false },
        },
        {
            header: { key: 'duration', label: 'duration.label' },
            cell: 'duration',
            type: 'template',
            sortable: true,
            hide: { label: 'duration.label', visible: true },
        },
        {
            header: { key: 'options', label: '' },
            cell: 'id',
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
        private matDialog: MatDialog,
        private clipboard: Clipboard,
        private translateService: TranslateService,
        private invianMessages: InvianMessagesService,
        private incidencesService: IncidencesService
    ) {}

    ngOnInit(): void {
        this.incidencesService.params$.pipe(takeUntil(this.onDestroy)).subscribe((params) => {
            if (params?.['tab'] === 'list') {
                assign(this.serviceParams.params, omit(params, 'tab'));
                this.serviceParams = cloneDeep(this.serviceParams);
            }
        });
    }

    ngOnChanges(changes: SimpleChanges): void {
        if ('search' in changes && !changes['search'].firstChange) {
            this.getSearch(changes['search'].currentValue);
        }
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Search value
     * @param value : string | null - search value
     */
    private getSearch(value: string | null): void {
        this.serviceParams = cloneDeep(
            set(this.serviceParams, 'params.contains', {
                fields: ['unit.name'],
                text: value,
            })
        );
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get current columns of the table
     * @param value : Colums[] - columns of the table
     */

    public getColumns(value: Columns[]): void {
        this.columns = value;
    }

    /**
     * Sort table
     * @param value : Sort - sort value
     */
    public getSort(value: Sort): void {
        this.sort = value;
    }

    /**
     * Emits the total of results
     * @param total : number - Total of results
     */
    public onTotalChange(total: number): void {
        this.loadData.emit(total);
    }

    public download(url: string): void {
        Files.open(BaseUrl.format(url));
    }

    /**
     * Open a modal to mark as resolved and establish the diagnostic
     * @param row : Incidence - Row of the table
     */
    public markAsResolved(row: Incidence): void {
        this.incidencesLoading.add(row.id);
        this.matDialog
            .open(MarkAsResolvedDialogComponent, {
                width: '100%',
                maxHeight: '90vh',
                maxWidth: '375px',
                data: row,
            })
            .afterClosed()
            .subscribe((result) => {
                if (!result) {
                    this.incidencesLoading.delete(row.id);
                    return;
                }

                this.incidencesLoading.delete(row.id);
                this.serviceParams = cloneDeep(this.serviceParams);
            });
    }

    /**
     * Convert an incidence to an order task
     * @param row : Incidence - Row of the table
     */
    public convertInTask(row: Incidence): void {
        this.incidencesLoading.add(row.id);
        this.matDialog
            .open(ConvertInTaskDialogComponent, {
                width: '95%',
                maxWidth: '500px',
                maxHeight: '90vh',
                data: row,
            })
            .afterClosed()
            .subscribe((result) => {
                if (!result) {
                    this.incidencesLoading.delete(row.id);
                    return;
                }

                this.incidencesLoading.delete(row.id);
                this.serviceParams = cloneDeep(this.serviceParams);
            });
    }

    public onSelectRow(data: Incidence): void {
        this.router.navigate(['dashboard/incidences/details', data.id]);
    }

    public copyToClipboard(data: Incidence): void {
        let text = '';

        text += `${this.translateService.instant('unit.label')}: ${data.unit.name}\n`;

        if (data.type_face) {
            text += `${this.translateService.instant('face_type.label')}: ${data.type_face.name}\n`;
        }

        text += `${this.translateService.instant('incidence_type.label')}: ${this.translateService.instant(
            data.type + '.label'
        )}\n`;

        text += `${this.translateService.instant('incidence_category.label')}: ${data.category.name}\n`;

        if (data.image_url) {
            text += `URL: ${BaseUrl.format(data.image_url)}\n`;
        }

        if (data.captured) {
            if (data.captured.by) {
                text += `${this.translateService.instant('captured.by')}: ${
                    data.captured.by.name + ' ' + data.captured.by.lastname
                }\n`;
            }

            text += `${this.translateService.instant('capture_date.label')}: ${Dates.format(
                data.captured.at,
                DateFormat.DATETIME_01
            )}\n`;
        }

        if (data.diagnostic) {
            text += `${this.translateService.instant('diagnostic.label')}: ${data.diagnostic.name}\n`;
        }

        if (data.diagnosed) {
            if (data.diagnosed.by) {
                text += `${this.translateService.instant('diagnosed.by')}: ${
                    data.diagnosed.by.name + ' ' + data.diagnosed.by.lastname
                }\n`;
            }

            text += `${this.translateService.instant('diagnostic_date.label')}: ${Dates.format(
                data.diagnosed.at,
                DateFormat.DATETIME_01
            )}\n`;
        }

        if (data.finalized) {
            if (data.finalized.path) {
                text += `URL: ${BaseUrl.format(data.finalized.path)}\n`;
            }

            if (data.finalized.by) {
                text += `${this.translateService.instant('finalized.by')}: ${
                    data.finalized.by.name + ' ' + data.finalized.by.lastname
                }\n`;
            }

            text += `${this.translateService.instant('end_date.label')}: ${Dates.format(
                data.finalized.at,
                DateFormat.DATETIME_01
            )}\n`;
        }

        this.clipboard.copy(text);

        this.invianMessages.success('copy_to_clipboard.copied');
    }

    public viewObservations(data: Incidence): void {
        this.matDialog.open(ObservationsDialogComponent, {
            width: '95%',
            maxWidth: '500px',
            maxHeight: '90vh',
            autoFocus: false,
            data: data,
        });
    }
}
