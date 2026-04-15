/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
import { NgTemplateOutlet } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AvailabilityType } from '@invian/components/availability/availability-progress/availability.model';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { FaceGroupingType, GroupedFaces } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { AssignDistributionTypeDialogComponent } from '@modules/admin/cms/campaigns/campaigns-elements/faces/unassigned/assign-distribution-type/assign-distribution-type.component';
import {
    AVAILABILITY_DS,
    CreateByGroupOpportunityFace,
    GROUPED_FACES_CS,
} from '@modules/nucleooh/opportunities/opportunities-elements/faces/opportunities-faces.model';
import { OpportunitiesFacesService } from '@modules/nucleooh/opportunities/opportunities-elements/faces/opportunities-faces.service';
import { OpportunitiesService } from '@modules/nucleooh/opportunities/opportunities.service';
import { OpportunitySettings } from '@modules/nucleooh/opportunities/opportunity.model';
import { TranslateModule } from '@ngx-translate/core';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { StepperService } from '@shared/services/stepper.service';
import { cloneDeep, set, sum } from 'lodash-es';
import { Observable, Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'nucleooh-opportunities-faces-grouped',
    templateUrl: './grouped.component.html',
    imports: [
        NgTemplateOutlet,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
        InvianFilterSimpleMenusComponent,
        InvianTableComponent,
        InvianNumbersPipe,
    ],
})
export class GroupedComponent implements OnInit, OnChanges, OnDestroy {
    private mapGroupedFacesHeaders: Record<string, string> = {
        [FaceGroupingType.CITY]: 'city.label',
        [FaceGroupingType.ELEMENT_TYPE]: 'element_type.label',
        [FaceGroupingType.UNIT_TYPE]: 'unit_type.label',
        [FaceGroupingType.MEASURE]: 'measure.label',
        [FaceGroupingType.TAG]: 'subtag.label',
    };
    private onDestroy = new Subject<void>();
    public availabilityDataSource = AVAILABILITY_DS;
    protected opportunitySettings: OpportunitySettings | null = null;
    /**
     * Config for the grouping type select field
     */
    public groupingTypesSelectorConfig: SelectorConfig = GROUPED_FACES_CS;

    @Input() availabilityType? = AvailabilityType.PARTIAL;
    @Input() clientId!: number;
    @Input() groupBy?: FaceGroupingType = FaceGroupingType.FACE;
    @Input() hidden = true;
    @Output() loadData = new EventEmitter<number>();
    @Output() ungroup = new EventEmitter<void>();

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
    facesLength = 0;
    formGroup: FormGroup;
    optionsFG: FormGroup;
    groupedFaces: GroupedFaces[] = [];
    hasToReload = false;
    loading = false;
    saveLoading = false;
    sort: Sort = { active: 'total', direction: SortDirection.DESC };

    clientsFilter: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        dataSource: [],
    };

    constructor(
        private opportunitiesService: OpportunitiesService,
        private opportunitiesFaceService: OpportunitiesFacesService,
        private invianMessages: InvianMessagesService,
        private matDialog: MatDialog,
        public stepperService: StepperService
    ) {
        this.formGroup = new FormGroup({});
        this.optionsFG = new FormGroup({
            availability_type: new FormControl(AvailabilityType.PARTIAL),
            grouping_type: new FormControl(FaceGroupingType.FACE),
            client: new FormControl<number | null>(null),
            price_range: new FormControl(null),
            impacts_range: new FormControl(null),
            reproductions_range: new FormControl(null),
        });

        this.optionsFG.controls['grouping_type'].valueChanges.pipe(takeUntil(this.onDestroy)).subscribe((value) => {
            if (value === FaceGroupingType.FACE) {
                this.ungroup.emit();
                return;
            }
            this.groupBy = value;
            this.updateTableHeader(value);
            this.getGroupedFaces();
        });

        this.optionsFG.controls['availability_type'].valueChanges.pipe(takeUntil(this.onDestroy)).subscribe((value) => {
            this.availabilityType = value;
            this.groupedFaces.forEach((groupedFace) => {
                let availability = 0;

                if (value === AvailabilityType.PARTIAL.toString()) {
                    availability = groupedFace.partially_availables;
                }
                if (value === AvailabilityType.TOTAL.toString()) {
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
        });
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['groupBy']?.currentValue) {
            this.optionsFG.get('grouping_type')?.setValue(changes['groupBy']?.currentValue);
        }

        if (changes['hidden']?.currentValue === false && this.hasToReload) {
            this.hasToReload = false;
            this.getGroupedFaces();
        }

        if (changes['availabilityType']?.currentValue) {
            this.optionsFG.get('availability_type')?.setValue(changes['availabilityType']?.currentValue);
        }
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

        this.optionsFG.controls['client'].valueChanges.pipe(takeUntil(this.onDestroy)).subscribe((value) => {
            this.clientId = value;
            this.getGroupedFaces();
        });

        this.optionsFG.controls['client'].setValue(this.clientId);
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    getSort(value: Sort): void {
        this.sort = value;
    }

    onMediaOwnerChange(value: any): void {
        this.getGroupedFaces();
    }

    hasChanges(): boolean {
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
            .subscribe((response) => {
                if (!response) {
                    this.loading = false;
                    this.loadData.emit(this.facesLength);
                    return;
                }

                this.onAssignGroupedFaces(response.distribution_types_id);
            });
    }

    private generateBody(groupedFaces: GroupedFaces, distribution_types_id: number): CreateByGroupOpportunityFace {
        const body: CreateByGroupOpportunityFace = {
            opportunities_id: this.opportunitiesService.mediaOwnerRequestRlValue[this.formGroup.get('client')?.value],
            length: Number(this.formGroup.get(groupedFaces.id + '')?.value),
            availability_type: this.availabilityType ?? AvailabilityType.PARTIAL,
            distribution_types_id: distribution_types_id,
        };
        switch (this.groupBy) {
            case FaceGroupingType.CITY:
                body.cities_id = Number(groupedFaces.id);
                break;
            case FaceGroupingType.ELEMENT_TYPE:
                body.face_element_type = groupedFaces.id.toString();
                break;
            case FaceGroupingType.UNIT_TYPE:
                body.types_units_id = Number(groupedFaces.id);
                break;
            case FaceGroupingType.MEASURE:
                body.measures_types_id = Number(groupedFaces.id);
                break;
            case FaceGroupingType.TAG:
                body.tags_id = Number(groupedFaces.id);
                break;
        }

        return body;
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
                        value: '0',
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

        let sort = {
            [this.sort.active]: this.sort.direction,
        };

        if (this.groupBy === FaceGroupingType.TAG) {
            this.sort = { active: 'parent.name', direction: SortDirection.ASC };
            sort = {
                [this.sort.active]: this.sort.direction,
                name: SortDirection.ASC,
            };
        }

        this.opportunitiesFaceService
            .getGrouped({
                opportunity: this.opportunitiesService.mediaOwnerRequestRlValue[this.clientId!],
                grouped_by: this.groupBy,
                paginate: false,
                sort,
            })
            .subscribe((response) => {
                this.groupedFaces = response.data;
                this.generateFormControls(response.data);
                this.loading = false;
            });
    }

    private onAssignGroupedFaces(distribution_types_id: number): void {
        this.saveLoading = true;
        const requests: Observable<ResponseI<any>>[] = [];
        let counter = 0;
        for (const groupedFaces of this.groupedFaces) {
            const value = Number(this.formGroup.get(groupedFaces.id + '')?.value);
            if (value === 0) continue;

            counter += value;
            requests.push(
                this.opportunitiesFaceService.createByGroup(this.generateBody(groupedFaces, distribution_types_id))
            );
        }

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
                this.opportunitiesFaceService.onCreate = Array.from({ length: counter });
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
}
