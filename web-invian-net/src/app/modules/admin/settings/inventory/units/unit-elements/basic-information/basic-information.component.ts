import { Clipboard } from '@angular/cdk/clipboard';
import { COMMA, ENTER } from '@angular/cdk/keycodes';
import { Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatBottomSheet, MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { MatButtonModule } from '@angular/material/button';
import { MatChipEditedEvent, MatChipInputEvent, MatChipsModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseConfirmationDialogComponent } from '@fuse/services/confirmation/dialog/dialog.component';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { UnitDevice } from '@modules/admin/settings/inventory/units/dialogs/unit-device-dialog/units-devices.model';
import { UnitsDevicesService } from '@modules/admin/settings/inventory/units/dialogs/unit-device-dialog/units-devices.service';
import { ChangeElementTypeSheetComponent } from '@modules/admin/settings/inventory/units/unit-elements/basic-information/change-element-type-sheet/change-element-type-sheet.component';
import { FullFilled, Unit, UnitElementType, UnitRequest } from '@modules/admin/settings/inventory/units/unit.model';
import { UnitsService } from '@modules/admin/settings/inventory/units/units.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { trimForm } from '@shared/functions/trimForm';
import { SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { BasicSelector } from '@shared/models/simple.model';
import { UnitIntegration } from '@shared/models/unit-integration.model';
import { CancelationService } from '@shared/services/cancelation.service';
import { IntegrationId } from '@shared/services/integrations/integrations.model';
import { get, isArray, isNumber } from 'lodash-es';
import { Observable, of, Subject, switchMap, takeUntil } from 'rxjs';

@Component({
    selector: 'unit-basic-information',
    templateUrl: './basic-information.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatChipsModule,
        MatProgressSpinnerModule,
        MatBottomSheetModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        TranslateModule,
        InvianValidationErrorPipe,
        InvianFormSelectFieldComponent,
    ],
})
export class BasicInformationComponent implements OnInit, OnDestroy {
    private onDestroy = new Subject<void>();
    private unitDevice: UnitDevice | null = null;
    private currentUnitElementType: UnitElementType | null = null;

    public formGroup!: FormGroup;
    public integrationFormGroup!: FormGroup;
    public unitIntegration: UnitIntegration | null = null;
    public readonly separatorKeysCodes = [ENTER, COMMA] as const;
    public loading = false;

    public locations: BasicSelector[] = [
        {
            value: 'outdoor',
            label: 'outdoor.label',
        },
        {
            value: 'indoor',
            label: 'indoor.label',
        },
    ];

    public typeElements: BasicSelector[] = [
        {
            value: 'digital',
            label: 'digital.label',
        },
        {
            value: 'mixed',
            label: 'mixed.label',
        },
        {
            value: 'static',
            label: 'static.label',
        },
    ];

    public unitTypesSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'units/types',
            params: {
                sort: { name: SortDirection.ASC },
                fields: ['id', 'name'],
                contains: { fields: ['name'] },
            },
        },
        dataSource: [],
    };

    public citySelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'l10n/cities',
            params: {
                sort: { name: SortDirection.ASC },
                fields: ['id', 'name'],
                contains: { fields: ['name'] },
            },
        },
        dataSource: [],
    };

    public scheduleSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: (row) => {
                switch (row?.type) {
                    case 'single':
                        return this.translateService.instant('simple.label');
                    case 'range':
                        return this.translateService.instant('range.label');
                }
            },
            disable: (row) => row?.type !== 'range',
            tooltip: (row) => (row?.type != 'range' ? this.translateService.instant('schedule.only_range_type') : null),
        },
        serviceParams: {
            route: 'schedules',
            params: {
                sort: { name: SortDirection.ASC },
                fields: ['id', 'name', 'type'],
                contains: { fields: ['name'] },
            },
        },
        dataSource: [],
    };

    public integrationSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'third_party.name',
        },
        serviceParams: {
            route: 'integrations',
            params: {
                fields: ['id', 'third_party'],
                contains: { fields: ['third_party.name'] },
                sort: { 'third_party.name': SortDirection.ASC },
                third_parties: [IntegrationId.FOURYOUSEE, IntegrationId.SPOTCHART],
            },
        },
        dataSource: [],
    };

    @Input() mode: 'create' | 'update' = 'create';
    @Input() unitId: number | null = null;

    @Output() isFullfilled = new EventEmitter<FullFilled>();

    /**
     * Constructor
     */
    constructor(
        private clipboard: Clipboard,
        private matDialog: MatDialog,
        private matBottomSheet: MatBottomSheet,
        private invianMessages: InvianMessagesService,
        private integrationService: UnitsService,
        private unitsService: UnitsService,
        private cancelationService: CancelationService,
        private unitsDevicesService: UnitsDevicesService,
        private translateService: TranslateService
    ) {
        this.formGroup = new FormGroup({
            name: new FormControl<string>('', Validators.required),
            types_units_id: new FormControl<number | null>(null, Validators.required),
            type_element: new FormControl<string | null>(null, Validators.required),
            location: new FormControl<string | null>(null, Validators.required),
            cities_id: new FormControl<number | null>(null, Validators.required),
            address: new FormControl<string>('', Validators.required),
            description: new FormControl<string>('', [Validators.minLength(3), Validators.maxLength(250)]),
            serial: new FormControl<string>(''),
            schedules_id: new FormControl<number | null>(null),
        });

        this.integrationFormGroup = new FormGroup({
            integration: new FormControl<number | null>(null),
            configurations: new FormControl<string[] | number[] | null>(null),
        });
    }

    ngOnInit(): void {
        this.formGroup.controls['serial'].disable();

        // Ajusta los validadores según el tipo de elemento seleccionado
        this.formGroup.controls['type_element'].valueChanges.subscribe((value: string | null) => {
            if (value === 'static') {
                this.formGroup.controls['schedules_id'].setValue(null);
                this.formGroup.controls['schedules_id'].clearValidators();
                this.formGroup.controls['schedules_id'].updateValueAndValidity();

                this.integrationFormGroup.controls['integration'].setValue(null);
                this.integrationFormGroup.controls['integration'].clearValidators();
                this.integrationFormGroup.controls['integration'].updateValueAndValidity();
            } else {
                this.formGroup.controls['schedules_id'].addValidators([Validators.required]);
                this.formGroup.controls['schedules_id'].updateValueAndValidity();
            }
        });

        this.integrationFormGroup.controls['integration'].valueChanges.subscribe((value: number | null) => {
            if (value) {
                this.integrationFormGroup.controls['configurations'].setValidators([Validators.required]);
            } else {
                this.integrationFormGroup.controls['configurations'].clearValidators();
                this.integrationFormGroup.controls['configurations'].updateValueAndValidity();
            }
        });

        // Is editing
        if (this.unitId) {
            this.getSelectedUnit();
        }
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get the unit data to edit
     */
    private getSelectedUnit(): void {
        // Ejecuta la subscripción para obtener la unidad seleccionada al obtenerla, crearla o editarla
        this.unitsService
            .getSelectedUnit()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data: Unit | null) => {
                if (data) {
                    this.patchUnit(data);
                }
            });
    }

    /**
     * Patch the form with the unit data values
     * @param unit : Unit to patch the form
     */
    private patchUnit(unit: Unit): void {
        this.formGroup.patchValue(unit);

        if (unit.type_unit) {
            this.formGroup.controls['types_units_id'].setValue(unit.type_unit.id);
            this.unitTypesSelectorConfig.dataSource = [unit.type_unit];
        }

        if (unit.city) {
            this.formGroup.controls['cities_id'].setValue(unit.city.id);
            this.citySelectorConfig.dataSource = [unit.city];
        }

        if (unit.type_element) {
            this.currentUnitElementType = unit.type_element;
        }

        if (unit.type_element === 'digital' || unit.type_element === 'mixed') {
            this.getUnitIntegration();
            this.getUnitDevices();
        }
    }

    /**
     * Get the integration of the unit
     * @param unitId : Id of the unit to get its integration
     */
    private getUnitIntegration(): void {
        const params = {
            units: this.unitId,
        };
        this.unitsService.getIntegrationsDevices(params).subscribe({
            next: (response) => {
                if (response.data?.length > 0) {
                    this.setUnitIntegration(response.data[0]);
                }
            },
        });
    }

    private getUnitDevices(): void {
        this.getUnitDevicesObs().subscribe();
    }

    /**
     * Get the serial number and schedule of the device of the unit
     * @param integrationId : Id of the integration selected
     */
    private getUnitDevicesObs(): Observable<ResponseI<UnitDevice[]>> {
        const params = {
            fields: ['id', 'name', 'serial', 'schedule'],
            unit: this.unitId,
        };
        return this.unitsDevicesService.getAll(params).pipe(
            switchMap((response) => {
                this.setUnitDevice(response.data);
                return of(response);
            })
        );
    }

    private setUnitDevice(unitDevice: UnitDevice[] | null): void {
        if (unitDevice && unitDevice?.length > 0) {
            this.unitDevice = unitDevice[0];
            this.unitsService.unitDevice = this.unitDevice;
            this.formGroup.controls['serial'].setValue(this.unitDevice?.serial);

            if (this.unitDevice?.schedule) {
                this.formGroup.controls['schedules_id'].setValue(this.unitDevice.schedule.id);
                this.scheduleSelectorConfig.dataSource = [this.unitDevice.schedule];
            }
        }
    }

    /**
     * Add the unit to the database
     * @param unit : Body of the request to create the unit
     * @param integrationId : Integration selected
     * @param emit : If true, emit the event to go to the next step
     */
    private addUnit(unit: UnitRequest): void {
        this.loading = true;

        this.unitsService.addUnit(removeNulls(unit)).subscribe({
            next: (response) => {
                this.loading = false;
                this.unitId = response.data.id;
                // Setea datos de la unidad luego de agregarla
                this.unitsService.setSelectedUnit(response.data);

                this.formGroup.enable();
                this.formGroup.controls['serial'].disable();
                this.formGroup.markAsPristine();

                if (unit.type_element !== 'static') {
                    this.getUnitDevicesObs().subscribe({
                        next: () => {
                            if (
                                this.unitDevice?.id &&
                                this.integrationFormGroup.get('integration')?.dirty &&
                                this.integrationFormGroup.get('integration')?.value
                            ) {
                                this.addUnitIntegration(
                                    this.unitDevice.id,
                                    this.integrationFormGroup.get('integration')?.value
                                );
                            }
                        },
                    });
                }

                this.isFullfilled.emit({
                    unitCreated: response.data,
                    start: true,
                });
            },
            error: () => {
                this.loading = false;
                this.formGroup.enable();
                this.formGroup.controls['serial'].disable();
            },
        });
    }

    /**
     * Edit the unit
     * @param unit : Body of the request to edit the unit
     * @param integration : Integration selected
     * @param emit : If true, emit the event to go to the next step
     */
    private editUnit(unit: UnitRequest): void {
        this.loading = true;

        if (this.integrationFormGroup.get('integration')?.dirty) {
            this.saveIntegration();
        }

        if (this.integrationFormGroup.get('configurations')?.dirty) {
            this.saveConfiguration();
        }

        if (!this.formGroup.dirty) return;

        // Validar si el tipo de elemento ha cambiado y el nuevo tipo no es mixed
        if (
            this.currentUnitElementType &&
            this.currentUnitElementType !== unit.type_element &&
            unit.type_element !== 'mixed'
        ) {
            this.matDialog
                .open(FuseConfirmationDialogComponent, {
                    autoFocus: false,
                    disableClose: false,
                    data: {
                        title: 'ensure_action.label',
                        template: [
                            {
                                label: 'strong',
                                text: 'element_type.change_warning.warning',
                            },
                            {
                                label: 'span',
                                text: 'element_type.change_warning.information',
                            },
                        ],
                        icon: {
                            show: true,
                            name: 'heroicons_outline:exclamation-triangle',
                            color: 'warning',
                        },
                        actions: {
                            confirm: { show: true, label: 'accept.label', color: 'primary' },
                            cancel: { show: true, label: 'cancel.label' },
                        },
                    },
                    panelClass: 'fuse-confirmation-dialog-panel',
                })
                .afterClosed()
                .subscribe((response) => {
                    if (response === 'confirmed') {
                        this.matBottomSheet
                            .open(ChangeElementTypeSheetComponent, {
                                autoFocus: false,
                                disableClose: true,
                                data: {
                                    unitId: this.unitId!,
                                    unit: unit,
                                },
                            })
                            .afterDismissed()
                            .subscribe((responseSheet) => {
                                if (responseSheet) {
                                    this.invianMessages.success(responseSheet.message);

                                    // Setea datos de la unidad luego de editarla
                                    this.unitsService.setSelectedUnit(responseSheet.data);
                                    this.formGroup.markAsPristine();

                                    this.isFullfilled.emit({
                                        unitCreated: response.data,
                                        start: true,
                                    });

                                    this.stopLoading(true);
                                } else {
                                    this.stopLoading(false);
                                }
                            });
                    } else {
                        this.stopLoading(false);
                    }
                });
        } else {
            this.updateUnit(unit);
        }
    }

    private updateUnit(unit: UnitRequest): void {
        this.unitsService.updateUnit(removeNulls(unit), this.unitId!).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);

                // Setea datos de la unidad luego de editarla
                this.unitsService.setSelectedUnit(response.data);
                this.formGroup.markAsPristine();

                this.isFullfilled.emit({
                    unitCreated: response.data,
                    start: true,
                });

                this.stopLoading(true);
            },
            error: () => {
                this.stopLoading(false);
            },
        });
    }

    /**
     * Save the integration selected
     * @param unitId : Id of the unit recently created
     * @param integrationId : Id of the integration selected
     */
    private saveIntegration(): void {
        // If the unit has a device, add the integration to the device. Editing
        this.loading = true;

        if (this.unitIntegration) {
            // If the unit has a device and the integration is null, delete the integration
            if (!this.integrationFormGroup.get('integration')?.value) {
                this.deleteUnitIntegration(this.unitIntegration.id);
                return;
            }

            // If the unit has a device and the integration is the same, stop loading
            if (this.integrationFormGroup.get('integration')?.value === this.unitIntegration?.integration.id) {
                this.stopLoading(true);
                return;
            }

            // If the unit has a device and the integration is different, delete the integration
            if (this.integrationFormGroup.get('integration')?.value !== this.unitIntegration?.integration.id) {
                this.deleteUnitIntegration(this.unitIntegration?.id);
            }
        }

        // If you don't have an integration or if it was just removed, add
        if (this.unitDevice?.id) {
            this.addUnitIntegration(this.unitDevice.id, this.integrationFormGroup.get('integration')?.value);
        } else {
            this.getUnitDevicesObs().subscribe({
                next: () => {
                    if (this.unitDevice?.id) {
                        this.addUnitIntegration(
                            this.unitDevice.id,
                            this.integrationFormGroup.get('integration')?.value
                        );
                    }
                },
            });
        }
    }

    /**
     * Delete the unit integration
     * @param unitIntegrationId : Id of the unit integration to delete
     */
    private deleteUnitIntegration(unitIntegrationId: number): void {
        this.integrationService.deleteIntegrationsDevices(unitIntegrationId).subscribe({
            next: (response) => {
                this.stopLoading(true);
                this.integrationFormGroup.controls['configurations'].setValue(null);
                this.integrationFormGroup.controls['integration'].setValue(null);
                this.unitIntegration = null;

                this.invianMessages.success(response.message);
            },
            error: () => {
                this.stopLoading(false);
            },
        });
    }

    /**
     * Add the integration to the device
     * @param units_devices_id : Id of the device of the unit
     * @param integrations_id : Id of the integration selected
     */
    private addUnitIntegration(units_devices_id: number, integrations_id: number): void {
        const params = {
            units_devices_id,
            integrations_id,
        };
        this.integrationService.addIntegrationsDevices(params).subscribe({
            next: (response) => {
                this.stopLoading(true);
                this.setUnitIntegration(response.data);

                this.invianMessages.success(response.message);
            },
        });
    }

    private setUnitIntegration(unitIntegration: UnitIntegration): void {
        this.unitIntegration = unitIntegration;
        this.integrationFormGroup.controls['integration'].setValue(unitIntegration.integration.id);

        if (unitIntegration.integration) {
            this.integrationSelectorConfig.dataSource = [unitIntegration.integration];
        }

        switch (unitIntegration.integration.third_party.id) {
            case IntegrationId.SPOTCHART:
                this.integrationFormGroup.controls['configurations'].setValue(
                    this.formatConfiguration(get(unitIntegration, 'configurations.routes', []))
                );
                break;
            case IntegrationId.FOURYOUSEE: // Smart_player
                this.integrationFormGroup.controls['configurations'].setValue(
                    this.formatConfiguration(get(unitIntegration, 'configurations.ports', []))
                );
                break;
        }
    }

    private saveConfiguration(): void {
        const thirdPartyId = this.unitIntegration?.integration?.third_party?.id;
        const unitIntegrationId = this.unitIntegration?.id;

        if (!thirdPartyId || !unitIntegrationId) return;

        const configurations: string[] | number[] = this.integrationFormGroup.controls['configurations'].value ?? [];

        this.loading = true;
        this.formGroup.disable();

        switch (thirdPartyId) {
            case IntegrationId.SPOTCHART: {
                const params = {
                    configurations: { routes: configurations as string[] },
                };
                this.unitsService.updateIntegrationsDevices(unitIntegrationId, params).subscribe({
                    next: (response) => {
                        this.stopLoading(true);
                        this.invianMessages.success(response.message);
                    },
                });
                break;
            }
            case IntegrationId.FOURYOUSEE: {
                const params = {
                    configurations: {
                        ports: configurations.map((port) => Number(port)).filter((port) => !isNaN(port)),
                    },
                };
                this.unitsService.updateIntegrationsDevices(unitIntegrationId, params).subscribe({
                    next: (response) => {
                        this.stopLoading(true);
                        this.invianMessages.success(response.message);
                    },
                });
                break;
            }
        }
    }

    /**
     * Stop loading, enable the form and disable some fields
     * @param success : If true, mark the form as pristine
     */
    private stopLoading(success: boolean): void {
        this.loading = false;
        this.formGroup.enable();
        this.integrationFormGroup.enable();
        this.formGroup.controls['serial'].disable();

        if (success) {
            this.formGroup.markAsPristine();
            this.integrationFormGroup.markAsPristine();
        }
    }

    private formatConfiguration(value: string | number | string[] | number[] | null | undefined): string[] | number[] {
        if (!value) return [];

        if (isArray(value)) {
            return value;
        }

        if (isNumber(value)) {
            return [value];
        }

        return value
            .split(',')
            .map((item: string) => item.trim())
            .filter((item: string) => item);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public addConfiguration(event: MatChipInputEvent): void {
        const value = (event.value ?? '')
            .split(',')
            .map((item: string) => item.trim())
            .filter((item: string) => item);

        // Add our fruit
        if (value) {
            let formControlValue = this.integrationFormGroup.controls['configurations'].value ?? [];
            formControlValue = formControlValue.concat(value);

            this.integrationFormGroup.controls['configurations'].setValue(formControlValue);

            this.integrationFormGroup.controls['configurations'].markAsDirty();
        }

        // Clear the input value
        event.chipInput!.clear();
    }

    public editConfiguration(configuration: string | number, event: MatChipEditedEvent): void {
        const value = event.value.trim();

        // Remove fruit if it no longer has a name
        if (!value) {
            this.removeConfiguration(configuration);
            return;
        }

        const configurationArray = this.integrationFormGroup.controls['configurations'].value ?? [];

        // Edit existing fruit
        const index = configurationArray.indexOf(configuration);

        if (index >= 0) {
            configurationArray[index] = value;
            this.integrationFormGroup.controls['configurations'].setValue(configurationArray);
            this.integrationFormGroup.controls['configurations'].markAsDirty();
        }
    }

    public removeConfiguration(configuration: string | number): void {
        const configurationArray = this.integrationFormGroup.controls['configurations'].value ?? [];

        const index = configurationArray.indexOf(configuration);

        if (index >= 0) {
            configurationArray.splice(index, 1);

            this.integrationFormGroup.controls['configurations'].setValue(configurationArray);
            this.integrationFormGroup.controls['configurations'].markAsDirty();
        }
    }

    /**
     * Emit the event to cancel the creation or the edition
     */
    public onCancelOrGoBack(): void {
        this.cancelationService
            .onCancel(
                this.mode === 'update' || isNumber(this.unitId),
                this.formGroup.dirty,
                '/settings/inventory/units',
                () => {
                    this.getSelectedUnit();
                }
            )
            .subscribe((markAsPristine: boolean) => {
                if (markAsPristine) {
                    this.formGroup.markAsPristine();
                }
            });
    }

    /**
     * Save the unit recently edited or create the unit and go to the next step
     * @param emit : If true, emit the event to go to the next step
     */
    public onSaveOrGoForward(): void {
        if (
            (this.formGroup.invalid && this.integrationFormGroup.invalid) ||
            (!this.formGroup.dirty && !this.integrationFormGroup.dirty) ||
            this.loading
        ) {
            return;
        }

        trimForm(this.formGroup);
        this.formGroup.disable();
        this.integrationFormGroup.disable();

        const requestBody: UnitRequest = {
            name: this.formGroup.get('name')?.value,
            description: this.formGroup.get('description')?.value,
            cities_id: this.formGroup.get('cities_id')?.value,
            address: this.formGroup.get('address')?.value,
            type_element: this.formGroup.get('type_element')?.value,
            types_units_id: this.formGroup.get('types_units_id')?.value,
            location: this.formGroup.get('location')?.value,
            schedules_id: this.formGroup.get('schedules_id')?.value,
        };

        if (this.unitId) {
            // Save edition
            this.editUnit(requestBody);
        } else {
            // Created the unit and Go to next step
            this.addUnit(requestBody);
        }
    }

    public copyToClipboard(): void {
        this.clipboard.copy(this.formGroup.get('serial')?.value ?? '');
        this.invianMessages.success('copy_to_clipboard.copied');
    }
}
