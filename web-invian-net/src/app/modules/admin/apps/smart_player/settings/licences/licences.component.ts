import { Component, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianExportComponent } from '@invian/components/export/export.component';
import { Columns } from '@invian/components/table/table.models';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { IntegrationsDialogComponent } from '@modules/admin/apps/smart_player/settings/licences/dialogs/integrations-dialog/integrations-dialog.component';
import { SettignsDialogComponent } from '@modules/admin/apps/smart_player/settings/licences/dialogs/settings-dialog/settings-dialog.component';
import { SmartPlayerLicence } from '@modules/admin/apps/smart_player/settings/licences/licences.model';
import { LicencesService } from '@modules/admin/apps/smart_player/settings/licences/licences.service';
import { TranslateModule } from '@ngx-translate/core';
import { LicenceCardComponent } from '@shared/components/licence-card/licence-card.component';
import { InvianLicence } from '@shared/functions/licence';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { UnitDeviceFace } from '@shared/models/unit-device-face.model';
import { Integration } from '@shared/services/integrations/integrations.model';
import { IntegrationsService } from '@shared/services/integrations/integrations.service';
import { IntegrationsThirdPartyTypes } from '@shared/services/integrations/third-party/third-party.model';

@Component({
    selector: 'app-licences',
    templateUrl: './licences.component.html',
    imports: [
        MatButtonModule,
        MatTooltipModule,
        MatMenuModule,
        MatIconModule,
        MatProgressSpinnerModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        InvianExportComponent,
        LicenceCardComponent,
    ],
})
export class LicencesComponent extends InvianLicence<SmartPlayerLicence> implements OnInit {
    public disabledRow = (row: UnitDeviceFace): boolean => row.status === 'not_installed';

    public columnsUnassigned: Columns[] = [
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'face.type_face.name', label: 'face_type.label' },
            cell: 'face.type_face.name',
            type: 'text',
            sortable: true,
            hide: { label: 'face_type.label', visible: true },
        },
        {
            header: { key: 'unit.type_unit.name', label: 'unit_type.label' },
            cell: 'unit.type_unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit_type.label', visible: true },
        },
        {
            header: { key: 'face.type_element', label: 'element_type.label' },
            cell: 'face.type_element',
            type: 'template',
            sortable: true,
            hide: { label: 'element_type.label', visible: true },
        },
        {
            header: { key: 'city.name', label: 'city.label' },
            cell: 'city.name',
            type: 'text',
            sortable: true,
            hide: { label: 'city.label', visible: true },
        },
        {
            header: { key: 'add', label: '' },
            cell: 'add',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public serviceParamsUnassigned: ServiceParams = {
        route: 'units/devices/faces',
        params: {
            contains: { fields: ['unit.name'] },
            assigned: { smart_player: false },
        },
    };

    public columnsAssigned: Columns[] = [
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'template',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'face.type.name', label: 'face_type.label' },
            cell: 'face.type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'face_type.label', visible: true },
        },
        {
            header: { key: 'unit.type.name', label: 'unit_type.label' },
            cell: 'unit.type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit_type.label', visible: true },
        },
        {
            header: { key: 'face.type_element', label: 'element_type.label' },
            cell: 'face.type_element',
            type: 'template',
            sortable: true,
            hide: { label: 'element_type.label', visible: true },
        },
        {
            header: { key: 'unit.city.name', label: 'city.label' },
            cell: 'unit.city.name',
            type: 'text',
            sortable: true,
            hide: { label: 'city.label', visible: true },
        },
        {
            header: { key: 'options', label: '' },
            cell: 'options',
            type: 'template',
            sortable: false,
            hide: { label: '', visible: true },
        },
    ];

    public serviceParamsAssigned: ServiceParams = {
        route: 'smart_player/licences',
        params: {
            contains: { fields: ['unit.name'] },
        },
    };

    public integrations: Integration[] = [];

    /**
     * constructor
     */
    constructor(
        private invianConfirmation: InvianConfirmationService,
        private matDialog: MatDialog,
        private invianMessages: InvianMessagesService,
        private licenceService: LicencesService,
        private integrationsService: IntegrationsService
    ) {
        super(licenceService);
    }

    ngOnInit(): void {
        this.getIntegrations();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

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
            },
        });
    }

    /**
     * Call the service to unassign a face
     * @param data: MercadoohLicence - The face that will be unassigned
     */
    private unassignLicence(data: SmartPlayerLicence): void {
        this.loading.assigned.set(data.id, true);
        this.licenceService.unassign(data.id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.loading.assigned.set(data.id, false);
                this.update.unassigned.next();
                this.update.assigned.next();
            },
            error: () => {
                this.loading.assigned.set(data.id, false);
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Open a dialog to set-up the face that will be assigned
     * @param data: ScreenLicence - The face that will be assigned
     */
    public openDialogToAddLicence(data: UnitDeviceFace): void {
        this.loading.unassigned.set(data.id, true);
        this.matDialog
            .open(SettignsDialogComponent, {
                disableClose: true,
                autoFocus: false,
                maxHeight: '90vh',
                data: { unit: data.unit, schedule: data.schedule, device: data },
            })
            .afterClosed()
            .subscribe((result: boolean) => {
                this.loading.unassigned.set(data.id, false);

                if (result) {
                    this.update.unassigned.next();
                    this.update.assigned.next();
                }
            });
    }

    /**
     * Open a dialog to change the url of the camera
     * @param data: ScreenLicence - The face whose camera url will be changed
     */
    public openSettings(data: SmartPlayerLicence): void {
        this.loading.assigned.set(data.id, true);
        this.matDialog
            .open(SettignsDialogComponent, {
                disableClose: true,
                autoFocus: false,
                maxHeight: '90vh',
                data: { unit: data.unit, schedule: data.schedule, licence: data },
            })
            .afterClosed()
            .subscribe((result: boolean) => {
                this.loading.assigned.set(data.id, false);

                if (result) {
                    this.update.assigned.next();
                }
            });
    }

    public openIntegrations(data: SmartPlayerLicence): void {
        this.matDialog.open(IntegrationsDialogComponent, {
            autoFocus: false,
            disableClose: true,
            width: '95%',
            maxWidth: '600px',
            maxHeight: '90vh',
            data: {
                licence: data,
                integrations: this.integrations,
            },
        });
    }

    public openDialogToUnassingLicence(data: SmartPlayerLicence): void {
        this.invianConfirmation
            .unassignFace()
            .afterClosed()
            .subscribe((result) => {
                if (result === 'confirmed') {
                    this.unassignLicence(data);
                }
            });
    }
}
