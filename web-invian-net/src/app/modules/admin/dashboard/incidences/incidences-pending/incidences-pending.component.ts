import { Clipboard } from '@angular/cdk/clipboard';
import { AsyncPipe, NgClass } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { InvianOrderOptionComponent } from '@invian/components/filter-menu/order-option-menu/order-option-menu.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { Files } from '@invian/components/media-files/media-files.models';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianUserComponent } from '@invian/components/user/user.component';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { ConvertInTaskDialogComponent } from '@modules/admin/dashboard/incidences/dialogs/convert-in-task-dialog/convert-in-task-dialog.component';
import { MarkAsResolvedDialogComponent } from '@modules/admin/dashboard/incidences/dialogs/mark-as-resolved-dialog/mark-as-resolved-dialog.component';
import { ObservationsDialogComponent } from '@modules/admin/dashboard/incidences/dialogs/observations-dialog/observations-dialog.component';
import { Incidence, incidencesTypeData } from '@modules/admin/dashboard/incidences/incidence.model';
import { IncidencesService } from '@modules/admin/dashboard/incidences/incidences.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';

@Component({
    selector: 'incidences-pending',
    templateUrl: './incidences-pending.component.html',
    imports: [
        NgClass,
        AsyncPipe,
        MatButtonModule,
        MatIconModule,
        MatButtonToggleModule,
        MatTooltipModule,
        MatMenuModule,
        MatPaginatorModule,
        TranslateModule,
        InvianOrderOptionComponent,
        InvianMediaFilesComponent,
        InvianUserComponent,
        InvianDatesPipe,
        InvianTimeAgoPipe,
    ],
})
export class IncidencesPendingComponent implements OnInit, OnChanges {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    private pendingIncidences: Incidence[] = [];

    public columns: Columns[] = [
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'type', label: 'type.label' },
            cell: 'type',
            type: 'text',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'captured.at', label: 'capture_date.label' },
            cell: 'captured.at',
            type: 'template',
            sortable: true,
            hide: { label: 'capture_date.label', visible: true },
        },
    ];

    public loading = true;
    public filteredPendingIncidences: Incidence[] = [];
    private filteredByTypeIncidences: Incidence[] = [];
    public selectedTypeFilter = 'all';
    public rowsBeingDeleted = new Set<number>();
    public resultsLength = 0;
    public activeTypesIncidences: [string, number][] = [];

    public sort: Sort = {
        active: 'captured.at',
        direction: SortDirection.DESC,
    };

    public incidencesTypeData = incidencesTypeData;

    @Input() search: string | null = null;
    @Output() loadData = new EventEmitter<number>();

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private matDialog: MatDialog,
        private clipboard: Clipboard,
        public pageSizeService: PageSizeService,
        private invianMessages: InvianMessagesService,
        private translateService: TranslateService,
        private incidencesService: IncidencesService
    ) {}

    ngOnInit(): void {
        this.getPendingIncidences();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if ('search' in changes && !changes['search'].firstChange) {
            this.getPendingIncidences();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get pending incidences from the API
     */
    private getPendingIncidences(): void {
        this.loading = true;

        const params = {
            fields: [
                'id',
                'image_url',
                'type',
                'status',
                'category.name',
                'captured',
                'unit.id',
                'unit.name',
                'unit.type_element',
                'type_face.name',
                'face.type_element',
            ],
            contains: {
                fields: ['unit.name'],
                text: this.search,
            },
            sort: { [this.sort.active]: this.sort.direction },
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
            status: 'pending',
            paginate: false,
        };

        this.incidencesService.getAll(params).subscribe((response) => {
            this.pendingIncidences = response.data;
            this.resultsLength = this.pendingIncidences.length;
            this.getActiveTypes();
            this.filterByType(this.selectedTypeFilter);
            this.loadData.emit(this.resultsLength);
            this.loading = false;
        });
    }

    /**
     * Get the active types of incidences
     */
    private getActiveTypes(): void {
        const counter: Record<string, number> = {
            all: this.pendingIncidences.length,
        };

        this.pendingIncidences.forEach((element: Incidence) => {
            counter[element.type] = (counter[element.type] || 0) + 1;
        });

        this.activeTypesIncidences = Object.entries(counter);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Add sort properties to the params
     * @param sort : Sort - Sort properties
     */
    public getSort(sort: Sort): void {
        this.sort = sort;
        this.getPendingIncidences();
    }

    /**
     * Filter by type of incidence
     * @param type : string - Type of the incidence
     */
    public filterByType(type: string): void {
        this.selectedTypeFilter = type;

        if (type === 'all') {
            this.filteredByTypeIncidences = this.pendingIncidences;
        } else {
            this.filteredByTypeIncidences = this.pendingIncidences.filter(
                (incidence: Incidence) => incidence.type === type
            );
        }

        this.matPaginator.pageIndex = 0;
        this.resultsLength = this.filteredByTypeIncidences.length;
        this.onPageChange();
    }

    /**
     * Get faces of the page selected
     * @param $page : PageEvent - page properties
     */
    public onPageChange(): void {
        const start = this.matPaginator.pageIndex * this.matPaginator.pageSize;
        const end = start + this.matPaginator.pageSize;
        this.filteredPendingIncidences = this.filteredByTypeIncidences.slice(start, end);
    }

    /**
     * Open a modal to mark as resolved and establish the diagnostic
     * @param row : Incidence - Row of the table
     */
    public markAsResolved(row: Incidence): void {
        this.rowsBeingDeleted.add(row.id);
        this.matDialog
            .open(MarkAsResolvedDialogComponent, {
                width: '100%',
                maxHeight: '90vh',
                maxWidth: '375px',
                data: row,
            })
            .afterClosed()
            .subscribe((response) => {
                if (!response) {
                    this.rowsBeingDeleted.delete(row.id);
                    return;
                }

                this.rowsBeingDeleted.delete(row.id);
                this.getPendingIncidences();
            });
    }

    /**
     * Convert an incidence to an order task
     * @param row : Incidence - Row of the table
     */
    public convertInTask(row: Incidence): void {
        this.rowsBeingDeleted.add(row.id);
        this.matDialog
            .open(ConvertInTaskDialogComponent, {
                width: '95%',
                maxWidth: '500px',
                maxHeight: '90vh',
                data: row,
            })
            .afterClosed()
            .subscribe((response) => {
                if (!response) {
                    this.rowsBeingDeleted.delete(row.id);
                    return;
                }

                this.rowsBeingDeleted.delete(row.id);
                this.getPendingIncidences();
            });
    }

    public download(url: string): void {
        Files.open(BaseUrl.format(url));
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
