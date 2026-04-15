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
import { DialogComponent } from '@modules/admin/apps/screen/settings/licences/dialog/dialog.component';
import {
    ScreenLicence,
    ScreenLicenceRequest,
    Settings,
} from '@modules/admin/apps/screen/settings/licences/licence.model';
import { LicencesService } from '@modules/admin/apps/screen/settings/licences/licences.service';
import { TranslateModule } from '@ngx-translate/core';
import { LicenceCardComponent } from '@shared/components/licence-card/licence-card.component';
import { InvianLicence } from '@shared/functions/licence';
import { ServiceParams } from '@shared/models/query-params';
import { UnitDeviceFace } from '@shared/models/unit-device-face.model';

@Component({
    selector: 'app-licences',
    templateUrl: './licences.component.html',
    imports: [
        MatButtonModule,
        MatTooltipModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatMenuModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        InvianExportComponent,
        LicenceCardComponent,
    ],
})
export class LicencesComponent extends InvianLicence<ScreenLicence> {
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
            assigned: { screen: false },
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
            header: { key: 'unit.face.type.name', label: 'face_type.label' },
            cell: 'unit.face.type.name',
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
            header: { key: 'unit.face.type_element', label: 'element_type.label' },
            cell: 'unit.face.type_element',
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
            header: { key: 'options', label: '' },
            cell: 'options',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public serviceParamsAssigned: ServiceParams = {
        route: 'screen/licences',
        params: {
            contains: { fields: ['unit.name'] },
        },
    };

    public disabledRow = (row: any): boolean => !row.with_camera;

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
     * Call the service to add a face to the licence
     * @param devices_faces_id type number
     * @param data type Settings
     */
    private addLicence(devices_faces_id: number, data: Settings): void {
        this.loading.unassigned.set(devices_faces_id, true);

        const params: ScreenLicenceRequest = {
            devices_faces_id: devices_faces_id,
            configurations_id: data.configurations_id,
            options: data.options,
        };

        this.licenceService.assign(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.loading.unassigned.set(devices_faces_id, false);
                this.update.unassigned.next();
                this.update.assigned.next();
            },
            error: () => {
                this.loading.unassigned.set(devices_faces_id, false);
            },
        });
    }

    /**
     * Call the service to unassign a face
     * @param data: ScreenLicence - The face that will be unassigned
     */
    private unassignLicence(data: ScreenLicence): void {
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
        this.matDialog
            .open(DialogComponent, {
                width: '100%',
                maxWidth: '375px',
                disableClose: true,
            })
            .afterClosed()
            .subscribe((result: Settings) => {
                if (result && data.id) {
                    this.addLicence(data.id, result);
                }
            });
    }
    /**
     * Open a dialog to change the url of the camera
     * @param data: ScreenLicence - The face whose camera url will be changed
     */
    public openSettings(data: ScreenLicence): void {
        this.matDialog
            .open(DialogComponent, {
                width: '100%',
                maxWidth: '375px',
                data: data,
                disableClose: true,
            })
            .afterClosed()
            .subscribe((result: Settings) => {
                if (result) {
                    this.editLicenceValues(data.id, result);
                }
            });
    }

    /**
     * Open a dialog to confirm the deallocation of a face.
     * @param data: ScreenLicence - The face that will be unassigned
     */
    public openDialogToUnassingLicence(data: ScreenLicence): void {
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
