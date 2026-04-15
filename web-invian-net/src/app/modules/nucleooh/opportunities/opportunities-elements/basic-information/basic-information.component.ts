/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { CreatorUpdaterMap } from '@invian/components/creator-updater-info/creator-updater-info.model';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianInputDateRangeComponent } from '@invian/components/input-date-range/input-date-range.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { Currencies } from '@invian/pipes/currencies/currencies.models';
import { DateFormat } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { InvianValidators } from '@invian/validators/validators';
import { OpportunityType } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/opportunity-types.model';
import { OpportunityTypesService } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/opportunity-types.service';
import { OpportunitiesService } from '@modules/nucleooh/opportunities/opportunities.service';
import { Opportunity, OpportunityCreate, OpportunitySettings } from '@modules/nucleooh/opportunities/opportunity.model';
import { TranslateModule } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { trimForm } from '@shared/functions/trimForm';
import { NucleoohClient } from '@shared/models/nucleooh-profile.model';
import { SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { ClientsService } from '@shared/services/clients.service';
import { ProfileService } from '@shared/services/profile.service';
import { StepperService } from '@shared/services/stepper.service';
import { addDays, endOfDay, format, isBefore, isSameDay, startOfDay } from 'date-fns';
import { cloneDeep, isNumber, set } from 'lodash-es';
import { Observable, Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'nucleooh-opportunities-basic-information',
    templateUrl: './basic-information.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatDatepickerModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
        InvianMediaFilesComponent,
        InvianInputDateRangeComponent,
        InvianTimeAgoPipe,
        InvianDatesPipe,
    ],
})
export class BasicInformationComponent implements OnInit, OnDestroy {
    private onDestroy = new Subject<void>();

    public creatorUpdater: CreatorUpdaterMap | null = null;
    public currencyCode = Currencies.getCurrency();
    public formGroup!: FormGroup;

    public loading = true;

    public opportunity: Opportunity | null = null;
    public opportunitySettings!: OpportunitySettings;

    public today = startOfDay(new Date());
    public tomorrow = addDays(this.today, 1);

    private clientOpportunityType = new Map<number, OpportunityType | null>();

    public selectedType: Pick<OpportunityType, 'id' | 'name' | 'description' | 'color' | 'options'> | null = null;
    private allOpportunityTypes: OpportunityType[] = [];

    /**
     * Config for the clients_id field.
     */
    public clientsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: (row: NucleoohClient) => {
                return row.business_name ?? '';
            },
            disable: (row: NucleoohClient) => {
                return !this.clientOpportunityType.get(row.id);
            },
            tooltip: (row: NucleoohClient) => {
                if (!this.clientOpportunityType.get(row.id)) {
                    return 'opportunity_type.not_configured';
                }
                return '';
            },
        },
        dataSource: this.clientsService.getNucleoohClients().opportunities,
    };

    public opportunityTypesSelectorConfig: SelectorConfig<OpportunityType> = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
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
            route: 'nucleooh/v2/advertiser/persons',
            params: {
                fields: ['id', 'name', 'lastname', 'email', 'avatar_url', 'user.id'],
                contains: { fields: ['fullname', 'email'] },
                sort: { name: SortDirection.ASC },
                client: this.opportunityService.getMediaOwnerIds(),
            },
        },
        dataSource: [],
    };

    public operationSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'description',
        },
        serviceParams: {
            route: 'nucleooh/v2/advertiser/operation_types',
            params: {
                fields: ['id', 'name', 'description'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: false,
                client: this.opportunityService.getMediaOwnerIds(),
            },
        },
        dataSource: [],
    };

    /**
     * Constructor
     */
    constructor(
        private opportunityService: OpportunitiesService,
        public stepperService: StepperService,
        private clientsService: ClientsService,
        private opportunityTypesService: OpportunityTypesService,
        private profileService: ProfileService
    ) {
        this.formGroup = new FormGroup({
            contract_code: new FormControl(null),
            opportunity_types_id: new FormControl({ value: null, disabled: true }, [Validators.required]),
            name: new FormControl(null, [Validators.required]),
            description: new FormControl(null, [Validators.minLength(1), Validators.maxLength(1000)]),
            start_date: new FormControl(null, [Validators.required]),
            finish_date: new FormControl(null, [Validators.required]),
            amount: new FormControl(null, [Validators.min(0), Validators.max(999_999_999), InvianValidators.isNumeric]),
            operation_types_id: new FormControl({ value: null, disabled: true }, [Validators.required]),
            responsable: new FormControl({ value: null, disabled: true }, [Validators.required]),
            expired_at: new FormControl({ value: null, disabled: true }),
            clients_id: new FormControl(null, [Validators.required]),
        });
        // TODO: Enable this logic when the expired date is required
        // this.formGroup.controls['start_date'].valueChanges.pipe(takeUntil(this.onDestroy)).subscribe((value: Date) => {
        //     if (!value) return;

        //     if (!isAfter(value, this.today)) {
        //         this.formGroup.controls['expired_at'].disable();
        //         return;
        //     }

        //     if (
        //         !this.formGroup.controls['expired_at'].value ||
        //         isAfter(this.formGroup.controls['expired_at'].value, value)
        //     ) {
        //         this.formGroup.controls['expired_at'].setValue(value);
        //     }

        //     if (!isBefore(new Date(), value)) {
        //         this.formGroup.controls['expired_at'].disable();
        //     } else if (this.formGroup.controls['start_date'].enabled) {
        //         this.formGroup.controls['expired_at'].enable();
        //     }
        // });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hook methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.opportunityService.opportunity.pipe(takeUntil(this.onDestroy)).subscribe((opportunity) => {
            this.opportunity = opportunity;

            if (opportunity) {
                this.setFormData(opportunity);
            }

            this.loading = false;

            if (!this.opportunitySettings) return;

            if (this.opportunitySettings.mode === 'update' && this.opportunity) {
                this.opportunityService.mediaOwnerRequestRl = {
                    [this.opportunity.client.id]: this.opportunity.id,
                };
            }
        });

        this.opportunityService.opportunitiesSettings.pipe(takeUntil(this.onDestroy)).subscribe((settings) => {
            this.opportunitySettings = settings;

            if (this.opportunitySettings.mode === 'update' && this.opportunity) {
                this.opportunityService.mediaOwnerRequestRl = {
                    [this.opportunity.client.id]: this.opportunity.id,
                };
            }
        });

        this.onMediaOwnerChange();
        this.getNucleoohOpportunityTypes();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getNucleoohOpportunityTypes(): void {
        const clients = this.clientsService.getNucleoohClients().opportunities.map((client) => client.id);
        const opportunities = this.clientsService.getNucleoohClients().opportunities;

        const params = {
            fields: ['id', 'name', 'description'],
            contains: { fields: ['name'] },
            sort: { name: SortDirection.ASC },
            clients: clients,
        };
        this.opportunityTypesService.getNucleooh(params).subscribe({
            next: (response) => {
                this.allOpportunityTypes = response.data;

                for (const client of clients) {
                    const c = opportunities.find((opportunity) => opportunity.id === client);
                    if (!c) continue;
                    const defaultOpportunityTypeId = c.options.advertiser_contact.default_opportunity_type_id;
                    this.clientOpportunityType.set(
                        client,
                        response.data.find((type) => type.id === defaultOpportunityTypeId) ?? null
                    );
                }

                this.clientsSelectorConfig = cloneDeep(this.clientsSelectorConfig);
            },
        });
    }

    private onMediaOwnerChange(): void {
        this.formGroup.controls['clients_id'].valueChanges
            .pipe(takeUntil(this.onDestroy))
            .subscribe((value: number[] | number | null) => {
                if (!value) {
                    // Si no hay cliente seleccionado, deshabilitar y limpiar opportunity types
                    this.formGroup.controls['opportunity_types_id'].disable();
                    this.formGroup.controls['opportunity_types_id'].setValue(null);
                    this.opportunityTypesSelectorConfig.dataSource = [];
                    return;
                }

                const clientIds: number[] = isNumber(value) ? [value] : value;

                if (clientIds.length === 0) {
                    this.formGroup.controls['opportunity_types_id'].disable();
                    this.formGroup.controls['opportunity_types_id'].setValue(null);
                    this.opportunityTypesSelectorConfig.dataSource = [];
                    return;
                }

                if (this.opportunitySettings?.mode === 'create') {
                    if (this.formGroup.controls['responsable'].disabled) {
                        this.formGroup.controls['responsable'].enable();
                    }

                    if (this.formGroup.controls['operation_types_id'].disabled) {
                        this.formGroup.controls['operation_types_id'].enable();
                    }
                }

                const defaultResponsablesId: number[] = [];

                if (this.profileService.profile.clients) {
                    this.profileService.profile.clients.forEach((client) => {
                        if (clientIds.includes(client.id)) {
                            defaultResponsablesId.push(...client.settings.campaigns_categories_responsables_id);
                        }
                    });
                }

                const newResponsableSelectorConfig = cloneDeep(this.responsableSelectorConfig);
                set(newResponsableSelectorConfig, 'serviceParams.params.client', clientIds);
                set(newResponsableSelectorConfig, 'serviceParams.params.categories', defaultResponsablesId);
                this.responsableSelectorConfig = newResponsableSelectorConfig;

                this.operationSelectorConfig = cloneDeep(
                    set(this.operationSelectorConfig, 'serviceParams.params.clients', value)
                );

                // Obtener el cliente seleccionado
                const selectedClientId = clientIds[0];
                const selectedClient = this.profileService.profile.clients?.find(
                    (client) => client.id === selectedClientId
                );

                if (selectedClient && selectedClient.options.advertiser_contact) {
                    const { opportunity_types_ids, default_opportunity_type_id } =
                        selectedClient.options.advertiser_contact;

                    // Filtrar los tipos de oportunidad según los IDs permitidos para este cliente
                    this.opportunityTypesSelectorConfig.dataSource = this.allOpportunityTypes.filter((type) =>
                        opportunity_types_ids.includes(type.id!)
                    );

                    // Habilitar el selector de opportunity types
                    if (
                        this.formGroup.controls['opportunity_types_id'].disabled &&
                        this.opportunitySettings?.mode === 'create'
                    ) {
                        this.formGroup.controls['opportunity_types_id'].enable();
                    }

                    // Setear el valor por defecto si existe
                    if (default_opportunity_type_id) {
                        const defaultType = this.opportunityTypesSelectorConfig.dataSource.find(
                            (type) => type.id === default_opportunity_type_id
                        );
                        if (defaultType) {
                            this.formGroup.controls['opportunity_types_id'].setValue(default_opportunity_type_id);
                            this.selectedType = defaultType;
                        }
                    } else {
                        // Si no hay default, limpiar el valor
                        this.formGroup.controls['opportunity_types_id'].setValue(null);
                        this.selectedType = null;
                    }
                } else {
                    // Si no hay configuración, deshabilitar y limpiar
                    this.opportunityTypesSelectorConfig.dataSource = [];
                    this.formGroup.controls['opportunity_types_id'].disable();
                    this.formGroup.controls['opportunity_types_id'].setValue(null);
                    this.selectedType = null;
                }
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
            amount: Number(opportunity.amount),
            clients_id:
                this.opportunitySettings.mode === 'create'
                    ? this.formGroup.get('clients_id')?.value
                    : opportunity.client.id,
            operation_types_id: opportunity.operation?.id,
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
                name: (opportunity.generated?.name ?? '') + ' ' + (opportunity.generated?.lastname ?? ''),
                avatar_url: opportunity.generated?.avatar_url,
                date: opportunity.generated?.at,
            },
            updater: {
                id: 0,
                date: opportunity.updated_at,
            },
        };

        if (opportunity.responsable) {
            this.responsableSelectorConfig.dataSource = [opportunity.responsable];
        }

        if (opportunity.operation) {
            this.operationSelectorConfig.dataSource = [opportunity.operation];
        }

        // Cargar los tipos de oportunidad disponibles para el cliente actual
        const selectedClient = this.profileService.profile.clients?.find(
            (client) => client.id === opportunity.client.id
        );

        if (selectedClient && selectedClient.options.advertiser_contact) {
            const { opportunity_types_ids } = selectedClient.options.advertiser_contact;
            this.opportunityTypesSelectorConfig.dataSource = this.allOpportunityTypes.filter((type) =>
                opportunity_types_ids.includes(type.id!)
            );
        }

        setTimeout(() => {
            if (!this.opportunitySettings.editable.basicInformation) return;

            this.formGroup.enable();
            this.formGroup.controls['opportunity_types_id'].disable();
            this.formGroup.get('clients_id')?.disable();
            this.formGroup.controls['start_date'].setValidators([
                Validators.required,
                InvianValidators.minDate(this.today),
            ]);
            this.formGroup.controls['start_date'].updateValueAndValidity();

            // TODO: Enable this logic when the expired date is required
            this.formGroup.controls['expired_at'].disable();
            // if (!this.formGroup.controls['expired_at'].value) {
            //     this.formGroup.controls['expired_at'].disable();
            // } else {
            //     this.formGroup.controls['expired_at'].setValidators([
            //         Validators.required,
            //         InvianValidators.minDate(this.tomorrow),
            //     ]);
            // }
        });
    }

    private parseFormValues(formvalue: any): OpportunityCreate[] {
        let clientIds: number | number[] = this.formGroup.controls['clients_id'].value;

        if (isNumber(clientIds)) {
            clientIds = [clientIds];
        }

        const opportunities: OpportunityCreate[] = [];
        for (const id of clientIds) {
            if (!id) continue;

            const opportunity: OpportunityCreate = {
                ...formvalue,
                clients_id: id,
                name: `${this.formGroup.controls['name'].value}`,
                opportunity_types_id: this.formGroup.controls['opportunity_types_id'].value,
                start_date: format(this.formGroup.controls['start_date'].value, DateFormat.DATE_01),
                finish_date: format(this.formGroup.controls['finish_date'].value, DateFormat.DATE_01),
                // expired_at: this.formGroup.controls['expired_at'].value
                //     ? format(this.formGroup.controls['expired_at'].value, DateFormat.DATETIME_01)
                //     : null,
            };

            opportunities.push(opportunity);
        }

        return opportunities;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onSave(): void {
        if (this.formGroup.invalid) {
            this.formGroup.markAllAsTouched();
            return;
        }

        this.loading = true;

        const data: OpportunityCreate[] = this.parseFormValues(this.formGroup.value);

        const action$: Observable<ResponseI<Opportunity>>[] = [];

        trimForm(this.formGroup);
        this.formGroup.disable();

        if (!this.opportunity) {
            data.forEach((value) => {
                action$.push(this.opportunityService.create(removeNulls(value)));
            });
        } else if (this.opportunity.id) {
            //There will only be one request in the array
            data.forEach((value) => {
                action$.push(this.opportunityService.update(this.opportunity!.id, value));
            });
        }

        sendObservablesInSequence(action$).subscribe({
            next: (response) => {
                this.loading = false;
                this.opportunityService.opportunity = response[0].data;

                const mediaOwnerRequestRl: Record<number, number> = {};

                for (const res of response) {
                    mediaOwnerRequestRl[res.data.client.id] = res.data.id;
                }

                this.opportunityService.mediaOwnerRequestRl = mediaOwnerRequestRl;
                this.formGroup.markAsPristine();

                if (this.opportunitySettings.mode === 'create') {
                    this.stepperService.next('basicInformation');
                }
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    public onCancel(): void {
        this.opportunityService.setSettingsByKey('editable.basicInformation', false);
    }
}
