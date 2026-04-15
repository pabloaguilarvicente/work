import { Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AvailabilityType } from '@invian/components/availability/availability-progress/availability.model';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { RequestsFacesService } from '@modules/admin/apps/nucleooh/requests/requests-elements/faces/requests-faces.service';
import { DistributionTypeAddFacesRequest, Request } from '@modules/admin/apps/nucleooh/requests/requests.model';
import { RequestsService } from '@modules/admin/apps/nucleooh/requests/requests.service';
import { FaceGroupingType, GroupedFaces } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { UnitFacesService } from '@modules/admin/settings/inventory/faces/unit-faces.service';
import { TranslateModule } from '@ngx-translate/core';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { cloneDeep, set } from 'lodash-es';
import { Observable, Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'requests-faces-unassigned-grouped',
    templateUrl: 'grouped.component.html',
    imports: [
        ReactiveFormsModule,
        MatFormFieldModule,
        MatTooltipModule,
        MatInputModule,
        TranslateModule,
        InvianTableComponent,
    ],
})
export class GroupedComponent implements OnInit, OnChanges, OnDestroy {
    private mapGroupedFacesHeaders: Record<string, string> = {
        [FaceGroupingType.CITY]: 'city.label',
        [FaceGroupingType.ELEMENT_TYPE]: 'element_type.label',
        [FaceGroupingType.UNIT_TYPE]: 'unit_type.label',
        [FaceGroupingType.MEASURE]: 'measure.label',
        [FaceGroupingType.TAG]: 'tag.label',
    };
    private onDestroy = new Subject<void>();

    @Input() groupBy: FaceGroupingType = FaceGroupingType.FACE;
    @Input() availabilityType? = AvailabilityType.TOTAL;
    @Input() request: Request | null = null;
    @Input() hidden = true;

    groupedFaces: GroupedFaces[] = [];

    @Output() valueChange = new EventEmitter<{
        valid: boolean;
        reload: boolean;
    }>();
    @Output() loadData = new EventEmitter<number>();

    columns: Columns[] = [
        {
            header: { key: 'name', label: 'type.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'type.label', visible: true },
        },
        {
            header: { key: 'availability', label: 'availability.label' },
            cell: 'availability',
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

    loading = false;
    sort: Sort = { active: 'total', direction: SortDirection.DESC };

    formGroup: FormGroup;

    hasToReload = false;

    constructor(
        private requestsService: RequestsService,
        private unitFacesService: UnitFacesService,
        private invianMessages: InvianMessagesService,
        private requestFaceService: RequestsFacesService
    ) {
        this.formGroup = new FormGroup({});
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['groupBy']?.currentValue) {
            let typeColumnsIndex = 0;

            if (changes['groupBy']?.currentValue === FaceGroupingType.TAG) {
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

            if (changes['groupBy']?.currentValue === FaceGroupingType.ELEMENT_TYPE) {
                this.columns = cloneDeep(set(this.columns, `[${typeColumnsIndex}].type`, 'template'));
            } else {
                this.columns = cloneDeep(set(this.columns, `[${typeColumnsIndex}].type`, 'text'));
            }

            let columns = cloneDeep(this.columns);

            this.columns = [];

            const newHeaderLabel = this.mapGroupedFacesHeaders[changes['groupBy']?.currentValue];

            setTimeout(() => {
                columns = cloneDeep(set(columns, `[${typeColumnsIndex}].header.label`, newHeaderLabel));
                this.columns = columns;
            });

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

    ngOnInit(): void {
        this.requestsService.facesUnassign$.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            //The only purpose of this is to indicates that the assigned faces table has unassign a face, so
            //we have to update the unassigned faces table when the uses enter to the unassigned faces component.
            // Check ngOnCHanges for changes['hidden']
            this.hasToReload = true;
        });

        this.requestFaceService.onSave$.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            if (this.hidden) return;
            this.onAssignGroupedFaces();
        });

        this.requestFaceService.onCancel$.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            if (this.hidden) return;
            this.getGroupedFaces();
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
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
            this.formGroup.addControl(
                groupedFace.id + '',
                new FormControl(
                    {
                        value: '0',
                        disabled: groupedFace.availables === 0,
                    },
                    [Validators.min(0), Validators.max(groupedFace.availables)]
                )
            );
            total += groupedFace.total;
        }

        this.loadData.emit(total);

        this.formGroup.valueChanges.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            const values: string[] = Object.values(this.formGroup.value);

            if (values.every((v) => v === '0')) {
                this.valueChange.emit({ valid: false, reload: false });
                return;
            }
            if (!this.formGroup.invalid) {
                this.valueChange.emit({ valid: true, reload: false });
                return;
            }
            this.valueChange.emit({ valid: false, reload: false });
        });
    }

    private getGroupedFaces(): void {
        this.loading = true;
        this.unitFacesService
            .getGroupedFacesNucleooh({
                requests_id: this.request!.id,
                grouped_by: this.groupBy,
                paginate: false,
            })
            .subscribe((response) => {
                this.groupedFaces = response.data;

                this.generateFormControls(response.data);
                this.loading = false;
                this.valueChange.emit({ valid: false, reload: false });
            });
    }

    generateBody(groupedFaces: GroupedFaces): DistributionTypeAddFacesRequest {
        const body: DistributionTypeAddFacesRequest = {
            requests_id: this.request!.id,
            length: Number(this.formGroup.get(groupedFaces.id + '')?.value),
            availability_type: this.availabilityType ?? AvailabilityType.TOTAL,
        };
        switch (this.groupBy) {
            case FaceGroupingType.CITY:
                body.cities_id = Number(groupedFaces.id);
                break;
            case FaceGroupingType.ELEMENT_TYPE:
                body.face_element_type = groupedFaces.id.toString();
                break;
            case FaceGroupingType.UNIT_TYPE:
                body.units_types_id = Number(groupedFaces.id);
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

    getSort(value: Sort): void {
        this.sort = value;
    }

    onAssignGroupedFaces(): void {
        if (!this.request) return;

        const requests: Observable<ResponseI<boolean>>[] = [];

        for (const groupedFaces of this.groupedFaces) {
            if (Number(this.formGroup.get(groupedFaces.id + '')?.value) === 0) continue;
            requests.push(this.requestsService.assignGroupedFaces(this.generateBody(groupedFaces)));
        }

        sendObservablesInSequence(requests).subscribe({
            next: (responses) => {
                this.invianMessages.success(responses[0].message);
                this.getGroupedFaces();
                this.valueChange.emit({ valid: false, reload: true });
            },
            error: () => {
                this.getGroupedFaces();
                this.valueChange.emit({ valid: true, reload: false });
            },
        });
    }
}
