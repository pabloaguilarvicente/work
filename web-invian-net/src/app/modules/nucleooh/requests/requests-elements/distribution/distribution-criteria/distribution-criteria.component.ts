/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { RequestArtTemporary } from '@modules/admin/apps/nucleooh/requests/requests.model';
import { CitiesService } from '@modules/admin/settings/general/cities/cities.service';
import { UnitTypesService } from '@modules/admin/settings/inventory/unit-types/unit-types.service';
import { NucleoohRequestsService } from '@modules/nucleooh/requests/nucleooh-requests.service';
import { NucleoohRequest } from '@modules/nucleooh/requests/requests.model';
import { ElementTypes } from '@modules/pages/organization/notifications/notifications.models';
import { TranslateModule } from '@ngx-translate/core';
import { cloneDeep, set } from 'lodash-es';

interface Data {
    campaign: NucleoohRequest;
    arts: RequestArtTemporary[];
    state?: 'no_arts_assigned' | 'all_faces_occupied';
}

@Component({
    selector: 'app-requests-distribution-criteria',
    templateUrl: './distribution-criteria.component.html',
    imports: [
        MatIconModule,
        MatButtonModule,
        ReactiveFormsModule,
        MatSelectModule,
        MatProgressSpinnerModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
        FuseAlertComponent,
    ],
})
export class DistributionCriteriaComponent implements OnInit {
    public artsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            settings: {
                image: { value: 'path' },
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
        },
        dataSource: [],
    };

    public typeSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'key',
            labels: 'name',
        },
        dataSource: [
            {
                key: 'assign',
                name: 'assign.label',
            },
            {
                key: 'unassign',
                name: 'unassign.label',
            },
            {
                key: 'replace',
                name: 'replace.label',
            },
        ],
    };

    public whenFiltersShowed = false;
    public formGroup!: FormGroup;
    public isFormGroupValid = false;
    public loading = false;
    public artsToReplaceWith: RequestArtTemporary[] = [];

    public selectedLabels = {
        art: '',
        artToReplace: '',
        attributeValue: '',
    };

    constructor(
        private matDialogRef: MatDialogRef<DistributionCriteriaComponent>,
        @Inject(MAT_DIALOG_DATA) public data: Data,
        private requestsService: NucleoohRequestsService,
        private invianConfirmation: InvianConfirmationService,
        private citiesService: CitiesService,
        private unitTypesService: UnitTypesService,
        private invianMessages: InvianMessagesService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hook methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit() {
        this.formGroup = new FormGroup({
            type: new FormControl(''),
            arts: new FormControl(''),
            certain_art: new FormControl({
                value: '',
                disabled: true,
            }),
            attribute: new FormControl(''),
            attribute_value: new FormControl({
                value: '',
                disabled: true,
            }),
        });

        set(this.typeSelectorConfig, 'dataSource[0].disabled', this.data.state === 'all_faces_occupied');
        set(this.typeSelectorConfig, 'dataSource[1].disabled', this.data.state === 'no_arts_assigned');
        set(this.typeSelectorConfig, 'dataSource[2].disabled', this.data.state === 'no_arts_assigned');

        this.typeSelectorConfig = cloneDeep(this.typeSelectorConfig);

        this.formGroup.valueChanges.subscribe((value) => {
            this.checkIfFormGroupIsValid(value);
        });

        this.formGroup.controls['type'].valueChanges.subscribe((value) => {
            if (value === 'replace') {
                this.formGroup.controls['attribute'].setValue('');
                this.formGroup.controls['attribute_value'].setValue('');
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

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Assign an art to all the faces of the campaign
     * @param art : number - The art to assign
     */
    private assignArtToMultipleFaces(art: number, whenFilters?: any) {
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

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Close the dialog
     */
    public closeDialog() {
        this.matDialogRef.close();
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
            this.formGroup.controls['attribute'].setValue('');
            this.formGroup.controls['attribute_value'].setValue(null);
        }

        this.checkIfFormGroupIsValid(this.formGroup.value);
    }

    public setSelectedLabels(value: any, key: string) {
        if (!value) value = '';
        this.selectedLabels = cloneDeep(set(this.selectedLabels, key, value));
    }
}
