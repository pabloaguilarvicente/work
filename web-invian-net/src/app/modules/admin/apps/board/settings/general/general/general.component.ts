import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSliderModule } from '@angular/material/slider';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { Currencies } from '@invian/pipes/currencies/currencies.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { BoardSettings, BoardSettingsOptions } from '@modules/admin/apps/board/settings/general/board-general';
import { BoardGeneralService } from '@modules/admin/apps/board/settings/general/general.service';
import { QualityTypes } from '@modules/admin/apps/pop/settings/general/general.model';
import { TranslateModule } from '@ngx-translate/core';
import { trimForm } from '@shared/functions/trimForm';
import { SortDirection } from '@shared/models/query-params';
import { isArray, set } from 'lodash-es';

@Component({
    selector: 'board-general-general',
    templateUrl: './general.component.html',
    imports: [
        MatButtonModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatSliderModule,
        MatSlideToggleModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
    ],
})
export class BoardSettingsGeneralComponent implements OnInit {
    public formGroup!: FormGroup;
    private settings?: BoardSettings;

    public currencyCode = Currencies.getCurrency();

    public operationTypeSelector: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'description',
        },
        serviceParams: {
            route: 'types/operations',
            params: {
                fields: ['id', 'name', 'description'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: false,
            },
        },
    };

    public qualityTypes: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        dataSource: [
            {
                id: 'low',
                name: 'low.label',
            },
            {
                id: 'medium',
                name: 'medium.label',
            },
            {
                id: 'high',
                name: 'high.label',
            },
            {
                id: 'original',
                name: 'original.label',
            },
        ],
    };

    public formatLabel = (value: number): string => {
        return `${value}%`;
    };

    /**
     * constructor
     */
    constructor(
        private invianMessages: InvianMessagesService,
        private boardGeneralService: BoardGeneralService
    ) {
        this.formInit();
    }

    ngOnInit(): void {
        this.getSettings();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     *  Form init
     */
    private formInit(): void {
        this.formGroup = new FormGroup({
            exclude_availability: new FormControl<number[] | null>(null, Validators.required),
            is_verified: new FormControl<boolean>(false),
            show_image_timestamp: new FormControl<boolean>(true),
            targets_executives_sales: new FormGroup({
                name: new FormControl<string | null>(null, Validators.required),
                description: new FormControl<string | null>(null),
                limit_amount: new FormControl<number | null>(null, Validators.required),
            }),
            targets_units_types: new FormGroup({
                value: new FormControl<number | null>(0, Validators.required),
            }),
            quality: new FormGroup({
                mobile: new FormGroup({
                    image: new FormControl<QualityTypes | null>(null, Validators.required),
                }),
                web: new FormGroup({
                    image: new FormControl<QualityTypes | null>(null, Validators.required),
                }),
                desktop: new FormGroup({
                    image: new FormControl<QualityTypes | null>(null, Validators.required),
                }),
            }),
        });
    }

    /**
     * Set Settings
     */
    private setSettings(): void {
        if (this.settings?.options && isArray(this.settings?.options)) {
            this.settings.options = {} as BoardSettingsOptions;
        }

        if (this.settings?.options) {
            this.formGroup.patchValue(this.settings.options);
        }

        this.formGroup.enable();
        this.formGroup.markAsPristine();
    }

    /**
     * Edit Settings
     */
    private updateSetting(): void {
        this.formGroup.disable();

        if (!this.settings) {
            this.formGroup.enable();
            return;
        }

        const options: BoardSettingsOptions = this.formGroup.getRawValue();

        this.settings = set(this.settings, 'options', options);

        const params = {
            options: this.settings?.options,
        };

        this.boardGeneralService.updateSettings(this.settings.id, params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.getSettings();
                this.formGroup.markAsPristine();
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get formControls() {
        return this.formGroup.controls;
    }

    /**
     * Get Settings
     */
    public getSettings(): void {
        this.formGroup.disable();
        this.boardGeneralService.getSettings().subscribe({
            next: (response) => {
                if (response.data?.length > 0) {
                    this.settings = response.data[0];
                    this.setSettings();
                }
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    /**
     * Submit Changes
     */
    public submit(): void {
        trimForm(this.formGroup);
        this.updateSetting();
    }

    public isFieldRequired(fieldPath: string): boolean {
        const control = this.formGroup.get(fieldPath);
        return control ? control.hasValidator(Validators.required) : false;
    }
}
