import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { FuseConfirmationDialogComponent } from '@fuse/services/confirmation/dialog/dialog.component';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { ClientCategory } from '@modules/admin/settings/users/categories/categories.model';
import { CategoriesService } from '@modules/admin/settings/users/categories/categories.service';
import { OrganizationComponent } from '@modules/pages/organization/organization.component';
import { TranslateModule } from '@ngx-translate/core';
import { ClientSettings, QualityTypes } from '@shared/models/client-settings.models';
import { SortDirection } from '@shared/models/query-params';
import { ClientsService } from '@shared/services/clients.service';
import { cloneDeep, get, set } from 'lodash-es';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'settings',
    templateUrl: './settings.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatSelectModule,
        MatSlideToggleModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
        InvianDatesPipe,
    ],
})
export class SettingsComponent implements OnInit, IDeactivateComponent {
    private settings?: ClientSettings;
    public formGroup!: FormGroup;
    public categories: ClientCategory[] = [];
    public pageView: 'reader' | 'editor' = 'reader';
    public dateFormats = [
        'MMM d, yyyy hh:mm:ss a',
        'MMM d, yyyy HH:mm:ss',
        'yyyy-MM-dd hh:mm:ss a',
        'yyyy-MM-dd HH:mm:ss',
        'dd/MM/yyyy hh:mm:ss a',
        'dd/MM/yyyy HH:mm:ss',
    ];
    public currentDate = new Date();
    public artsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row) => row.name + (row.media_id ? ` (${row.media_id})` : ''),
            captions: (row) => {
                let caption = '';
                if (row?.advertiser?.name) caption += row.advertiser.name;
                if (row?.advertiser?.name && row?.campaign?.name) caption += ' - ';
                if (row?.campaign?.name) caption += row.campaign.name;
                return caption;
            },
            settings: {
                image: { value: 'path' },
            },
        },
        serviceParams: {
            route: 'arts',
            params: {
                fields: ['id', 'media_id', 'name', 'path', 'advertiser.name', 'campaign.name'],
                contains: { fields: ['media_id', 'name'] },
                sort: { created_at: SortDirection.DESC },
            },
        },
    };
    public instructionsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'description',
        },
        serviceParams: {
            route: 'instructions',
            params: {
                fields: ['id', 'name', 'description'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
            },
        },
    };
    public distributionTypeSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'description',
        },
        serviceParams: {
            route: 'distribution_types',
            params: {
                fields: ['id', 'name', 'description'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
            },
        },
    };
    public incidenceCategorySelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'description',
        },
        serviceParams: {
            route: 'incidences/categories',
            params: {
                fields: ['id', 'name', 'description'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
            },
        },
    };
    public currenciesSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row) => `${row.name} (${row.code})`,
        },
        serviceParams: {
            route: 'currencies',
            params: {
                fields: ['id', 'name', 'code'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: false,
            },
        },
        dataSource: [],
    };
    public languagesSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'i18n/languages',
            params: {
                fields: ['id', 'name'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: false,
            },
        },
        dataSource: [],
    };
    public timezonesSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'l10n/timezones',
            params: {
                fields: ['id', 'name'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: false,
            },
        },
        dataSource: [],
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
     * Constructor
     */
    constructor(
        private clientsService: ClientsService,
        private categoriesService: CategoriesService,
        private organizationComponent: OrganizationComponent,
        private matDialog: MatDialog,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService
    ) {
        this.formInit();
    }

    ngOnInit(): void {
        this.getClientCategories();
        this.getClientSettings();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            campaigns_categories_responsables_id: new FormControl<number | null>(null, Validators.required),
            default_arts_id: new FormControl<number | null>(null, Validators.required),
            default_instructions_id: new FormControl<number | null>(null, Validators.required),
            default_distribution_types_id: new FormControl<number | null>(null, Validators.required),
            default_incidences_categories_id: new FormControl<number | null>(null, Validators.required),
            required_advertiser_tin: new FormControl<boolean>(false, Validators.nullValidator),
            date_format: new FormControl('MMM d, yyyy hh:mm:ss a', Validators.nullValidator),
            currencies_id: new FormControl<number | null>(null, Validators.required),
            languages_id: new FormControl<number | null>(null, Validators.required),
            timezones_id: new FormControl<number | null>(null, Validators.required),
            quality_art: new FormGroup({
                desktop: new FormGroup({
                    image: new FormControl<QualityTypes | null>(null, Validators.required),
                    video: new FormControl<QualityTypes | null>(null, Validators.required),
                }),
                mobile: new FormGroup({
                    image: new FormControl<QualityTypes | null>(null, Validators.required),
                    video: new FormControl<QualityTypes | null>(null, Validators.required),
                }),
                web: new FormGroup({
                    image: new FormControl<QualityTypes | null>(null, Validators.required),
                    video: new FormControl<QualityTypes | null>(null, Validators.required),
                }),
            }),
        });
        this.formGroup.disable();

        this.formGroup.controls['campaigns_categories_responsables_id'].valueChanges.subscribe((value) => {
            if (value === this.settings?.campaigns_categories_responsables_id[0]) return;

            this.matDialog
                .open(FuseConfirmationDialogComponent, {
                    autoFocus: false,
                    disableClose: false,
                    data: {
                        title: 'ensure_action.label',
                        template: [
                            {
                                label: 'strong',
                                text: 'sales_executives.change_category_strong',
                            },
                            {
                                label: 'span',
                                text: 'sales_executives.change_category_span',
                            },
                        ],
                        icon: {
                            show: true,
                            name: 'heroicons_outline:exclamation-triangle',
                            color: 'warning',
                        },
                        actions: {
                            confirm: { show: true, label: 'sales_executives.change_category', color: 'warn' },
                            cancel: { show: true, label: 'restore.label' },
                        },
                        dismissible: true,
                    },
                    panelClass: 'fuse-confirmation-dialog-panel',
                })
                .afterClosed()
                .subscribe((result) => {
                    if (result === 'confirmed') {
                        this.settings = cloneDeep(
                            set(this.settings!, 'campaigns_categories_responsables_id[0]', value)
                        );
                        return;
                    }

                    this.formControls['campaigns_categories_responsables_id'].setValue(
                        this.settings?.campaigns_categories_responsables_id[0]
                    );
                });
        });
    }

    private getClientCategories(): void {
        const params = {
            fields: ['id', 'name'],
            sort: { name: SortDirection.ASC },
            paginate: false,
        };
        this.categoriesService.getAll(params).subscribe({
            next: (response) => {
                this.categories = response.data;
            },
        });
    }

    private setClientSettings(data: ClientSettings): void {
        this.formGroup.patchValue({
            campaigns_categories_responsables_id: get(data, 'campaigns_categories_responsables_id[0]', null),
            default_arts_id: get(data, 'default_arts_id', null),
            default_instructions_id: get(data, 'default_instructions_id', null),
            default_distribution_types_id: get(data, 'default_distribution_types_id', null),
            default_incidences_categories_id: get(data, 'default_incidences_categories_id', null),
            required_advertiser_tin: get(data, 'required_advertiser_tin', false),
            date_format: get(data, 'date_format', 'MMM d, yyyy hh:mm:ss a'),
            currencies_id: get(data, 'currency.id', null),
            languages_id: get(data, 'language.id', null),
            timezones_id: get(data, 'timezone.id', null),
            quality_art: get(data, 'quality_art', null),
        });

        if (data.currency) {
            this.currenciesSelectorConfig.dataSource = [data.currency];
        }

        if (data.language) {
            this.languagesSelectorConfig.dataSource = [data.language];
        }

        if (data.timezone) {
            this.timezonesSelectorConfig.dataSource = [data.timezone];
        }
    }

    private updateClientSettings(): void {
        this.formGroup.disable();

        const params: Partial<ClientSettings> = {
            campaigns_categories_responsables_id: [this.formControls['campaigns_categories_responsables_id'].value],
            default_arts_id: this.formControls['default_arts_id'].value,
            default_instructions_id: this.formControls['default_instructions_id'].value,
            default_distribution_types_id: this.formControls['default_distribution_types_id'].value,
            default_incidences_categories_id: this.formControls['default_incidences_categories_id'].value,
            required_advertiser_tin: this.formControls['required_advertiser_tin'].value,
            date_format: this.formControls['date_format'].value,
            quality_art: this.formControls['quality_art'].value,
        };
        this.clientsService.updateClientSettings(this.settings!.id, params).subscribe({
            next: (response) => {
                this.pageView = 'reader';
                this.formGroup.markAsPristine();
                this.settings = response.data;
                this.setClientSettings(response.data);
                this.invianMessages.success(response.message);
            },
            error: () => {
                this.formGroup.markAsDirty();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getClientSettings(): void {
        this.clientsService.getClientSettings().subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    this.settings = response.data[0];
                    this.setClientSettings(response.data[0]);
                }
            },
        });
    }

    public get formControls() {
        return this.formGroup.controls;
    }

    public submit(): void {
        this.updateClientSettings();
    }

    /**
     * Toggle the drawer
     */
    public toggleDrawer(): void {
        // Toggle the drawer
        this.organizationComponent.drawer.toggle();
    }

    public canExit(): Observable<boolean> | boolean {
        if (this.formGroup?.dirty) {
            return this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .pipe(map((result) => result === 'confirmed'));
        } else {
            return true;
        }
    }
}
