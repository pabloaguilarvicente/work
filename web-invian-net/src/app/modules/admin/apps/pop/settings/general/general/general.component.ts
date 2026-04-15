import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import {
    DateVisualizationTypes,
    Options,
    QualityTypes,
    ViiaPopSettings,
} from '@modules/admin/apps/pop/settings/general/general.model';
import { GeneralSettingsPopService } from '@modules/admin/apps/pop/settings/general/general.service';
import { TranslateModule } from '@ngx-translate/core';
import { trimForm } from '@shared/functions/trimForm';
import { SortDirection } from '@shared/models/query-params';
import { isArray, set } from 'lodash-es';

@Component({
    selector: 'pop-settings-general',
    templateUrl: 'general.component.html',
    imports: [
        ReactiveFormsModule,
        MatInputModule,
        MatButtonModule,
        MatFormFieldModule,
        MatSlideToggleModule,
        MatProgressSpinnerModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
    ],
})
export class GeneralComponent implements OnInit {
    public formGroup!: FormGroup;
    private settings?: ViiaPopSettings;

    public defaultInstructions: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'instructions',
            params: {
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: false,
            },
        },
    };

    public visualizationTypes: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        dataSource: [
            {
                id: 'timestamp',
                name: 'timestamp.label',
            },
            {
                id: 'date',
                name: 'date.label',
            },
        ],
    };

    public proofAnimateTypes: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        dataSource: [
            {
                id: 'circular',
                name: 'circular.label',
            },
            {
                id: 'static',
                name: 'static.label',
            },
        ],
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

    /**
     * constructor
     */
    constructor(
        private invianMessages: InvianMessagesService,
        private generalSettingsPopService: GeneralSettingsPopService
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
            default_instructions_id: new FormControl<number | null>(null),
            files_lifetime_days: new FormControl<number | null>({ value: null, disabled: true }),
            proof_animate_type: new FormControl<string | null>('circular'),
            watermark: new FormGroup({
                desktop: new FormGroup({
                    enabled: new FormControl<boolean>(true),
                    type: new FormControl<DateVisualizationTypes>('timestamp'),
                }),
                mobile: new FormGroup({
                    enabled: new FormControl<boolean>(true),
                    type: new FormControl<DateVisualizationTypes>('timestamp'),
                }),
                web: new FormGroup({
                    enabled: new FormControl<boolean>(true),
                    type: new FormControl<DateVisualizationTypes>('timestamp'),
                }),
            }),
            quality: new FormGroup({
                mobile: new FormGroup({
                    image: new FormControl<QualityTypes | null>(null),
                    video: new FormControl<QualityTypes | null>(null),
                }),
                web: new FormGroup({
                    image: new FormControl<QualityTypes | null>(null),
                    video: new FormControl<QualityTypes | null>(null),
                }),
            }),
        });
    }

    /**
     * Set Settings
     */
    private setSettings(): void {
        if (this.settings?.options && isArray(this.settings?.options)) {
            this.settings.options = {} as Options;
        }

        if (this.settings?.options) {
            this.formGroup.patchValue(this.settings.options);
        }

        this.formGroup.enable();
        this.formGroup.controls['files_lifetime_days'].disable();
        this.formGroup.markAsPristine();
    }

    /**
     * Edit Settings
     */
    private updateSetting(): void {
        this.formGroup.disable();

        if (!this.settings) {
            return;
        }

        this.settings = set(this.settings, 'options', this.formGroup.getRawValue());

        const params = {
            options: this.settings?.options,
        };

        this.generalSettingsPopService.updateSetting<ViiaPopSettings>(this.settings.id, params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.getSettings();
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
        this.generalSettingsPopService.getSettings<ViiaPopSettings[]>().subscribe({
            next: (response) => {
                if (response.data?.length > 0) {
                    this.settings = response.data[0];

                    this.setSettings();
                }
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
}
