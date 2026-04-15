/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { FaceTag } from '@modules/admin/settings/inventory/units/unit-elements/faces/face-tags/face-tags.model';
import { FaceTagsService } from '@modules/admin/settings/inventory/units/unit-elements/faces/face-tags/face-tags.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'pop-wo-faces-list',
    templateUrl: 'faces-list.component.html',
    imports: [
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        MatCheckboxModule,
        TranslateModule,
        InvianTableComponent,
    ],
})
export class FacesListComponent implements OnChanges {
    private isAllSelected = false;
    private currentDataSource: any[] = [];

    public faceTags = new Map<number, FaceTag[]>();
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public selectedData = new Set<number>();

    public columns: Columns[] = [
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'template',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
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
            header: { key: 'face.measure', label: 'dimension.label' },
            cell: 'face.measure',
            type: 'template',
            sortable: true,
            hide: { label: 'dimension.label', visible: true },
        },
        {
            header: { key: 'unit.address', label: 'address.label' },
            cell: 'unit.address',
            type: 'text',
            sortable: true,
            hide: { label: 'unit.address', visible: true },
        },
        {
            header: { key: 'tags', label: 'tags.label' },
            cell: 'tags',
            type: 'template',
            sortable: false,
            hide: { label: 'tags.label', visible: true },
        },
        {
            header: { key: 'created_at', label: 'asigned_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'asigned_date.label', visible: true },
        },
        {
            header: { key: 'add', label: '' },
            cell: 'id',
            type: 'selectable',
            sortable: false,
            hide: { label: 'add', visible: true },
            settings: {
                isSelectedColumn: () => this.isAllSelected,
                disable: () =>
                    this.disabled ||
                    this.currentDataSource.length === 0 ||
                    this.currentDataSource.reduce((acc, data) => acc && (!data.licence || !data.distribution), true),
            },
        },
    ];

    public serviceParams: ServiceParams = {
        route: 'pop/v2/custom/campaigns/faces',
        params: {
            fields: [],
            contains: { fields: ['unit.name'] },
            sort: { created_at: SortDirection.DESC },
        },
    };

    @Input() campaignId!: number;
    @Input() disabled!: boolean;
    @Input() filters: Record<string, any> = {};

    @Output() selected = new EventEmitter<number[]>();

    /**
     * Constructor
     */
    constructor(private faceTagsService: FaceTagsService) {}

    ngOnChanges(changes: SimpleChanges) {
        if ('campaignId' in changes) {
            this.selectedData.clear();
            set(this.serviceParams, 'params.campaigns_id', this.campaignId);
            this.serviceParams = cloneDeep(this.serviceParams);
        }

        if ('filters' in changes && this.filters) {
            const params = this.serviceParams.params as any;

            delete params.element_types;
            delete params.unit_types;
            delete params.cities;
            delete params.face_types;
            delete params.tags;
            delete params.contains.text;

            if (this.filters['face_element_types']) {
                params.face_element_types = this.filters['face_element_types'];
            }
            if (this.filters['unit_types']) {
                params.unit_types = this.filters['unit_types'];
            }
            if (this.filters['cities']) {
                params.cities = this.filters['cities'];
            }
            if (this.filters['face_types']) {
                params.face_types = this.filters['face_types'];
            }
            if (this.filters['tags']) {
                params.tags = this.filters['tags'];
            }
            if (this.filters['text']) {
                params.contains.text = this.filters['text'];
            }

            this.serviceParams = cloneDeep(this.serviceParams);
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private validateAllSelected(): void {
        const ids = new Set<number>();

        this.currentDataSource.forEach((data) => {
            if (data.licence && data.distribution) {
                ids.add(data.id);
            }
        });

        if (ids.size === 0) {
            this.isAllSelected = false;
            return;
        }

        this.isAllSelected = Array.from(ids).every((id) => this.selectedData.has(id));
    }

    private updateAllSelected(value: boolean): void {
        const ids = new Set<number>();

        this.currentDataSource.forEach((data) => {
            if (data.licence && data.distribution) {
                ids.add(data.id);
            }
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

    private getTags(): void {
        if (this.currentDataSource.length === 0) return;

        const params = {
            fields: ['id', 'tag.name', 'face.id'],
            sort: { created_at: SortDirection.DESC },
            paginate: false,
            faces: this.currentDataSource.map((item) => item.face.id),
        };
        this.faceTagsService.getFaceTags(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    response.data.forEach((item) => {
                        const faceTags = this.faceTags.get(item.face.id) || [];
                        if (faceTags.every((tag) => tag.id !== item.id)) {
                            faceTags.push(item);
                        }
                        this.faceTags.set(item.face.id, faceTags);
                    });
                }
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onSelectData(data: any): void {
        if (!data.licence || this.disabled || !data.distribution) return;

        if (this.selectedData.has(data.id)) {
            this.selectedData.delete(data.id);
        } else {
            this.selectedData.add(data.id);
        }

        this.selected.emit(Array.from(this.selectedData));
        this.validateAllSelected();
    }

    public selecteColumnChange(event: boolean): void {
        this.updateAllSelected(event);
    }

    public getPaginatedDataSource(data: any[]): void {
        this.currentDataSource = data;

        this.getTags();
        this.validateAllSelected();
    }
}
