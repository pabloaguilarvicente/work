/* eslint-disable @typescript-eslint/no-explicit-any */
import { LowerCasePipe } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Request, RequestArtTemporary } from '@modules/admin/apps/nucleooh/requests/requests.model';
import { RequestsService } from '@modules/admin/apps/nucleooh/requests/requests.service';
import { CitiesService } from '@modules/admin/settings/general/cities/cities.service';
import { UnitTypesService } from '@modules/admin/settings/inventory/unit-types/unit-types.service';
import { ElementTypes } from '@modules/pages/organization/notifications/notifications.models';
import { TranslateModule } from '@ngx-translate/core';
import { cloneDeep, set } from 'lodash-es';

interface Data {
    campaign: Request;
    arts: RequestArtTemporary[];
    state?: 'no_arts_assigned' | 'all_faces_occupied';
}

@Component({
    selector: 'app-distribution-criteria',
    templateUrl: 'distribution-criteria.component.html',
    imports: [
        ReactiveFormsModule,
        LowerCasePipe,
        MatFormFieldModule,
        MatSelectModule,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        TranslateModule,
        FuseAlertComponent,
        InvianFormSelectFieldComponent,
    ],
})
export class DistributionCriteriaComponent implements OnInit {
    public artsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            settings: {
                image: { value: 'path' },
                dataSourceSearchFields: ['name'],
            },
        },
    };

    public attributeSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'key',
            labels: 'name',
        },
        dataSource: [
            {
                key: 'cities',
                name: 'city.label',
            },
            {
                key: 'faces_element_types',
                name: 'element_type.label',
            },
            {
                key: 'unit_types',
                name: 'unit_type.label',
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

    public typeSelectorConfig = {
        dataSource: [
            {
                key: 'assign',
                name: 'assign.label',
                disabled: false,
                tooltip: 'distribution.all_faces_occupied',
            },
            {
                key: 'unassign',
                name: 'unassign.label',
                disabled: false,
                tooltip: 'distribution.no_arts_assigned',
            },
            {
                key: 'replace',
                name: 'replace.label',
                disabled: false,
                tooltip: 'distribution.no_arts_assigned',
            },
        ],
    };

    public whenFiltersShowed = false;
    public formGroup!: FormGroup;
    public isFormGroupValid = false;
    private loading = false;
    public artsToReplaceWith: RequestArtTemporary[] = [];

    public selectedLabels = {
        art: '',
        artToReplace: '',
        attributeValue: '',
    };

    /**
     * Constructor
     */
    constructor(
        private matDialogRef: MatDialogRef<DistributionCriteriaComponent>,
        @Inject(MAT_DIALOG_DATA) public data: Data,
        private requestsService: RequestsService,
        private invianConfirmation: InvianConfirmationService,
        private citiesService: CitiesService,
        private unitTypesService: UnitTypesService,
        private invianMessages: InvianMessagesService
    ) {}

    ngOnInit() {
        set(this.typeSelectorConfig, 'dataSource[0].disabled', this.data.state === 'all_faces_occupied');
        set(this.typeSelectorConfig, 'dataSource[1].disabled', this.data.state === 'no_arts_assigned');
        set(this.typeSelectorConfig, 'dataSource[2].disabled', this.data.state === 'no_arts_assigned');

        this.typeSelectorConfig = cloneDeep(this.typeSelectorConfig);

        this.formGroup = new FormGroup({
            type: new FormControl<string | null>(null),
            arts: new FormControl<number | null>(null),
            certain_art: new FormControl<number | null>({ value: null, disabled: true }),
            attribute: new FormControl<string | null>(null),
            attribute_value: new FormControl<string | null>({ value: null, disabled: true }),
        });

        this.formGroup.valueChanges.subscribe((value) => {
            this.checkIfFormGroupIsValid(value);
        });

        this.formGroup.controls['type'].valueChanges.subscribe((value) => {
            if (value === 'replace') {
                this.formGroup.controls['attribute'].setValue(null);
                this.formGroup.controls['attribute_value'].setValue(null);
                this.whenFiltersShowed = false;

                if (this.formGroup.controls['arts'].value) {
                    this.formGroup.controls['certain_art'].enable();
                    this.artsToReplaceWith = this.data.arts.filter(
                        (art) => art.id !== this.formGroup.controls['arts'].value
                    );
                }
            }
        });

        this.formGroup.controls['arts'].valueChanges.subscribe((value) => {
            if (!value) {
                this.formGroup.controls['certain_art'].disable();
                this.artsToReplaceWith = [];
            }
            if (this.formGroup.controls['type'].value === 'replace') {
                this.formGroup.controls['certain_art'].enable();
                this.artsToReplaceWith = this.data.arts.filter((art) => art.id !== value);
            }
        });

        this.formGroup.controls['attribute'].valueChanges.subscribe((value) => {
            this.formGroup.controls['attribute_value'].setValue(null);
            this.formGroup.controls['attribute_value'].enable();

            switch (value) {
                case 'cities':
                    this.fetchCities();
                    break;
                case 'faces_element_types':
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
                case 'unit_types':
                    this.fetchUnitTypes();
                    break;
                default:
                    this.attributeValueSelectorConfig.dataSource = [];
                    this.formGroup.controls['attribute_value'].disable();
                    break;
            }
        });
    }

    /**
     * Assign an art to all the faces of the campaign
     * @param art : number - The art to assign
     */
    private assignArtToMultipleFaces(art: number, whenFilters?: any): void {
        if (!whenFilters) {
            this.invianConfirmation
                .ensureAction({
                    template: [
                        {
                            label: 'strong',
                            text: 'no_where_filter.action',
                        },
                        {
                            label: 'span',
                            text: 'no_where_filter.information',
                        },
                    ],
                })
                .afterClosed()
                .subscribe((result) => {
                    if (result === 'confirmed') {
                        this.requestsService
                            .assignArtToMultipleFaces({
                                requests_id: this.data.campaign.id,
                                new_requests_arts_id: art,
                                ...whenFilters,
                            })
                            .subscribe({
                                next: (response) => {
                                    this.loading = false;
                                    this.matDialogRef.close(response.message ?? 'OK');
                                },
                            });
                    }
                });
            return;
        }

        this.requestsService
            .assignArtToMultipleFaces({
                requests_id: this.data.campaign.id,
                new_requests_arts_id: art,
                ...whenFilters,
            })
            .subscribe({
                next: (response) => {
                    this.loading = false;
                    this.matDialogRef.close(response.message ?? 'OK');
                },
            });
    }

    /**
     * Close the dialog
     */
    public closeDialog(): void {
        this.matDialogRef.close();
    }

    /**
     * Replace an art with another one
     * @param art : number - The art to replace
     * @param certain_art : number - The art to replace with
     */
    private replaceArtAssignedToFaces(art: number, certain_art: number, whenFilters?: any) {
        this.requestsService
            .replaceArtAssignedToFaces(this.data.campaign.id, {
                requests_arts_id: art,
                new_requests_arts_id: certain_art,
                ...whenFilters,
            })
            .subscribe({
                next: (response) => {
                    this.loading = false;
                    this.matDialogRef.close(response.message ?? 'OK');
                },
            });
    }

    /**
     * Submit the form depending on the type of action and the distribution criteria
     */
    public submit() {
        const value = this.formGroup.value;
        let whenFilters = undefined;

        if (value.attribute && value.attribute_value) {
            whenFilters = {
                [value.attribute]: [value.attribute_value],
            };
        }

        this.formGroup.disable();

        switch (value.type) {
            case 'assign':
                this.assignArtToMultipleFaces(value.arts, whenFilters);
                break;
            case 'unassign':
                this.unassignArtToMultipleFaces(value.arts, whenFilters);
                break;
            case 'replace':
                this.replaceArtAssignedToFaces(value.arts, value.certain_art, whenFilters);
                break;
        }
    }

    /**
     * Toggle the visibility of the when filters
     */
    public toggleShowWhenFilter() {
        this.whenFiltersShowed = !this.whenFiltersShowed;

        if (!this.whenFiltersShowed) {
            this.formGroup.controls['attribute'].setValue(null);
            this.formGroup.controls['attribute_value'].setValue(null);
        }

        this.checkIfFormGroupIsValid(this.formGroup.value);
    }

    /**
     * Unassign all the arts from the campaign
     *  @param art : number - The art to assign
     */
    private unassignArtToMultipleFaces(art: number, whenFilters?: any) {
        if (!whenFilters) {
            this.invianConfirmation
                .ensureAction({
                    template: [
                        {
                            label: 'strong',
                            text: 'no_where_filter.action',
                        },
                        {
                            label: 'span',
                            text: 'no_where_filter.information',
                        },
                    ],
                })
                .afterClosed()
                .subscribe((result) => {
                    if (result === 'confirmed') {
                        this.requestsService
                            .unassignArtToMultipleFaces(this.data.campaign.id, {
                                requests_arts_id: art,
                            })
                            .subscribe({
                                next: (response) => {
                                    this.loading = false;
                                    this.matDialogRef.close(response.message ?? 'OK');
                                },
                            });
                    }
                });
            return;
        }

        this.requestsService
            .unassignArtToMultipleFaces(this.data.campaign.id, {
                requests_arts_id: art,
                ...whenFilters,
            })
            .subscribe({
                next: (response) => {
                    this.loading = false;
                    this.matDialogRef.close(response.message ?? 'OK');
                },
            });
    }

    private checkIfFormGroupIsValid(formGroupValue: any) {
        let isFormGroupValid = Boolean(formGroupValue.type) && Boolean(formGroupValue.arts);

        if (this.whenFiltersShowed) {
            isFormGroupValid =
                isFormGroupValid && Boolean(formGroupValue.attribute) && Boolean(formGroupValue.attribute_value);
        }

        if (formGroupValue.type === 'replace') {
            isFormGroupValid = isFormGroupValid && Boolean(formGroupValue.certain_art);
        }

        this.isFormGroupValid = isFormGroupValid;
    }

    /**
     * Fetch the cities
     */
    private fetchCities() {
        this.citiesService
            .getCities({
                fields: ['id', 'name'],
            })
            .subscribe({
                next: (response) => {
                    this.attributeValueSelectorConfig = set(
                        this.attributeValueSelectorConfig,
                        'dataSource',
                        response.data
                    );
                },
            });
    }

    /**
     * Fetch the unit types
     */
    private fetchUnitTypes() {
        this.unitTypesService
            .getUnitTypes({
                fields: ['id', 'name'],
            })
            .subscribe({
                next: (response) => {
                    this.attributeValueSelectorConfig = set(
                        this.attributeValueSelectorConfig,
                        'dataSource',
                        response.data
                    );
                },
            });
    }

    public setSelectedLabels(value: any, key: string) {
        if (!value) value = '';
        this.selectedLabels = cloneDeep(set(this.selectedLabels, key, value));
    }
}
