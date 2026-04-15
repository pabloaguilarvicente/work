import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { FacesPlaylogsService } from '@modules/admin/apps/smart_player/services/faces-playlogs/faces-playlogs.service';
import { CampaignFace } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { ViewReproductionsDialogComponent } from '@modules/admin/cms/reports/reports-list/dialogs/view-reproductions/view-reproductions.component';
import { Filters } from '@modules/admin/cms/reports/reports.model';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';

@Component({
    selector: 'app-faces-table',
    templateUrl: './faces-table.component.html',
    imports: [MatButtonModule, MatIconModule, MatMenuModule, MatTooltipModule, TranslateModule, InvianTableComponent],
})
export class FacesTableComponent implements OnChanges {
    public sort: Sort = { active: 'id', direction: SortDirection.DESC };
    public columns: Columns[] = [
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'face.type.name', label: 'face_type.label' },
            cell: 'face.type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'face_type.label', visible: true },
        },
        {
            header: { key: 'unit.type.name', label: 'unit_type.label' },
            cell: 'unit.type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit_type.label', visible: true },
        },
        {
            header: { key: 'face.type_element', label: 'element_type.label' },
            cell: 'face.type_element',
            type: 'template',
            sortable: true,
            hide: { label: 'element_type.label', visible: true },
        },
        {
            header: { key: 'city.name', label: 'city.label' },
            cell: 'city.name',
            type: 'text',
            sortable: true,
            hide: { label: 'city.label', visible: true },
        },
        {
            header: { key: 'reproductions', label: 'reproductions.label' },
            cell: 'reproductions',
            type: 'template',
            sortable: true,
            hide: { label: 'reproductions.label', visible: true },
        },
        {
            header: { key: 'options', label: '' },
            cell: 'options',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];
    public serviceParams: ServiceParams | undefined = undefined;
    public dataSource: CampaignFace[] | undefined = [];
    public faceIdsReproductions = new Map<number, number>();

    @Input() filters?: Filters;
    @Input() searchText: string | null = null;
    @Output() readonly totalChange = new EventEmitter<number>();

    /**
     * constructor
     */
    constructor(
        private matDialog: MatDialog,
        private facesPlaylogsService: FacesPlaylogsService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['filters'] && Object.keys(changes['filters'].currentValue ?? {}).length > 0) {
            this.loadData();
        }

        if (
            changes['searchText'] &&
            Object.keys(this.filters ?? {}).length > 0 &&
            (changes['searchText'].currentValue || changes['searchText'].previousValue)
        ) {
            this.loadData();
        }
    }

    private getReproductionsCount(): void {
        const ids = new Set<number>();

        this.faceIdsReproductions.forEach((item, key) => {
            ids.add(key);
        });

        if (ids.size === 0) return;

        let ranges: DateRange<string> | null = null;

        if (this.filters?.ranges) {
            ranges = {
                start: Dates.format(this.filters.ranges.start, DateFormat.DATE_01),
                end: Dates.format(this.filters.ranges.end, DateFormat.DATE_01),
            };
        }

        const params = {
            fields: [],
            paginate: false,
            campaigns: this.filters?.campaign,
            faces: Array.from(ids),
            ranges: ranges,
        };

        this.facesPlaylogsService.getAll(params).subscribe({
            next: (response) => {
                response.data.forEach((item) => {
                    if (ids.has(item.face.id)) {
                        this.faceIdsReproductions.set(item.face.id, item.total);
                    }
                });
            },
        });
    }

    private loadData(): void {
        if (this.filters?.facesAssigned === false) {
            this.getDataDeleted();
        } else {
            this.getData();
        }
    }

    public getData(): void {
        if (!this.filters?.campaign) {
            this.serviceParams = undefined;
            this.dataSource = [];
            return;
        }

        this.dataSource = undefined;
        this.serviceParams = {
            route: 'campaigns/units/faces',
            params: {
                fields: [],
                contains: { fields: ['unit.name'], text: this.searchText },
                campaigns: this.filters.campaign,
            },
        };
    }

    public getDataDeleted(): void {
        if (!this.filters?.campaign) {
            this.serviceParams = undefined;
            this.dataSource = [];
            return;
        }

        this.dataSource = undefined;
        this.serviceParams = {
            route: '/custom/campaigns/units/faces/deleted',
            params: {
                fields: [],
                contains: { fields: ['unit.name'], text: this.searchText },
                campaigns: this.filters.campaign,
            },
        };
    }

    public onViewReproductionsDialog(data: CampaignFace): void {
        this.matDialog.open(ViewReproductionsDialogComponent, {
            data: {
                campaignFace: data,
                filters: this.filters,
            },
            width: '95%',
            maxWidth: '600px',
            maxHeight: '90vh',
            autoFocus: false,
        });
    }

    public getPaginatedDataSource(data: CampaignFace[]): void {
        this.faceIdsReproductions.clear();

        if (this.filters?.campaign && data.length > 0) {
            data.forEach((item) => {
                this.faceIdsReproductions.set(item.face.id, 0);
            });

            this.getReproductionsCount();
        }
    }
}
