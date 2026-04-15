/* eslint-disable @typescript-eslint/no-explicit-any */
import { AsyncPipe, NgClass } from '@angular/common';
import { AfterViewInit, Component, OnDestroy, ViewChild, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableDataSource } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort, filterPredicate, sortDataSource } from '@invian/components/table/table.models';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { CampaignDivisionService } from '@modules/admin/cms/campaigns/campaign-division/campaign-division.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-campaign-division-arts',
    templateUrl: './campaign-division-arts.component.html',
    imports: [
        NgClass,
        AsyncPipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatCheckboxModule,
        MatPaginatorModule,
        TranslateModule,
        InvianMediaFilesComponent,
        InvianFileDecorationPipe,
        InvianFileSizesPipe,
        InvianDurationPipe,
        InvianSearchOptionComponent,
        InvianTableComponent,
    ],
})
export class CampaignDivisionArtsComponent implements AfterViewInit, OnDestroy {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    private onDestroy = new Subject<void>();
    private isAllSelected = signal(true);
    private currentDataSource: any[] = [];
    private campaignArtsSelectionMap = new Map<number, number[]>();

    public campaignArtsSelection = new Set<number>();
    public viewMode: 'grid' | 'list' = 'list';
    public matTableDataSource = new MatTableDataSource<any>();
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public pageSize: number = this.pageSizeService.pageSize;

    public columns: Columns[] = [
        {
            header: { key: 'art.path', label: 'art.label' },
            cell: 'art.path',
            type: 'template',
            sortable: false,
            hide: { label: 'art.label', visible: true },
        },
        {
            header: { key: 'art.media_id', label: 'code.label' },
            cell: 'art.media_id',
            type: 'text',
            sortable: true,
            hide: { label: 'code.label', visible: true },
        },
        {
            header: { key: 'art.name', label: 'name.label' },
            cell: 'art.name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'art.type', label: 'type.label' },
            cell: 'art.type',
            type: 'template',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'art.size', label: 'size.label' },
            cell: 'art.size',
            type: 'template',
            sortable: true,
            hide: { label: 'size.label', visible: true },
        },
        {
            header: { key: 'art.duration', label: 'duration.label' },
            cell: 'art.duration',
            type: 'template',
            sortable: true,
            hide: { label: 'duration.label', visible: true },
        },
        {
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'created_date.label', visible: true },
        },
        {
            header: { key: 'select', label: '' },
            cell: 'select',
            type: 'selectable',
            sortable: false,
            hide: { label: 'select.label', visible: true },
            settings: {
                color: 'primary',
                isSelectedColumn: () => this.isAllSelected(),
            },
        },
    ];

    public campaign = input<any>(null);

    /**
     * Constructor
     */
    constructor(
        public pageSizeService: PageSizeService,
        private campaignDivisionService: CampaignDivisionService
    ) {}

    ngAfterViewInit(): void {
        setTimeout(() => {
            this.getCampaignArts();
            this.getCampaignArtsSelectionMap();

            // add accessors to the data source
            this.addAccessorsFilteredDataSource();
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getCampaignArts(): void {
        this.campaignDivisionService
            .getCampaignArts()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.matTableDataSource.data = data;
            });
    }

    private getCampaignArtsSelectionMap(): void {
        this.campaignDivisionService
            .getCampaignArtsSelectionMap()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                if (!this.campaign()) return;
                this.campaignArtsSelectionMap = data;
                this.campaignArtsSelection = new Set<number>(data.get(this.campaign().id) ?? []);
            });
    }

    private addAccessorsFilteredDataSource(): void {
        if (this.matPaginator) {
            this.matTableDataSource.paginator = this.matPaginator;
        }

        // sort the data
        this.matTableDataSource.data = sortDataSource(this.matTableDataSource.data, this.sort);

        // filter the data
        this.matTableDataSource.filterPredicate = (data: any, filter: string) => {
            return filterPredicate(data, filter, 'include', ['art.name']);
        };
    }

    private setCampaignArtsSelectionMap(): void {
        if (!this.campaign()) return;
        this.campaignArtsSelectionMap.set(this.campaign().id, Array.from(this.campaignArtsSelection));
        this.campaignDivisionService.setCampaignArtsSelectionMap(this.campaignArtsSelectionMap);
    }

    private updateAllSelected(value: boolean): void {
        const ids = new Set<number>();

        this.currentDataSource.forEach((data) => {
            ids.add(data.id);
        });

        if (ids.size === 0) return;

        if (value) {
            ids.forEach((id) => this.campaignArtsSelection.add(id));
        } else {
            ids.forEach((id) => this.campaignArtsSelection.delete(id));
        }

        this.setCampaignArtsSelectionMap();
        this.validateAllSelected();
    }

    private validateAllSelected(): void {
        const ids = new Set<number>();

        this.currentDataSource.forEach((data) => {
            ids.add(data.id);
        });

        if (ids.size === 0) {
            this.isAllSelected.set(false);
            return;
        }

        this.isAllSelected.set(Array.from(ids).every((id) => this.campaignArtsSelection.has(id)));
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Search a value
     * @param value : string | null
     */
    public getSearch(value: string | null): void {
        this.matPaginator.firstPage();
        this.matTableDataSource.filter = value ?? '';
    }

    /**
     * Change view mode
     * @param mode :  Grid Mode, List Mode
     */
    public toggleViewMode(mode: 'grid' | 'list'): void {
        if (this.viewMode === mode) return;

        this.viewMode = mode;
    }

    /**
     * Sort table
     * @param sort : Sort - sort object
     */
    public getSort(value: Sort): void {
        this.sort = value;
        this.matPaginator.firstPage();
        this.matTableDataSource.data = sortDataSource(this.matTableDataSource.data, this.sort);
    }

    public getPaginatedDataSource(data: any[]): void {
        this.currentDataSource = data;

        this.validateAllSelected();
    }

    public selecteColumnChange(event: boolean): void {
        this.updateAllSelected(event);
    }

    public onPageChange(value: PageEvent): void {
        this.pageSizeService.setPageSize(value.pageSize);
    }

    public selectCampaignArt(data: any): void {
        if (!this.campaign()) return;

        if (this.campaignArtsSelection.has(data.id)) {
            this.campaignArtsSelection.delete(data.id);
        } else {
            this.campaignArtsSelection.add(data.id);
        }

        this.setCampaignArtsSelectionMap();

        this.validateAllSelected();
    }
}
