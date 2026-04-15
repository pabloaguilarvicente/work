/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { FacesGrouped } from '@modules/admin/apps/pop/work-orders/work-orders-creation/faces-tab/grouped-list/faces-grouped.model';
import { PopFacesGroupedService } from '@modules/admin/apps/pop/work-orders/work-orders-creation/faces-tab/grouped-list/faces-grouped.service';
import { FaceGroupingType } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { cloneDeep } from 'lodash-es';

@Component({
    selector: 'pop-wo-grouped-list',
    templateUrl: 'grouped-list.component.html',
    imports: [
        NgClass,
        ReactiveFormsModule,
        MatInputModule,
        MatFormFieldModule,
        TranslateModule,
        InvianTableComponent,
        InvianNumbersPipe,
    ],
})
export class GroupedListComponent implements OnChanges {
    public sort: Sort = { active: 'total', direction: SortDirection.DESC };
    public loading = false;
    public dataSource: FacesGrouped[] = [];
    public formGroup: FormGroup;

    private defaultColumns: Columns[] = [
        {
            header: { key: 'faces.total', label: 'faces.total' },
            cell: 'faces.total',
            type: 'text',
            sortable: true,
            hide: { label: 'faces.total', visible: true },
        },
        {
            header: { key: 'licences.total', label: 'faces.with_licence' },
            cell: 'licences.total',
            type: 'text',
            sortable: true,
            hide: { label: 'faces.with_licence', visible: true },
        },
        {
            header: { key: 'licences.distribution', label: 'licences.with_distribution' },
            cell: 'licences.distribution',
            type: 'template',
            sortable: true,
            hide: { label: 'licences.with_distribution', visible: true },
        },
        {
            header: { key: 'add', label: '' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'add', visible: true },
        },
    ];

    private defaultColumn: Columns = {
        header: { key: 'name', label: 'type.label' },
        cell: 'name',
        type: 'text',
        sortable: true,
        hide: { label: 'type.label', visible: true },
    };

    public columns: Columns[] = [];

    private mapGroupedFacesHeaders: Record<string, string> = {
        [FaceGroupingType.CITY]: 'city.label',
        [FaceGroupingType.ELEMENT_TYPE]: 'element_type.label',
        [FaceGroupingType.UNIT_TYPE]: 'unit_type.label',
        [FaceGroupingType.MEASURE]: 'measure.label',
        [FaceGroupingType.TAG]: 'subtag.label',
    };

    @Input() campaignId!: number;
    @Input() groupBy!: FaceGroupingType;
    @Input() disabled!: boolean;
    @Input() filters: Record<string, any> = {};

    @Output() selected = new EventEmitter<Record<string, number>>();

    /**
     * Constructor
     */
    constructor(private popFacesGroupedService: PopFacesGroupedService) {
        this.formGroup = new FormGroup({});
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnChanges(changes: SimpleChanges): void {
        if ('groupBy' in changes) {
            this.updateColumns();
        }

        if ('campaignId' in changes || 'groupBy' in changes || 'filters' in changes) {
            this.getGroupedFaces();
        }

        if ('disabled' in changes) {
            if (this.disabled) {
                this.formGroup.disable();
            } else {
                this.formGroup.enable();
            }
        }
    }

    // --------------------------------------------------------------------------------------------
    // @ Private methods
    // --------------------------------------------------------------------------------------------

    private updateColumns(): void {
        const columns = cloneDeep(this.defaultColumns);
        const column = cloneDeep(this.defaultColumn);

        if (this.groupBy === FaceGroupingType.ELEMENT_TYPE || this.groupBy === FaceGroupingType.MEASURE) {
            column.type = 'template';
        }

        column.header.label = this.mapGroupedFacesHeaders[this.groupBy];
        column.hide!.label = this.mapGroupedFacesHeaders[this.groupBy];

        columns.unshift(column);

        if (this.groupBy === FaceGroupingType.TAG) {
            const additionalColumn = cloneDeep(this.defaultColumn);

            additionalColumn.header.label = 'tag.label';
            additionalColumn.hide!.label = 'tag.label';
            additionalColumn.header.key = 'parent.name';
            additionalColumn.cell = 'parent.name';

            columns.unshift(additionalColumn);
        }

        this.columns = [];

        setTimeout(() => {
            this.columns = columns;
        });
    }

    private getGroupedFaces(): void {
        this.loading = true;
        const params: any = {
            campaigns_id: this.campaignId,
            grouped_by: this.groupBy,
        };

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

        this.popFacesGroupedService.get(params).subscribe({
            next: (response) => {
                this.dataSource = response.data;
                this.loading = false;
                this.generateFormControls();
            },
        });
    }

    private generateFormControls(): void {
        this.formGroup = new FormGroup({});

        this.dataSource.forEach((data) => {
            this.formGroup.addControl(
                data.id.toString(),
                new FormControl(
                    {
                        value: 0,
                        disabled: data.licences.distribution === 0,
                    },
                    [Validators.min(0), Validators.max(data.licences.distribution)]
                )
            );
        });

        this.formGroup.valueChanges.subscribe((values) => {
            this.selected.emit(values);
        });
    }

    // --------------------------------------------------------------------------------------------
    // @ Public methods
    // --------------------------------------------------------------------------------------------

    public formControls(id: number): FormControl {
        return this.formGroup.controls[id.toString()] as FormControl;
    }
}
