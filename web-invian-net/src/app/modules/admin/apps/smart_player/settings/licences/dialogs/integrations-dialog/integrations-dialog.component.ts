import { NgClass } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianTooltipDirective } from '@invian/directives/tooltip/tooltip.directive';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { LicencesIntegration } from '@modules/admin/apps/smart_player/settings/licences/dialogs/integrations-dialog/licences-integrations.model';
import { LicencesIntegrationsService } from '@modules/admin/apps/smart_player/settings/licences/dialogs/integrations-dialog/licences-integrations.service';
import { SmartPlayerLicence } from '@modules/admin/apps/smart_player/settings/licences/licences.model';
import { IntegrationError } from '@modules/pages/organization/integrations/settings-dialog/settings-dialog.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { InvianCloseDialog } from '@shared/functions/close-dialog';
import { trimForm } from '@shared/functions/trimForm';
import { SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import {
    Integration,
    IntegrationConfigurationAdmooh,
    IntegrationConfigurationAdsmovilOOH,
    IntegrationConfigurationBeeyond,
    IntegrationConfigurationHivesTack,
    IntegrationConfigurationOutcon,
    IntegrationConfigurationPlaceExchange,
    IntegrationConfigurationViooh,
    IntegrationId,
} from '@shared/services/integrations/integrations.model';
import {
    IntegrationsThirdParty,
    integrationsThirdPartyData,
    IntegrationsThirdPartyTypes,
} from '@shared/services/integrations/third-party/third-party.model';
import { get } from 'lodash-es';
import { concat, Observable } from 'rxjs';

interface IntegrationsDialogData {
    licence: SmartPlayerLicence;
    integrations: Integration[];
}

@Component({
    selector: 'app-integrations-dialog',
    templateUrl: './integrations-dialog.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        MatDialogModule,
        MatFormFieldModule,
        MatInputModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
        InvianTooltipDirective,
    ],
})
export class IntegrationsDialogComponent extends InvianCloseDialog<IntegrationsDialogComponent> implements OnInit {
    public formGroup: FormGroup = new FormGroup({
        integrations_id: new FormControl<number | null>(null, Validators.required),
        configurations: new FormGroup({}),
    });
    public loading = {
        licences: false,
        adding: false,
        deleting: new Set<number>(),
        updating: false,
        test: new Set<number>(),
    };
    public licencesIntegrations: LicencesIntegration[] = [];
    public integrationsFormGroup: FormGroup = new FormGroup({});
    public integrationIds = IntegrationId;
    public integrationSelected: IntegrationsThirdParty | null = null;
    public integrationsThirdPartyData = integrationsThirdPartyData;
    public integrationsSelectorConfig: SelectorConfig<Integration> = {
        fieldConfig: {
            value: 'id',
            labels: 'third_party.name',
            disable: (row) => {
                return (
                    !row?.enabled ||
                    this.licencesIntegrations.some((item) => item.integration.third_party.id === row?.third_party.id)
                );
            },
            tooltip: (row) => {
                if (!row) return '';

                if (!row.enabled) return this.translate.instant('disabled.integration_all_faces');

                const alreadyAdded = this.licencesIntegrations.some(
                    (item) => item.integration.third_party.id === row.third_party.id
                );

                if (alreadyAdded) return this.translate.instant('integrations.tooltip.already_added');

                return '';
            },
        },
        dataSource: this.data.integrations,
    };
    public testResults = new Map<number, 'ok' | 'error'>();
    public testErrorMessages = new Map<number, string>();

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: IntegrationsDialogData,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private licencesIntegrationsService: LicencesIntegrationsService,
        private translate: TranslateService
    ) {
        super();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.getLicencesIntegrations();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getLicencesIntegrations(): void {
        this.loading.licences = true;
        this.formGroup.disable();

        const params = {
            licences: this.data.licence.id,
            third_party_types: [
                IntegrationsThirdPartyTypes.PROGRAMMATIC_SSP,
                IntegrationsThirdPartyTypes.PROGRAMMATIC_DSP,
                IntegrationsThirdPartyTypes.AUDIT,
            ],
            sort: { created_at: SortDirection.DESC },
            paginate: false,
        };
        this.licencesIntegrationsService.getAll(params).subscribe({
            next: (response) => {
                this.licencesIntegrations = response.data;

                this.formGroup.enable();
                this.loading.licences = false;

                this.setIntegrationsFormGroup();
            },
            error: () => {
                this.formGroup.enable();
                this.loading.licences = false;
            },
        });
    }

    private setIntegrationsFormGroup(): void {
        this.licencesIntegrations.forEach((item) => {
            this.setIntegrationFormGroup(item);
        });

        this.onBeforeClose();
    }

    private setIntegrationFormGroup(item: LicencesIntegration): void {
        switch (item.integration.third_party.id) {
            case IntegrationId.HIVESTACK:
                this.integrationsFormGroup.addControl(
                    item.id.toString(),
                    new FormGroup({
                        configurations: new FormGroup({
                            screen_id: new FormControl<string | null>(
                                get(item, 'configurations.screen_id', null),
                                Validators.required
                            ),
                        }),
                    })
                );
                break;
            case IntegrationId.PLACE_EXCHANGE:
                this.integrationsFormGroup.addControl(
                    item.id.toString(),
                    new FormGroup({
                        configurations: new FormGroup({
                            ad_unit_name: new FormControl<string | null>(
                                get(item, 'configurations.ad_unit_name', null),
                                Validators.required
                            ),
                        }),
                    })
                );
                break;
            case IntegrationId.MAGNITE:
                this.integrationsFormGroup.addControl(
                    item.id.toString(),
                    new FormGroup({
                        configurations: new FormGroup({}),
                    })
                );
                break;
            case IntegrationId.IVC:
                this.integrationsFormGroup.addControl(
                    item.id.toString(),
                    new FormGroup({
                        configurations: new FormGroup({}),
                    })
                );
                break;
            case IntegrationId.OUTCON:
                this.integrationsFormGroup.addControl(
                    item.id.toString(),
                    new FormGroup({
                        configurations: new FormGroup({
                            internal_id: new FormControl<string | null>(
                                get(item, 'configurations.internal_id', null),
                                Validators.required
                            ),
                        }),
                    })
                );
                break;

            case IntegrationId.ADSMOVIL_OOH:
                this.integrationsFormGroup.addControl(
                    item.id.toString(),
                    new FormGroup({
                        configurations: new FormGroup({
                            uuid: new FormControl<string | null>(
                                get(item, 'configurations.uuid', null),
                                Validators.required
                            ),
                        }),
                    })
                );
                break;
            case IntegrationId.LATIN_AD:
                this.integrationsFormGroup.addControl(
                    item.id.toString(),
                    new FormGroup({
                        configurations: new FormGroup({
                            uuid: new FormControl<string | null>(
                                get(item, 'configurations.uuid', null),
                                Validators.required
                            ),
                        }),
                    })
                );
                break;
            case IntegrationId.BEEYOND:
                this.integrationsFormGroup.addControl(
                    item.id.toString(),
                    new FormGroup({
                        configurations: new FormGroup({
                            uuid: new FormControl<string | null>(
                                get(item, 'configurations.uuid', null),
                                Validators.required
                            ),
                        }),
                    })
                );
                break;
            case IntegrationId.VIOOH:
                this.integrationsFormGroup.addControl(
                    item.id.toString(),
                    new FormGroup({
                        configurations: new FormGroup({
                            asset_uuid: new FormControl<string | null>(
                                get(item, 'configurations.asset_uuid', null),
                                Validators.required
                            ),
                        }),
                    })
                );
                break;
            case IntegrationId.VISTAR_MEDIA:
                this.integrationsFormGroup.addControl(
                    item.id.toString(),
                    new FormGroup({
                        configurations: new FormGroup({
                            venue_id: new FormControl<string | null>(
                                get(item, 'configurations.venue_id', null),
                                Validators.required
                            ),
                        }),
                    })
                );
                break;
        }
    }

    /**
     * Subscription at closing
     */
    private onBeforeClose(): void {
        this.beforeClose().subscribe(() => {
            this.onCloseDialog();
        });
    }

    /**
     * Error at format
     */
    private formattedError(error: HttpErrorResponse, thirdPartyId: IntegrationId): string {
        const status = error.status;

        const transformedStatusMap: Record<number, Record<number, IntegrationError>> = {
            [IntegrationId.ADSMOVIL_OOH]: {
                401: IntegrationError.Unauthorized,
                404: IntegrationError.FaceNotFound,
            },
            [IntegrationId.PLACE_EXCHANGE]: {
                403: IntegrationError.Unauthorized,
                404: IntegrationError.FaceNotFound,
                429: IntegrationError.RateLimited,
            },
            [IntegrationId.OUTCON]: {
                400: IntegrationError.Unauthorized,
                404: IntegrationError.FaceNotFound,
            },
            [IntegrationId.HIVESTACK]: {
                401: IntegrationError.Unauthorized,
                404: IntegrationError.FaceNotFound,
            },
            [IntegrationId.ADMOOH]: {
                401: IntegrationError.Unauthorized,
                404: IntegrationError.FaceNotFound,
            },
            [IntegrationId.LATIN_AD]: {
                401: IntegrationError.Unauthorized,
                404: IntegrationError.FaceNotFound,
            },
            [IntegrationId.BEEYOND]: {
                500: IntegrationError.Unauthorized,
                404: IntegrationError.FaceNotFound,
            },
            [IntegrationId.VIOOH]: {
                401: IntegrationError.Unauthorized,
                404: IntegrationError.FaceNotFound,
            },
        };

        if (thirdPartyId in transformedStatusMap) {
            const override = transformedStatusMap[thirdPartyId][status];
            if (override !== undefined) {
                return this.translate.instant(override);
            }
        }

        return error?.error?.data ? JSON.stringify(error.error.data) : error.error.message;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Close Dialog
     */
    public onCloseDialog(): void {
        this.closeDialog([this.formGroup, this.integrationsFormGroup]);
    }

    public integrationsFormGroups(id: number) {
        return this.integrationsFormGroup.controls[id.toString()] as FormGroup;
    }

    public onIntegrationSelectionChange(data: Integration): void {
        this.integrationSelected = data.third_party;

        switch (this.integrationSelected.id) {
            case IntegrationId.HIVESTACK:
                this.formGroup.setControl(
                    'configurations',
                    new FormGroup({
                        screen_id: new FormControl<string | null>(null, Validators.required),
                    })
                );
                break;
            case IntegrationId.PLACE_EXCHANGE:
                this.formGroup.setControl(
                    'configurations',
                    new FormGroup({
                        ad_unit_name: new FormControl<string | null>(null, Validators.required),
                    })
                );
                break;
            case IntegrationId.MAGNITE:
                this.formGroup.setControl('configurations', new FormGroup({}));
                break;
            case IntegrationId.IVC:
                this.formGroup.setControl('configurations', new FormGroup({}));
                break;
            case IntegrationId.OUTCON:
                this.formGroup.setControl(
                    'configurations',
                    new FormGroup({
                        internal_id: new FormControl<string | null>(null, Validators.required),
                    })
                );
                break;
            case IntegrationId.ADSMOVIL_OOH:
                this.formGroup.setControl(
                    'configurations',
                    new FormGroup({
                        uuid: new FormControl<string | null>(null, Validators.required),
                    })
                );
                break;
            case IntegrationId.LATIN_AD:
                this.formGroup.setControl(
                    'configurations',
                    new FormGroup({
                        uuid: new FormControl<string | null>(null, Validators.required),
                    })
                );
                break;
            case IntegrationId.BEEYOND:
                this.formGroup.setControl(
                    'configurations',
                    new FormGroup({
                        uuid: new FormControl<string | null>(null, Validators.required),
                    })
                );
                break;
            case IntegrationId.VIOOH:
                this.formGroup.setControl(
                    'configurations',
                    new FormGroup({
                        asset_uuid: new FormControl<string | null>(null, Validators.required),
                    })
                );
                break;
            case IntegrationId.VISTAR_MEDIA:
                this.formGroup.setControl(
                    'configurations',
                    new FormGroup({
                        venue_id: new FormControl<string | null>(null, Validators.required),
                    })
                );
                break;
        }
    }

    /**
     * Submit
     */
    public submit(): void {
        this.loading.updating = true;
        this.formGroup.disable();
        this.integrationsFormGroup.disable();

        const observables: Observable<ResponseI<LicencesIntegration>>[] = [];

        Object.keys(this.integrationsFormGroup.controls).forEach((key) => {
            if (this.integrationsFormGroup.controls[key].dirty) {
                const params = trimForm(this.integrationsFormGroup.controls[key] as FormGroup).value;
                observables.push(this.licencesIntegrationsService.update(parseInt(key), params));
            }
        });

        concat(...observables).subscribe({
            complete: () => {
                this.invianMessages.success('updated.success');

                this.formGroup.enable();
                this.integrationsFormGroup.enable();
                this.integrationsFormGroup.markAsPristine();
                this.loading.updating = false;
            },
            error: () => {
                this.formGroup.enable();
                this.integrationsFormGroup.enable();
                this.loading.updating = false;
            },
        });
    }

    /**
     * Add the integration
     */
    public addIntegration(): void {
        this.loading.adding = true;
        this.formGroup.disable();
        this.integrationsFormGroup.disable();
        this.integrationsFormGroup.markAsPristine();

        const params = trimForm(this.formGroup).value;
        params.licences_id = this.data.licence.id;

        this.licencesIntegrationsService.create(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.formGroup.reset();

                this.integrationSelected = null;
                this.formGroup.setControl('configurations', new FormGroup({}));

                this.licencesIntegrations.unshift(response.data);

                this.setIntegrationFormGroup(response.data);

                this.formGroup.enable();
                this.integrationsFormGroup.enable();
                this.loading.adding = false;
            },
            error: () => {
                this.formGroup.enable();
                this.integrationsFormGroup.enable();
                this.loading.adding = false;
            },
        });
    }

    /**
     * Delete the integration
     */
    public deleteIntegration(id: number): void {
        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    this.loading.deleting.add(id);
                    this.formGroup.disable();
                    this.integrationsFormGroup.disable();
                    this.integrationsFormGroup.markAsPristine();

                    this.licencesIntegrationsService.delete(id).subscribe({
                        next: (response) => {
                            this.invianMessages.success(response.message);

                            this.licencesIntegrations = this.licencesIntegrations.filter((item) => item.id !== id);
                            this.integrationsFormGroup.removeControl(id.toString());

                            this.formGroup.enable();
                            this.integrationsFormGroup.enable();
                            this.loading.deleting.delete(id);
                            this.testResults.delete(id);
                            this.testErrorMessages.delete(id);
                        },
                        error: () => {
                            this.formGroup.enable();
                            this.integrationsFormGroup.enable();
                            this.loading.deleting.delete(id);
                        },
                    });
                }
            });
    }

    /**
     * Test the integration
     */
    public testIntegration(integration: LicencesIntegration, integrationFormGroup: FormGroup): void {
        this.loading.test.add(integration.id);
        this.testResults.delete(integration.id);
        this.testErrorMessages.delete(integration.id);
        integrationFormGroup.disable();

        const params = integrationFormGroup.value;
        const data: Record<string, string | number | null> = {
            third_party_id: integration.integration.third_party.id,
        };

        switch (integration.integration.third_party.id) {
            case IntegrationId.HIVESTACK: {
                const configurations = integration.integration.configurations as IntegrationConfigurationHivesTack;
                data['url'] = configurations.url;
                data['access_key'] = configurations.access_key;
                data['secret_key'] = configurations.secret_key;
                data['screen_id'] = params.configurations.screen_id;
                break;
            }
            case IntegrationId.PLACE_EXCHANGE: {
                const configurations = integration.integration.configurations as IntegrationConfigurationPlaceExchange;
                data['url'] = configurations.url;
                data['username'] = configurations.username;
                data['password'] = configurations.password;
                data['org_id'] = configurations.org_id;
                data['ad_unit_name'] = params.configurations.ad_unit_name;
                break;
            }
            case IntegrationId.OUTCON: {
                const configurations = integration.integration.configurations as IntegrationConfigurationOutcon;
                data['url'] = configurations.url;
                data['publisher_id'] = configurations.publisher_id;
                data['internal_id'] = params.configurations.internal_id;
                break;
            }
            case IntegrationId.ADMOOH: {
                const configurations = integration.integration.configurations as IntegrationConfigurationAdmooh;
                data['url'] = configurations.url;
                data['access_token'] = configurations.access_token;
                data['company_id'] = configurations.company_id;
                break;
            }
            case IntegrationId.ADSMOVIL_OOH: {
                const configurations = integration.integration.configurations as IntegrationConfigurationAdsmovilOOH;
                data['token'] = configurations.token;
                data['url'] = configurations.url;
                data['uuid'] = params.configurations.uuid;
                break;
            }
            case IntegrationId.BEEYOND: {
                const configurations = integration.integration.configurations as IntegrationConfigurationBeeyond;
                data['url'] = configurations.url;

                data['uuid'] = params.configurations.uuid;
                break;
            }
            case IntegrationId.VIOOH: {
                const configurations = integration.integration.configurations as IntegrationConfigurationViooh;
                const unixTime = Math.floor(Date.now() / 1000);
                data['url'] = configurations.url;
                data['ad_controller_url'] = configurations.ad_controller_url;
                data['api_key'] = configurations.api_key;
                data['market'] = configurations.market;
                data['asset_uuid'] = params.configurations.asset_uuid;
                data['play_id'] = `${configurations.market}-${params.configurations.asset_uuid}-${unixTime}`;
                data['play_duration_millis'] = 10000;
                break;
            }
        }

        this.licencesIntegrationsService.verify(data).subscribe({
            next: () => {
                this.invianMessages.success('configuration.successful_validation');
                this.testResults.set(integration.id, 'ok');
                this.testErrorMessages.delete(integration.id);
                integrationFormGroup.enable();
                this.loading.test.delete(integration.id);
            },
            error: (error: HttpErrorResponse) => {
                this.invianMessages.error('configuration.unsuccessful_validation');
                this.testResults.set(integration.id, 'error');
                this.testErrorMessages.set(
                    integration.id,
                    this.formattedError(error, integration.integration.third_party.id)
                );
                integrationFormGroup.enable();
                this.loading.test.delete(integration.id);
            },
        });
    }
}
