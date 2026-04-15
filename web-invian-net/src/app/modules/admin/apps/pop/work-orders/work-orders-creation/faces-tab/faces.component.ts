/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { AbstractControl, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { FacesListComponent } from '@modules/admin/apps/pop/work-orders/work-orders-creation/faces-tab/faces-list/faces-list.component';
import { GroupedListComponent } from '@modules/admin/apps/pop/work-orders/work-orders-creation/faces-tab/grouped-list/grouped-list.component';
import { RoutesListComponent } from '@modules/admin/apps/pop/work-orders/work-orders-creation/faces-tab/routes-list/routes-list.component';
import { TagsListComponent } from '@modules/admin/apps/pop/work-orders/work-orders-creation/faces-tab/tags-list/tags-list.component';
import {
    PopWORoutesSelected,
    PopWOStartType,
} from '@modules/admin/apps/pop/work-orders/work-orders-creation/work-orders-creation.model';
import {
    FaceGroupingType,
    GROUPING_TYPES,
    defaultFacesFilters,
} from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { TagsService } from '@modules/admin/settings/inventory/tags/tags.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { BasicSelector } from '@shared/models/simple.model';
import { startOfDay } from 'date-fns';
import { cloneDeep, isArray, isNumber, set } from 'lodash-es';

@Component({
    selector: 'pop-wo-faces',
    templateUrl: './faces.component.html',
    imports: [
        MatButtonModule,
        MatTooltipModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatDatepickerModule,
        TranslateModule,
        InvianCallbackPipe,
        InvianFormSelectFieldComponent,
        InvianFilterOptionMenusComponent,
        FacesListComponent,
        GroupedListComponent,
        TagsListComponent,
        RoutesListComponent,
        InvianSearchOptionComponent,
    ],
})
export class FacesComponent implements OnInit {
    @Input() campaignId!: number | null;
    @Input() loading = false;
    @Input() startTypeControl!: AbstractControl<PopWOStartType | null>;
    @Input() startDateControl!: AbstractControl<string | null>;
    @Input() faces: number[] | any | null = null;

    @Output() back = new EventEmitter<void>();
    @Output() next = new EventEmitter<void>();
    @Output() facesSelected = new EventEmitter<number[]>();
    @Output() tagsSelected = new EventEmitter<Record<string, PopWORoutesSelected>>();
    @Output() groupedSelected = new EventEmitter<Record<string, number>>();
    @Output() routesSelected = new EventEmitter<Record<string, PopWORoutesSelected>>();
    @Output() groupingTypeChanged = new EventEmitter<BasicSelector<FaceGroupingType>>();

    public filterColumns: FilterColumns[] = [];
    public filters: Record<string, any> = {};
    public searchValue: string | null = null;

    /**
     * Constructor
     */
    constructor(private tagsService: TagsService) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    public ngOnInit(): void {
        this.createAdvancedFilters();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public groupingTypeControl: FormControl = new FormControl<FaceGroupingType>(FaceGroupingType.FACE);
    public readonly today = startOfDay(new Date());

    public get startTypeFormControl(): FormControl<PopWOStartType> {
        return this.startTypeControl as FormControl<PopWOStartType>;
    }

    public get startDateFormControl(): FormControl<string | null> {
        return this.startDateControl as FormControl<string | null>;
    }

    public groupingTypesSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'value',
            labels: 'label',
        },
        dataSource: GROUPING_TYPES,
    };

    public startTypesSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'value',
            labels: 'label',
        },
        dataSource: [
            {
                value: PopWOStartType.first_publication,
                label: 'start_type.' + PopWOStartType.first_publication,
            },
            {
                value: PopWOStartType.campaign_end,
                label: 'start_type.' + PopWOStartType.campaign_end,
            },
            {
                value: PopWOStartType.campaign_mid_point,
                label: 'start_type.' + PopWOStartType.campaign_mid_point,
            },
            {
                value: PopWOStartType.user_specified_date,
                label: 'start_type.' + PopWOStartType.user_specified_date,
            },
        ],
    };

    public onGroupingTypeChange(item: BasicSelector<FaceGroupingType>): void {
        if (this.searchValue && item.value !== FaceGroupingType.FACE) {
            this.searchValue = null;
            delete this.filters['text'];
            this.filters = cloneDeep(this.filters);
        }

        this.groupingTypeChanged.emit(item);
    }

    public startTypeChange(item: any): void {
        if (item.value === PopWOStartType.user_specified_date) {
            this.startDateControl.setValidators(Validators.required);
        } else {
            this.startDateControl.removeValidators(Validators.required);
            this.startDateControl.reset();
        }
    }

    public onFacesSelected(data: number[]): void {
        this.facesSelected.emit(data);
    }

    public onTagsSelected(data: Record<string, PopWORoutesSelected>): void {
        this.tagsSelected.emit(data);
    }

    public onGroupedSelected(data: Record<string, number>): void {
        this.groupedSelected.emit(data);
    }

    public onRoutesSelected(data: Record<string, PopWORoutesSelected>): void {
        this.routesSelected.emit(data);
    }

    public onBack(): void {
        this.back.emit();
    }

    public onNext(): void {
        this.next.emit();
    }

    public getFacesCount(faces: any): number {
        if (!faces) return 0;

        if (isArray(faces)) {
            return faces.length;
        }

        let count = 0;

        Object.values(faces).forEach((value: any) => {
            if (isNumber(value)) {
                count += value;
            }

            count += value.length;
        });

        return count;
    }

    public createAdvancedFilters(): void {
        const defaultFilters = cloneDeep(defaultFacesFilters);

        const params = {
            fields: ['id', 'name', 'parent_id'],
            sort: { name: SortDirection.ASC },
            paginate: false,
        };

        this.tagsService.getAll(params).subscribe({
            next: (response) => {
                if (!response) {
                    this.filterColumns = cloneDeep(defaultFilters);
                    return;
                }

                const children = response.data.filter((tag: any) => tag.parent_id);
                const parents = response.data.filter((tag: any) => !tag.parent_id);

                parents.forEach((tag: any) => {
                    defaultFilters.push({
                        type: 'advanced',
                        filter: tag.id.toString() ?? '-',
                        label: tag.name ?? '-',
                        searchable: true,
                        cleanable: true,
                        multiple: false,
                        fieldConfig: {
                            value: 'id',
                            labels: 'name',
                        },
                        dataSource: children.filter((child: any) => child.parent_id === tag.id),
                    });
                });

                this.filterColumns = cloneDeep(defaultFilters);
            },
            error: () => {
                this.filterColumns = cloneDeep(defaultFilters);
            },
        });
    }

    public onFilterSelected(value: Record<string, any>): void {
        const tags: number[] = [];

        for (const key in value) {
            if (!isNaN(parseInt(key)) && value[key] !== null) {
                tags.push(value[key]);
            }
        }

        this.filters = {
            face_element_types: value['element_types'],
            unit_types: value['unit_types'],
            cities: value['cities'],
            face_types: value['face_types'],
            tags: tags.length > 0 ? tags : undefined,
        };

        this.filters = cloneDeep(this.filters);
    }

    public getSearch(value: string | null): void {
        this.searchValue = value;
        this.filters = cloneDeep(set(this.filters, 'text', value));
    }
}
