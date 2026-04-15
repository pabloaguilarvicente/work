import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { SmartPlayerSettings } from '@modules/admin/apps/smart_player/settings/general/general/general.model';
import { GeneralService } from '@modules/admin/apps/smart_player/settings/general/general/general.service';
import { TranslateModule } from '@ngx-translate/core';
import { trimForm } from '@shared/functions/trimForm';

@Component({
    selector: 'app-general',
    templateUrl: './general.component.html',
    imports: [
        MatButtonModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
    ],
})
export class GeneralComponent implements OnInit {
    public formGroup!: FormGroup;
    private settings?: SmartPlayerSettings;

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
            playlist_sort_type: new FormControl<string | null>(null),
        });
    }

    /**
     * Set Settings
     */
    private setSettings(): void {
        if (this.settings) {
            this.formGroup.controls['playlist_sort_type'].setValue(this.settings.playlist_sort_type);
        }

        this.formGroup.enable();
        this.formGroup.markAsPristine();
    }

    /**
     * Edit Settings
     */
    private updateSetting(): void {
        if (!this.settings) return;

        this.formGroup.disable();

        const params = this.formGroup.getRawValue();
        this.generalService.update(this.settings.id, params).subscribe({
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
