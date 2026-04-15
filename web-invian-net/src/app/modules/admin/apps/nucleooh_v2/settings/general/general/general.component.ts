import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { NucleoohSettings } from '@modules/admin/apps/nucleooh_v2/settings/general/general/general.model';
import { GeneralService } from '@modules/admin/apps/nucleooh_v2/settings/general/general/general.service';
import { OpportunityType } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/opportunity-types.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { trimForm } from '@shared/functions/trimForm';
import { SortDirection } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'nucleooh-settings-general',
    templateUrl: './general.component.html',
    imports: [
        MatButtonModule,
        MatSlideToggleModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
    ],
})
export class GeneralComponent implements OnInit {
    private settings?: NucleoohSettings;
    public formGroup!: FormGroup;

    public clousureReasonSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'description',
        },
        serviceParams: {
            route: 'nucleooh/v2/closure_categories',
            params: {
                sort: { name: SortDirection.ASC },
                contains: { fields: ['name'] },
            },
        },
    };

    public schedulesSelector: SelectorConfig = {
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
                contains: { fields: ['name'] },
            },
        },
    };

    public notificationTypeSelector: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        dataSource: [
            {
                id: 'grouped',
                name: 'grouping_type.grouped',
            },
            // TODO: Uncomment when single grouping type is available
            // {
            //     id: 'single',
            //     name: 'grouping_type.single',
            // },
        ],
    };

    public opportunityTypeSelector: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'nucleooh/v2/opportunity_types',
            params: {
                sort: { name: SortDirection.ASC },
                contains: { fields: ['name'] },
            },
        },
    };

    public filteredOpportunityTypes: OpportunityType[] = [];

    /**
     * constructor
     */
    constructor(
        private generalService: GeneralService,
        private invianConfirmationService: InvianConfirmationService,
        private translateService: TranslateService
    ) {
        this.formInit();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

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
            opportunities: new FormGroup({
                notifications: new FormGroup({
                    schedules_id: new FormControl<number | null>(null),
                    pre_expiry_hours: new FormControl<number | null>(null),
                }),
                notification_type_for_affected_faces: new FormControl<string>('grouped'),
                default_closure_id: new FormControl<number | null>(null),
            }),
            advertiser_contact: new FormGroup({
                navigations: new FormGroup({
                    campaigns: new FormControl<boolean>(true),
                    mercadooh: new FormControl<boolean>(true),
                    opportunities: new FormControl<boolean>(true),
                }),
                opportunity_types_ids: new FormControl<number[] | null>(null),
                default_opportunity_type_id: new FormControl<number | null>(null),
            }),
        });
    }

    public onOpportunityTypesChange(selectedItems: OpportunityType[]): void {
        this.filteredOpportunityTypes = selectedItems && selectedItems.length > 0 ? [...selectedItems] : [];

        const defaultOpportunityTypeControl = this.formGroup.get('advertiser_contact.default_opportunity_type_id');
        const currentDefaultValue = defaultOpportunityTypeControl?.value;

        if (currentDefaultValue && selectedItems && selectedItems.length > 0) {
            const stillValid = selectedItems.some((item) => item.id === currentDefaultValue);
            if (!stillValid) {
                defaultOpportunityTypeControl?.setValue(null);
            }
        }
    }

    public updateOpportunityTypes(): void {
        const ids = this.formGroup.get('advertiser_contact.opportunity_types_ids')?.value || [];

        this.filteredOpportunityTypes = this.filteredOpportunityTypes.filter((item) => ids.includes(item.id));
    }

    public onOpportunityTypesdataSourceChange(data: unknown): void {
        this.filteredOpportunityTypes = data as OpportunityType[];
        return;
    }

    /**
     * Get Settings
     */
    private getSettings(): void {
        this.formGroup.disable();
        this.generalService.get().subscribe({
            next: (response) => {
                if (response.data && response.data.length > 0) {
                    this.settings = response.data[0];
                    this.formGroup.patchValue(this.settings.options);
                    setTimeout(() => {
                        this.updateOpportunityTypes();
                    }, 100);
                    this.formGroup.enable();
                }
            },
        });
    }

    /**
     * Edit Settings
     */
    private updateSetting(): void {
        if (!this.settings) return;

        this.formGroup.disable();
        const settings = set(cloneDeep(this.settings), 'options', this.formGroup.getRawValue());

        this.generalService.update(this.settings.id, settings).subscribe({
            next: (response) => {
                this.settings = response.data;
                this.formGroup.enable();
                this.formGroup.markAsPristine();
            },
            error: () => {
                if (this.settings) {
                    this.formGroup.patchValue(this.settings.options);
                }
                this.formGroup.enable();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public cancel(): void {
        if (this.formGroup.dirty) {
            this.invianConfirmationService
                .unsavedChanges()
                .afterClosed()
                .subscribe({
                    next: (response) => {
                        if (response === 'confirmed' && this.settings) {
                            this.formGroup.patchValue(this.settings.options);
                            this.formGroup.markAsPristine();
                        }
                    },
                });
        }
    }

    /**
     * Submit Changes
     */
    public submit(): void {
        trimForm(this.formGroup);
        this.updateSetting();
    }
}
