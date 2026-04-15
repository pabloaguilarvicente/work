import { NgClass } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, Inject, inject, ViewEncapsulation } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { fuseAnimations } from '@fuse/animations';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianTooltipDirective } from '@invian/directives/tooltip/tooltip.directive';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { InvianValidators } from '@invian/validators/validators';
import { IntegrationError } from '@modules/pages/organization/integrations/settings-dialog/settings-dialog.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { randomId } from '@shared/functions/randomId';
import { trimForm } from '@shared/functions/trimForm';
import { SortDirection } from '@shared/models/query-params';
import { Integration, IntegrationId } from '@shared/services/integrations/integrations.model';
import { IntegrationsService } from '@shared/services/integrations/integrations.service';
import { integrationsThirdPartyData } from '@shared/services/integrations/third-party/third-party.model';
import { get } from 'lodash-es';

@Component({
    selector: 'app-settings-dialog',
    templateUrl: './settings-dialog.component.html',
    styleUrls: ['./settings-dialog.component.scss'],
    animations: [fuseAnimations],
    imports: [
        NgClass,
        MatIconModule,
        MatButtonModule,
        MatProgressSpinnerModule,
        MatTooltipModule,
        MatSlideToggleModule,
        MatDialogModule,
        FormsModule,
        ReactiveFormsModule,
        MatInputModule,
        MatFormFieldModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
        InvianTooltipDirective,
    ],
    encapsulation: ViewEncapsulation.None,
})
export class SettingsDialogComponent {
    public integrationIds = IntegrationId;
    public integrationsThirdPartyData = integrationsThirdPartyData;
    public testResult: 'ok' | 'error' | null = null;
    public testErrorMessage: string | null = null;
    private translate = inject(TranslateService);
    public formGroup: FormGroup = new FormGroup({
        enabled: new FormControl<boolean>(true),
    });

    public loading = {
        general: false,
        test: false,
    };

    public operationTypeSelector: SelectorConfig = {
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
    };

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: Integration | null,
        private matDialogRef: MatDialogRef<SettingsDialogComponent>,
        private invianMessages: InvianMessagesService,
        private integrationsService: IntegrationsService
    ) {
        this.formInit();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup.controls['enabled'].setValue(get(this.data, 'enabled', true));

        switch (this.data?.third_party.id) {
            case IntegrationId.HIVESTACK:
                this.formGroup.addControl(
                    'configurations',
                    new FormGroup({
                        url: new FormControl<string | null>(get(this.data, 'configurations.url', null), [
                            Validators.required,
                            InvianValidators.isURL,
                        ]),
                        access_key: new FormControl<string | null>(
                            get(this.data, 'configurations.access_key', null),
                            Validators.required
                        ),
                        secret_key: new FormControl<string | null>(
                            get(this.data, 'configurations.secret_key', null),
                            Validators.required
                        ),
                    })
                );
                break;
            case IntegrationId.MAGNITE:
                this.formGroup.addControl(
                    'configurations',
                    new FormGroup({
                        url: new FormControl<string | null>(get(this.data, 'configurations.url', null), [
                            Validators.required,
                            InvianValidators.isURL,
                        ]),
                        username: new FormControl<string | null>(
                            get(this.data, 'configurations.username', null),
                            Validators.required
                        ),
                        password: new FormControl<string | null>(get(this.data, 'configurations.password', null), [
                            Validators.required,
                            Validators.minLength(4),
                        ]),
                        account_id: new FormControl<string | null>(
                            get(this.data, 'configurations.account_id', null),
                            Validators.required
                        ),
                        site_id: new FormControl<string | null>(
                            get(this.data, 'configurations.site_id', null),
                            Validators.required
                        ),
                        size_id: new FormControl<string | null>(
                            get(this.data, 'configurations.size_id', null),
                            Validators.required
                        ),
                        zone_id: new FormControl<string | null>(
                            get(this.data, 'configurations.zone_id', null),
                            Validators.required
                        ),
                    })
                );
                break;
            case IntegrationId.PLACE_EXCHANGE:
                this.formGroup.addControl(
                    'configurations',
                    new FormGroup({
                        url: new FormControl<string | null>(get(this.data, 'configurations.url', null), [
                            Validators.required,
                            InvianValidators.isURL,
                        ]),
                        username: new FormControl<string | null>(
                            get(this.data, 'configurations.username', null),
                            Validators.required
                        ),
                        password: new FormControl<string | null>(get(this.data, 'configurations.password', null), [
                            Validators.required,
                            Validators.minLength(4),
                        ]),
                        org_id: new FormControl<string | null>(
                            get(this.data, 'configurations.org_id', null),
                            Validators.required
                        ),
                    })
                );
                break;
            case IntegrationId.IVC:
                this.formGroup.addControl(
                    'configurations',
                    new FormGroup({
                        token: new FormControl<string | null>(
                            get(this.data, 'configurations.token', null),
                            Validators.required
                        ),
                        operation_types: new FormControl<number[] | null>(
                            get(this.data, 'configurations.operation_types', null),
                            Validators.required
                        ),
                        synchronization_interval: new FormControl<number | null>(
                            get(this.data, 'configurations.synchronization_interval', null),
                            [Validators.min(0), Validators.required]
                        ),
                        vehicle_code: new FormControl<number | null>(
                            get(this.data, 'configurations.vehicle_code', null),
                            [Validators.min(0), Validators.required]
                        ),
                    })
                );
                break;
            case IntegrationId.OUTCON:
                this.formGroup.addControl(
                    'configurations',
                    new FormGroup({
                        url: new FormControl<string | null>(get(this.data, 'configurations.url', null), [
                            Validators.required,
                            InvianValidators.isURL,
                        ]),
                        publisher_id: new FormControl<string | null>(
                            get(this.data, 'configurations.publisher_id', null),
                            Validators.required
                        ),
                    })
                );
                break;
            case IntegrationId.ADMOOH:
                this.formGroup.addControl(
                    'configurations',
                    new FormGroup({
                        url: new FormControl<string | null>(get(this.data, 'configurations.url', null), [
                            Validators.required,
                            InvianValidators.isURL,
                        ]),
                        access_token: new FormControl<string | null>(
                            get(this.data, 'configurations.access_token', null),
                            Validators.required
                        ),
                        company_id: new FormControl<string | null>(
                            get(this.data, 'configurations.company_id', null),
                            Validators.required
                        ),
                    })
                );
                break;
            case IntegrationId.ADSMOVIL_OOH:
                this.formGroup.addControl(
                    'configurations',
                    new FormGroup({
                        token: new FormControl<string | null>(
                            get(this.data, 'configurations.token', null),
                            Validators.required
                        ),
                        url: new FormControl<string | null>(get(this.data, 'configurations.url', null), [
                            Validators.required,
                            InvianValidators.isURL,
                        ]),
                    })
                );
                break;
            case IntegrationId.LATIN_AD:
                this.formGroup.addControl(
                    'configurations',
                    new FormGroup({
                        url: new FormControl<string | null>(get(this.data, 'configurations.url', null), [
                            Validators.required,
                            InvianValidators.isURL,
                        ]),
                    })
                );
                break;
            case IntegrationId.BEEYOND:
                this.formGroup.addControl(
                    'configurations',
                    new FormGroup({
                        url: new FormControl<string | null>(get(this.data, 'configurations.url', null), [
                            Validators.required,
                            InvianValidators.isURL,
                        ]),
                    })
                );
                break;
            case IntegrationId.VIOOH:
                this.formGroup.addControl(
                    'configurations',
                    new FormGroup({
                        url: new FormControl<string | null>(get(this.data, 'configurations.url', null), [
                            Validators.required,
                            InvianValidators.isURL,
                        ]),
                        pop_url: new FormControl<string | null>(get(this.data, 'configurations.pop_url', null), [
                            Validators.required,
                            InvianValidators.isURL,
                        ]),
                        ad_controller_url: new FormControl<string | null>(
                            get(this.data, 'configurations.ad_controller_url', null),
                            [Validators.required, InvianValidators.isURL]
                        ),
                        api_key: new FormControl<string | null>(
                            get(this.data, 'configurations.api_key', null),
                            Validators.required
                        ),
                        pop_api_key: new FormControl<string | null>(
                            get(this.data, 'configurations.pop_api_key', null),
                            Validators.required
                        ),
                        market: new FormControl<string | null>(
                            get(this.data, 'configurations.market', null),
                            Validators.required
                        ),
                    })
                );
                break;
            case IntegrationId.VISTAR_MEDIA:
                this.formGroup.addControl(
                    'configurations',
                    new FormGroup({
                        url: new FormControl<string | null>(get(this.data, 'configurations.url', null), [
                            Validators.required,
                            InvianValidators.isURL,
                        ]),
                        network_id: new FormControl<string | null>(
                            get(this.data, 'configurations.network_id', null),
                            Validators.required
                        ),
                        api_key: new FormControl<string | null>(
                            get(this.data, 'configurations.api_key', null),
                            Validators.required
                        ),
                    })
                );
                break;
        }
    }

    private createIntegration(): void {
        const params = this.formGroup.value;

        params.third_party_id = this.data?.third_party.id;

        this.integrationsService.create(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.matDialogRef.close(response.data);
            },
            error: () => {
                this.formGroup.enable();
                this.loading.general = false;
            },
        });
    }

    private updateIntegration(): void {
        if (!this.data?.id) return;

        const params = this.formGroup.value;

        this.integrationsService.update(this.data.id, params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.matDialogRef.close(response.data);
            },
            error: () => {
                this.formGroup.enable();
                this.loading.general = false;
            },
        });
    }

    private formattedError(error: HttpErrorResponse): string {
        const thirdPartyId = this.data!.third_party.id;
        const status = error.status;

        const transformedStatusMap: Record<number, Record<number, IntegrationError>> = {
            [IntegrationId.ADSMOVIL_OOH]: {
                500: IntegrationError.NotFound,
                401: IntegrationError.Unauthorized,
                404: IntegrationError.NotFound,
            },
            [IntegrationId.PLACE_EXCHANGE]: {
                500: IntegrationError.NotFound,
                403: IntegrationError.Unauthorized,
                404: IntegrationError.NotFound,
            },
            [IntegrationId.OUTCON]: {
                500: IntegrationError.NotFound,
                400: IntegrationError.Unauthorized,
                404: IntegrationError.NotFound,
            },
            [IntegrationId.HIVESTACK]: {
                500: IntegrationError.NotFound,
                401: IntegrationError.Unauthorized,
                404: IntegrationError.NotFound,
            },
            [IntegrationId.VIOOH]: {
                500: IntegrationError.NotFound,
                401: IntegrationError.Unauthorized,
                404: IntegrationError.NotFound,
            },
        };

        if (thirdPartyId in transformedStatusMap) {
            const override = transformedStatusMap[thirdPartyId][status];
            if (override !== undefined) {
                return this.translate.instant(override);
            }
        }

        return error?.error?.data ? JSON.stringify(error.error.data) : error?.message;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Test the integration
     */
    public testIntegration(): void {
        if (!this.data) return;

        this.loading.test = true;
        this.testResult = null;
        this.testErrorMessage = null;
        this.formGroup.disable();

        const params = this.formGroup.value;
        const data: Record<string, string | number> = {
            third_party_id: this.data.third_party.id,
        };

        switch (this.data.third_party.id) {
            case IntegrationId.HIVESTACK:
                data['url'] = params.configurations.url;
                data['access_key'] = params.configurations.access_key;
                data['secret_key'] = params.configurations.secret_key;
                data['screen_id'] = randomId();
                break;
            case IntegrationId.PLACE_EXCHANGE:
                data['url'] = params.configurations.url;
                data['username'] = params.configurations.username;
                data['password'] = params.configurations.password;
                break;
            case IntegrationId.OUTCON:
                data['url'] = params.configurations.url;
                data['publisher_id'] = params.configurations.publisher_id;
                break;
            case IntegrationId.ADSMOVIL_OOH:
                data['token'] = params.configurations.token;
                data['url'] = params.configurations.url;
                data['uuid'] = randomId();
                break;
            case IntegrationId.VIOOH: {
                const assetUuid = randomId();
                const unixTime = Math.floor(Date.now() / 1000);
                data['url'] = params.configurations.url;
                data['api_key'] = params.configurations.api_key;
                data['market'] = params.configurations.market;
                data['asset_uuid'] = assetUuid;
                data['play_id'] = `${params.configurations.market}-${assetUuid}-${unixTime}`;
                data['play_duration_millis'] = 10000;
                break;
            }
        }

        this.integrationsService.verify(data).subscribe({
            next: () => {
                this.invianMessages.success('configuration.successful_validation');
                this.testResult = 'ok';
                this.testErrorMessage = null;
                this.formGroup.enable();
                this.loading.test = false;
            },
            error: (error: HttpErrorResponse) => {
                if (
                    (this.data?.third_party.id === IntegrationId.HIVESTACK ||
                        this.data?.third_party.id === IntegrationId.ADSMOVIL_OOH) &&
                    error.status === 404 &&
                    error.error.data
                ) {
                    this.invianMessages.success('configuration.successful_validation');
                    this.testResult = 'ok';
                    this.testErrorMessage = null;
                } else {
                    this.invianMessages.error('configuration.unsuccessful_validation');
                    this.testResult = 'error';
                    this.testErrorMessage = this.formattedError(error);
                }

                this.formGroup.enable();
                this.loading.test = false;
            },
        });
    }

    public cancel(): void {
        this.matDialogRef.close();
    }

    public submit(): void {
        if (!this.formGroup.dirty || this.formGroup.invalid) return;

        this.loading.general = true;

        trimForm(this.formGroup);
        this.formGroup.disable();

        if (this.data?.id) {
            this.updateIntegration();
        } else {
            this.createIntegration();
        }
    }
}
