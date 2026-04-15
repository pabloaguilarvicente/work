/* eslint-disable @typescript-eslint/no-explicit-any */
import { LowerCasePipe } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseAlertComponent } from '@fuse/components/alert';
import { UnitFaceAvailability } from '@invian/components/availability/availability-progress/availability.model';
import { Weekdays } from '@invian/components/day-selector/day-select.model';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import Numbers from '@invian/pipes/numbers/numbers.models';
import {
    CampaignArt,
    CampaignArtDates,
} from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.model';
import { CampaignFaceArtDates } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/distribution.model';
import { FaceSaleType } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { CitiesService } from '@modules/admin/settings/general/cities/cities.service';
import { FaceTypesService } from '@modules/admin/settings/inventory/face-types/face-types.service';
import { MeasuresService } from '@modules/admin/settings/inventory/measures/measures.service';
import { UnitTypesService } from '@modules/admin/settings/inventory/unit-types/unit-types.service';
import { ElementTypes } from '@modules/pages/organization/notifications/notifications.models';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ArtSelectorComponent } from '@shared/components/art-selector/art-selector.component';
import { InvianCloseDialog } from '@shared/functions/close-dialog';
import { cloneDeep, isArray, isNull, set } from 'lodash-es';

export interface QuickArtActionsData {
    campaign: Campaign;
    arts: CampaignArt[];
    face_distribution: Map<number, CampaignFaceArtDates[]>;
    sale_type: FaceSaleType;
    size: number;
    unit_faces_availability: Map<number, UnitFaceAvailability>;
}

interface QuickArtActionsFormGroup {
    arts: FormControl<number | number[] | null>;
    attribute: FormControl<
        'cities_id' | 'face_element_type' | 'units_types_id' | 'faces_types_id' | 'measures_types_id' | null
    >;
    attribute_value: FormControl<number | ElementTypes | null>;
    certain_art: FormControl<number | null>;
    sale_value: FormControl<number | null>;
    schedule_days: FormControl<Weekdays[] | null>;
    schedule_hours: FormControl<number[] | null>;
    type: FormControl<'unassign' | 'assign' | 'replace' | 'schedule' | null>;
    until: FormControl<number | null>;
}

export interface QuickArtActionsFormGroupValue {
    arts: number | number[] | null;
    attribute: 'cities_id' | 'face_element_type' | 'units_types_id' | 'faces_types_id' | 'measures_types_id' | null;
    attribute_value: number | ElementTypes | null;
    certain_art: number | null;
    sale_value: number | null;
    schedule_days: Weekdays[] | null;
    schedule_hours: number[] | null;
    type: 'unassign' | 'assign' | 'replace' | 'schedule' | null;
    until: number | null;
}

export interface FilterErrors {
    art_duration_lower_than_minimum: string[];
    art_is_not_an_image: string[];
    has_one_art_already: string[];
    no_advertisers: string[];
    no_arts_minimum_duration: string[];
    not_available: string[];
    low_sale_value: string[];
}

@Component({
    selector: 'app-distribution-criteria',
    templateUrl: './distribution-criteria.component.html',
    imports: [
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatSelectModule,
        MatInputModule,
        TranslateModule,
        FuseAlertComponent,
        InvianFormSelectFieldComponent,
        ArtSelectorComponent,
    ],
})
export class QuickArtActionsDialogComponent
    extends InvianCloseDialog<QuickArtActionsDialogComponent>
    implements OnInit
{
    /**
     * Store the duration of the art to replace with
     */

    private previousHoursSelected: number[] = [];

    /**
     * Store the selected art to replace with
     */
    private _selectedArt: CampaignArtDates | CampaignArtDates[] | null = null;

    private get selectedArt(): CampaignArtDates | CampaignArtDates[] | null {
        return this._selectedArt;
    }

    private set selectedArt(value: CampaignArtDates | CampaignArtDates[] | null) {
        if (value && this.formGroup.controls['attribute'].value === 'measures_types_id') {
            if (!this._selectedArt) {
                this._selectedArt = value;

                this.fetchMeasureTypes();
                return;
            }

            let [artWidth, artHeight] = [1, 1];

            if (!isArray(value)) {
                const artAspectRatio = value.art.aspect_ratio!.split(':').map(Number);
                artWidth = artAspectRatio[0];
                artHeight = artAspectRatio[1];
            }

            if (isArray(value) && value.length === 1) {
                const artAspectRatio = value[0].art.aspect_ratio!.split(':').map(Number);
                artWidth = artAspectRatio[0];
                artHeight = artAspectRatio[1];
            }

            this.attributeValueSelectorConfig = set(
                this.attributeValueSelectorConfig,
                'dataSource',
                (this.attributeValueSelectorConfig.dataSource ?? []).map((item) => {
                    const captionSplitted = item.caption.split(' | ');

                    const aspectRatio = captionSplitted[0];
                    const [faceWidth, faceHeight] = aspectRatio.split(':').map(Number);

                    const scaleByWidth = faceWidth / artWidth;
                    const scaleByHeight = faceHeight / artHeight;

                    const finalScale = Math.min(scaleByWidth, scaleByHeight);

                    const scaledArtWidth = artWidth * finalScale;
                    const scaledArtHeight = artHeight * finalScale;

                    let usage = null;

                    if (!isArray(value) || value.length === 1) {
                        usage = ((scaledArtWidth * scaledArtHeight) / (faceWidth * faceHeight)) * 100;
                    }

                    return {
                        id: item.id,
                        name: item.name,
                        caption: `${aspectRatio} | ${captionSplitted[1]}${usage ? ' | ' + this.translateService.instant('usage_of', { value: Math.round(usage).toString() }) : ''}`,
                    };
                })
            );
        }

        this._selectedArt = value;
    }

    public artsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row) => row.art.name + (row.art.media_id ? ` (${row.art.media_id})` : ''),
            captions: (row) => this.translateService.instant(row.art.type + '.label'),
            settings: {
                image: { value: 'art.path' },
                dataSourceSearchFields: ['art.name'],
            },
        },
    };

    public artsToReplaceWith: CampaignArt[] = [];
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
                key: 'faces_types_id',
                name: 'face_type.label',
            },
            {
                key: 'measures_types_id',
                name: 'measure.label',
            },
        ],
    };
    public attributeValueSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'caption',
            settings: {
                dataSourceSearchFields: ['name'],
            },
        },
        dataSource: [],
    };
    public currentProcessMessage?: any = {
        label: '',
        value: 0,
    };
    public excesiveTimeAlert = false;
    /**
     * Errors for the filter
     * @type {Record<string, string[]>}
     * @property no_arts_minimum_duration - If the minimum duration of the face is not set. Just in digital faces.
     * @property art_duration_lower_than_minimum - If the duration of the art is lower than the minimum duration of the face. Just in digital faces.
     * @property no_advertisers - If the number of advertisers is not set. Just in digital faces.
     * @property has_one_art_already - If the face already has an art. Just in static faces.
     * @property not_available - If the face is not available. Both types of faces.
     * @property art_is_not_an_image - If the art is not an image. Just in static faces.
     */
    public filterErrors: FilterErrors = {
        no_arts_minimum_duration: [],
        art_duration_lower_than_minimum: [],
        no_advertisers: [],
        has_one_art_already: [],
        not_available: [],
        art_is_not_an_image: [],
        low_sale_value: [],
    };

    public formGroup: FormGroup<QuickArtActionsFormGroup>;

    public loading = false;
    public selectedLabels = {
        art: '',
        artToReplace: '',
        attributeValue: '',
        schedule_days: '',
        schedule_hours: '',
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
            // {
            //     key: 'schedule',
            //     name: 'schedule.schedule',
            //     disabled: false,
            //     tooltip: 'distribution.no_arts_assigned',
            // },
        ],
    };
    public whenFiltersShowed = false;

    public showErrors = false;
    public get isFilterErrorsEmpty(): boolean {
        return Object.values(this.filterErrors).every((value) => value.length === 0);
    }

    /**
     * Constructor
     */
    constructor(
        private matDialogRef: MatDialogRef<QuickArtActionsDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: QuickArtActionsData,
        private translateService: TranslateService,
        private citiesService: CitiesService,
        private unitTypesService: UnitTypesService,
        private faceTypesService: FaceTypesService,
        private measureTypesService: MeasuresService
    ) {
        super();

        this.data = cloneDeep(
            set(
                this.data,
                'arts',
                this.data.arts.sort((a, b) => a.art.name.localeCompare(b.art.name))
            )
        );

        this.formGroup = new FormGroup<QuickArtActionsFormGroup>({
            type: new FormControl(null, [Validators.required]),
            arts: new FormControl(null, [Validators.required]),
            certain_art: new FormControl({ value: null, disabled: true }),
            attribute: new FormControl(null),
            attribute_value: new FormControl({ value: null, disabled: true }),
            schedule_days: new FormControl(null),
            schedule_hours: new FormControl(null),
            sale_value: new FormControl<number | null>({
                value: null,
                disabled: true,
            }),
            until: new FormControl(null, [Validators.min(1), Validators.max(this.data.size)]),
        });

        // Handle the schedule_days value changes
        this.formGroup.controls['schedule_hours'].valueChanges.subscribe((value) => {
            if (isNull(value)) {
                this.previousHoursSelected = [];
                return;
            }

            if (value.includes(24) && !this.previousHoursSelected.includes(24)) {
                this.previousHoursSelected = value;
                this.formGroup.controls['schedule_hours'].setValue([
                    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24,
                ]);
                return;
            }

            if (value.includes(24) && value.length <= 24) {
                this.previousHoursSelected = value.filter((hour) => hour !== 24);
                this.formGroup.controls['schedule_hours'].setValue(value.filter((hour) => hour !== 24));
                return;
            }

            if (!value.includes(24) && this.previousHoursSelected.includes(24)) {
                this.previousHoursSelected = value;
                this.formGroup.controls['schedule_hours'].setValue([]);
                return;
            }

            this.previousHoursSelected = value;
        });

        // Handle the type value changes
        this.formGroup.controls['type'].valueChanges.subscribe((value) => {
            this.formGroup.controls['arts'].reset();
            if (value === 'replace') {
                this.whenFiltersShowed = false;
                this.formGroup.controls['attribute'].setValue(null);
                this.formGroup.controls['attribute'].clearValidators();
                this.formGroup.controls['attribute'].disable();

                this.formGroup.controls['attribute_value'].setValue(null);
                this.formGroup.controls['attribute_value'].clearValidators();
                this.formGroup.controls['attribute_value'].disable();

                this.formGroup.controls['certain_art'].setValidators([Validators.required]);
                this.formGroup.controls['certain_art'].updateValueAndValidity();

                // if (this.formGroup.controls['arts'].value) {
                //     this.formGroup.controls['certain_art'].enable();
                //     const value = isArray(this.formGroup.controls['arts'].value)
                //         ? this.formGroup.controls['arts'].value
                //         : [this.formGroup.controls['arts'].value];
                //     this.artsToReplaceWith = this.data.arts.filter((art) => !value.includes(art.id));
                // }
            }

            if (value === 'assign' || value === 'unassign') {
                this.formGroup.controls['certain_art'].disable();
                this.formGroup.controls['certain_art'].clearValidators();
                this.formGroup.controls['certain_art'].updateValueAndValidity();
                this.artsToReplaceWith = [];
            }
        });

        // Handle the arts value changes
        this.formGroup.controls['arts'].valueChanges.subscribe((value) => {
            if (!value || (isArray(value) && value.length === 0)) {
                this.formGroup.controls['certain_art'].disable();
                this.artsToReplaceWith = [];
            }

            if (this.formGroup.controls['type'].value === 'replace') {
                this.formGroup.controls['certain_art'].enable();
                const newValue = isArray(value) ? value : [value];
                this.artsToReplaceWith = this.data.arts.filter((art) => !newValue.includes(art.id));
            }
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
                case 'faces_types_id':
                    this.fetchFaceTypes();
                    break;
                case 'measures_types_id':
                    this.fetchMeasureTypes();
                    break;
                default:
                    this.attributeValueSelectorConfig.dataSource = [];
                    this.formGroup.controls['attribute_value'].disable();
                    break;
            }
        });
    }

    ngOnInit(): void {
        this.typeSelectorConfig = cloneDeep(this.typeSelectorConfig);

        this.beforeClose().subscribe(() => {
            this.closeDialog();
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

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

    /**
     * Fetch the face types
     */
    private fetchFaceTypes(): void {
        this.faceTypesService.getAll().subscribe({
            next: (response) => {
                this.attributeValueSelectorConfig = set(this.attributeValueSelectorConfig, 'dataSource', response.data);
            },
        });
    }

    private fetchMeasureTypes(): void {
        if (!this.selectedArt) return;

        const params = {
            fields: ['id', 'height', 'width', 'aspect_ratio', 'unit', 'area'],
            paginate: false,
        };
        this.measureTypesService.getAll(params).subscribe({
            next: (response) => {
                let [artWidth, artHeight] = [1, 1];

                if (!isArray(this.selectedArt)) {
                    const artAspectRatio = this.selectedArt!.art.aspect_ratio!.split(':').map(Number);
                    artWidth = artAspectRatio[0];
                    artHeight = artAspectRatio[1];
                }

                if (isArray(this.selectedArt) && this.selectedArt.length === 1) {
                    const artAspectRatio = this.selectedArt[0].art.aspect_ratio!.split(':').map(Number);
                    artWidth = artAspectRatio[0];
                    artHeight = artAspectRatio[1];
                }

                this.attributeValueSelectorConfig = set(
                    this.attributeValueSelectorConfig,
                    'dataSource',
                    response.data.map((item) => {
                        const [faceWidth, faceHeight] = item.aspect_ratio.split(':').map(Number);

                        const scaleByWidth = faceWidth / artWidth;
                        const scaleByHeight = faceHeight / artHeight;

                        const finalScale = Math.min(scaleByWidth, scaleByHeight);

                        const scaledArtWidth = artWidth * finalScale;
                        const scaledArtHeight = artHeight * finalScale;

                        let usage = null;

                        if (!isArray(this.selectedArt) || this.selectedArt.length === 1) {
                            usage = ((scaledArtWidth * scaledArtHeight) / (faceWidth * faceHeight)) * 100;
                        }
                        return {
                            id: item.id,
                            name: `${item.area} ${item.unit}\u00B2`,
                            caption: `${item.aspect_ratio} | ${Numbers.toFixed(item.width, 2)}x${Numbers.toFixed(item.height, 2)} ${item.unit}${usage ? ' | ' + this.translateService.instant('usage_of', { value: Math.round(usage).toString() }) : ''}`,
                        };
                    })
                );
            },
        });
    }

    private handleAction(value: Partial<QuickArtActionsFormGroupValue>): void {
        this.excesiveTimeAlert = false;

        this.filterErrors = {
            no_arts_minimum_duration: [],
            art_duration_lower_than_minimum: [],
            no_advertisers: [],
            art_is_not_an_image: [],
            has_one_art_already: [],
            not_available: [],
            low_sale_value: [],
        };

        this.showErrors = false;

        this.loading = true;
        this.currentProcessMessage = {
            label: 'faces.searching',
            value: 0,
        };

        this.matDialogRef.close(value);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Close the dialog
     */
    override closeDialog(): void {
        if (this.loading) return;

        this.matDialogRef.close();
    }

    /**
     * Set the selected labels
     * Handle the select art, schedule days, schedule hours and art to replace with
     */
    public setSelectedLabels(value: any, key: string): void {
        if (!value) value = '';

        if (key === 'art') {
            this.selectedArt = value;

            const names = isArray(value) ? value.map((art) => art.art.name) : [value.art.name];
            const formatter = new Intl.ListFormat(this.translateService.currentLang, {
                style: 'long',
                type: 'conjunction',
            });

            this.selectedLabels = cloneDeep(set(this.selectedLabels, key, formatter.format(names)));
            return;
        }

        if (key === 'artToReplace') {
            this.selectedLabels = cloneDeep(set(this.selectedLabels, key, value.art?.name ?? ''));
            return;
        }

        this.selectedLabels = cloneDeep(set(this.selectedLabels, key, value));
    }

    /**
     * Submit the form depending on the type of action and the distribution criteria
     */
    public submit(): void {
        this.currentProcessMessage = undefined;

        const value: Partial<QuickArtActionsFormGroupValue> = this.formGroup.value;

        this.handleAction(value);
    }

    public toggleSellValueField(): void {
        if (this.formGroup.controls['sale_value'].disabled) {
            this.formGroup.controls['sale_value'].enable();
            this.formGroup.controls['sale_value'].setValidators([Validators.required, Validators.min(1)]);
            this.formGroup.controls['sale_value'].updateValueAndValidity();
            return;
        }

        this.formGroup.controls['sale_value'].disable();
        this.formGroup.controls['sale_value'].setValue(0);
        this.formGroup.controls['sale_value'].updateValueAndValidity();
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
}
