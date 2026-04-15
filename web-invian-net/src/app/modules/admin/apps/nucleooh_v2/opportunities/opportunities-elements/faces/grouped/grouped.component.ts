/* eslint-disable @typescript-eslint/no-unused-vars */
import { NgTemplateOutlet } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatStepperModule } from '@angular/material/stepper';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AvailabilityType } from '@invian/components/availability/availability-progress/availability.model';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { Currencies } from '@invian/pipes/currencies/currencies.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { OpportunitiesDiscountsService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/discounts/discounts.service';
import { CreateByGroupOpportunityFace } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/faces/opportunities-faces.model';
import { OpportunitiesFacesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/faces/opportunities-faces.service';
import { OpportunitiesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities.service';
import { Opportunity, OpportunitySettings } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import {
    AVAILABILITY_CS,
    FaceGroupingType,
    GROUPED_FACES_CS,
    GroupedFaces,
} from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import {
    AssignDistributionTypeDialogComponent,
    FormArrayValueData,
} from '@modules/admin/cms/campaigns/campaigns-elements/faces/unassigned/assign-distribution-type/assign-distribution-type.component';
import { TranslateModule } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { MinMax } from '@shared/models/simple.model';
import { StepperService } from '@shared/services/stepper.service';
import { assign, cloneDeep, isNil, set, sum, sumBy } from 'lodash-es';
import { Observable, Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'opportunities-faces-grouped',
    templateUrl: './grouped.component.html',
    imports: [
        NgTemplateOutlet,
        MatButtonModule,
        MatProgressSpinnerModule,
        MatTooltipModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        MatStepperModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianTableComponent,
    ],
})
export class GroupedComponent implements OnInit, OnChanges, OnDestroy {
    @Input() availabilityType? = AvailabilityType.PARTIAL;
    @Input() opportunity: Opportunity | null = null;
    @Input() groupBy?: FaceGroupingType = FaceGroupingType.FACE;
    @Input() hidden = true;
    @Input() filters?: QueryParams;

    @Output() loadData = new EventEmitter<number>();

    private mapGroupedFacesHeaders: Record<string, string> = {
        [FaceGroupingType.CITY]: 'city.label',
        [FaceGroupingType.ELEMENT_TYPE]: 'element_type.label',
        [FaceGroupingType.UNIT_TYPE]: 'unit_type.label',
        [FaceGroupingType.MEASURE]: 'measure.label',
        [FaceGroupingType.TAG]: 'subtag.label',
    };
    private onDestroy = new Subject<void>();
    private facesLength = 0;
    private hasToReload = false;

    public availabilityTypeSelectorConfig: SelectorConfig = AVAILABILITY_CS;
    public opportunitySettings: OpportunitySettings | null = null;
    /**
     * Config for the grouping type select field
     */
    public groupingTypesSelectorConfig: SelectorConfig = GROUPED_FACES_CS;
    public columns: Columns[] = [
        {
            header: { key: 'name', label: 'type.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'availability', label: 'availability.label' },
            cell: 'total',
            type: 'template',
            sortable: true,
            hide: { label: 'availability.label', visible: true },
        },
        {
            header: { key: 'add', label: '' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'add', visible: true },
        },
    ];
    public formGroup: FormGroup<Record<string, FormControl<number | null>>>;
    public groupedFaces: GroupedFaces[] = [];
    public loading = false;
    public saveLoading = false;
    public sort: Sort = { active: 'total', direction: SortDirection.DESC };
    public limitsForRanges: Record<string, MinMax> = {
        price: { min: 0, max: 0 },
        impacts: { min: 0, max: 0 },
        reproductions: { min: 0, max: 0 },
    };
    public readonly currency = Currencies.getCurrency();
    public filterColumns: FilterColumns[] = [];

    /**
     * Constructor
     */
    constructor(
        private opportunitiesService: OpportunitiesService,
        private opportunitiesFaceService: OpportunitiesFacesService,
        private invianMessages: InvianMessagesService,
        private matDialog: MatDialog,
        public stepperService: StepperService,
        private opportunitiesDiscountsService: OpportunitiesDiscountsService
    ) {
        this.formGroup = new FormGroup({});
    }

    ngOnInit(): void {
        this.opportunitiesService.opportunitiesSettings.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
            this.opportunitySettings = settings;
        });

        this.opportunitiesFaceService.onCreate.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            //The only purpose of this is to indicates that the assigned faces table has unassign a face, so
            //we have to update the unassigned faces table when the uses enter to the unassigned faces component.
            // Check ngOnCHanges for changes['hidden']
            this.hasToReload = true;
        });
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['groupBy']?.currentValue) {
            this.updateTableHeader(changes['groupBy']?.currentValue);
            this.getGroupedFaces();
        }

        if (changes['filters']?.currentValue && !changes['filters']?.firstChange) {
            this.getGroupedFaces();
        }

        if (changes['hidden']?.currentValue === false && this.hasToReload) {
            this.hasToReload = false;
            this.getGroupedFaces();
        }

        if (changes['availabilityType']?.currentValue) {
            this.groupedFaces.forEach((groupedFace) => {
                let availability = 0;

                if (changes['availabilityType']?.currentValue === AvailabilityType.PARTIAL.toString()) {
                    availability = groupedFace.partially_availables;
                }
                if (changes['availabilityType']?.currentValue === AvailabilityType.TOTAL.toString()) {
                    availability = groupedFace.availables;
                }

                this.formGroup
                    .get(groupedFace.id + '')
                    ?.setValidators([Validators.min(0), Validators.max(availability)]);

                this.formGroup.get(groupedFace.id + '')?.updateValueAndValidity();

                if (availability > 0) {
                    this.formGroup.get(groupedFace.id + '')?.enable();
                } else {
                    this.formGroup.get(groupedFace.id + '')?.setValue(0);
                    this.formGroup.get(groupedFace.id + '')?.disable();
                }
            });
        }
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private generateBodies(response: FormArrayValueData[]): CreateByGroupOpportunityFace[] {
        const obj1: Record<string, number> = Object.fromEntries(
            Object.entries(this.formGroup.value as Record<string, number>).filter(([_, v]) => v !== 0 && !isNil(v))
        );
        const obj2: Record<string, number> = Object.fromEntries(
            response.map((r) => [r.distribution_types_id, r.length])
        );

        const total = sum(Object.values(obj1));

        const result: {
            groupedFaceId: string | number;
            value: number;
            distribution_types_id: number;
        }[] = [];

        const groupedKeys = Object.keys(obj1);
        const distributionTypesKeys = Object.keys(obj2);

        const remaining2 = cloneDeep(obj2);

        for (const key1 of groupedKeys) {
            const value1 = obj1[key1];
            let remainingFaces = value1;

            for (const key2 of distributionTypesKeys) {
                const value2 = obj2[key2];
                if (remaining2[key2] === 0) continue;

                const neededValue = Math.ceil((value2 / total) * value1);
                // If the needed value is greater than the remaining distribution types requested, then the value is the remaining faces
                let value = neededValue;

                if (neededValue > remaining2[key2]) {
                    value = remaining2[key2];
                }

                if (neededValue > remainingFaces) {
                    value = remainingFaces;
                }

                if (value === 0) continue;

                result.push({
                    groupedFaceId: key1,
                    value,
                    distribution_types_id: Number(key2),
                });
                remaining2[key2] = remaining2[key2] - value;

                // Subtract the value from the remaining faces, each value means a face has already been assigned to a distribution type
                remainingFaces -= value;

                if (remainingFaces === 0) break;
            }
        }

        return result.map((r) => {
            return this.generateBody(r.groupedFaceId, r.value, r.distribution_types_id);
        });
    }

    private generateBody(
        groupedFacesId: number | string,
        length: number,
        distribution_types_id: number
    ): CreateByGroupOpportunityFace {
        const body: CreateByGroupOpportunityFace = {
            opportunity: this.opportunity!.id,
            length: length,
            availability_type: this.availabilityType ?? AvailabilityType.PARTIAL,
            distribution_type: distribution_types_id,
        };

        let filters: QueryParams = {};

        if (this.filters) {
            filters['price_range'] = this.filters['prices_range'];
            filters['impact_range'] = this.filters['impacts_range'];
            filters['reproduction_range'] = this.filters['reproductions_range'];
            filters['face_element_type'] = this.filters['element_types'];
            filters['unit_type'] = this.filters['unit_types'];
            filters['city'] = this.filters['cities'];
            filters['face_type'] = this.filters['face_types'];
            // filters['tag'] = this.filters['tags'];

            filters = removeNulls(filters);
        }

        switch (this.groupBy) {
            case FaceGroupingType.CITY:
                body.city = Number(groupedFacesId);
                delete filters['city'];
                break;
            case FaceGroupingType.ELEMENT_TYPE:
                body.face_element_type = groupedFacesId.toString();
                delete filters['face_element_type'];
                break;
            case FaceGroupingType.UNIT_TYPE:
                body.unit_type = Number(groupedFacesId);
                delete filters['unit_type'];
                break;
            case FaceGroupingType.MEASURE:
                body.measure_type = Number(groupedFacesId);
                break;
            case FaceGroupingType.TAG:
                body.tag = Number(groupedFacesId);
                delete filters['tag'];
                break;
        }

        return assign(body, filters);
    }

    /**
     * Generates form controls where every form control has as a key the id of the grouped face, the value is 0, and the validators are
     * the min which is 0 and the max which is the availables of the grouped face
     * @param groupedFaces : GroupedFaces[] - grouped faces
     */
    private generateFormControls(groupedFaces: GroupedFaces[]): void {
        this.formGroup = new FormGroup({});
        let total = 0;
        for (const groupedFace of groupedFaces) {
            const availability =
                this.availabilityType === AvailabilityType.PARTIAL
                    ? groupedFace.partially_availables
                    : groupedFace.availables;

            this.formGroup.addControl(
                groupedFace.id + '',
                new FormControl(
                    {
                        value: null,
                        disabled: availability === 0,
                    },
                    [Validators.min(0), Validators.max(availability)]
                )
            );
            total += groupedFace.total;
        }

        this.facesLength = total;
        this.loadData.emit(total);
    }

    private getGroupedFaces(): void {
        this.loading = true;

        this.sort = { active: 'total', direction: SortDirection.DESC };
        let sort = { [this.sort.active]: this.sort.direction };

        if (this.groupBy === FaceGroupingType.TAG) {
            this.sort = { active: 'parent.name', direction: SortDirection.ASC };
            sort = { [this.sort.active]: this.sort.direction, name: SortDirection.ASC };
        }

        this.opportunitiesFaceService.getGrouped(this.getParams(sort)).subscribe({
            next: (response) => {
                this.groupedFaces = response.data;
                this.generateFormControls(response.data);
                this.loading = false;
            },
        });
    }

    private getParams(sort: Record<string, SortDirection>): QueryParams {
        const defaultParams = {
            opportunity: this.opportunity!.id,
            grouped_by: this.groupBy,
            sort: sort,
            paginate: false,
        };

        const params: QueryParams = {};

        if (this.filters) {
            params['price_range'] = this.filters['prices_range'];
            params['impact_range'] = this.filters['impacts_range'];
            params['reproduction_range'] = this.filters['reproductions_range'];
            params['face_element_types'] = this.filters['element_types'];
            params['unit_types'] = this.filters['unit_types'];
            params['cities'] = this.filters['cities'];
            params['face_types'] = this.filters['face_types'];
            params['tags'] = this.filters['tags'];
        }

        return setParams(defaultParams, params);
    }

    private onAssignGroupedFaces(response: FormArrayValueData[]): void {
        if (!this.opportunity) return;

        const length = sumBy(response, 'length');

        this.saveLoading = true;
        const requests: Observable<ResponseI<boolean>>[] = this.generateBodies(response).map((body) => {
            return this.opportunitiesFaceService.createByGroup(body);
        });

        if (requests.length === 0) {
            this.saveLoading = false;
            return;
        }

        this.formGroup.disable();

        sendObservablesInSequence(requests).subscribe({
            next: (responses) => {
                this.invianMessages.success(responses[0].message);
                this.getGroupedFaces();

                // Assign an array of undefined to onCreate to trigger the ngOnChanges in the assigned faces component. We just need
                // to know the length of faces assigned, so that's why we are assigning an array of undefined with the length of the counter.
                this.opportunitiesFaceService.onCreate = Array.from({ length });

                this.saveLoading = false;

                // Get opportunity discounts
                this.getOpportunityDiscounts();
            },
            error: () => {
                this.getGroupedFaces();
                this.saveLoading = false;
            },
        });
    }

    private updateTableHeader(groupBy: FaceGroupingType): void {
        let typeColumnsIndex = 0;

        if (groupBy === FaceGroupingType.TAG) {
            this.columns.unshift({
                header: { key: 'parent.name', label: 'tag.label' },
                cell: 'parent.name',
                type: 'text',
                sortable: true,
                hide: { label: 'tag.label', visible: true },
            });
            typeColumnsIndex = 1;
        } else {
            this.columns = this.columns.filter((column) => column.header.key !== 'parent.name');
            typeColumnsIndex = 0;
        }

        if (groupBy === FaceGroupingType.ELEMENT_TYPE || groupBy === FaceGroupingType.MEASURE) {
            this.columns = cloneDeep(set(this.columns, `[${typeColumnsIndex}].type`, 'template'));
        } else {
            this.columns = cloneDeep(set(this.columns, `[${typeColumnsIndex}].type`, 'text'));
        }

        let columns = cloneDeep(this.columns);

        this.columns = [];

        const newHeaderLabel = this.mapGroupedFacesHeaders[groupBy];

        setTimeout(() => {
            columns = cloneDeep(set(columns, `[${typeColumnsIndex}].header.label`, newHeaderLabel));
            this.columns = columns;
        });
    }

    /**
     * Get opportunity discounts
     */
    private getOpportunityDiscounts(): void {
        if (!this.opportunity) return;

        const params = {
            opportunities: this.opportunity.id,
        };
        this.opportunitiesDiscountsService.getAll(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    this.opportunitiesService.opportunityDiscounts = response.data[0];
                } else {
                    this.opportunitiesService.opportunityDiscounts = null;
                }
            },
            error: () => {
                this.opportunitiesService.opportunityDiscounts = null;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSort(value: Sort): void {
        this.sort = value;
    }

    public hasChanges(): boolean {
        return this.formGroup.dirty;
    }

    public onCancel(): void {
        if (this.hidden) return;
        this.getGroupedFaces();
    }

    public onSave(): void {
        if (this.hidden) return;

        this.matDialog
            .open(AssignDistributionTypeDialogComponent, {
                autoFocus: false,
                maxHeight: '90vh',
                maxWidth: '450px',
                width: '100%',
                data: {
                    size: sum(Object.values(this.formGroup.value)),
                },
            })
            .afterClosed()
            .subscribe((response: FormArrayValueData[]) => {
                if (!response) {
                    this.loading = false;
                    this.loadData.emit(this.facesLength);
                    return;
                }

                this.onAssignGroupedFaces(response);
            });
    }
}
