/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { LowerCasePipe } from '@angular/common';
import { Component, Inject, OnDestroy, OnInit } from '@angular/core';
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
import { Weekdays, weekdayToTranslation } from '@invian/components/day-selector/day-select.model';
import { InvianDaySelectorComponent } from '@invian/components/day-selector/day-selector.component';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { Dates } from '@invian/pipes/dates/dates.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { FaceSaleType } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { CitiesService } from '@modules/admin/settings/general/cities/cities.service';
import { UnitTypesService } from '@modules/admin/settings/inventory/unit-types/unit-types.service';
import { OpportunityArtDates } from '@modules/nucleooh/opportunities/opportunities-elements/arts/opportunities-arts.model';
import { OpportunitiesArtsService } from '@modules/nucleooh/opportunities/opportunities-elements/arts/opportunities-arts.service';
import {
    DistributionCriteriaAddArtsRequest,
    OpportunityFaceArtDates,
    OpportunityFaceAvailabilityInput,
    OpportunityFaceQuickActionsResponse,
} from '@modules/nucleooh/opportunities/opportunities-elements/distribution/distribution.model';
import { OpportunitiesDistributionService } from '@modules/nucleooh/opportunities/opportunities-elements/distribution/opportunities-distribution.service';
import { ElementTypes } from '@modules/pages/organization/notifications/notifications.models';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { InvianCloseDialog } from '@shared/functions/close-dialog';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { ResponseI } from '@shared/models/response.models';
import { BasicSelector } from '@shared/models/simple.model';
import { cloneDeep, groupBy, isNil, isNull, keyBy, map as lodashMap, set } from 'lodash-es';
import { EMPTY, Observable, Subject, catchError, concatMap, finalize, from, of, switchMap, takeUntil, tap } from 'rxjs';

export interface QuickArtActionsData {
    arts: OpportunityArtDates[];
    opportunityIds: number[];
    sale_type: FaceSaleType;
    face_distribution: Map<number, OpportunityFaceArtDates[]>;
    unit_faces_availability: Map<number, UnitFaceAvailability>;
    clientIds: number[];
}

interface QuickArtActionsFormGroup {
    arts: FormControl<number | null>;
    attribute: FormControl<'cities_id' | 'face_element_type' | 'units_types_id' | null>;
    attribute_value: FormControl<number | ElementTypes | null>;
    certain_art: FormControl<number | null>;
    schedule_days: FormControl<Weekdays[] | null>;
    schedule_hours: FormControl<number[] | null>;
    type: FormControl<'unassign' | 'assign' | 'replace' | 'schedule' | null>;
    sale_value: FormControl<number | null>;
}

interface QuickArtActionsFormGroupValue {
    arts: number | null;
    attribute: 'cities_id' | 'face_element_type' | 'units_types_id' | null;
    attribute_value: number | ElementTypes | null;
    certain_art: number | null;
    schedule_days: Weekdays[] | null;
    schedule_hours: number[] | null;
    type: 'unassign' | 'assign' | 'replace' | 'schedule' | null;
    sale_value: number | null;
}

@Component({
    selector: 'nucleooh-quick-art-actions',
    templateUrl: './quick-art-actions.component.html',
    imports: [
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatTooltipModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        TranslateModule,
        FuseAlertComponent,
        InvianFormSelectFieldComponent,
        InvianDaySelectorComponent,
    ],
})
export class QuickArtActionsComponent extends InvianCloseDialog<QuickArtActionsComponent> implements OnInit, OnDestroy {
    private previousHoursSelected: number[] = [];

    public artsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row) =>
                row.art_temporary.name + (row.art_temporary.media_id ? ` (${row.art_temporary.media_id})` : ''),
            captions: (row) => this.translateService.instant(row.art_temporary.type + '.label'),
            settings: {
                image: { value: 'art_temporary.path' },
                dataSourceSearchFields: ['art_temporary.name'],
            },
        },
    };
    artSelectedDuration?: number;
    artsToReplaceWith: OpportunityArtDates[] = [];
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
    public attributeValueSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'client.name',
            settings: {
                dataSourceSearchFields: ['name'],
            },
        },
        dataSource: [],
    };
    formGroup: FormGroup<QuickArtActionsFormGroup>;
    hoursSelectorConfig: SelectorConfig = {
        fieldConfig: {
            labels: 'label',
            value: 'value',
        },
        dataSource: [
            {
                label: 'day.all_day',
                value: 24,
            },
            {
                label: '00:00',
                value: 0,
            },
            {
                label: '01:00',
                value: 1,
            },
            {
                label: '02:00',
                value: 2,
            },
            {
                label: '03:00',
                value: 3,
            },
            {
                label: '04:00',
                value: 4,
            },
            {
                label: '05:00',
                value: 5,
            },
            {
                label: '06:00',
                value: 6,
            },
            {
                label: '07:00',
                value: 7,
            },
            {
                label: '08:00',
                value: 8,
            },
            {
                label: '09:00',
                value: 9,
            },
            {
                label: '10:00',
                value: 10,
            },
            {
                label: '11:00',
                value: 11,
            },
            {
                label: '12:00',
                value: 12,
            },
            {
                label: '13:00',
                value: 13,
            },
            {
                label: '14:00',
                value: 14,
            },
            {
                label: '15:00',
                value: 15,
            },
            {
                label: '16:00',
                value: 16,
            },
            {
                label: '17:00',
                value: 17,
            },
            {
                label: '18:00',
                value: 18,
            },
            {
                label: '19:00',
                value: 19,
            },
            {
                label: '20:00',
                value: 20,
            },
            {
                label: '21:00',
                value: 21,
            },
            {
                label: '22:00',
                value: 22,
            },
            {
                label: '23:00',
                value: 23,
            },
        ],
    };

    loading = false;
    selectedLabels = {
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
    whenFiltersShowed = false;
    currentProcessMessage?: any = {
        label: '',
        value: 0,
    };
    excesiveTimeAlert = false;
    private onDestroy: Subject<void> = new Subject<void>();

    artOpportunityDateRl: Map<number, Record<number, number>> = new Map<number, Record<number, number>>();

    constructor(
        private matDialogRef: MatDialogRef<QuickArtActionsComponent>,
        @Inject(MAT_DIALOG_DATA) public data: QuickArtActionsData,
        private opportunityArtsService: OpportunitiesArtsService,
        private opportunitiesDistributionService: OpportunitiesDistributionService,
        private citiesService: CitiesService,
        private unitTypesService: UnitTypesService,
        private invianMessages: InvianMessagesService,
        private translateService: TranslateService
    ) {
        super();
        this.formGroup = new FormGroup<QuickArtActionsFormGroup>({
            type: new FormControl(null, [Validators.required]),
            arts: new FormControl(null, [Validators.required]),
            certain_art: new FormControl({ value: null, disabled: true }),
            attribute: new FormControl(null),
            attribute_value: new FormControl({ value: null, disabled: true }),
            schedule_days: new FormControl(null),
            schedule_hours: new FormControl(null),
            sale_value: new FormControl({
                value: null,
                disabled: true,
            }),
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

                if (this.formGroup.controls['arts'].value) {
                    this.formGroup.controls['certain_art'].enable();
                    this.artsToReplaceWith = this.data.arts.filter(
                        (art) => art.id !== this.formGroup.controls['arts'].value
                    );
                }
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
            if (!value) {
                this.formGroup.controls['certain_art'].disable();
                this.artsToReplaceWith = [];
            }
            if (this.formGroup.controls['type'].value === 'replace') {
                this.formGroup.controls['certain_art'].enable();
                this.artsToReplaceWith = this.data.arts.filter((art) => art.id !== value);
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
                default:
                    this.attributeValueSelectorConfig.dataSource = [];
                    this.formGroup.controls['attribute_value'].disable();
                    break;
            }
        });
    }

    ngOnInit() {
        this.typeSelectorConfig = cloneDeep(this.typeSelectorConfig);

        this.beforeClose().subscribe(() => {
            this.closeDialog();
        });

        this.opportunityArtsService.artStore.pipe(takeUntil(this.onDestroy)).subscribe((value) => {
            const keyByArtTemporaryId = keyBy(this.data.arts, 'art_temporary.id');

            this.data.arts = this.data.arts.filter((art) => {
                return art.opportunity.id === this.data.arts[0].opportunity.id;
            });

            const onlyArtIds = value.map((art) => Object.values(art));

            this.data.arts.forEach((artDate) => {
                const slotIndex = onlyArtIds.findIndex((artIds) => artIds.includes(artDate.art_temporary.id));

                if (slotIndex === -1) return;

                const newValue: Record<number, number> = {};

                Object.entries(value[slotIndex]).forEach(([opportunityId, artTemporaryId]) => {
                    newValue[Number(opportunityId)] = keyByArtTemporaryId[artTemporaryId].id;
                });

                // Store the art date id as a key, and the value is the art date id of the other arts that are the same as the art date id
                // that works as a key
                this.artOpportunityDateRl.set(artDate.id, newValue);
            });
        });
    }

    /**
     * Close the dialog
     */
    override closeDialog() {
        if (this.loading) return;

        this.matDialogRef.close();
    }

    private generateCurrentProcessMessage(type: 'assign' | 'replace' | 'unassign' | 'schedule', value: number) {
        if (value > 0) {
            switch (type) {
                case 'assign':
                    return {
                        label: 'quick_arts_actions.arts_to_assign',
                        value,
                    };
                case 'unassign':
                    return {
                        label: 'quick_arts_actions.arts_to_unassign',
                        value,
                    };
                case 'replace':
                    return {
                        label: 'quick_arts_actions.arts_to_replace',
                        value,
                    };
                case 'schedule':
                    return {
                        label: 'quick_arts_actions.arts_to_schedule',
                        value,
                    };
            }
        }

        switch (type) {
            case 'assign':
                return {
                    label: 'quick_arts_actions.no_arts_to_assign',
                    value: 0,
                };
            case 'unassign':
                return {
                    label: 'quick_arts_actions.no_arts_to_unassign',
                    value: 0,
                };
            case 'replace':
                return {
                    label: 'quick_arts_actions.no_arts_to_replace',
                    value: 0,
                };
            case 'schedule':
                return {
                    label: 'quick_arts_actions.no_arts_to_schedule',
                    value: 0,
                };
        }
    }

    setSelectedLabels(value: any, key: string) {
        if (!value) value = '';

        if (key === 'schedule_days') {
            this.selectedLabels = cloneDeep(set(this.selectedLabels, key, this.parseScheduleDays(value)));
            return;
        }

        if (key === 'schedule_hours') {
            this.selectedLabels = cloneDeep(set(this.selectedLabels, key, this.parseScheduleHours(value)));
            return;
        }

        if (key === 'art') {
            this.artSelectedDuration = value.duration;

            this.selectedLabels = cloneDeep(set(this.selectedLabels, key, value.name));

            return;
        }

        this.selectedLabels = cloneDeep(set(this.selectedLabels, key, value));
    }

    /**
     * Submit the form depending on the type of action and the distribution criteria
     */
    submit() {
        this.currentProcessMessage = undefined;

        const value: Partial<QuickArtActionsFormGroupValue> = this.formGroup.value;

        this.handleActionsInSequence(value);
    }

    /**
     * Compute the sale value of the faces depending on the sell type
     * @param faces : OpportunityArtFaceQuickActionsResponse[]
     * @returns : Record<number, number> - A relation between the opportunity face id and the sale value
     */
    private getFaceSaleValue(faces: OpportunityFaceQuickActionsResponse[]): Record<number, number | null> {
        const value: Record<number, number | null> = {};
        for (const face of faces) {
            if (face.face.type_element === 'static') {
                value[face.id] = null;
                continue;
            }

            value[face.id] = face.face.setting.guaranteed_reproductions;
        }

        return value;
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

    private enableForm(enableFormControls: string[]) {
        enableFormControls.forEach((control) => {
            (this.formGroup.controls as any)[control].enable();
        });
    }

    private filterWith(row: OpportunityFaceQuickActionsResponse): boolean {
        if (row.face.type_element === 'digital' && !row.face.setting.arts_minimum_duration) {
            return false;
        }

        if (
            row.face.type_element === 'digital' &&
            this.artSelectedDuration &&
            this.artSelectedDuration < row.face.setting.arts_minimum_duration
        ) {
            return false;
        }

        if (
            row.face.type_element === 'digital' &&
            Math.round(86400 / (row.face.setting.arts_minimum_duration * row.face.setting!.guaranteed_reproductions)) <
                1
        ) {
            return false;
        }

        return row.available;
    }

    private parseArtsIds(
        value: Partial<QuickArtActionsFormGroupValue>,
        opportunityId: number
    ): Partial<QuickArtActionsFormGroupValue> {
        const newValue = cloneDeep(value);
        if (newValue.arts) {
            newValue.arts = this.artOpportunityDateRl.get(newValue.arts)?.[opportunityId] ?? newValue.arts;
        }

        if (newValue.certain_art) {
            newValue.certain_art =
                this.artOpportunityDateRl.get(newValue.certain_art)?.[opportunityId] ?? newValue.certain_art;
        }

        return newValue;
    }

    private handleActionsInSequence(value: Partial<QuickArtActionsFormGroupValue>) {
        const enabledFormControls = this.disableForm();
        this.loading = true;

        from(this.data.opportunityIds)
            .pipe(
                concatMap((opportunityId) => {
                    const formValue = this.parseArtsIds(value, opportunityId);
                    return this.getCustomOpportunityArtsFacesAvailability(formValue, opportunityId).pipe(
                        tap((response) => {
                            if (isNil(formValue.arts)) {
                                this.enableForm(enabledFormControls);
                                this.currentProcessMessage = undefined;
                                this.excesiveTimeAlert = false;
                                this.loading = false;
                                return;
                            }

                            const availableFaces = response.data.filter((face) => this.filterWith(face));
                            const facesWithSaleValue = this.getFaceSaleValue(availableFaces);

                            if (Object.keys(facesWithSaleValue).length === 0) {
                                if (!formValue.type) return;

                                this.enableForm(enabledFormControls);
                                this.loading = false;
                                this.currentProcessMessage = this.generateCurrentProcessMessage(formValue.type, 0);
                                return;
                            }

                            this.currentProcessMessage = this.generateCurrentProcessMessage(
                                formValue.type!,
                                Object.keys(facesWithSaleValue).length
                            );
                        }),
                        concatMap((response) => {
                            const availableFaces = response.data.filter((face) => this.filterWith(face));
                            const facesWithSaleValue = this.getFaceSaleValue(availableFaces);

                            switch (formValue.type) {
                                case 'assign':
                                    return this.assignArtToMultipleFaces(
                                        formValue.arts!,
                                        facesWithSaleValue,
                                        opportunityId
                                    );
                                case 'unassign':
                                    return this.unassignArtToMultipleFaces(
                                        formValue.arts!,
                                        facesWithSaleValue,
                                        opportunityId
                                    );
                                case 'replace':
                                    return this.replaceArtAssignedToFaces(
                                        formValue.arts!,
                                        formValue.certain_art!,
                                        Object.keys(facesWithSaleValue).map((faceId) => Number(faceId)),
                                        opportunityId
                                    );
                                case 'schedule':
                                    return this.scheduleArt(
                                        formValue.arts!,
                                        formValue.schedule_days!,
                                        formValue.schedule_hours!
                                    );
                                default:
                                    return EMPTY; // Si no coincide ningún caso, retornar un observable vacío
                            }
                        }),
                        catchError(() => {
                            this.enableForm(enabledFormControls);
                            this.loading = false;
                            return EMPTY; // Continuar con el siguiente valor en caso de error
                        })
                    );
                }),
                finalize(() => {
                    // Reactivar el formulario y cerrar el diálogo al terminar
                    this.enableForm(enabledFormControls);
                    this.matDialogRef.close('ok');
                    this.loading = false;
                })
            )
            .subscribe();
    }

    private getCustomOpportunityArtsFacesAvailability(
        value: Partial<QuickArtActionsFormGroupValue>,
        opportunities_id: number
    ): Observable<ResponseI<OpportunityFaceQuickActionsResponse[]>> {
        const body: OpportunityFaceAvailabilityInput = {
            opportunities_id,
            art_distribution_type: value.type as 'assign' | 'replace' | 'unassign',
            sale_value: value.sale_value ?? 1,
            paginate: false,
        };

        if (value.type === 'replace' && value.arts && value.certain_art) {
            body.opportunity_arts_dates_id_to_unassign = value.arts;
            body.opportunity_arts_dates_id_to_assign = value.certain_art;
        }

        if (value.type === 'assign' && value.arts) {
            body.opportunity_arts_dates_id_to_assign = value.arts;
        }

        if (value.type === 'unassign' && value.arts) {
            body.opportunity_arts_dates_id_to_unassign = value.arts;
        }

        if (value.attribute && value.attribute_value) {
            switch (value.attribute) {
                case 'cities_id':
                    body.cities_id = value.attribute_value as number;
                    break;
                case 'face_element_type':
                    body.face_element_type = value.attribute_value as 'static' | 'digital';
                    break;
                case 'units_types_id':
                    body.units_types_id = value.attribute_value as number;
                    break;
            }
        }

        return this.opportunitiesDistributionService.getCustomOpportunitiesFacesArtsAvailability(body);
    }

    private scheduleArt(art: number, scheduleDays: Weekdays[], scheduleHours: number[]): Observable<ResponseI<any>> {
        //Keep
        return of({} as ResponseI<any>);
    }
    /**
     * Toggle the visibility of the when filters
     */
    toggleShowWhenFilter() {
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

    toggleSellValueField() {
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
     * Assign an art to all the faces of the opportunity
     * @param opportunity_arts_dates_id_to_assign : number - The art date to assign
     * @param facesWithSaleValue : Record<number, number> - The faces with the sale value
     */
    private assignArtToMultipleFaces(
        opportunity_arts_dates_id_to_assign: number,
        facesWithSaleValue: Record<number, number | null>,
        opportunities_id: number
    ): Observable<ResponseI<any>> {
        const newFaceWithValue: Record<number, number> = {};
        const updateArtsAssigned$: Observable<ResponseI<any>>[] = [];

        Object.entries(facesWithSaleValue).forEach(([face, saleValue]) => {
            if (saleValue === 0) return;

            const faceArts = this.data.face_distribution.get(Number(face));
            // If sale value its null and sale type is reproductions or percentage means face is static
            if (isNull(saleValue)) {
                newFaceWithValue[Number(face)] = 1;
                return;
            }
            // Give all sale value to the unique art
            if (!faceArts || faceArts.length === 0) {
                newFaceWithValue[Number(face)] = this.formGroup.controls['sale_value'].value ?? saleValue ?? 1;
                return;
            }

            if (faceArts.length + 1 > saleValue!) return;

            //If the user set a sale value, the sale value of the new art will be the sale value set by the user
            const saleValueCustom = this.formGroup.controls['sale_value'].value;

            let distributed: number[] = [];

            if (saleValueCustom) {
                distributed = this.distributeValueEquitably(saleValue - saleValueCustom, faceArts.length);
                newFaceWithValue[Number(face)] = saleValueCustom;
            } else {
                distributed = this.distributeValueEquitably(saleValue!, faceArts.length + 1);
                // The firs value goes to the new art
                newFaceWithValue[Number(face)] = distributed.pop()!;
            }

            faceArts.forEach((value, index) => {
                updateArtsAssigned$.push(
                    this.opportunitiesDistributionService.update(value.id, {
                        sale_value: distributed[index],
                    })
                );
            });
        });

        const body = this.generateBody(newFaceWithValue, {
            opportunities_id,
            opportunity_arts_dates_id_to_assign,
        });

        if (body.length + updateArtsAssigned$.length > 3) {
            this.excesiveTimeAlert = true;
        }

        return sendObservablesInSequence(updateArtsAssigned$).pipe(
            switchMap(() => {
                return this.opportunitiesDistributionService.assignArtToMultipleFaces(body);
            })
        );
    }

    private distributeValueEquitably(num: number, portions: number): number[] {
        const result = Array(portions).fill(0);
        let remaining = num;

        for (let i = 0; i < portions; i++) {
            const value = Math.ceil(remaining / (portions - i));

            result[i] = value;
            remaining -= value;
        }

        return result;
    }

    /**
     * Fetch the cities
     */
    private fetchCities() {
        this.citiesService
            .getNucleoohAll({
                fields: ['id', 'name', 'client'],
                clients: this.data.clientIds,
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
            .getNucleoohAll({
                fields: ['id', 'name', 'client'],
                clients: this.data.clientIds,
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
     * Parse the days selected in a readable message
     * @param value : Weekdays[] - The days selected
     * @returns string - The message with the days selected
     */
    private parseScheduleDays(value: Weekdays[]): string {
        const daysArray = value.map((day: Weekdays) => this.translateService.instant(weekdayToTranslation(day)));
        return new Intl.ListFormat(this.translateService.currentLang, {
            style: 'long',
            type: 'conjunction',
        }).format(daysArray);
    }

    /**
     * Parse the hours selected in a readable message
     * @param value : BasicSelector[] - The hours selected
     * @returns string - The message with the hours selected
     */
    private parseScheduleHours(value: BasicSelector[]): string {
        let previousHour = -1;
        let message = '';
        let isSecuence = false;
        const valueSorted = cloneDeep(value).sort((a: BasicSelector, b: BasicSelector) => a.value - b.value);
        valueSorted.forEach((hourSelected: BasicSelector, index: number) => {
            const hour = hourSelected.value;

            if (previousHour === -1) {
                message += Dates.formatHour(hour, 'start');
                previousHour = hour;
                return;
            }

            if (hour === previousHour + 1) {
                isSecuence = true;
            } else if (isSecuence) {
                message += `-${Dates.formatHour(previousHour, 'end')}; ${Dates.formatHour(hour, 'start')}`;
                isSecuence = false;
            } else {
                message += ` -  ${Dates.formatHour(previousHour, 'end')}; ${Dates.formatHour(hour, 'start')}`;
            }

            if (index === valueSorted.length - 1) {
                message += `-${Dates.formatHour(hour, 'end')}`;
            }

            previousHour = hour;
        });

        return message;
    }

    /**
     * Replace an art with another one
     * @param opportunity_arts_dates_id_to_assign : number - The art date to assign
     * @param opportunity_arts_dates_id_to_unassign : number - The art date to unassign
     * @param opportunity_faces : number[] - The opportunity faces to assign the art
     * @param sale_value : number - The sale value of the art
     */
    private replaceArtAssignedToFaces(
        opportunity_arts_dates_id_to_unassign: number,
        opportunity_arts_dates_id_to_assign: number,
        opportunity_faces: number[],
        opportunities_id: number
    ): Observable<ResponseI<any>> {
        const facesWithSalesValue: Record<number, number> = {};

        opportunity_faces.forEach((face) => {
            const faceArts = this.data.face_distribution.get(face);
            if (!faceArts || faceArts.length === 0) return;

            const artToUnassign = faceArts.find((art) => art.date.id === opportunity_arts_dates_id_to_unassign);

            if (!artToUnassign) return;
            facesWithSalesValue[face] = artToUnassign.sale_value;
        });

        const body = this.generateBody(facesWithSalesValue, {
            opportunity_arts_dates_id_to_assign,
            opportunity_arts_dates_id_to_unassign,
        });

        if (body.length > 2) {
            this.excesiveTimeAlert = true;
        }

        return this.opportunitiesDistributionService.replaceArtAssignedToFaces(opportunities_id, body);
    }

    private generateBody(
        facesWithSalesValue: Record<number, number>,
        extraParams?: any
    ): DistributionCriteriaAddArtsRequest[] {
        const groupedBySalesValue = groupBy(Object.entries(facesWithSalesValue), ([_, saleValue]) => saleValue);
        return lodashMap(groupedBySalesValue, (faces, saleValue) => ({
            opportunity_faces: faces.map(([id]) => Number(id)),
            sale_value: Number(saleValue) || 1,
            ...extraParams,
        }));
    }

    /**
     * Unassign all the arts from the opportunity
     * @param opportunity_arts_dates_id_to_unassign : number - The art date to unassign
     * @param facesWithSaleValue : Record<number, number> - The faces with the sale value
     */
    private unassignArtToMultipleFaces(
        opportunity_arts_dates_id_to_unassign: number,
        facesWithSaleValue: Record<number, number | null>,

        opportunities_id: number
    ): Observable<ResponseI<any>> {
        const updateArtsAssigned$: Observable<ResponseI<any>>[] = [];

        Object.entries(facesWithSaleValue).forEach(([face, saleValue]) => {
            const faceArts = this.data.face_distribution.get(Number(face));

            if (!faceArts || faceArts.length === 0) {
                return;
            }

            if (isNull(saleValue)) {
                saleValue = faceArts.length - 1;
                return;
            }

            const distributed = this.distributeValueEquitably(saleValue, faceArts.length - 1);

            distributed.forEach((value, index) => {
                updateArtsAssigned$.push(
                    this.opportunitiesDistributionService.update(faceArts[index].id, {
                        sale_value: value,
                    })
                );
            });
        });

        if (updateArtsAssigned$.length > 2) {
            this.excesiveTimeAlert = true;
        }

        return sendObservablesInSequence(updateArtsAssigned$).pipe(
            switchMap(() => {
                return this.opportunitiesDistributionService.unassignArtToMultipleFaces(opportunities_id, {
                    opportunity_faces: Object.keys(facesWithSaleValue).map((faceId) => Number(faceId)),
                    opportunity_arts_dates_id_to_unassign,
                });
            })
        );
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }
}
