import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { InvianCreatorUpdaterInfoComponent } from '@invian/components/creator-updater-info/creator-updater-info.component';
import { CreatorUpdaterMap } from '@invian/components/creator-updater-info/creator-updater-info.model';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianInputDateRangeComponent } from '@invian/components/input-date-range/input-date-range.component';
import { Currencies } from '@invian/pipes/currencies/currencies.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianValidators } from '@invian/validators/validators';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { Campaign, CampaignSettings } from '@modules/admin/cms/campaigns/campaigns.models';
import { CampaignsService } from '@modules/admin/cms/campaigns/campaigns.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { getDirtyValues } from '@shared/functions/form-utils';
import { removeNulls } from '@shared/functions/remove-nulls';
import { trimForm } from '@shared/functions/trimForm';
import { SortDirection } from '@shared/models/query-params';
import { ServiceId } from '@shared/models/services.model';
import {
    CampaignIntegration,
    CampaignIntegrationDTO,
} from '@shared/services/campaigns/integrations/integrations.model';
import { CampaignsIntegrationsService } from '@shared/services/campaigns/integrations/integrations.service';
import { IntegrationId } from '@shared/services/integrations/integrations.model';
import { IntegrationsService } from '@shared/services/integrations/integrations.service';
import {
    integrationsThirdPartyData,
    IntegrationsThirdPartyTypes,
    Origin,
} from '@shared/services/integrations/third-party/third-party.model';
import { ProfileService } from '@shared/services/profile.service';
import { StepperService } from '@shared/services/stepper.service';
import { addMonths } from 'date-fns';
import { cloneDeep } from 'lodash';
import { Subject, takeUntil } from 'rxjs';

interface CampaignOrigin {
    value: string;
    label: string;
    integrations_id: number | null;
    third_party_id: number | null;
}

@Component({
    selector: 'campaigns-basic-information',
    templateUrl: './basic-information.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
        InvianInputDateRangeComponent,
        InvianCreatorUpdaterInfoComponent,
    ],
})
export class BasicInformationComponent implements OnInit, OnDestroy {
    private onDestroy = new Subject<void>();
    private campaign: Campaign | null = null;

    public campaignSettings!: CampaignSettings;
    public creatorUpdater: CreatorUpdaterMap | null = null;
    public currencyCode: string = Currencies.getCurrency();
    public formGroup!: FormGroup;

    public loading = false;
    public nextYear = addMonths(new Date(), 19);

    public operationSelectorConfig: SelectorConfig = {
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
        dataSource: [],
    };

    public advertiserSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: (row: Advertiser | null) => {
                if (row?.is_agency) {
                    return this.translateService.instant('agency.media');
                } else {
                    return row?.agency
                        ? this.translateService.instant('by.label') + ' ' + row.agency?.name
                        : this.translateService.instant('advertiser.label');
                }
            },
            settings: {
                image: {
                    value: 'icon_url',
                    hidden: (row: Advertiser | null) => !row?.icon_url,
                },
                icon: {
                    value: (row: Advertiser | null) =>
                        row?.is_agency ? 'heroicons_outline:building-office' : 'heroicons_outline:user',
                    hidden: (row: Advertiser | null) => Boolean(row?.icon_url),
                },
            },
            tooltip: (row: Advertiser | null) =>
                !row?.enabled ? this.translateService.instant('advertiser.disabled.label') : null,
            disable: (row: Advertiser | null) => !row?.enabled,
        },
        serviceParams: {
            route: 'advertisers',
            params: {
                fields: ['id', 'name', 'icon_url', 'is_agency', 'agency', 'enabled'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: true,
                type: 'all',
            },
        },
        dataSource: [],
    };

    public responsableSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            avatar: 'avatar_url',
            labels: (row) => `${row.name} ${row.lastname}`,
            captions: 'email',
        },
        serviceParams: {
            route: 'persons',
            params: {
                fields: ['id', 'name', 'lastname', 'email', 'avatar_url', 'user.id'],
                contains: { fields: ['fullname', 'email'] },
                sort: { name: SortDirection.ASC },
                categories: this.profileService.profile.client?.settings.campaigns_categories_responsables_id,
            },
        },
        dataSource: [],
    };

    public originSelectorConfig: SelectorConfig<CampaignOrigin> = {
        fieldConfig: {
            value: 'value',
            labels: 'label',
        },
        dataSource: [
            {
                value: Origin.INVIAN,
                label: 'integrations.viiamanager',
                integrations_id: null,
                third_party_id: null,
            },
        ],
    };

    public integrationIds = IntegrationId;
    public originSelected = this.originSelectorConfig.dataSource?.[0] || null;
    public integrationFormGroup: FormGroup = new FormGroup({});
    public campaignIntegrations: CampaignIntegration | null = null;

    /** Lista de orígenes programáticos que requieren configuración de integración. */
    private programmaticOriginList = [Origin.MAGNITE];

    /**
     * Constructor
     */
    constructor(
        private campaignService: CampaignsService,
        private translateService: TranslateService,
        private profileService: ProfileService,
        private stepperService: StepperService,
        private integrationsService: IntegrationsService,
        private campaignsIntegrationsService: CampaignsIntegrationsService
    ) {
        this.initFormGroup();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hook methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.listenCampaign();
        this.listenCampaignSettings();
        this.getOrigins();
    }

    ngOnDestroy() {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private initFormGroup(): void {
        this.formGroup = new FormGroup({
            contract_code: new FormControl(null),
            name: new FormControl(null, [Validators.required]),
            description: new FormControl(null, [Validators.minLength(3), Validators.maxLength(1000)]),
            amount: new FormControl(null, [Validators.min(0), Validators.max(999_999_999), InvianValidators.isNumeric]),
            advertisers_id: new FormControl(null, [Validators.required]),
            responsable: new FormControl(null, [Validators.required]),
            types_operations_id: new FormControl(null, [Validators.required]),
            start_date: new FormControl(null, [Validators.required]),
            finish_date: new FormControl(null, [Validators.required]),
            origin: new FormControl({ value: Origin.INVIAN, disabled: false }, [Validators.required]),
        });
    }

    private listenCampaign(): void {
        this.campaignService.campaignValue$.pipe(takeUntil(this.onDestroy)).subscribe((campaign) => {
            this.campaign = campaign;

            if (!campaign) return;

            this.updateValuesWithCurrentValue(campaign);
        });
    }

    private listenCampaignSettings(): void {
        this.campaignService.campaignSettingsValue$.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
            this.campaignSettings = settings;
        });
    }

    /**
     * Get origins of the campaigns
     */
    private getOrigins(): void {
        const haveMercadooh =
            this.profileService.profile.client?.services?.find((service) => service.id === ServiceId.MERCADOOH) !==
            undefined;

        if (haveMercadooh) {
            this.originSelectorConfig.dataSource?.push({
                value: Origin.MERCADOOH,
                label: 'services.mercadooh',
                integrations_id: null,
                third_party_id: null,
            });
        }

        const params = {
            fields: ['id', 'third_party', 'enabled'],
            sort: { 'third_party.name': SortDirection.ASC },
            paginate: false,
            third_party_types: [
                IntegrationsThirdPartyTypes.PROGRAMMATIC_SSP,
                IntegrationsThirdPartyTypes.PROGRAMMATIC_DSP,
            ],
        };
        this.integrationsService.getAll(params).subscribe({
            next: (response) => {
                response.data.forEach((integration) => {
                    this.originSelectorConfig.dataSource?.push({
                        value: integrationsThirdPartyData[integration.third_party.id].key,
                        label: integrationsThirdPartyData[integration.third_party.id].label,
                        integrations_id: integration.id,
                        third_party_id: integration.third_party.id,
                    });
                });

                this.originSelectorConfig.dataSource = cloneDeep(this.originSelectorConfig.dataSource);

                this.getCampaignIntegrations();
            },
        });
    }

    private parseDates(campaign: Partial<Campaign>): Partial<Campaign> {
        if (!campaign.start_date && !campaign.finish_date) return campaign;

        const updatedCampaign = cloneDeep(campaign);

        if (campaign.start_date) {
            updatedCampaign.start_date = `${Dates.format(campaign.start_date, DateFormat.DATE_01)}`;
        } else {
            updatedCampaign.start_date = `${Dates.format(this.formGroup.controls['start_date'].value, DateFormat.DATE_01)}`;
        }

        if (campaign.finish_date) {
            updatedCampaign.finish_date = `${Dates.format(campaign.finish_date, DateFormat.DATE_01)}`;
        } else {
            updatedCampaign.finish_date = `${Dates.format(this.formGroup.controls['finish_date'].value, DateFormat.DATE_01)}`;
        }

        return updatedCampaign;
    }

    private getCampaignIntegrations(): void {
        if (!this.campaign) return;

        this.originSelected =
            this.originSelectorConfig.dataSource?.find((origin) => origin.value === this.campaign?.origin) || null;

        this.integrationFormInit();

        if (!this.programmaticOriginList.includes(this.campaign.origin!)) return;

        const params = {
            fields: [],
            paginate: false,
            campaigns: this.campaign.id,
        };
        this.campaignsIntegrationsService.getAll(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    this.campaignIntegrations = response.data[0];
                    this.setCampaignIntegrationFormGroup();
                }
            },
        });
    }

    /**
     * Initialize the integration form group based on the selected origin and its related integration
     */
    private integrationFormInit(): void {
        if (!this.originSelected) return;

        switch (this.originSelected.third_party_id) {
            case IntegrationId.MAGNITE:
                this.integrationFormGroup.addControl(
                    'reference_id',
                    new FormControl<string | null>(null, [Validators.required])
                );
                break;
            default:
                this.integrationFormGroup.removeControl('reference_id');
                break;
        }

        if (!this.campaignSettings.editable.basicInformation) {
            this.integrationFormGroup.disable();
        }
    }

    private setCampaignIntegrationFormGroup(): void {
        if (!this.campaignIntegrations) return;

        switch (this.campaignIntegrations.integration.third_party.id) {
            case IntegrationId.MAGNITE:
                this.integrationFormGroup.controls['reference_id'].setValue(this.campaignIntegrations.reference_id);
                break;
        }
    }

    private updateValuesWithCurrentValue(currentValue: Campaign) {
        this.formGroup.disable();

        this.currencyCode = currentValue.payment?.currency?.code || this.currencyCode;

        this.patchValue(currentValue);
        this.fillCreatorUpdater(currentValue);
        this.fillSelectorsDataSources(currentValue);

        setTimeout(() => {
            if (this.campaignSettings.editable.basicInformation) {
                this.formGroup.enable();
                this.formGroup.controls['origin'].disable();
            }
        });
    }

    private patchValue(currentValue: Campaign) {
        this.formGroup.patchValue({
            name: currentValue.name,
            amount: currentValue.amount,
            start_date: new Date(currentValue.start_date + DateFormat.START_HOUR),
            finish_date: new Date(currentValue.finish_date + DateFormat.END_HOUR),
            contract_code: currentValue.contract_code,
            types_operations_id: currentValue.operation?.id,
            description: currentValue.description,
            advertisers_id: currentValue.advertiser?.id,
            responsable: currentValue.responsable?.id,
            origin: currentValue.origin,
        });
    }

    private fillCreatorUpdater(currentValue: Campaign) {
        this.creatorUpdater = {
            creator: {
                id: currentValue.created_by,
                date: currentValue.created_at,
            },
            updater: {
                id: currentValue.updated_by,
                date: currentValue.updated_at,
            },
        };
    }

    private fillSelectorsDataSources(currentValue: Campaign) {
        if (currentValue.operation) {
            this.operationSelectorConfig.dataSource = [currentValue.operation];
        }

        if (currentValue.advertiser) {
            this.advertiserSelectorConfig.dataSource = [currentValue.advertiser];
        }

        if (currentValue.responsable) {
            this.responsableSelectorConfig.dataSource = [currentValue.responsable];
        }
    }

    private addCampaign(): void {
        const newCampaign: Campaign = this.parseDates(this.formGroup.value) as Campaign;

        const body = removeNulls(newCampaign);

        this.campaignService.addCampaign(body).subscribe({
            next: (response) => {
                this.loading = false;
                this.campaign = response.data;
                this.campaignService.campaignNext = response.data;

                this.formGroup.enable();
                this.formGroup.markAsPristine();

                this.campaignService.setCampaignSettingsByKey('fullfilled.basicInformation', true);

                if (this.campaignSettings.mode === 'create') {
                    this.stepperService.next('basicInformation');
                }

                this.addCampaignIntegration();
            },
            error: () => {
                this.loading = false;
                this.formGroup.enable();
            },
        });
    }

    private addCampaignIntegration(): void {
        if (!this.campaign || !this.originSelected?.integrations_id) {
            this.integrationFormGroup.enable();
            return;
        }

        const body: Partial<CampaignIntegrationDTO> = this.integrationFormGroup.value;

        body.campaigns_id = this.campaign.id;
        body.integrations_id = this.originSelected.integrations_id;

        this.campaignsIntegrationsService.create(body).subscribe({
            next: (response) => {
                this.campaignIntegrations = response.data;

                this.integrationFormGroup.enable();
                this.integrationFormGroup.markAsPristine();

                if (!this.formGroup.dirty) {
                    this.formGroup.enable();
                    this.formGroup.controls['origin'].disable();
                    this.loading = false;
                }
            },
            error: () => {
                this.integrationFormGroup.enable();

                if (!this.formGroup.dirty) {
                    this.formGroup.enable();
                    this.formGroup.controls['origin'].disable();
                    this.loading = false;
                }
            },
        });
    }

    private updateCampaign(): void {
        if (!this.campaign) return;

        const body: Partial<Campaign> = this.parseDates(getDirtyValues(this.formGroup));

        this.campaignService.updateCampaign(this.campaign.id, body).subscribe({
            next: (response) => {
                this.loading = false;
                this.campaign = response.data;
                this.campaignService.campaignNext = response.data;

                this.formGroup.enable();
                this.formGroup.markAsPristine();

                if (!this.integrationFormGroup.dirty) {
                    this.integrationFormGroup.enable();
                }
            },
            error: () => {
                this.loading = false;
                this.formGroup.enable();

                if (!this.integrationFormGroup.dirty) {
                    this.integrationFormGroup.enable();
                }
            },
        });
    }

    private updateCampaignIntegration(): void {
        if (!this.campaign || !this.campaignIntegrations) {
            this.integrationFormGroup.enable();
            return;
        }

        const body: Partial<CampaignIntegrationDTO> = this.integrationFormGroup.value;

        this.campaignsIntegrationsService.update(this.campaignIntegrations.id, body).subscribe({
            next: (response) => {
                this.campaignIntegrations = response.data;

                this.integrationFormGroup.enable();
                this.integrationFormGroup.markAsPristine();

                if (!this.formGroup.dirty) {
                    this.formGroup.enable();
                    this.formGroup.controls['origin'].disable();
                    this.loading = false;
                }
            },
            error: () => {
                this.integrationFormGroup.enable();

                if (!this.formGroup.dirty) {
                    this.formGroup.enable();
                    this.formGroup.controls['origin'].disable();
                    this.loading = false;
                }
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public cancel() {
        this.updateValuesWithCurrentValue(this.campaign as Campaign);
        this.formGroup.markAsPristine();
    }

    public submit() {
        if (
            this.loading ||
            this.formGroup.invalid ||
            this.integrationFormGroup.invalid ||
            (!this.formGroup.dirty && !this.integrationFormGroup.dirty)
        ) {
            return;
        }

        this.loading = true;

        trimForm(this.formGroup);
        this.formGroup.disable();
        this.integrationFormGroup.disable();

        if (this.campaign) {
            if (this.formGroup.dirty) {
                this.updateCampaign();
            }

            if (this.integrationFormGroup.dirty) {
                if (this.campaignIntegrations) {
                    this.updateCampaignIntegration();
                } else {
                    this.addCampaignIntegration();
                }
            }
        } else {
            this.addCampaign();
        }
    }

    public onOriginSelectionChange(data: CampaignOrigin): void {
        this.originSelected = data;
        this.integrationFormInit();
    }
}
