/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component } from '@angular/core';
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
import { DialogComponent } from '@modules/admin/apps/health/settings/licences/dialog/dialog.component';
import {
    HealthLicence,
    HealthLicenceRequest,
    Settings,
} from '@modules/admin/apps/health/settings/licences/licence.models';
import { LicencesService } from '@modules/admin/apps/health/settings/licences/licences.service';
import { UnitDevice } from '@modules/admin/settings/inventory/units/unit.model';
import { TranslateModule } from '@ngx-translate/core';
import { LicenceCardComponent } from '@shared/components/licence-card/licence-card.component';
import { InvianLicence } from '@shared/functions/licence';
import { ServiceParams } from '@shared/models/query-params';

@Component({
    selector: 'app-licences',
    templateUrl: './licences.component.html',
    imports: [
        MatIconModule,
        MatMenuModule,
        MatButtonModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        InvianExportComponent,
        LicenceCardComponent,
    ],
})
export class LicencesComponent extends InvianLicence<HealthLicence> {
    public columnsUnassigned: Columns[] = [
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'unit.type.name', label: 'unit_type.label' },
            cell: 'unit.type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit_type.label', visible: true },
        },
        {
            header: { key: 'unit.type_element', label: 'element_type.label' },
            cell: 'unit.type_element',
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
        route: 'units/devices',
        params: {
            contains: { fields: ['unit.name'] },
            assigned: { health: false },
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
            header: { key: 'unit.type.name', label: 'unit_type.label' },
            cell: 'unit.type.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit_type.label', visible: true },
        },
        {
            header: { key: 'unit.type_element', label: 'element_type.label' },
            cell: 'unit.type_element',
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
            hide: { label: 'options.label', visible: true },
        },
    ];

    public serviceParamsAssigned: ServiceParams = {
        route: 'health/licences',
        params: {
            contains: { fields: ['unit.name'] },
        },
    };

    public disabledRow = (row: any): boolean => row.status === 'not_installed';

    /**
     * constructor
     */
    constructor(
        private licenceService: LicencesService,
        private invianConfirmation: InvianConfirmationService,
        private matDialog: MatDialog,
        private invianMessages: InvianMessagesService
    ) {
        super(licenceService);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Call the service to unassign a unit
     * @param data: HealthLicence - The unit that will be unassigned
     */
    private unassignLicence(data: HealthLicence): void {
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
     * Call the service to add a unit to the licence
     * @param url: string - The url of the camera
     * @param units_faces_id: number - The id of the unit that will be assigned
     */
    public addLicence(data: UnitDevice): void {
        if (!data?.id) return;

        this.loading.unassigned.set(data.id, true);

        const params: HealthLicenceRequest = {
            devices_id: data.id,
        };

        this.licenceService.assign(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.loading.unassigned.set(data.id!, false);
                this.update.unassigned.next();
                this.update.assigned.next();
            },
            error: () => {
                this.loading.unassigned.set(data.id!, false);
            },
        });
    }

    /**
     * Open a dialog to change the url of the camera
     * @param data: HealthLicence - The unit whose camera url will be changed
     */
    public openSettings(data: HealthLicence): void {
        this.matDialog
            .open(DialogComponent, {
                width: '100%',
                maxWidth: '375px',
                autoFocus: false,
                disableClose: true,
                // checks if the response is a string or in an object
                data: typeof data.options === 'string' ? JSON.parse(data.options) : data.options,
            })
            .afterClosed()
            .subscribe((result: Settings) => {
                if (result) {
                    this.editLicenceValues(data.id, { options: result });
                }
            });
    }

    /**
     * Open a dialog to confirm the deallocation of a unit.
     * @param data: HealthLicence - The unit that will be unassigned
     */
    public openDialogToUnassingLicence(data: HealthLicence): void {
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
