import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianExportComponent } from '@invian/components/export/export.component';
import { Columns } from '@invian/components/table/table.models';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { BoardLicence, BoardLicenceCreate } from '@modules/admin/apps/board/settings/licences/board-licence';
import { BoardLicenceService } from '@modules/admin/apps/board/settings/licences/licence.service';
import { TranslateModule } from '@ngx-translate/core';
import { LicenceCardComponent } from '@shared/components/licence-card/licence-card.component';
import { InvianLicence } from '@shared/functions/licence';
import { ServiceParams, SortDirection } from '@shared/models/query-params';

@Component({
    selector: 'invian-licences-board',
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
export class LicencesComponent extends InvianLicence<BoardLicence> {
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
            assigned: { board: false },
            sort: { 'route.name': SortDirection.ASC },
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
        route: 'board/licences',
        params: {
            contains: { fields: ['unit.name'] },
        },
    };

    /**
     * Constructor
     */
    constructor(
        private licenceService: BoardLicenceService,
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
    public addLicence(units_faces_id: number): void {
        this.loading.unassigned.set(units_faces_id, true);

        const params: BoardLicenceCreate = {
            units_faces_id: units_faces_id,
            enabled: true,
            visible: true,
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
     * @param data: BoardLicence - The face that will be unassigned
     */
    private unassignLicence(data: BoardLicence): void {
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
     * Open a dialog to confirm the deallocation of a face.
     * @param data: BoardLicence - The face that will be unassigned
     */
    public openDialogToUnassingLicence(data: BoardLicence): void {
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
