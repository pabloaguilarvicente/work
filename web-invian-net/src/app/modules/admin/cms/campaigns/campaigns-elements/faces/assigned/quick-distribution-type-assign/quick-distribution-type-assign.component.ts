/* eslint-disable @typescript-eslint/no-explicit-any */
import { LowerCasePipe } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import {
    BulkUpdateFacesDistributionType,
    CampaignFace,
} from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { CitiesService } from '@modules/admin/settings/general/cities/cities.service';
import { FaceTypesService } from '@modules/admin/settings/inventory/face-types/face-types.service';
import { UnitTypesService } from '@modules/admin/settings/inventory/unit-types/unit-types.service';
import { ElementTypes } from '@modules/pages/organization/notifications/notifications.models';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { InvianCloseDialog } from '@shared/functions/close-dialog';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse } from '@shared/models/response.models';
import { cloneDeep, sampleSize, set } from 'lodash-es';
import { Observable, distinctUntilChanged, of, switchMap } from 'rxjs';
import { CampaignsFacesService } from '../../campaigns-faces.service';

export interface QuickDistributionTypeAssignData {
    campaignId: number;
    size: number;
}

interface QuickDistributionTypeAssignFormGroupValue {
    distribution_types_id: number | null;
    attribute: 'cities_id' | 'face_element_type' | 'units_types_id' | 'face_type' | null;
    attribute_value: number | null | 'static' | 'digital';
    until: number | null;
    until_type: '#' | '%' | null;
}

interface QuickDistributionTypeAssignFormGroup {
    distribution_types_id: FormControl<number | null>;
    attribute: FormControl<'cities_id' | 'face_element_type' | 'units_types_id' | 'face_type' | null>;
    attribute_value: FormControl<number | null>;
    until: FormControl<number | null>;
    until_type: FormControl<'#' | '%' | null>;
}

@Component({
    selector: 'campaigns-quick-distribution-type-assign',
    templateUrl: './quick-distribution-type-assign.component.html',
    imports: [
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        MatDialogModule,
        MatFormFieldModule,
        MatSelectModule,
        MatInputModule,
        ReactiveFormsModule,
        TranslateModule,
        FuseAlertComponent,
        InvianFormSelectFieldComponent,
        InvianNumbersPipe,
    ],
})
export class QuickDistributionTypeAssignDialogComponent
    extends InvianCloseDialog<QuickDistributionTypeAssignDialogComponent>
    implements OnInit
{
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
        },
        serviceParams: {
            route: 'distribution_types',
            params: {
                fields: ['id', 'name', 'type', 'impact_availability'],
            },
        },
    };

    public currentProcessMessage?: any = {
        label: '',
        value: 0,
    };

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
            {
                key: 'face_type',
                name: 'face_type.label',
            },
        ],
    };

    public attributeValueSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            settings: {
                dataSourceSearchFields: ['name'],
            },
        },
        dataSource: [],
    };

    public excesiveTimeAlert = false;
    public formGroup: FormGroup<QuickDistributionTypeAssignFormGroup>;

    public loading = false;
    public selectedLabels = {
        distribution_type: '',
        attributeValue: '',
    };

    public whenFiltersShowed = false;

    /**
     * Constructor
     */
    constructor(
        private matDialogRef: MatDialogRef<QuickDistributionTypeAssignDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: QuickDistributionTypeAssignData,
        private campaignFaceService: CampaignsFacesService,
        private citiesService: CitiesService,
        private unitTypesService: UnitTypesService,
        private translateService: TranslateService,
        private faceTypesService: FaceTypesService
    ) {
        super();

        this.formGroup = new FormGroup<QuickDistributionTypeAssignFormGroup>({
            distribution_types_id: new FormControl<number | null>(null, [Validators.required]),
            attribute: new FormControl<'cities_id' | 'face_element_type' | 'units_types_id' | 'face_type' | null>(null),
            attribute_value: new FormControl<number | null>({ value: null, disabled: true }),
            until: new FormControl<number | null>(null, [Validators.max(data.size)]),
            until_type: new FormControl<'#' | '%'>('#', [Validators.required]),
        });

        // Handle the attribute value changes
        this.formGroup.controls['attribute'].valueChanges.subscribe((value) => {
            this.formGroup.controls['attribute_value'].setValue(null);
            this.formGroup.controls['attribute_value'].enable();
            this.formGroup.controls['attribute_value'].setValidators([Validators.required]);
            this.formGroup.controls['attribute_value'].updateValueAndValidity();

            switch (value) {
                case 'cities_id':
                    this.fetchCities();
                    break;
                case 'face_element_type':
                    this.attributeValueSelectorConfig = set(this.attributeValueSelectorConfig, 'dataSource', [
                        {
                            id: ElementTypes.static,
                            name: 'static.label',
                        },
                        {
                            id: ElementTypes.digital,
                            name: 'digital.label',
                        },
                    ]);
                    break;
                case 'units_types_id':
                    this.fetchUnitTypes();
                    break;
                case 'face_type':
                    this.fetchFaceTypes();
                    break;
                default:
                    this.attributeValueSelectorConfig.dataSource = [];
                    this.formGroup.controls['attribute_value'].disable();
                    break;
            }
        });

        this.formGroup.controls['until_type'].valueChanges.pipe(distinctUntilChanged()).subscribe((value) => {
            if (value === '#') {
                this.formGroup.controls['until'].setValidators([Validators.max(this.data.size), Validators.min(1)]);
                if (this.formGroup.controls['until'].value) {
                    this.formGroup.controls['until'].setValue(
                        Math.floor((this.formGroup.controls['until'].value * this.data.size) / 100)
                    );

                    this.formGroup.controls['until'].updateValueAndValidity();
                }
            } else if (value === '%') {
                this.formGroup.controls['until'].setValidators([
                    Validators.max(100),
                    Validators.min(Math.ceil(100 / this.data.size)),
                ]);

                if (this.formGroup.controls['until'].value) {
                    this.formGroup.controls['until'].setValue(
                        Math.ceil((this.formGroup.controls['until'].value * 100) / this.data.size)
                    );
                    this.formGroup.controls['until'].updateValueAndValidity();
                }
            }
        });
    }

    ngOnInit() {
        this.beforeClose().subscribe(() => {
            this.closeDialog();
        });
    }

    /**
     * Close the dialog
     */
    override closeDialog() {
        if (this.loading) return;

        this.matDialogRef.close();
    }

    public setSelectedLabels(value: any, key: string): void {
        if (!value) value = '';

        if (key === 'distribution_type') {
            this.selectedLabels = cloneDeep(set(this.selectedLabels, key, value.name));
            return;
        }

        this.selectedLabels = cloneDeep(set(this.selectedLabels, key, value));
    }

    /**
     * Submit the form depending on the type of action and the distribution criteria
     */
    public submit(): void {
        this.currentProcessMessage = undefined;

        const value: Partial<QuickDistributionTypeAssignFormGroupValue> = this.formGroup.value;

        this.handleAction(value);
    }

    private disableForm(): string[] {
        const enableFormControls = [];
        for (const control in this.formGroup.controls) {
            if (((this.formGroup.controls as any)[control] as FormControl).enabled) {
                enableFormControls.push(control);
            }
        }

        this.formGroup.disable();
        return enableFormControls;
    }

    private enableForm(enableFormControls: string[]): void {
        enableFormControls.forEach((control) => {
            (this.formGroup.controls as any)[control].enable();
        });
    }

    private generateCurrentProcessMessage(value: number) {
        if (value > 0) {
            return {
                label: 'distribution_type.modifying_faces',
                value: value,
            };
        }

        return {
            label: 'distribution_type.no_faces_to_modify',
            value: 0,
        };
    }

    private getAmount(): number | null {
        if (!this.formGroup.controls['until'].value || !this.formGroup.controls['until_type'].value) {
            return null;
        }

        if (this.formGroup.controls['until_type']?.value === '#') {
            return this.formGroup.controls['until'].value;
        } else if (this.formGroup.controls['until_type']?.value === '%') {
            return Math.floor((this.formGroup.controls['until'].value * this.data.size) / 100);
        }

        return null;
    }

    private handleAction(value: Partial<QuickDistributionTypeAssignFormGroupValue>) {
        const enabledFormControls = this.disableForm();
        this.loading = true;
        this.currentProcessMessage = {
            label: 'faces.searching',
            value: 0,
        };

        this.filterCampaignFaces(value)
            .pipe(
                switchMap((response) => {
                    this.currentProcessMessage = this.generateCurrentProcessMessage(response.data.length);

                    if (response.data.length === 0 || !value.distribution_types_id) {
                        this.enableForm(enabledFormControls);
                        this.loading = false;
                        return of(false);
                    }

                    const facesIds = sampleSize(response.data, this.getAmount() || response.data.length).map(
                        (face) => face.id
                    );

                    return this.modifyDistributionTypeToMultipleFaces(facesIds);
                })
            )
            .subscribe({
                next: (response) => {
                    this.enableForm(enabledFormControls);
                    this.loading = false;

                    this.matDialogRef.close(response);
                },
                error: () => {
                    this.enableForm(enabledFormControls);
                    this.loading = false;
                },
            });
    }

    /**
     * Toggle the visibility of the when filters
     */
    public toggleShowWhenFilter(): void {
        this.whenFiltersShowed = !this.whenFiltersShowed;

        if (!this.whenFiltersShowed) {
            this.formGroup.controls['attribute'].setValue(null);
            this.formGroup.controls['attribute'].clearValidators();
            this.formGroup.controls['attribute'].disable();

            this.formGroup.controls['attribute_value'].setValue(null);
            this.formGroup.controls['attribute_value'].clearValidators();
            this.formGroup.controls['attribute_value'].disable();
            return;
        }

        this.formGroup.controls['attribute'].enable();
        this.formGroup.controls['attribute'].setValidators([Validators.required]);

        this.formGroup.controls['attribute_value'].enable();
        this.formGroup.controls['attribute_value'].setValidators([Validators.required]);
    }

    /**
     * Assign an art to all the faces of the
     * @param campaigns_arts_dates_id_to_assign : number - Thcampaigne art date to assign
     * @param facesWithSaleValue : Record<number, number> - The faces with the sale value
     */
    private modifyDistributionTypeToMultipleFaces(faces_id: number[]): Observable<any> {
        const body: BulkUpdateFacesDistributionType = {
            campaigns_faces: faces_id,
            distribution_types_id: this.formGroup.controls['distribution_types_id']!.value!,
        };

        return this.campaignFaceService.bulkUpdateCampaignsUnitsFaces(body);
    }

    /**
     * Fetch the cities
     */
    private fetchCities(): void {
        const params = {
            fields: ['id', 'name'],
        };
        this.citiesService.getAll(params).subscribe({
            next: (response) => {
                this.attributeValueSelectorConfig = set(this.attributeValueSelectorConfig, 'dataSource', response.data);
            },
        });
    }

    /**
     * Fetch the unit types
     */
    private fetchUnitTypes(): void {
        const params = {
            fields: ['id', 'name'],
        };
        this.unitTypesService.getAll(params).subscribe({
            next: (response) => {
                this.attributeValueSelectorConfig = set(this.attributeValueSelectorConfig, 'dataSource', response.data);
            },
        });
    }

    private fetchFaceTypes() {
        this.faceTypesService.getAll().subscribe({
            next: (response) => {
                this.attributeValueSelectorConfig = set(this.attributeValueSelectorConfig, 'dataSource', response.data);
            },
        });
    }

    private filterCampaignFaces(
        value: Partial<QuickDistributionTypeAssignFormGroupValue>
    ): Observable<PaginatedResponse<CampaignFace[]>> {
        const body: QueryParams = {
            campaigns: this.data.campaignId,
            paginate: false,
        };

        if (value.attribute && value.attribute_value) {
            switch (value.attribute) {
                case 'cities_id':
                    body['cities'] = value.attribute_value as number;
                    break;
                case 'face_element_type':
                    body['type_element'] = value.attribute_value as 'static' | 'digital';
                    break;
                case 'units_types_id':
                    body['type_units'] = value.attribute_value as number;
                    break;
                case 'face_type':
                    body['type_faces'] = value.attribute_value as number;
                    break;
            }
        }

        return this.campaignFaceService.getCampaignsUnitsFaces(body);
    }
}
