import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatStepperModule } from '@angular/material/stepper';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianCreatorUpdaterInfoComponent } from '@invian/components/creator-updater-info/creator-updater-info.component';
import { CreatorUpdaterMap } from '@invian/components/creator-updater-info/creator-updater-info.model';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianInputDateRangeComponent } from '@invian/components/input-date-range/input-date-range.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianOnlyNumbersDirective } from '@invian/directives/only-numbers/only-numbers.directive';
import { Currencies } from '@invian/pipes/currencies/currencies.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { Request, RequestSettings, RequestType } from '@modules/admin/apps/nucleooh/requests/requests.model';
import { RequestsService } from '@modules/admin/apps/nucleooh/requests/requests.service';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { trimForm } from '@shared/functions/trimForm';
import { SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { StepperService } from '@shared/services/stepper.service';
import { addDays, isAfter, isBefore, startOfDay } from 'date-fns';
import { cloneDeep } from 'lodash-es';
import { Observable, Subject, of, takeUntil } from 'rxjs';

@Component({
    selector: 'requests-basic-information',
    templateUrl: 'basic-information.component.html',
    imports: [
        MatFormFieldModule,
        ReactiveFormsModule,
        MatDatepickerModule,
        MatTooltipModule,
        MatButtonModule,
        MatProgressSpinnerModule,
        MatInputModule,
        TranslateModule,
        MatSelectModule,
        MatStepperModule,
        FuseAlertComponent,
        InvianTimeAgoPipe,
        InvianDatesPipe,
        InvianMediaFilesComponent,
        InvianInputDateRangeComponent,
        InvianFormSelectFieldComponent,
        InvianCreatorUpdaterInfoComponent,
        InvianOnlyNumbersDirective,
    ],
})
export class BasicInformationComponent implements OnInit, OnDestroy {
    private onDestroy = new Subject<void>();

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

    public creatorUpdater: CreatorUpdaterMap | null = null;
    public currencyCode = Currencies.getCurrency();
    public formGroup!: FormGroup;

    public loading = {
        save: false,
    };

    public request: Request | null = null;
    public requestSettings!: RequestSettings;

    public today = startOfDay(new Date());
    public tomorrow = addDays(this.today, 1);

    public typeRequestsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        dataSource: [
            { id: RequestType.APPROVAL_ART, name: 'requests.type.approval_art', disabled: false },
            { id: RequestType.APPROVAL_CAMPAIGN, name: 'requests.type.approval_campaign', disabled: false },
            { id: RequestType.BUSINESS_PROPOSAL, name: 'requests.type.business_proposal', disabled: false },
        ],
    };

    /**
     * Constructor
     */
    constructor(
        private translateService: TranslateService,
        private requestService: RequestsService,
        private stepperService: StepperService
    ) {
        this.formGroup = new FormGroup({
            type: new FormControl(null, [Validators.required]),
            name: new FormControl(null, [Validators.required]),
            description: new FormControl(null, [Validators.minLength(1), Validators.maxLength(1000)]),
            start_date: new FormControl(null, [Validators.required]),
            finish_date: new FormControl(null, [Validators.required]),
            amount: new FormControl(null, [Validators.nullValidator]),
            advertisers_id: new FormControl(null, [Validators.required]),
            expired_at: new FormControl({
                value: null,
                disabled: true,
            }),
        });

        this.formGroup.controls['start_date'].valueChanges.pipe(takeUntil(this.onDestroy)).subscribe((value: Date) => {
            if (!value) return;

            if (!isAfter(value, this.today)) {
                this.formGroup.controls['expired_at'].setValue(null);
                this.formGroup.controls['expired_at'].disable();
                return;
            }

            if (
                !this.formGroup.controls['expired_at'].value ||
                isAfter(this.formGroup.controls['expired_at'].value, value)
            ) {
                this.formGroup.controls['expired_at'].setValue(value);
            }

            if (!isBefore(new Date(), value)) {
                this.formGroup.controls['expired_at'].disable();
            } else if (this.formGroup.controls['start_date'].enabled) {
                this.formGroup.controls['expired_at'].enable();
            }
        });
    }

    ngOnInit(): void {
        this.requestService.requestValue$.pipe(takeUntil(this.onDestroy)).subscribe((request) => {
            this.request = request;
            if (request) this.setFormData(request);
        });

        this.requestService.requestSettingsValue$.pipe(takeUntil(this.onDestroy)).subscribe((requestSettings) => {
            this.requestSettings = requestSettings;
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public cancel() {
        this.setFormData(this.request as Request);
    }

    public save() {
        if (this.formGroup.invalid || this.loading.save || !this.formGroup.dirty) {
            return;
        }

        this.loading.save = true;

        trimForm(this.formGroup);

        const newRequest: Request = this.parseRequestDates(this.formGroup.value);

        this.formGroup.disable();

        let action$: Observable<ResponseI> = of({ data: null, message: '', code: 400, error: false });

        if (!this.request) {
            action$ = this.requestService.addRequest(removeNulls(newRequest));
        } else if (this.request?.id) {
            action$ = this.requestService.updateRequest(this.request.id, newRequest);
        }

        action$.subscribe({
            next: (response) => {
                this.loading.save = false;
                this.request = response.data;
                this.requestService.requestNext = response.data;

                this.formGroup.enable();
                this.formGroup.markAsPristine();

                this.requestService.setRequestSettingsByKey('fullfilled.basicInformation', true);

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

    private parseRequestDates(request: Request): Request {
        request = cloneDeep(request);

        request.start_date = `${Dates.format(request.start_date, DateFormat.DATE_01)}`;
        request.finish_date = `${Dates.format(request.finish_date, DateFormat.DATE_01)}`;

        if (request.expired_at) {
            request.expired_at = `${Dates.format(request.expired_at, DateFormat.DATETIME_01)}`;
        } else {
            request.expired_at = null;
        }

        return request;
    }

    private setFormData(currentValue: Request) {
        this.formGroup.disable();

        this.formGroup.patchValue({
            type: currentValue.type,
            name: currentValue.name,
            description: currentValue.description,
            start_date: new Date(currentValue.start_date + DateFormat.START_HOUR),
            finish_date: new Date(currentValue.finish_date + DateFormat.END_HOUR),
            expired_at: currentValue.expired_at ? new Date(currentValue.expired_at) : null,
            amount: currentValue.amount,
            advertisers_id: currentValue.advertiser?.id,
        });

        this.creatorUpdater = {
            creator: {
                id: currentValue.generated?.id ?? null,
                name: currentValue.generated?.name ?? '',
                lastname: currentValue.generated?.lastname ?? '',
                avatar_url: currentValue.generated?.avatar_url,
                date: currentValue.generated?.at,
            },
            updater: {
                id: 0,
                date: currentValue.updated_at,
            },
        };

        if (currentValue.advertiser) {
            this.advertiserSelectorConfig.dataSource = [currentValue.advertiser];
        }

        setTimeout(() => {
            if (!this.requestSettings.editable.basicInformation) return;
            this.formGroup.enable();
            this.formGroup.controls['type'].disable();

            if (!this.formGroup.controls['expired_at'].value) {
                this.formGroup.controls['expired_at'].disable();
            }
        });
    }
}
