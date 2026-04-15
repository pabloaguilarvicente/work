/* eslint-disable @typescript-eslint/no-explicit-any */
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
import { DialogComponent } from '@modules/admin/apps/mercadooh/settings/licences/dialog/dialog.component';
import { MercadoohLicence, UnassignedFace } from '@modules/admin/apps/mercadooh/settings/licences/licences.model';
import { LicencesService } from '@modules/admin/apps/mercadooh/settings/licences/licences.service';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { TranslateModule } from '@ngx-translate/core';
import { LicenceCardComponent } from '@shared/components/licence-card/licence-card.component';
import { InvianLicence } from '@shared/functions/licence';
import { ServiceParams } from '@shared/models/query-params';
import { ProfileService } from '@shared/services/profile.service';

@Component({
    selector: 'app-licences',
    templateUrl: './licences.component.html',
    imports: [
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatMenuModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        InvianExportComponent,
        LicenceCardComponent,
    ],
})
export class LicencesComponent extends InvianLicence<MercadoohLicence> implements OnInit {
    public clientSettings!: any;

    public columnsUnassigned: Columns[] = [
        {
            header: { key: 'unit.name', label: 'unit.label' },
            cell: 'unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit.label', visible: true },
        },
        {
            header: { key: 'type_face.name', label: 'face_type.label' },
            cell: 'type_face.name',
            type: 'text',
            sortable: true,
            hide: { label: 'face_type.label', visible: true },
        },
        {
            header: { key: 'type_unit.name', label: 'unit_type.label' },
            cell: 'type_unit.name',
            type: 'text',
            sortable: true,
            hide: { label: 'unit_type.label', visible: true },
        },
        {
            header: { key: 'type_element', label: 'element_type.label' },
            cell: 'type_element',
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
        route: 'units/faces',
        params: {
            contains: { fields: ['unit.name'] },
            assigned: { mercadooh: false },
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
        route: 'mercadooh/licences',
        params: {
            contains: { fields: ['unit.name'] },
        },
    };

    public disabledRow = (row: any): boolean => row.type_element !== 'digital';

    /**
     * Constructor
     */
    constructor(
        private matDialog: MatDialog,
        private licenceService: LicencesService,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private profileService: ProfileService
    ) {
        super(licenceService);
    }

    ngOnInit() {
        this.getSetting();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getSetting(): void {
        this.profileService.profile$.subscribe((profile) => {
            if (profile?.client?.settings?.currency) {
                this.clientSettings = profile.client.settings;
            }
        });
    }

    /**
     * Call the service to add a face to the licence
     * @param url: string - The url of the camera
     * @param units_faces_id: number - The id of the face that will be assigned
     */
    private addLicence(units_faces_id: number, result: UnassignedFace): void {
        this.loading.unassigned.set(units_faces_id, true);

        const params: UnassignedFace = {
            ...result,
            units_faces_id,
        };

        this.licenceService.assign(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.loading.unassigned.set(units_faces_id, false);
                this.update.unassigned.next();
                this.update.assigned.next();
            },
            error: () => {
                this.loading.unassigned.set(units_faces_id, false);
            },
        });
    }

    /**
     * Call the service to unassign a face
     * @param data: MercadoohLicence - The face that will be unassigned
     */
    private unassignLicence(data: MercadoohLicence): void {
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
     * @param data: MercadoohLicence - The face that will be assigned
     */
    public openDialogToAddLicence(data: Face): void {
        this.matDialog
            .open(DialogComponent, {
                width: '100%',
                maxWidth: '675px',
                height: '580px',
                disableClose: true,
                autoFocus: false,
                data: {
                    face: data,
                },
            })
            .afterClosed()
            .subscribe((result: UnassignedFace) => {
                if (!result || Object.keys(result).length <= 0) {
                    return;
                }
                this.addLicence(data.id, result);
            });
    }

    /**
     * Open a dialog to change data
     * @param data: MercadoohLicence - The face whose camera url will be changed
     */
    public openSettings(data: MercadoohLicence): void {
        this.matDialog
            .open(DialogComponent, {
                width: '100%',
                maxWidth: '675px',
                height: '580px',
                disableClose: true,
                autoFocus: false,
                data: {
                    licence: data,
                },
            })
            .afterClosed()
            .subscribe((result) => {
                if (!result || Object.keys(result).length <= 0) {
                    return;
                }
                this.editLicenceValues(data.id, result);
            });
    }

    /**
     * Open a dialog to confirm the deallocation of a face.
     * @param data: MercadoohLicence - The face that will be unassigned
     */
    public openDialogToUnassingLicence(data: MercadoohLicence): void {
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
