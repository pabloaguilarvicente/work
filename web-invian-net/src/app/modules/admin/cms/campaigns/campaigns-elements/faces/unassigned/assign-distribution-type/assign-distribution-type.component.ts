/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, Inject, OnInit } from '@angular/core';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { DistributionType } from '@modules/admin/settings/general/distribution-types/distribution-types.model';
import { DistributionTypesService } from '@modules/admin/settings/general/distribution-types/distribution-types.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ProfileService } from '@shared/services/profile.service';
import { sumBy } from 'lodash-es';

export interface FormArrayValueData {
    distribution_types_id: number;
    length: number;
}

export interface AssignDistributionTypeData {
    size: number;
    isProgrammatic?: boolean;
}
@Component({
    selector: 'app-assign-distribution-type',
    templateUrl: './assign-distribution-type.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        MatDialogModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
    ],
})
export class AssignDistributionTypeDialogComponent implements OnInit {
    public parentFormGroup: FormGroup = new FormGroup({
        formGroup: new FormArray<any>([]),
    });

    public distributionTypesSelector: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row) => {
                return `${row.name} (${this.translateService.instant('distribution_types.' + row.type)})`;
            },
            captions: (row) => {
                if (row.impact_availability) {
                    return this.translateService.instant('impact_availability.label');
                }
                return this.translateService.instant('impact_availability.no');
            },
            settings: {
                dataSourceSearchFields: ['name'],
            },
            disable: (row) =>
                this.selectedDistributionTypes.includes(row.id) ||
                (!this.data.isProgrammatic && row.type === 'editable'),
            tooltip: (row) => {
                if (!this.data.isProgrammatic && row.type === 'editable') {
                    return this.translateService.instant('distribution_types.selectable_in_programmatic_campaigns');
                }
                return null;
            },
        },
        dataSource: [],
    };

    public selectedDistributionTypes: number[] = [];

    public attributeSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'key',
            labels: 'name',
        },
        dataSource: [
            {
                key: 'cities_id',
                name: 'city.label',
            },
            {
                key: 'face_element_type',
                name: 'element_type.label',
            },
            {
                key: 'units_types_id',
                name: 'unit_type.label',
            },
        ],
    };

    private default_distribution_types: DistributionType | null = null;

    /**
     * Constructor
     */
    constructor(
        private matDialogRef: MatDialogRef<AssignDistributionTypeDialogComponent>,
        private translateService: TranslateService,
        private profileService: ProfileService,
        @Inject(MAT_DIALOG_DATA) public data: AssignDistributionTypeData,
        private distributionTypesService: DistributionTypesService
    ) {}

    ngOnInit(): void {
        this.getDistributionTypes();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getDistributionTypes(): void {
        const params = {
            paginate: false,
        };
        this.distributionTypesService.getAll(params).subscribe({
            next: (response) => {
                this.distributionTypesSelector.dataSource = response.data;

                const default_distribution_types_id =
                    this.profileService.profile.client!.settings.default_distribution_types_id!;
                this.default_distribution_types =
                    this.distributionTypesSelector.dataSource.find(
                        (item) => item.id === default_distribution_types_id
                    ) ?? null;

                this.formArray.push(
                    new FormGroup({
                        distribution_types_id: new FormControl(default_distribution_types_id),
                        length: new FormControl(this.data.size),
                    })
                );

                if (this.default_distribution_types) {
                    this.selectedDistributionTypes.push(this.default_distribution_types.id);
                }
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get formArray(): FormArray {
        return this.parentFormGroup.get('formGroup') as FormArray;
    }

    public onDistributionTypeChange($event: any, index: number) {
        this.selectedDistributionTypes.splice(index, 1, $event.id);
        this.formArray.controls[index].get('distribution_types_id')?.setValue($event.id);
        this.parentFormGroup.markAsDirty();
    }

    public removeDistributionType(index: number): void {
        this.formArray.removeAt(index);
        this.selectedDistributionTypes.splice(index, 1);
    }

    public addNewDistributionType(): void {
        const notDisabledOption = this.distributionTypesSelector.dataSource?.find((value) => {
            return (
                !this.selectedDistributionTypes.includes(value.id) &&
                (this.data.isProgrammatic || value.type !== 'editable')
            );
        });

        if (!notDisabledOption) return;

        setTimeout(() => {
            this.selectedDistributionTypes.push(notDisabledOption.id);

            this.formArray.push(
                new FormGroup({
                    distribution_types_id: new FormControl(notDisabledOption.id),
                    length: new FormControl(0),
                })
            );
        });
    }

    public getTooltip(): string {
        if (this.formArray.value.some((value: FormArrayValueData) => value.length === 0)) {
            return 'distribution_types.length_higher_than_zero';
        }

        if (sumBy(this.formArray.value, 'length') !== this.data.size) {
            return 'distribution_types.sum_mismatch';
        }

        return '';
    }

    public distributeEquitably(): void {
        const length = Math.floor(this.data.size / this.formArray.length);
        const remainder = this.data.size % this.formArray.length;

        this.formArray.controls.forEach((control, index) => {
            control.get('length')?.setValue(length + (remainder > index ? 1 : 0));
        });

        this.parentFormGroup.markAsDirty();
    }

    public getDisabled(): boolean {
        if (this.formArray.value.some((value: FormArrayValueData) => value.length === 0)) {
            return true;
        }

        if (sumBy(this.formArray.value, 'length') !== this.data.size) {
            return true;
        }

        return false;
    }

    public close() {
        this.matDialogRef.close();
    }

    public submit() {
        if (!this.parentFormGroup.invalid) {
            this.matDialogRef.close(this.formArray.value);
        }
    }
}
