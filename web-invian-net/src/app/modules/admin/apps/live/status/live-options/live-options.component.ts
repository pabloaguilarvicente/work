import { AsyncPipe, LowerCasePipe, NgClass } from '@angular/common';
import { Component, EventEmitter, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { LiveLicence } from '@modules/admin/apps/live/settings/licences/licences.model';
import { LicencesService } from '@modules/admin/apps/live/settings/licences/licences.service';
import { TimerComponent } from '@modules/admin/apps/live/status/live-options/timer/timer.component';
import { StatusFilters, Timer } from '@modules/admin/apps/live/status/status.model';
import { StatusService } from '@modules/admin/apps/live/status/status.service';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';
import { cloneDeep } from 'lodash-es';

@Component({
    selector: 'live-options',
    templateUrl: './live-options.component.html',
    styleUrls: ['./live-options.component.scss'],
    imports: [
        NgClass,
        LowerCasePipe,
        AsyncPipe,
        MatIconModule,
        MatButtonModule,
        MatToolbarModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        MatTableModule,
        MatBadgeModule,
        MatCheckboxModule,
        MatPaginatorModule,
        TranslateModule,
        InvianFilterOptionMenusComponent,
        InvianTableComponent,
        InvianSearchOptionComponent,
    ],
})
export class LiveOptionsComponent implements OnInit, OnDestroy {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;
    @Output() fullScreen = new EventEmitter<boolean>();

    /**
     * Indicates the licences that are selected.
     */
    public selectedFaces?: Map<number, LiveLicence> | null;

    /**
     * Results length of the request
     */
    public resultsLength = 0;

    /**
     * Indicates if the request is loading
     */
    public loadingFaces = false;

    /**
     * List of lives to show.
     */
    public liveFaces: LiveLicence[] = [];

    /**
     * List of lives
     */
    private totalLiveFaces: LiveLicence[] = [];

    /**
     * Table columns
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
            header: { key: 'unit.face.type.name', label: 'face_type.label' },
            cell: 'unit.face.type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'face_type.label', visible: true },
        },
    ];

    /**
     * Sort option
     */
    public sort: Sort = { active: 'unit.name', direction: SortDirection.ASC };

    /**
     * List of filters
     */
    public filterColumns: FilterColumns[] = [
        {
            type: 'fast',
            filter: 'campaign',
            label: 'campaign.label',
            cleanable: true,
            multiple: false,
            searchable: true,
            togglePosition: 'after',
            fieldConfig: {
                value: 'id',
                labels: (row: Campaign | null) => row?.name + (row?.contract_code ? ` (${row.contract_code})` : ''),
                captions: (row: Campaign | null) => {
                    if (!row?.start_date || !row?.finish_date) return '';

                    return `${Dates.formatRange({
                        start: new Date(row.start_date + DateFormat.START_HOUR),
                        end: new Date(row.finish_date + DateFormat.END_HOUR),
                    })} | ${this.translateService.instant('integrations.' + row.origin)}`;
                },
                status: (row: Campaign | null) => {
                    if (!row?.start_date || !row?.finish_date) return null;

                    const today = new Date();
                    const start = new Date(row.start_date + DateFormat.START_HOUR);
                    const end = new Date(row.finish_date + DateFormat.END_HOUR);

                    if (today > end) {
                        return 'gray';
                    }

                    if (today > start && today < end) {
                        return 'success';
                    }

                    return 'slate';
                },
                tooltip: (row: Campaign | null) =>
                    !row?.start_date || !row?.finish_date
                        ? this.translateService.instant('campaign.without_date_range')
                        : null,
                disable: (row: Campaign | null) => !row?.start_date || !row?.finish_date,
            },
            serviceParams: {
                route: 'campaigns',
                params: {
                    fields: ['id', 'name', 'contract_code', 'start_date', 'finish_date', 'origin'],
                    contains: { fields: ['name', 'contract_code'] },
                    sort: { id: SortDirection.DESC },
                    paginate: false,
                },
            },
        },
        {
            type: 'fast',
            filter: 'types_units',
            label: 'unit_types.label',
            cleanable: true,
            multiple: true,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            serviceParams: {
                route: 'units/types',
                params: {
                    fields: ['id', 'name'],
                    contains: { fields: ['name'] },
                    sort: { name: SortDirection.ASC },
                    paginate: false,
                },
            },
        },
        {
            type: 'fast',
            filter: 'cities',
            label: 'city.label',
            cleanable: true,
            multiple: true,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            serviceParams: {
                route: 'l10n/cities',
                params: {
                    fields: ['id', 'name'],
                    contains: { fields: ['name'] },
                    sort: { name: SortDirection.ASC },
                    paginate: false,
                },
            },
        },
    ];

    /**
     * Indicates if the licences are on selectable mode
     */

    public selectable = false;

    /**
     * Indicates if the page is fullscreen
     */
    public isFullscreen = false;

    /**
     * Time on seconds of the timer
     */
    public actualTimer = 0;

    /**
     * Timer label
     */
    public timerLabel = 0;

    /**
     * Query params for the request
     */
    private params: QueryParams = {
        fields: [
            'id',
            'url',
            'streaming_url',
            'viia_url',
            'unit.id',
            'unit.name',
            'unit.address',
            'unit.face.type.name',
            'unit.face.id',
            'city.name',
            'unit.type.name',
            'visible',
            'enabled',
        ],
        paginate: false,
        sort: {
            'unit.name': SortDirection.ASC,
        },
    };

    /**
     * Interval of the timer
     */
    private intervalSubscription?: ReturnType<typeof setInterval>;

    /**
     * Interval of the timer label
     */
    private intervalTimerLabel?: ReturnType<typeof setInterval>;

    /**
     * Constructor
     */
    constructor(
        private matDialog: MatDialog,
        public pageSizeService: PageSizeService,
        private translateService: TranslateService,
        private liveLicenceService: LicencesService,
        private statusService: StatusService
    ) {}

    ngOnInit(): void {
        this.getLicences();
    }

    ngOnDestroy(): void {
        if (this.intervalSubscription) clearInterval(this.intervalSubscription);
        if (this.intervalTimerLabel) clearInterval(this.intervalTimerLabel);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get the live faces from the API
     */
    private getLicences(): void {
        this.loadingFaces = true;
        this.statusService.setLoadingFaces(true);

        this.liveLicenceService.getLicences(this.params).subscribe({
            next: (response) => {
                this.loadingFaces = false;
                this.statusService.setLoadingFaces(false);

                this.resultsLength = response.data.length;
                this.totalLiveFaces = response.data;
                this.getLicencesPerPage(!this.selectable);
            },
            error: () => {
                this.loadingFaces = false;
                this.statusService.setLoadingFaces(false);
            },
        });
    }

    /**
     * Go to the next page, and if it is the last one, go to the first one
     */
    private nextPage(): void {
        const lastPageIndex = Math.ceil(this.resultsLength / this.matPaginator.pageSize) - 1;
        const currentPageIndex = this.matPaginator.pageIndex;

        if (currentPageIndex === lastPageIndex) {
            this.matPaginator.firstPage();
        } else {
            this.matPaginator.nextPage();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Search a value
     * @param value : string | null
     */
    public getSearch(value: string | null): void {
        if (!value) {
            this.params = {
                ...this.params,
                contains: undefined,
            };
        } else {
            this.params = {
                ...this.params,
                contains: {
                    fields: ['unit.name'],
                    text: value,
                },
            };
        }
        this.matPaginator.firstPage();
        this.getLicences();
    }

    /**
     * Get the selection
     * @param value : any
     */
    public getSelection(value: Partial<StatusFilters>): void {
        this.params = {
            ...this.params,
            ...value,
        };

        this.getLicences();
    }

    /**
     * Activate or deactivate the selectable mode
     */
    public toggleSelectable(): void {
        this.selectable = !this.selectable;
        let selectedFacesClone;
        const currentColumns = cloneDeep(this.columns);

        if (!this.selectable) {
            selectedFacesClone = null;
            this.actualTimer = 0;
            currentColumns.shift();
            this.getLicencesPerPage(true);
        } else {
            currentColumns.unshift({
                header: { key: 'select', label: '' },
                cell: 'select',
                type: 'template',
                sortable: false,
                hide: { label: 'name.label', visible: true },
            });
            this.liveFaces = cloneDeep(this.totalLiveFaces);
            selectedFacesClone = new Map();
            clearInterval(this.intervalSubscription);
            clearInterval(this.intervalTimerLabel);

            this.statusService.setLiveFaces([]);
        }
        this.columns = currentColumns;

        this.selectedFaces = selectedFacesClone;
        this.statusService.setSelectedLiveFaces(selectedFacesClone);
    }

    /**
     * Toggle the fullscreen mode
     */
    public toggleFullscreen(): void {
        this.isFullscreen = !this.isFullscreen;
        this.fullScreen.emit(this.isFullscreen);
    }

    /**
     * Open a dialog to set the timer
     */
    public openDialogToSetTimer(): void {
        this.matDialog
            .open(TimerComponent, {
                width: '95%',
                maxWidth: '400px',
                data: {
                    time: this.actualTimer,
                    showAlert: Math.ceil(this.resultsLength / this.matPaginator.pageSize) <= 1,
                },
            })
            .afterClosed()
            .subscribe((result: Timer) => {
                if (!result) return;
                this.actualTimer = result.time;
                if (this.intervalSubscription) {
                    clearInterval(this.intervalSubscription);
                    clearInterval(this.intervalTimerLabel);
                }

                if (this.actualTimer === 0) return;

                this.timerLabel = this.actualTimer;

                this.intervalSubscription = setInterval(() => {
                    this.nextPage();
                }, this.actualTimer * 1000);

                this.intervalTimerLabel = setInterval(() => {
                    this.timerLabel--;
                    if (this.timerLabel === 0) {
                        this.timerLabel = this.actualTimer;
                    }
                }, 1000);
            });
    }

    /**
     * Add or remove a face from the selection
     * @param data : LiveLicence
     */
    public onChangeSelectedFace(data: LiveLicence): void {
        if (!this.selectedFaces) return;

        if (this.selectedFaces.has(data.id)) {
            this.selectedFaces.delete(data.id);
        } else {
            this.selectedFaces.set(data.id, data);
        }

        this.statusService.setSelectedLiveFaces(cloneDeep(this.selectedFaces));
    }

    /**
     * Change the page of the fake paginator
     */
    public getLicencesPerPage(paginated: boolean): void {
        if (paginated) {
            this.liveFaces = this.totalLiveFaces.slice(
                this.matPaginator.pageIndex * this.matPaginator.pageSize,
                this.matPaginator.pageIndex * this.matPaginator.pageSize + this.matPaginator.pageSize
            );
            this.statusService.setLiveFaces(this.liveFaces);
        } else {
            this.liveFaces = this.totalLiveFaces;
        }
    }
}
