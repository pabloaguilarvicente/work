import { NgClass } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { SettingsDialogComponent } from '@modules/pages/organization/integrations/settings-dialog/settings-dialog.component';
import { OrganizationComponent } from '@modules/pages/organization/organization.component';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { Integration } from '@shared/services/integrations/integrations.model';
import { IntegrationsService } from '@shared/services/integrations/integrations.service';
import {
    IntegrationsThirdParty,
    integrationsThirdPartyData,
    IntegrationsThirdPartyTypes,
} from '@shared/services/integrations/third-party/third-party.model';
import { IntegrationsThirdPartyService } from '@shared/services/integrations/third-party/third-party.service';
import { groupBy } from 'lodash-es';

@Component({
    selector: 'app-integrations',
    templateUrl: './integrations.component.html',
    imports: [NgClass, MatButtonModule, MatIconModule, MatProgressSpinnerModule, TranslateModule],
})
export class IntegrationsComponent implements OnInit {
    public integrationsThirdParty = new Map<string, IntegrationsThirdParty[]>();
    public integrations: Integration[] = [];
    public integrationsThirdPartyData = integrationsThirdPartyData;
    public integrationsThirdPartyTypes = IntegrationsThirdPartyTypes;

    public loading = {
        general: true,
        integrations: new Set<number>(),
    };

    /**
     * Contructor
     */
    constructor(
        private matDialog: MatDialog,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private organizationComponent: OrganizationComponent,
        private integrationsThirdPartyService: IntegrationsThirdPartyService,
        private integrationsService: IntegrationsService
    ) {}

    ngOnInit(): void {
        this.getIntegrationsThirdParty();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getIntegrationsThirdParty(): void {
        const params = {
            types: [
                IntegrationsThirdPartyTypes.PROGRAMMATIC_SSP,
                IntegrationsThirdPartyTypes.PROGRAMMATIC_DSP,
                IntegrationsThirdPartyTypes.AUDIT,
            ],
            sort: { id: SortDirection.ASC },
            paginate: false,
        };
        this.integrationsThirdPartyService.get(params).subscribe({
            next: (response) => {
                const integrationsThirdParty = groupBy(response.data, 'type');
                Object.keys(integrationsThirdParty).forEach((key) => {
                    this.integrationsThirdParty.set(key, integrationsThirdParty[key]);
                });

                this.getIntegrations();
            },
            error: () => {
                this.loading.general = false;
            },
        });
    }

    private getIntegrations(): void {
        const params = {
            third_party_types: [
                IntegrationsThirdPartyTypes.PROGRAMMATIC_SSP,
                IntegrationsThirdPartyTypes.PROGRAMMATIC_DSP,
                IntegrationsThirdPartyTypes.AUDIT,
            ],
            sort: { created_at: SortDirection.DESC },
            paginate: false,
        };
        this.integrationsService.getAll(params).subscribe({
            next: (response) => {
                this.integrations = response.data;
                this.loading.general = false;
            },
            error: () => {
                this.loading.general = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Toggle the drawer
     */
    public toggleDrawer(): void {
        // Toggle the drawer
        this.organizationComponent.drawer.toggle();
    }

    public isIntegrated(id: number): Integration | undefined {
        return this.integrations.find((integration) => integration.third_party.id === id);
    }

    public addIntegration(id: number): void {
        if (this.isIntegrated(id)) return;

        this.matDialog
            .open(SettingsDialogComponent, {
                autoFocus: false,
                restoreFocus: false,
                data: {
                    third_party: {
                        id: id,
                    },
                },
                width: '100%',
                maxWidth: '550px',
            })
            .afterClosed()
            .subscribe((response?: Integration) => {
                if (response) {
                    this.integrations.push(response);
                }
            });
    }

    public openSettings(item: Integration): void {
        this.matDialog
            .open(SettingsDialogComponent, {
                autoFocus: false,
                restoreFocus: false,
                data: item,
                width: '100%',
                maxWidth: '550px',
            })
            .afterClosed()
            .subscribe((response?: Integration) => {
                if (response) {
                    this.integrations = this.integrations.map((integration) =>
                        integration.id === response.id ? response : integration
                    );
                }
            });
    }

    // Delete the integration
    public deleteIntegration(id: number): void {
        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    this.loading.integrations.add(id);

                    this.integrationsService.delete(id).subscribe({
                        next: (response) => {
                            this.loading.integrations.delete(id);
                            this.invianMessages.success(response.message);

                            this.integrations = this.integrations.filter((integration) => integration.id !== id);
                        },
                        error: () => {
                            this.loading.integrations.delete(id);
                        },
                    });
                }
            });
    }
}
