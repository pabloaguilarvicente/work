/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, Inject } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { PlaylistSortType } from '@modules/admin/apps/smart_player/settings/general/general/general.model';
import { Layout } from '@modules/admin/apps/smart_player/settings/layouts/layouts.model';
import { ConfigurationsComponent } from '@modules/admin/apps/smart_player/settings/licences/dialogs/settings-dialog/configurations/configurations.component';
import { LayoutsComponent } from '@modules/admin/apps/smart_player/settings/licences/dialogs/settings-dialog/layouts/layouts.component';
import { LicenceLayout } from '@modules/admin/apps/smart_player/settings/licences/dialogs/settings-dialog/layouts/layouts.model';
import { LicencesLayoutsService } from '@modules/admin/apps/smart_player/settings/licences/dialogs/settings-dialog/layouts/layouts.service';
import { SmartPlayerLicence } from '@modules/admin/apps/smart_player/settings/licences/licences.model';
import { LicencesService } from '@modules/admin/apps/smart_player/settings/licences/licences.service';
import { Schedule } from '@modules/admin/settings/general/schedules/schedules.model';
import { Unit } from '@modules/admin/settings/inventory/units/unit.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { InvianCloseDialog } from '@shared/functions/close-dialog';
import { SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { UnitDeviceDisplay, UnitDeviceDisplayToLicence } from '@shared/models/unit-device-display.model';
import { UnitDeviceFace } from '@shared/models/unit-device-face.model';
import { Observable, forkJoin } from 'rxjs';

interface DialogData {
    unit: Unit;
    schedule: Schedule;
    licence?: SmartPlayerLicence;
    device?: UnitDeviceFace;
}

@Component({
    selector: 'app-settings-dialog',
    templateUrl: './settings-dialog.component.html',
    imports: [
        MatButtonModule,
        MatDialogModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
        ConfigurationsComponent,
        LayoutsComponent,
    ],
})
export class SettignsDialogComponent extends InvianCloseDialog<SettignsDialogComponent> {
    public licenceFormGroup!: FormGroup;
    public fastPositionPlayerControl = new FormControl<string | null>(
        { value: null, disabled: true },
        Validators.required
    );
    public personalizeScreenPositionControl = new FormControl<boolean>({ value: false, disabled: true });
    public layoutFormGroup!: FormGroup;
    public selectedDisplay?: UnitDeviceDisplay;
    public licenceLayout?: LicenceLayout;
    public selectedLayout?: Layout;

    public playlistSortTypeSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'description',
        },
        dataSource: [
            {
                id: 'ooh',
                name: 'playlist_sort_type.ooh.label',
                description: 'playlist_sort_type.ooh.details',
            },
            {
                id: 'retail',
                name: 'playlist_sort_type.retail.label',
                description: 'playlist_sort_type.retail.details',
            },
            {
                id: 'campaigns',
                name: 'playlist_sort_type.campaigns.label',
                description: 'playlist_sort_type.campaigns.details',
            },
        ],
    };

    public displaysSelectorConfig: SelectorConfig<UnitDeviceDisplay> = {
        fieldConfig: {
            value: 'index',
            labels: (row) => {
                return `${this.translateService.instant('display.label')} ${row?.index} (${row?.width}x${row?.height}px)`;
            },
        },
        serviceParams: {
            route: 'units/devices/displays',
            params: {
                sort: { created_at: SortDirection.DESC },
                fields: [],
                contains: { fields: ['unit.name'] },
                units: this.data.unit.id,
            },
        },
        dataSource: [],
    };

    public loading = {
        layout: false,
        save: false,
    };

    /**
     * Constructor
     */
    constructor(
        private matDialogRef: MatDialogRef<SettignsDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: DialogData,
        private translateService: TranslateService,
        private licencesLayoutsService: LicencesLayoutsService,
        private licenceService: LicencesService,
        private invianMessages: InvianMessagesService
    ) {
        super();
        this.initForm();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private initForm(): void {
        this.licenceFormGroup = new FormGroup({
            display_index: new FormControl<number | null>(null, Validators.required),
            playlist_sort_type: new FormControl<PlaylistSortType>('ooh', Validators.required),
            dimension: new FormGroup({
                width: new FormControl<number | null>({ value: null, disabled: true }, [
                    Validators.min(0),
                    Validators.required,
                ]),
                height: new FormControl<number | null>({ value: null, disabled: true }, [
                    Validators.min(0),
                    Validators.required,
                ]),
            }),
            screen_position: new FormGroup({
                x: new FormControl<number | null>({ value: null, disabled: true }, [
                    Validators.min(0),
                    Validators.required,
                ]),
                y: new FormControl<number | null>({ value: null, disabled: true }, [
                    Validators.min(0),
                    Validators.required,
                ]),
            }),
            default_art_id: new FormControl<number | null>({ value: null, disabled: true }, Validators.required),
        });

        this.layoutFormGroup = new FormGroup({
            layouts_id: new FormControl<number | null>({ value: null, disabled: true }, this.layoutValidator(this)),
        });

        this.licenceFormGroup.get('dimension')?.valueChanges.subscribe(() => {
            this.layoutFormGroup.get('layouts_id')?.markAsTouched();
            this.layoutFormGroup.get('layouts_id')?.updateValueAndValidity();
        });

        if (this.data.licence) {
            this.setForm();
            this.disableForms(false);
        }

        this.onBeforeClose();
    }

    private setForm(): void {
        if (!this.data.licence) return;

        this.licenceFormGroup.setValue({
            display_index: this.data.licence.device.display?.index ?? null,
            playlist_sort_type: this.data.licence.playlist_sort_type ?? 'ooh',
            dimension: {
                width: this.data.licence.dimension.width ?? null,
                height: this.data.licence.dimension.height ?? null,
            },
            screen_position: {
                x: this.data.licence.screen_position.x ?? null,
                y: this.data.licence.screen_position.y ?? null,
            },
            default_art_id: this.data.licence.default_art.id ?? null,
        });

        if (this.data.licence.unit && this.data.licence.device && this.data.licence.device.display) {
            this.selectedDisplay = new UnitDeviceDisplayToLicence(
                this.data.licence.unit,
                this.data.licence.device,
                this.data.licence.device.display
            );
            this.displaysSelectorConfig.dataSource = [this.selectedDisplay];
        }

        this.getLicenceLayout();
    }

    private getLicenceLayout(): void {
        if (!this.data.licence) return;

        this.loading.layout = true;

        const params = {
            licences: this.data.licence.id,
        };

        this.licencesLayoutsService.all(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    this.setLicenceLayout(response.data[0]);
                }

                this.loading.layout = false;
            },
            error: () => {
                this.loading.layout = false;
            },
        });
    }

    private setLicenceLayout(data: LicenceLayout): void {
        this.licenceLayout = data;
        this.selectedLayout = data.layout;

        if (data.layout) {
            this.layoutFormGroup.get('layouts_id')?.setValue(data.layout.id);
        }
    }

    /**
     * Subscription at closing
     */
    private onBeforeClose(): void {
        this.beforeClose().subscribe(() => {
            this.onCloseDialog();
        });
    }

    private createLicence(): void {
        if (!this.data.device) return;

        this.loading.save = true;
        this.disableForms(true);

        const params = {
            ...this.licenceFormGroup.getRawValue(),
            devices_faces_id: this.data.device.id,
        };

        this.licenceService.assign(params).subscribe({
            next: (response) => {
                if (this.layoutFormGroup.get('layouts_id')?.value) {
                    this.data.licence = response.data;
                    this.createLicenceLayout();
                } else {
                    this.invianMessages.success(response.message);
                    this.matDialogRef.close(true);
                }
            },
            error: () => {
                this.loading.save = false;
                this.disableForms(false);
            },
        });
    }

    private createLicenceLayout(): void {
        if (!this.data.licence) return;

        this.createLicenceLayoutObservable().subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.matDialogRef.close(true);
            },
            error: () => {
                this.matDialogRef.close(true);
            },
        });
    }

    private createLicenceLayoutObservable(): Observable<ResponseI> {
        const params = {
            licences_id: this.data.licence!.id,
            layouts_id: this.layoutFormGroup.get('layouts_id')?.value,
        };

        return this.licencesLayoutsService.create(params);
    }

    private updateLicenceObservable(): Observable<ResponseI> {
        const params = {
            display_index: this.licenceFormGroup.get('display_index')?.value,
            playlist_sort_type: this.licenceFormGroup.get('playlist_sort_type')?.value,
            screen_position: this.licenceFormGroup.get('screen_position')?.value,
            dimension: this.licenceFormGroup.get('dimension')?.value,
            default_art_id: this.licenceFormGroup.get('default_art_id')?.value,
        };

        return this.licenceService.editLicence(this.data.licence!.id, params);
    }

    private updateLicenceLayoutObservable(): Observable<ResponseI> {
        const params = {
            layouts_id: this.layoutFormGroup.get('layouts_id')?.value,
        };

        return this.licencesLayoutsService.update(this.licenceLayout!.id, params);
    }

    private layoutValidator(context: any): ValidatorFn | null {
        return (control: AbstractControl): ValidationErrors | null => {
            if (!control.value) return null;

            const configurationDimension = context.licenceFormGroup.get('dimension')?.value;
            const selectedLayout = context.selectedLayout;

            if (!selectedLayout || !configurationDimension) return null;

            switch (selectedLayout.align) {
                case 'bottom':
                case 'top':
                    if (selectedLayout.size > configurationDimension.height) {
                        return { overflow: true };
                    }
                    break;
                case 'right':
                case 'left':
                    if (selectedLayout.size > configurationDimension.width) {
                        return { overflow: true };
                    }
                    break;
            }

            return null;
        };
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get disableSubmitButton(): boolean {
        return (
            !(this.licenceFormGroup.dirty || this.layoutFormGroup.dirty) ||
            this.licenceFormGroup.invalid ||
            this.fastPositionPlayerControl.invalid ||
            this.layoutFormGroup.invalid ||
            this.loading.save
        );
    }

    public disableForms(disabled: boolean): void {
        if (disabled) {
            this.licenceFormGroup.disable();
            this.fastPositionPlayerControl.disable();
            this.personalizeScreenPositionControl.disable();
            this.layoutFormGroup.disable();
        } else {
            this.licenceFormGroup.enable();
            this.personalizeScreenPositionControl.enable();
            if (this.personalizeScreenPositionControl.value === false) {
                this.fastPositionPlayerControl.enable();
                this.licenceFormGroup.get('screen_position')?.disable();
            }
            this.layoutFormGroup.enable();
        }
    }

    /**
     * Close dialog
     */
    public onCloseDialog(): void {
        this.closeDialog([this.licenceFormGroup, this.layoutFormGroup]);
    }

    public save(): void {
        if (this.disableSubmitButton) return;

        if (this.data.licence) {
            const observables = [];

            if (this.licenceFormGroup.dirty && !this.licenceFormGroup.invalid) {
                observables.push(this.updateLicenceObservable());
            }

            if (this.layoutFormGroup.dirty && !this.layoutFormGroup.invalid) {
                if (!this.licenceLayout) {
                    if (this.layoutFormGroup.get('layouts_id')?.value) {
                        observables.push(this.createLicenceLayoutObservable());
                    }
                } else {
                    if (!this.layoutFormGroup.get('layouts_id')?.value) {
                        observables.push(this.licencesLayoutsService.delete(this.licenceLayout.id));
                    } else if (this.layoutFormGroup.get('layouts_id')?.value !== this.licenceLayout?.layout.id) {
                        observables.push(this.updateLicenceLayoutObservable());
                    }
                }
            }

            if (observables.length > 0) {
                this.loading.save = true;
                this.disableForms(true);

                forkJoin(observables).subscribe({
                    next: (response) => {
                        this.invianMessages.success(response[0].message);
                        this.matDialogRef.close(true);
                    },
                    error: () => {
                        this.loading.save = false;
                        this.disableForms(false);
                    },
                });
            } else {
                this.matDialogRef.close();
            }
        } else {
            this.createLicence();
        }
    }
}
