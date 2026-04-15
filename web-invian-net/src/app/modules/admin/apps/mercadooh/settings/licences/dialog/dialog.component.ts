import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianValidators } from '@invian/validators/validators';
import { MercadoohService } from '@modules/admin/apps/mercadooh/mercadooh.service';
import { MercadoohLicence } from '@modules/admin/apps/mercadooh/settings/licences/licences.model';
import { LicencesService } from '@modules/admin/apps/mercadooh/settings/licences/licences.service';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { Tag } from '@modules/admin/settings/inventory/tags/tags.models';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { InvianCloseDialog } from '@shared/functions/close-dialog';
import { trimForm } from '@shared/functions/trimForm';
import { ClientSettings } from '@shared/models/client-settings.models';
import { SortDirection } from '@shared/models/query-params';
import { ProfileService } from '@shared/services/profile.service';
import { map } from 'lodash-es';

interface DialogData {
    face?: Face | null;
    licence?: MercadoohLicence | null;
}

interface TagI extends Tag {
    selected?: boolean;
}

@Component({
    selector: 'app-dialog',
    templateUrl: './dialog.component.html',
    imports: [
        MatTabsModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatCheckboxModule,
        MatButtonModule,
        MatTooltipModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
        InvianValidationErrorPipe,
    ],
})
export class DialogComponent extends InvianCloseDialog<DialogComponent> implements OnInit {
    private loading = {
        unitTypes: false,
        aspectRatios: false,
        schedules: false,
        tags: false,
    };

    public clientSettings?: ClientSettings;
    public tags: TagI[] = [];
    public formGroup!: FormGroup;

    public selectorUnitTypes: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row) => {
                return (
                    row.name + (row.locations && row.locations.length > 0 ? ' (' + row.locations?.join(', ') + ')' : '')
                );
            },
            captions: 'description',
            disable: (row) => {
                return (
                    row.locations &&
                    row.locations.length > 0 &&
                    (this.data?.face || this.data?.licence) &&
                    !row.locations.includes(this.data.face?.unit?.location || this.data.licence?.unit.location)
                );
            },
            tooltip: (row) => {
                return row.locations &&
                    row.locations.length > 0 &&
                    (this.data?.face || this.data?.licence) &&
                    !row.locations.includes(this.data.face?.unit?.location || this.data.licence?.unit.location)
                    ? this.translateService.instant('unit_type.different_location')
                    : null;
            },
        },
        serviceParams: {
            route: 'mercadooh/unit_types',
            params: {
                fields: ['id', 'name', 'description', 'locations', 'translation_keys'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: false,
            },
        },
        dataSource: [],
    };

    public selectorAspectRatios: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row) => `${row.width}:${row.height}`,
        },
        serviceParams: {
            route: 'mercadooh/aspect_ratios',
            params: {
                fields: ['id', 'width', 'height'],
                contains: { fields: ['width', 'height'] },
                sort: { width: SortDirection.ASC },
                paginate: false,
            },
        },
        dataSource: [],
    };

    public selectorSchedule: SelectorConfig = {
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
                fields: ['id', 'name', 'type', 'description'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: false,
            },
        },
        dataSource: [],
    };

    /**
     * constructor
     */
    constructor(
        private matDialogRef: MatDialogRef<DialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: DialogData | null,
        private translateService: TranslateService,
        private licenceService: LicencesService,
        private mercadoohService: MercadoohService,
        private profileService: ProfileService
    ) {
        super();
        this.formInit();
    }

    ngOnInit(): void {
        this.getSetting();
        this.getTags();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            name: new FormControl<string | null>(null, [Validators.required, Validators.maxLength(255)]),
            address: new FormControl<string | null>(null, [Validators.required, Validators.maxLength(255)]),
            unit_types_id: new FormControl<number | null>(null, [Validators.required]),
            aspect_ratios_id: new FormControl<number | null>(null, [Validators.required]),
            schedules_id: new FormControl<number | null>(null, [Validators.required]),

            options: new FormGroup({
                total_faces: new FormControl<number>(0, [
                    Validators.required,
                    InvianValidators.isInteger,
                    Validators.min(1),
                    InvianValidators.maxInteger(8),
                ]),
                guaranteed_reproductions: new FormControl(0, [
                    Validators.required,
                    InvianValidators.isInteger,
                    Validators.min(1),
                    InvianValidators.maxInteger(8),
                ]),
                duration_in_seconds: new FormControl<number>(0, [
                    Validators.required,
                    InvianValidators.isInteger,
                    Validators.min(1),
                    InvianValidators.maxInteger(3),
                ]),
                impacts_per_day: new FormControl<number>(0, [
                    Validators.required,
                    InvianValidators.isInteger,
                    Validators.min(1),
                    InvianValidators.maxInteger(8),
                ]),
                minimum_purchase: new FormControl<number>(0, [
                    Validators.required,
                    InvianValidators.isInteger,
                    Validators.min(1),
                    InvianValidators.maxInteger(8),
                ]),
            }),

            costs: new FormGroup({
                per_impressions: new FormControl<number>(0, [
                    Validators.required,
                    InvianValidators.greaterThan(0),
                    InvianValidators.maxInteger(6),
                    InvianValidators.maxDecimal(4),
                ]),
                per_day: new FormControl<number>(0, [
                    Validators.required,
                    InvianValidators.greaterThan(0),
                    InvianValidators.maxInteger(6),
                    InvianValidators.maxDecimal(4),
                ]),
                per_reproductions: new FormControl<number>(0, [
                    Validators.required,
                    InvianValidators.greaterThan(0),
                    InvianValidators.maxInteger(6),
                    InvianValidators.maxDecimal(4),
                ]),
            }),
            tags: new FormControl(null, [Validators.nullValidator, Validators.required]),
        });

        if (this.data?.licence) {
            this.setForm();
        }

        this.onBeforeClose();
    }

    private setForm(): void {
        this.formGroup.setValue({
            name: this.data?.licence?.name,
            address: this.data?.licence?.address,
            unit_types_id: this.data?.licence?.unit_type.id,
            aspect_ratios_id: this.data?.licence?.aspect_ratio.id,
            schedules_id: this.data?.licence?.schedule.id,
            options: {
                total_faces: this.data?.licence?.options.total_faces,
                guaranteed_reproductions: this.data?.licence?.options.guaranteed_reproductions,
                duration_in_seconds: this.data?.licence?.options.duration_in_seconds,
                impacts_per_day: this.data?.licence?.options.impacts_per_day,
                minimum_purchase: this.data?.licence?.options.minimum_purchase,
            },
            costs: {
                per_impressions: this.data?.licence?.costs.per_impressions,
                per_day: this.data?.licence?.costs.per_day,
                per_reproductions: this.data?.licence?.costs.per_reproductions,
            },
            tags: null,
        });

        if (this.data?.licence?.aspect_ratio) {
            this.selectorAspectRatios.dataSource = [this.data.licence.aspect_ratio];
        }

        if (this.data?.licence?.schedule) {
            this.selectorSchedule.dataSource = [this.data.licence.schedule];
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

    /**
     * Get clients settings to get the currency
     */
    private getSetting(): void {
        this.profileService.profile$.subscribe({
            next: (profile) => {
                if (profile.client?.settings) {
                    this.clientSettings = profile.client.settings;
                }
            },
        });
    }

    /**
     * Get tags to fill the tags selector
     */
    private getTags(): void {
        this.loading.tags = true;
        const params = {
            sort: { name: SortDirection.ASC },
            paginate: false,
        };
        this.mercadoohService.getTags<Tag[]>(params).subscribe({
            next: (response) => {
                this.loading.tags = false;
                this.tags = response.data;
                if (this.data?.licence?.id) this.getLicenceInfo(this.data?.licence?.id);
            },
            error: () => {
                this.loading.tags = false;
            },
        });
    }

    /**
     * Get information about a licence
     * @param licenceId : number - The licence id
     */
    private getLicenceInfo(licenceId: number): void {
        const params = {
            licences: licenceId,
        };

        this.licenceService.getLicencesTags(params).subscribe({
            next: (response) => {
                const selectedTagsIdsList: number[] = map(response.data, 'tag.id');

                this.tags.forEach((tag) => {
                    selectedTagsIdsList.forEach((selectedTagId) => {
                        if (tag.id === selectedTagId) tag.selected = true;
                    });
                });
                this.formGroup.get('tags')?.setValue(selectedTagsIdsList);
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Close dialog
     */
    public onCloseDialog(): void {
        this.closeDialog(this.formGroup);
    }

    public get costControls() {
        return (this.formGroup.controls['costs'] as FormGroup).controls;
    }

    public get optionsControls() {
        return (this.formGroup.controls['options'] as FormGroup).controls;
    }

    /**
     * Calculates the cost per day, cost per reproductions and cost per impressions based on the inputs
     * @param input : string - The input that triggered the function
     * @returns void
     */
    public onCalculateValues(input: string): void {
        const guaranteedReproductions = this.optionsControls['guaranteed_reproductions'].value ?? 0;
        const impactsPerDay = this.optionsControls['impacts_per_day'].value ?? 0;

        if (input === 'reproductions' || input === 'impacts' || input === 'cpm') {
            let costPerDay = 0;
            let costPerReproductions = 0;
            const costPerImpressions = this.costControls['per_impressions'].value ?? 0;

            if (guaranteedReproductions > 0 && impactsPerDay > 0 && costPerImpressions > 0) {
                costPerDay = Number(((impactsPerDay * costPerImpressions) / 1000).toFixed(2));
                costPerReproductions = Number(((1000 * costPerDay) / guaranteedReproductions).toFixed(2));
            }

            this.costControls['per_day'].setValue(costPerDay);
            this.costControls['per_reproductions'].setValue(costPerReproductions);
        }

        if (input === 'cpd') {
            let costPerImpressions = 0;
            let costPerReproductions = 0;

            const costPerDay = this.costControls['per_day'].value ?? 0;

            if (guaranteedReproductions > 0 && impactsPerDay > 0 && costPerDay > 0) {
                costPerImpressions = Number(((costPerDay * 1000) / impactsPerDay).toFixed(2));
                costPerReproductions = Number(((1000 * costPerDay) / guaranteedReproductions).toFixed(2));
            }

            this.costControls['per_impressions'].setValue(costPerImpressions);
            this.costControls['per_reproductions'].setValue(costPerReproductions);
        }

        if (input === 'cpr') {
            let costPerImpressions = 0;
            let costPerDay = 0;
            const costPerReproductions = this.costControls['per_reproductions'].value ?? 0;

            if (guaranteedReproductions > 0 && impactsPerDay > 0 && costPerReproductions > 0) {
                costPerDay = Number(((costPerReproductions * guaranteedReproductions) / 1000).toFixed(2));
                costPerImpressions = Number(((costPerDay * 1000) / impactsPerDay).toFixed(2));
            }

            this.costControls['per_impressions'].setValue(costPerImpressions);
            this.costControls['per_day'].setValue(costPerDay);
        }
    }

    /**
     * Fill the array of selected tags
     */
    public setTagSelected(id: number | undefined, value: boolean): void {
        if (!id) {
            return;
        }

        let tags: number[] = this.formGroup.controls['tags'].value || [];

        if (value) {
            // Add tag
            tags.push(id);
        } else {
            // Remove tag
            tags = tags.filter((item) => item !== id);
        }
        this.formGroup.markAsDirty();
        this.formGroup.controls['tags'].setValue(tags);
    }

    /**
     * Handle the save event, close the dialog sending the information filled
     */
    public save(): void {
        if (!this.formGroup.dirty || this.formGroup.invalid) {
            return;
        }
        trimForm(this.formGroup);
        this.matDialogRef.close(this.formGroup.value);
    }
}
