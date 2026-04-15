/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { FacesGrouped } from '@modules/admin/apps/pop/work-orders/work-orders-creation/faces-tab/grouped-list/faces-grouped.model';
import { PopFacesGroupedService } from '@modules/admin/apps/pop/work-orders/work-orders-creation/faces-tab/grouped-list/faces-grouped.service';
import { PopWORoutesSelected } from '@modules/admin/apps/pop/work-orders/work-orders-creation/work-orders-creation.model';
import { FaceGroupingType } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';

@Component({
    selector: 'pop-wo-tags-list',
    templateUrl: 'tags-list.component.html',
    imports: [NgClass, ReactiveFormsModule, MatInputModule, MatFormFieldModule, TranslateModule, InvianTableComponent],
})
export class TagsListComponent implements OnChanges {
    public sort: Sort = { active: 'total', direction: SortDirection.DESC };
    public loading = false;
    public dataSource: FacesGrouped[] = [];
    public formGroup: FormGroup;

    public columns: Columns[] = [
        {
            header: { key: 'parent.name', label: 'tag.label' },
            cell: 'parent.name',
            type: 'text',
            sortable: true,
            hide: { label: 'tag.label', visible: true },
        },
        {
            header: { key: 'name', label: 'subtag.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'subtag.label', visible: true },
        },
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

    @Input() campaignId!: number;
    @Input() disabled!: boolean;
    @Input() filters: Record<string, any> = {};

    @Output() selected = new EventEmitter<Record<string, PopWORoutesSelected>>();

    /**
     * Constructor
     */
    constructor(private popFacesGroupedService: PopFacesGroupedService) {
        this.formGroup = new FormGroup({});
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnChanges(changes: SimpleChanges) {
        if ('campaignId' in changes) {
            this.getGroupedFaces();
        }

        if ('filters' in changes) {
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

    private getGroupedFaces(): void {
        this.loading = true;
        const params: any = {
            campaigns_id: this.campaignId,
            grouped_by: FaceGroupingType.TAG,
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

    public validateInputs(): void {
        let id: string | null = null;

        Object.keys(this.formGroup.value).forEach((key) => {
            if (this.formGroup.value[key] > 0) {
                id = key;
            }
        });

        if (id) {
            Object.keys(this.formGroup.controls).forEach((key) => {
                if (key !== id) {
                    this.formControls(parseInt(key)).disable();
                }
            });
        } else {
            Object.keys(this.formGroup.controls).forEach((key) => {
                if (this.dataSource.find((data) => data.licences.total > 0)) {
                    this.formControls(parseInt(key)).enable();
                }
            });
        }
    }
}
