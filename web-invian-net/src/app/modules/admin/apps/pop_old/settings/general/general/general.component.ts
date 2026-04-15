import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import {
    Options,
    Popv1Settings,
    QualityTypes,
} from '@modules/admin/apps/pop_old/settings/general/general/general.model';
import { GeneralService } from '@modules/admin/apps/pop_old/settings/general/general/general.service';
import { TranslateModule } from '@ngx-translate/core';
import { trimForm } from '@shared/functions/trimForm';
import { isArray, set } from 'lodash-es';

@Component({
    selector: 'app-general',
    templateUrl: './general.component.html',
    imports: [
        MatButtonModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        TranslateModule,
        MatSlideToggleModule,
        InvianFormSelectFieldComponent,
    ],
})
export class GeneralComponent implements OnInit {
    public formGroup!: FormGroup;
    private settings?: Popv1Settings;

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
        private generalService: GeneralService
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
            show_image_timestamp: new FormControl<boolean | null>(null),
            quality: new FormGroup({
                mobile: new FormGroup({
                    image: new FormControl<QualityTypes[] | null>(null),
                }),
                web: new FormGroup({
                    image: new FormControl<QualityTypes[] | null>(null),
                }),
                desktop: new FormGroup({
                    image: new FormControl<QualityTypes[] | null>(null),
                }),
            }),
        });
        this.formGroup.disable();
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
        this.formGroup.markAsPristine();
    }

    /**
     * Update Settings
     */
    private updateSetting(): void {
        this.formGroup.disable();

        if (!this.settings) {
            this.formGroup.enable();
            return;
        }

        const options: Options = this.formGroup.getRawValue();

        this.settings = set(this.settings, 'options', options);

        const params = {
            options: this.settings?.options,
        };

        this.generalService.update(this.settings.id, params).subscribe({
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

    /**
     * Get Settings
     */
    public getSettings(): void {
        this.formGroup.disable();
        this.generalService.getAll().subscribe({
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
}
