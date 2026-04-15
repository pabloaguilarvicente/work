import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianCreatorUpdaterInfoComponent } from '@invian/components/creator-updater-info/creator-updater-info.component';
import { CreatorUpdaterMap } from '@invian/components/creator-updater-info/creator-updater-info.model';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianInputDateRangeComponent } from '@invian/components/input-date-range/input-date-range.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { Currencies } from '@invian/pipes/currencies/currencies.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { InvianValidators } from '@invian/validators/validators';
import { OpportunitiesDiscountsService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/discounts/discounts.service';
import { OpportunitiesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities.service';
import { Opportunity, OpportunitySettings } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { OpportunityTypesFlow } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/details/opportunity-types-flows/opportunity-types-flows.model';
import { OpportunityTypesFlowsService } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/details/opportunity-types-flows/opportunity-types-flows.service';
import { OpportunityType } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/opportunity-types.model';
import { OpportunityTypesService } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/opportunity-types.service';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { getDirtyValues } from '@shared/functions/form-utils';
import { trimForm } from '@shared/functions/trimForm';
import { SortDirection } from '@shared/models/query-params';
import { ProfileService } from '@shared/services/profile.service';
import { StepperService } from '@shared/services/stepper.service';
import { addDays, addMonths, endOfDay, isBefore, isSameDay, startOfDay } from 'date-fns';
import { cloneDeep } from 'lodash-es';
import { Subject, distinct, takeUntil } from 'rxjs';

@Component({
    selector: 'opportunities-basic-information',
    templateUrl: './basic-information.component.html',
    imports: [
        MatButtonModule,
        MatProgressSpinnerModule,
        MatTooltipModule,
        MatFormFieldModule,
        MatDatepickerModule,
        MatInputModule,
        ReactiveFormsModule,
        TranslateModule,
        FuseAlertComponent,
        InvianFormSelectFieldComponent,
        InvianInputDateRangeComponent,
        InvianCreatorUpdaterInfoComponent,
        InvianMediaFilesComponent,
        InvianTimeAgoPipe,
        InvianDatesPipe,
    ],
})
export class BasicInformationComponent implements OnInit, OnDestroy {
    private onDestroy = new Subject<void>();
    protected hasRulesPermission = true;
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
    };

    public creatorUpdater: CreatorUpdaterMap | null = null;
    public currencyCode = Currencies.getCurrency();
    public formGroup!: FormGroup;

    public loading = true;

    public opportunity: Opportunity | null = null;
    public opportunitySettings!: OpportunitySettings;

    public today = startOfDay(new Date());
    public tomorrow = addDays(this.today, 1);
    public nextYear = addMonths(this.today, 19);

    public typeRequestsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: (row) =>
                row.counter.toString() +
                ' ' +
                this.translateService.instant('flows.label') +
                ' | ' +
                this.translateService.instant('face_lock_types.' + row.options.faces_lock_type + '.label'),
        },
        dataSource: [],
    };

    public selectedType: Pick<OpportunityType, 'id' | 'name' | 'description' | 'color' | 'options'> | null = null;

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

    /**
     * Constructor
     */
    constructor(
        private translateService: TranslateService,
        private profileService: ProfileService,
        public stepperService: StepperService,
        private opportunitiesService: OpportunitiesService,
        private opportunityTypesFlowsService: OpportunityTypesFlowsService,
        private opportunitiesDiscountsService: OpportunitiesDiscountsService,
        private opportunityTypesService: OpportunityTypesService
    ) {
        this.formGroup = new FormGroup({
            contract_code: new FormControl(null),
            opportunity_types_id: new FormControl(null, [Validators.required]),
            name: new FormControl(null, [Validators.required]),
            description: new FormControl(null, [Validators.minLength(1), Validators.maxLength(1000)]),
            start_date: new FormControl(null, [Validators.required]),
            finish_date: new FormControl(null, [Validators.required]),
            amount: new FormControl(null, [Validators.min(0), Validators.max(999_999_999), InvianValidators.isNumeric]),
            operation_types_id: new FormControl(null, [Validators.required]),
            advertisers_id: new FormControl(null, [Validators.required]),
            responsable: new FormControl(null, [Validators.required]),
            expired_at: new FormControl({ value: null, disabled: true }),
        });

        // TODO: Enable this logic when the expired date is required
        // this.formGroup.controls['start_date'].valueChanges
        //     .pipe(distinct(), takeUntil(this.onDestroy))
        //     .subscribe((value: Date) => {
        //         if (!value) return;

        //         // If start date is before or is today
        //         if (!isAfter(value, this.today)) {
        //             this.formGroup.controls['expired_at'].setValue(null);
        //             this.formGroup.controls['expired_at'].disable();
        //             return;
        //         }

        //         // If start date is after expired date
        //         if (
        //             !this.formGroup.controls['expired_at'].value ||
        //             isAfter(this.formGroup.controls['expired_at'].value, value)
        //         ) {
        //             this.formGroup.controls['expired_at'].setValue(value);
        //         }

        //         // If today is after start date or if start date is today
        //         if (!isBefore(new Date(), value)) {
        //             this.formGroup.controls['expired_at'].disable();
        //         } else if (this.formGroup.controls['start_date'].enabled) {
        //             this.formGroup.controls['expired_at'].enable();
        //         }
        //     });

        this.getOpportunityTypesDataSource();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hook methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.opportunitiesService.opportunity.pipe(distinct(), takeUntil(this.onDestroy)).subscribe((opportunity) => {
            this.opportunity = opportunity;
            if (opportunity) this.setFormData(opportunity);
            this.loading = false;
        });

        this.opportunitiesService.opportunitiesSettings
            .pipe(takeUntil(this.onDestroy))
            .subscribe((opportunitySettings) => {
                this.opportunitySettings = opportunitySettings;
            });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getOpportunityTypesDataSource(): void {
        const params = {
            fields: ['opportunity_type'],
            sort: { 'opportunity_type.name': SortDirection.ASC },
            paginate: false,
        };

        this.opportunityTypesFlowsService.getAll(params).subscribe({
            next: (response) => {
                const dataSource: (Partial<OpportunityType> & { counter: number })[] = [];

                const opportunityTypesFlows = new Map<number, OpportunityTypesFlow[]>();
                response.data.forEach((item) => {
                    if (!opportunityTypesFlows.has(item.opportunity_type.id)) {
                        opportunityTypesFlows.set(item.opportunity_type.id, []);
                    }

                    opportunityTypesFlows.get(item.opportunity_type.id)?.push(item);
                });

                Array.from(opportunityTypesFlows.values()).forEach((value) => {
                    dataSource.push({
                        ...value[0].opportunity_type,
                        counter: value.length,
                    });
                });

                this.typeRequestsSelectorConfig.dataSource = dataSource;
            },
        });
    }

    private setFormData(opportunity: Opportunity): void {
        this.selectedType = opportunity.type;

        this.formGroup.disable();

        this.formGroup.patchValue({
            opportunity_types_id: opportunity.type.id,
            name: opportunity.name,
            description: opportunity.description,
            start_date: new Date(opportunity.start_date + DateFormat.START_HOUR),
            finish_date: new Date(opportunity.finish_date + DateFormat.END_HOUR),
            expired_at: opportunity.expired_at ? new Date(opportunity.expired_at) : null,
            operation_types_id: opportunity.operation?.id,
            amount: Number(opportunity.amount),
            advertisers_id: opportunity.advertiser?.id,
            contract_code: opportunity.contract_code,
            responsable: opportunity.responsable?.id,
        });

        if (opportunity.start_date && isBefore(new Date(opportunity.start_date + DateFormat.START_HOUR), new Date())) {
            this.today = new Date(opportunity.start_date + DateFormat.START_HOUR);
            this.tomorrow = addDays(this.today, 1);
        }

        const isToday = isSameDay(this.today, this.formGroup.controls['start_date'].value);

        if (opportunity.expired_at) {
            const expiredAtDate = new Date(opportunity.expired_at);

            this.formGroup.controls['expired_at'].setValue(isToday ? endOfDay(expiredAtDate) : expiredAtDate);
        }

        this.creatorUpdater = {
            creator: {
                id: opportunity.generated?.id ?? null,
                name: opportunity.generated?.name ?? '',
                lastname: opportunity.generated?.lastname ?? '',
                avatar_url: opportunity.generated?.avatar_url,
                date: opportunity.generated?.at,
            },
            updater: {
                id: opportunity.updated_by,
                date: opportunity.updated_at,
            },
        };

        if (opportunity.operation) {
            this.operationSelectorConfig.dataSource = [opportunity.operation];
        }

        if (opportunity.advertiser) {
            this.advertiserSelectorConfig.dataSource = [opportunity.advertiser];
        }

        setTimeout(() => {
            if (!this.opportunitySettings.editable.basicInformation) return;

            this.formGroup.enable();
            this.formGroup.controls['opportunity_types_id'].disable();

            this.formGroup.controls['start_date'].setValidators([
                Validators.required,
                InvianValidators.minDate(this.today),
            ]);
            this.formGroup.controls['start_date'].updateValueAndValidity();

            // TODO: Enable this logic when the expired date is required
            this.formGroup.controls['expired_at'].disable();
            // if (!this.formGroup.controls['expired_at'].value || isToday) {
            //     this.formGroup.controls['expired_at'].disable();
            // } else {
            //     this.formGroup.controls['expired_at'].setValidators([
            //         Validators.required,
            //         InvianValidators.minDate(this.tomorrow),
            //     ]);
            // }
        });
    }

    private hasChanges(): boolean {
        if (!this.formGroup.dirty) return false;

        const formValues = this.formGroup.value;

        if (this.opportunity) {
            return (
                formValues.name !== this.opportunity.name ||
                formValues.description !== this.opportunity.description ||
                formValues.start_date !== this.opportunity.start_date ||
                formValues.finish_date !== this.opportunity.finish_date ||
                formValues.amount !== this.opportunity.amount ||
                formValues.advertisers_id !== this.opportunity.advertiser.id ||
                formValues.expired_at !== this.opportunity.expired_at
            );
        }

        return true;
    }

    private parseFormValues(formvalue: Partial<Opportunity>): Partial<Opportunity> {
        const updatedCampaign = cloneDeep(formvalue);

        updatedCampaign.start_date = `${Dates.format(
            updatedCampaign.start_date ?? this.formGroup.controls['start_date'].value,
            DateFormat.DATE_01
        )}`;

        updatedCampaign.finish_date = `${Dates.format(
            updatedCampaign.finish_date ?? this.formGroup.controls['finish_date'].value,
            DateFormat.DATE_01
        )}`;

        if (updatedCampaign.amount) {
            updatedCampaign.amount = Number(updatedCampaign.amount);
        }
        if (updatedCampaign.expired_at) {
            updatedCampaign.expired_at = `${Dates.format(updatedCampaign.expired_at, DateFormat.DATETIME_01)}`;
        }

        return updatedCampaign;
    }

    private addOpportunity(): void {
        const data = this.parseFormValues(this.formGroup.value) as Opportunity;

        this.opportunitiesService.create(data).subscribe({
            next: (response) => {
                this.loading = false;
                this.opportunitiesService.opportunity = response.data;
                this.formGroup.markAsPristine();

                this.opportunitiesService.setSettingsByKey('fullfilled.basicInformation', true);

                if (this.opportunitySettings.mode === 'create') {
                    this.stepperService.next('basicInformation');
                }

                // Get opportunity discounts
                this.getOpportunityDiscounts();
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private updateOpportunity(): void {
        if (!this.opportunity) return;

        const data = this.parseFormValues(getDirtyValues(this.formGroup));

        this.opportunitiesService.update(this.opportunity.id, data).subscribe({
            next: (response) => {
                this.opportunitiesService.opportunity = response.data;
                this.formGroup.enable();
                this.formGroup.markAsPristine();
                this.loading = false;

                // Get opportunity discounts
                this.getOpportunityDiscounts();
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    /**
     * Get opportunity discounts
     */
    private getOpportunityDiscounts(): void {
        if (!this.opportunity) return;

        const params = {
            opportunities: this.opportunity.id,
        };
        this.opportunitiesDiscountsService.getAll(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    this.opportunitiesService.opportunityDiscounts = response.data[0];
                } else {
                    this.opportunitiesService.opportunityDiscounts = null;
                }
            },
            error: () => {
                this.opportunitiesService.opportunityDiscounts = null;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public submit(): void {
        if (this.formGroup.invalid || !this.hasChanges()) {
            this.formGroup.markAllAsTouched();
            return;
        }

        this.loading = true;
        trimForm(this.formGroup);
        this.formGroup.disable();

        if (this.opportunity) {
            this.updateOpportunity();
        } else {
            this.addOpportunity();
        }
    }

    public cancel(): void {
        this.setFormData(this.opportunity as Opportunity);
        this.formGroup.markAsPristine();
    }
}
