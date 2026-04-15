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
import { DialogComponent } from '@modules/admin/apps/pop/settings/licences/dialog/dialog.component';
import { PopLicence, PopLicenceRequest, Settings } from '@modules/admin/apps/pop/settings/licences/licences.model';
import { LicencesService } from '@modules/admin/apps/pop/settings/licences/licences.service';
import { IFace } from '@modules/admin/settings/inventory/faces/face.model';
import { TranslateModule } from '@ngx-translate/core';
import { LicenceCardComponent } from '@shared/components/licence-card/licence-card.component';
import { InvianLicence } from '@shared/functions/licence';
import { ServiceParams } from '@shared/models/query-params';

@Component({
    selector: 'app-licences',
    templateUrl: 'licences.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatMenuModule,
        MatProgressSpinnerModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        InvianExportComponent,
        LicenceCardComponent,
    ],
})
export class LicencesComponent extends InvianLicence<PopLicence> {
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
            assigned: { pop_v2: false },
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
            header: { key: 'unit.type_unit.name', label: 'unit_type.label' },
            cell: 'unit.type_unit.name',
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
        route: 'pop/v2/licences',
        params: {
            contains: { fields: ['unit.name'] },
        },
    };

    /**
     * Constructor
     */
    constructor(
        private matDialog: MatDialog,
        private licenceService: LicencesService,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService
    ) {
        super(licenceService);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Call the service to add a face to the licence
     * @param units_faces_id type number
     * @param data type Settings
     */
    private addLicence(units_faces_id: number, data?: Settings): void {
        this.loading.unassigned.set(units_faces_id, true);

        const params: PopLicenceRequest = {
            units_faces_id: units_faces_id,
            manual: data?.manual,
            capture_type: data?.capture_type,
            capture_type_details: data?.capture_type_details,
            options: data?.options,
        };

        if (data?.schedules_id) {
            params['schedules_id'] = data?.schedules_id;
        }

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
     * @param data: PopLicence - The face that will be unassigned
     */
    private unassignLicence(data: PopLicence): void {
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
     * @param data: PopLicence - The face that will be assigned
     */
    public openDialogToAddLicence(data: Partial<IFace>): void {
        if (!data.id) return;

        if (data.type_element === 'static') {
            const params = {
                manual: true,
            };
            this.addLicence(data.id, params);
            return;
        }

        this.matDialog
            .open(DialogComponent, {
                width: '100%',
                maxWidth: '510px',
                maxHeight: '90vh',
                disableClose: true,
                autoFocus: false,
            })
            .afterClosed()
            .subscribe((result: Settings) => {
                if (result && data.id) {
                    this.addLicence(data.id, result);
                }
            });
    }

    /**
     * Open a dialog to confirm the deallocation of a face.
     * @param data: PopLicence - The face that will be unassigned
     */
    public openDialogToUnassingLicence(data: PopLicence): void {
        this.invianConfirmation
            .unassignFace()
            .afterClosed()
            .subscribe((result) => {
                if (result === 'confirmed') {
                    this.unassignLicence(data);
                }
            });
    }

    /**
     * Open a dialog to change data
     * @param data: PopLicence - The face whose camera url will be changed
     */
    public openSettings(data: PopLicence): void {
        if (data.unit.type_element === 'static') return;

        this.matDialog
            .open(DialogComponent, {
                width: '100%',
                maxWidth: '510px',
                maxHeight: '90vh',
                data: data,
                disableClose: true,
                autoFocus: false,
            })
            .afterClosed()
            .subscribe((result: Settings) => {
                if (result) {
                    this.editLicenceValues(data.id, result);
                }
            });
    }
}
