import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { RequestType } from '@modules/admin/apps/nucleooh/requests/requests.model';
import { NucleoohSettings, Options } from '@modules/admin/apps/nucleooh/settings/general/general.model';
import { GeneralSettingsNucleoohService } from '@modules/admin/apps/nucleooh/settings/general/general.service';
import { ClientCategory } from '@modules/admin/settings/users/categories/categories.model';
import { CategoriesService } from '@modules/admin/settings/users/categories/categories.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { trimForm } from '@shared/functions/trimForm';
import { SortDirection } from '@shared/models/query-params';
import { cloneDeep, get, set } from 'lodash-es';

@Component({
    selector: 'nucleooh-settings-general',
    templateUrl: './general.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatSlideToggleModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatSelectModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
    ],
})
export class NucleoohGeneralComponent implements OnInit {
    private settings?: NucleoohSettings;
    public formGroup!: FormGroup;
    public usersCategories: ClientCategory[] = [];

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

    public notificationTypeForAffectedFaces: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        dataSource: [
            {
                id: 'grouped',
                name: 'grouping_type.grouped',
            },
            {
                id: 'single',
                name: 'grouping_type.single',
            },
        ],
    };

    public clousureReasonSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'description',
        },
        serviceParams: {
            route: 'nucleooh/categories',
            params: {
                sort: { name: SortDirection.ASC },
                contains: { fields: ['name'] },
            },
        },
    };

    public requestTypesSelector: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        dataSource: [
            {
                id: RequestType.APPROVAL_ART,
                name: 'requests.type.approval_art',
            },
            {
                id: RequestType.QUOTE,
                name: 'requests.type.quote',
            },
        ],
    };

    /**
     * constructor
     */
    constructor(
        private invianMessages: InvianMessagesService,
        private generalSettingsNucleoohService: GeneralSettingsNucleoohService,
        private usersCategoryService: CategoriesService,
        private invianConfirmationService: InvianConfirmationService,
        private translateService: TranslateService
    ) {
        this.formInit();
    }

    ngOnInit(): void {
        this.getSettings();
        this.getUsersCategory();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     *  Form init
     */
    private formInit(): void {
        this.formGroup = new FormGroup({
            request: new FormGroup({
                notification_type_for_affected_faces: new FormControl<string | null>('grouped'),
                notifications_schedules_id: new FormControl<number | null>(null),
                notifications_categories: new FormGroup({
                    approval_art: new FormControl<number | null>(null),
                    approval_campaign: new FormControl<number | null>(null),
                    business_proposal: new FormControl<number | null>(null),
                    quote: new FormControl<number | null>(null),
                }),
                approval_categories: new FormGroup({
                    approval_art: new FormControl<number | null>(null),
                    approval_campaign: new FormControl<number | null>(null),
                    business_proposal: new FormControl<number | null>(null),
                    quote: new FormControl<number | null>(null),
                }),
                default_closure_id: new FormControl<number | null>(null),
            }),
            advertiser_contact: new FormGroup({
                navigations: new FormGroup({
                    campaigns: new FormControl<boolean>(true),
                    mercadooh: new FormControl<boolean>(true),
                    requests: new FormControl<boolean>(true),
                }),
                requests: new FormGroup({
                    allowed_types: new FormControl<string[]>([]),
                }),
            }),
        });
    }

    /**
     * Get Settings
     */
    private getSettings(): void {
        this.formGroup.disable();
        this.generalSettingsNucleoohService.getSettings().subscribe({
            next: (response) => {
                if (response.data?.length > 0) {
                    this.settings = response.data[0];
                    this.setSettings();
                    this.formGroup.enable();
                    this.formGroup.markAsPristine();
                }
            },
        });
    }

    private setSettings(): void {
        this.formGroup.patchValue({
            request: {
                notification_type_for_affected_faces: get(
                    this.settings,
                    'options.requests.notification_type_for_affected_faces',
                    'grouped'
                ),
                notifications_schedules_id: get(this.settings, 'options.requests.notifications_schedules_id', null),
                notifications_categories: {
                    approval_art: get(this.settings, 'options.requests.notifications_categories.approval_art[0]', null),
                    approval_campaign: get(
                        this.settings,
                        'options.requests.notifications_categories.approval_campaign[0]',
                        null
                    ),
                    quote: get(this.settings, 'options.requests.notifications_categories.quote[0]', null),
                    business_proposal: get(
                        this.settings,
                        'options.requests.notifications_categories.business_proposal[0]',
                        null
                    ),
                },
                approval_categories: {
                    approval_art: get(this.settings, 'options.requests.approval_categories.approval_art[0]', null),
                    approval_campaign: get(
                        this.settings,
                        'options.requests.approval_categories.approval_campaign[0]',
                        null
                    ),
                    quote: get(this.settings, 'options.requests.approval_categories.quote[0]', null),
                    business_proposal: get(
                        this.settings,
                        'options.requests.approval_categories.business_proposal[0]',
                        null
                    ),
                },
                default_closure_id: get(this.settings, 'options.requests.default_closure_id', null),
            },
            advertiser_contact: {
                navigations: {
                    campaigns: get(this.settings, 'options.advertiser_contact.navigations.campaigns', true),
                    mercadooh: get(this.settings, 'options.advertiser_contact.navigations.mercadooh', true),
                    requests: get(this.settings, 'options.advertiser_contact.navigations.requests', true),
                },
                requests: {
                    allowed_types: get(this.settings, 'options.advertiser_contact.requests.allowed_types', []),
                },
            },
        });
    }

    private getUsersCategory() {
        const params = {
            sort: { name: SortDirection.ASC },
            paginate: false,
        };
        this.usersCategoryService.getCategories(params).subscribe({
            next: (response) => {
                this.usersCategories = response.data;
            },
        });
    }

    /**
     * Edit Settings
     */
    private updateSetting(): void {
        this.formGroup.disable();

        const value = this.formGroup.getRawValue();

        const options: Options = {
            requests: {
                notification_type_for_affected_faces: value.request.notification_type_for_affected_faces,
                notifications_schedules_id: value.request.notifications_schedules_id,
                notifications_categories: {
                    approval_art: value.request.notifications_categories.approval_art
                        ? [value.request.notifications_categories.approval_art]
                        : [],
                    approval_campaign: value.request.notifications_categories.approval_campaign
                        ? [value.request.notifications_categories.approval_campaign]
                        : [],
                    quote: value.request.notifications_categories.quote
                        ? [value.request.notifications_categories.quote]
                        : [],
                    business_proposal: value.request.notifications_categories.business_proposal
                        ? [value.request.notifications_categories.business_proposal]
                        : [],
                },
                approval_categories: {
                    approval_art: value.request.approval_categories.approval_art
                        ? [value.request.approval_categories.approval_art]
                        : [],
                    approval_campaign: value.request.approval_categories.approval_campaign
                        ? [value.request.approval_categories.approval_campaign]
                        : [],
                    quote: value.request.approval_categories.quote ? [value.request.approval_categories.quote] : [],
                    business_proposal: value.request.approval_categories.business_proposal
                        ? [value.request.approval_categories.business_proposal]
                        : [],
                },
                default_closure_id: value.request.default_closure_id,
            },
            advertiser_contact: {
                navigations: {
                    campaigns: value.advertiser_contact.navigations.campaigns,
                    mercadooh: value.advertiser_contact.navigations.mercadooh,
                    requests: value.advertiser_contact.navigations.requests,
                },
                requests: {
                    allowed_types: value.advertiser_contact.requests.allowed_types,
                },
            },
        };

        this.settings = cloneDeep(set(this.settings!, 'options', options));

        this.generalSettingsNucleoohService.updateSetting(this.settings.id, this.settings).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.getSettings();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Submit Changes
     */
    public submit(): void {
        trimForm(this.formGroup);
        this.updateSetting();
    }

    public onCancel(): void {
        if (this.formGroup.dirty) {
            this.invianConfirmationService
                .unsavedChanges()
                .afterClosed()
                .subscribe({
                    next: (response) => {
                        if (response === 'confirmed') {
                            this.getSettings();
                        }
                    },
                });
        }
    }
}
