/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import {
    MatDateRangeInput,
    MatDateRangePicker,
    MatDatepickerActions,
    MatDatepickerModule,
} from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { FuseAlertComponent } from '@fuse/components/alert';
import { CreatorUpdaterMap } from '@invian/components/creator-updater-info/creator-updater-info.model';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { Currencies } from '@invian/pipes/currencies/currencies.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { Duration } from '@invian/pipes/duration/duration.model';
import { RequestSettings, RequestType } from '@modules/admin/apps/nucleooh/requests/requests.model';
import { NucleoohRequestsService } from '@modules/nucleooh/requests/nucleooh-requests.service';
import { NucleoohRequest } from '@modules/nucleooh/requests/requests.model';
import { TranslateModule } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { trimForm } from '@shared/functions/trimForm';
import { ResponseI } from '@shared/models/response.models';
import { ClientsService } from '@shared/services/clients.service';
import { ProfileService } from '@shared/services/profile.service';
import { StepperService } from '@shared/services/stepper.service';
import { endOfDay } from 'date-fns';
import { intersection, isNumber } from 'lodash-es';
import { Observable, Subject, combineLatest, forkJoin, takeUntil } from 'rxjs';

@Component({
    selector: 'nucleooh-requests-basic-information',
    templateUrl: './basic-information.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatFormFieldModule,
        MatSelectModule,
        MatDatepickerModule,
        ReactiveFormsModule,
        MatDateRangeInput,
        MatDateRangePicker,
        MatDatepickerActions,
        MatProgressSpinnerModule,
        TranslateModule,
        FuseAlertComponent,
        InvianFormSelectFieldComponent,
    ],
})
export class BasicInformationComponent implements OnInit, OnDestroy {
    /**
     * Currency code to display the amount field.
     * TODO: Change the currency code to the one that comes from the client config.
     */
    public currencyCode = Currencies.getCurrency();

    /**
     * Creator and updater information to display in the creator-updater-info component.
     */
    public creatorUpdater: CreatorUpdaterMap | null = null;
    /**
     * Form group to handle the basic information of the request.
     */
    public formGroup!: FormGroup;
    /**
     * Loading state of the different fields of the form.
     */
    public loading = {
        save: false,
    };
    /**
     * Time in days between the start_date and the finish_date fields.
     */
    public timeInDays = '';
    /**
     * Today's date to set the min and max values of the start_date and finish_date fields.
     */
    public today = new Date();
    /**
     * List of allowed types for the request.
     */
    public typeRequests: any[] = [];
    /**
     * Config for the clients_id field.
     */
    public clientsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        dataSource: this.clientsService.getNucleoohClients().requests,
    };

    private onDestroy = new Subject<void>();
    public request: NucleoohRequest | null = null;
    public requestSettings!: RequestSettings;

    private clientAllowedTypesMap = new Map<number, string[]>();

    constructor(
        private requestsService: NucleoohRequestsService,
        private profileService: ProfileService,
        private clientsService: ClientsService,
        private stepperService: StepperService
    ) {
        this.formGroup = new FormGroup({
            type: new FormControl({ value: null, disabled: true }, [Validators.required]),
            name: new FormControl(null, [Validators.required]),
            description: new FormControl(null, [Validators.minLength(1), Validators.maxLength(1000)]),
            start_date: new FormControl(null, [Validators.required]),
            finish_date: new FormControl(null, [Validators.required]),
            amount: new FormControl({ value: null, disabled: true }, [Validators.nullValidator]),
            clients_id: new FormControl(null, [Validators.required]),
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hook methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.requestsService.requestSettingsValue$.pipe(takeUntil(this.onDestroy)).subscribe((requestSettings) => {
            this.requestSettings = requestSettings;
        });

        this.requestsService.requestValue$.pipe(takeUntil(this.onDestroy)).subscribe((request) => {
            this.request = request;
            if (request) this.setFormData(request);
        });

        this.profileService.profile.clients?.forEach((client) => {
            this.clientAllowedTypesMap.set(client.id, client.options.advertiser_contact.requests.allowed_types);
        });

        this.handleTimeInDays();
        this.handleNucleoohRequestTypeValues();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public cancel() {
        this.setFormData(this.request as NucleoohRequest);
    }

    public save() {
        if (this.formGroup.invalid || this.loading.save || !this.formGroup.dirty) {
            return;
        }

        this.loading.save = true;

        trimForm(this.formGroup);
        const nucleoohRequests: NucleoohRequest[] = this.parseRequest();

        this.formGroup.disable();

        const action$: Observable<ResponseI<NucleoohRequest>>[] = [];

        if (!this.request) {
            nucleoohRequests.forEach((request) => {
                action$.push(this.requestsService.addRequest(removeNulls(request)));
            });
        } else if (this.request?.id) {
            //There will only be one request in the array
            nucleoohRequests.forEach((request) => {
                action$.push(this.requestsService.updateRequest(this.request!.id, request));
            });
        }

        forkJoin(action$).subscribe({
            next: (responses) => {
                if (!responses) return;

                this.loading.save = false;
                this.request = responses[0].data;
                this.requestsService.requestNext = responses[0].data;

                const multipleRequest: Record<number, number> = {};

                responses.forEach((response) => {
                    multipleRequest[response.data.client.id] = response.data.id;
                });

                this.requestsService.multipleRequestNext = multipleRequest;

                this.formGroup.enable();
                this.formGroup.markAsPristine();

                this.requestsService.setRequestSettingsByKey('fullfilled.basicInformation', true);

                if (this.requestSettings.mode === 'create') {
                    this.stepperService.next('basicInformation');
                }
            },
            error: () => {
                this.loading.save = false;
                this.formGroup.enable();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Listen to the changes of the clients_id field to update the type field.
     * If the client has a config, the type field will be updated with the allowed types.
     * If the client doesn't have a config, the type field will be disabled.
     * If the mode is update, the type field will be disabled.     *
     */
    private handleNucleoohRequestTypeValues() {
        this.formGroup.controls['clients_id'].valueChanges.subscribe((value) => {
            if (!value || !this.profileService.profile?.clients) return;

            const typeRequests = [
                {
                    id: RequestType.APPROVAL_ART,
                    name: 'requests.type.approval_art',
                    disabled: false,
                },
                {
                    id: RequestType.QUOTE,
                    name: 'requests.type.quote',
                    disabled: false,
                },
                {
                    id: RequestType.APPROVAL_CAMPAIGN,
                    name: 'requests.type.approval_campaign',
                    disabled: false,
                },

                {
                    id: RequestType.BUSINESS_PROPOSAL,
                    name: 'requests.type.business_proposal',
                    disabled: false,
                },
            ];

            if (this.requestSettings.mode === 'update') {
                this.typeRequests = typeRequests;
                return;
            }

            this.formGroup.controls['type'].enable();

            const allowedTypesJoined: string[][] = [];

            value.forEach((clientId: any) => {
                const allowedTypes = this.clientAllowedTypesMap.get(clientId);
                if (!allowedTypes) return;
                allowedTypesJoined.push(allowedTypes);
            });

            const allowedTypesJoinedIntersect = intersection(...allowedTypesJoined);

            this.typeRequests = typeRequests.filter((type) => {
                return allowedTypesJoinedIntersect.includes(type.id);
            });
        });
    }

    private parseRequest(): NucleoohRequest[] {
        let clientIds = this.formGroup.controls['clients_id'].value;

        if (isNumber(clientIds)) {
            clientIds = [clientIds];
        }

        const nucleoohRequests: NucleoohRequest[] = [];

        for (const id of clientIds) {
            const request = {
                ...this.formGroup.getRawValue(),
                clients_id: id,
                name: `${this.formGroup.controls['name'].value}`,
            };

            request.start_date = `${Dates.format(request.start_date, DateFormat.DATE_01)}`;
            request.finish_date = `${Dates.format(request.finish_date, DateFormat.DATE_01)}`;

            nucleoohRequests.push(request);
        }

        return nucleoohRequests;
    }

    /**
     * Listen to the changes of the finish_date field to compute the difference in days between
     * the start_date and the finish_date.
     **/
    private handleTimeInDays() {
        combineLatest([
            this.formGroup.controls['start_date'].valueChanges,
            this.formGroup.controls['finish_date'].valueChanges,
        ])
            .pipe(takeUntil(this.onDestroy))
            .subscribe(([start, finish]) => {
                if (start && finish) {
                    this.timeInDays = Duration.convertRangeToReadableTime(start, endOfDay(finish), 1);
                }
            });
    }

    private setFormData(currentValue: NucleoohRequest) {
        this.formGroup.disable();
        setTimeout(() => {
            this.formGroup.patchValue({
                type: currentValue.type,
                name: currentValue.name,
                description: currentValue.description,
                start_date: new Date(currentValue.start_date + DateFormat.START_HOUR),
                finish_date: new Date(currentValue.finish_date + DateFormat.END_HOUR),
                amount: currentValue.amount,
                clients_id:
                    this.requestSettings.mode === 'create'
                        ? this.formGroup.get('clients_id')?.value
                        : currentValue.client.id,
            });

            this.creatorUpdater = {
                creator: {
                    id: 0,
                    date: currentValue.created_at,
                },
                updater: {
                    id: 0,
                    date: currentValue.updated_at,
                },
            };

            if (this.requestSettings.editable.basicInformation) {
                this.formGroup.enable();
                this.formGroup.get('clients_id')?.disable();
                this.formGroup.get('type')?.disable();
            }
        });
    }
}
