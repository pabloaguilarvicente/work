import { AsyncPipe, NgClass } from '@angular/common';
import { Component, ViewChild, effect, input, output, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { Art } from '@modules/admin/cms/arts/arts.model';
import { ArtsService } from '@modules/admin/cms/arts/arts.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { PageSizeService } from '@shared/services/page-size.service';

@Component({
    selector: 'pop-wo-arts-list',
    templateUrl: './arts-list.component.html',
    imports: [
        NgClass,
        AsyncPipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatCheckboxModule,
        MatPaginatorModule,
        TranslateModule,
        InvianSearchOptionComponent,
        InvianTableComponent,
        InvianMediaFilesComponent,
        InvianFileDecorationPipe,
        InvianFileSizesPipe,
        InvianDurationPipe,
        FuseAlertComponent,
    ],
})
export class ArtsListComponent {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    private isAllSelected = signal(false);
    private search: string | null = '';

    public dataSource: Art[] = [];
    public resultsLength!: number;
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public selectedData = new Set<number>();
    public viewMode: 'grid' | 'list' = 'list';
    public loading = true;

    public columns: Columns[] = [
        {
            header: { key: 'path', label: 'art.label' },
            cell: 'path',
            type: 'template',
            sortable: false,
            hide: { label: 'art.label', visible: true },
        },
        {
            header: { key: 'media_id', label: 'code.label' },
            cell: 'media_id',
            type: 'text',
            sortable: true,
            hide: { label: 'code.label', visible: true },
        },
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'type', label: 'type.label' },
            cell: 'type',
            type: 'template',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'size', label: 'size.label' },
            cell: 'size',
            type: 'template',
            sortable: true,
            hide: { label: 'size.label', visible: true },
        },
        {
            header: { key: 'duration', label: 'duration.label' },
            cell: 'duration',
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
                disable: () => this.disabled() || this.dataSource.length === 0 || this.loading,
            },
        },
    ];

    // Inputs
    public readonly campaignId = input.required<number>();
    public readonly disabled = input.required<boolean>();

    public readonly selected = output<number[]>();

    /**
     * Constructor
     */
    constructor(
        public pageSizeService: PageSizeService,
        private artsService: ArtsService
    ) {
        effect(() => {
            if (!this.campaignId()) return;

            this.selectedData.clear();
            this.getArts();
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getArts(reloadPagination?: boolean): void {
        if (reloadPagination) {
            this.matPaginator.pageIndex = 0;
        }

        this.loading = true;

        const params = {
            fields: [],
            contains: {
                fields: ['media_id', 'name'],
                text: this.search,
            },
            campaigns: this.campaignId(),
            sort: { [this.sort.active]: this.sort.direction },
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
        };
        this.artsService.getArtsExpanded(params).subscribe({
            next: (response) => {
                this.dataSource = response.data;
                this.resultsLength = response.meta.total;
                this.loading = false;

                this.validateAllSelected();
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private updateAllSelected(value: boolean): void {
        const ids = new Set<number>();

        this.dataSource.forEach((data) => {
            ids.add(data.id);
        });

        if (ids.size === 0) return;

        if (value) {
            ids.forEach((id) => this.selectedData.add(id));
        } else {
            ids.forEach((id) => this.selectedData.delete(id));
        }

        this.selected.emit(Array.from(this.selectedData));

        this.validateAllSelected();
    }

    private validateAllSelected(): void {
        const ids = new Set<number>();

        this.dataSource.forEach((data) => {
            ids.add(data.id);
        });

        if (ids.size === 0) {
            this.isAllSelected.set(false);
            return;
        }

        this.isAllSelected.set(Array.from(ids).every((id) => this.selectedData.has(id)));
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Search a value
     * @param value : string | null
     */
    public getSearch(value: string | null): void {
        this.search = value;
        this.getArts(true);
    }

    /**
     * Sort table
     * @param sort : Sort - sort object
     */
    public getSort(value: Sort): void {
        this.sort = value;
        this.getArts(true);
    }

    /**
     * Change view mode
     * @param mode :  Grid Mode, List Mode
     */
    public toggleViewMode(mode: 'grid' | 'list'): void {
        if (this.viewMode === mode) return;

        this.viewMode = mode;
    }

    public onPageChange(value: PageEvent): void {
        this.pageSizeService.setPageSize(value.pageSize);
        this.getArts();
    }

    public onSelectData(id: number): void {
        if (this.selectedData.has(id)) {
            this.selectedData.delete(id);
        } else {
            this.selectedData.add(id);
        }

        this.selected.emit(Array.from(this.selectedData));
        this.validateAllSelected();
    }

    public selecteColumnChange(event: boolean): void {
        this.updateAllSelected(event);
    }
}
