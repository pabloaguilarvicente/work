import { Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianExportComponent } from '@invian/components/export/export.component';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { AssignedComponent } from '@modules/admin/apps/task/settings/licences/assigned/assigned.component';
import { TaskLicence } from '@modules/admin/apps/task/settings/licences/licence.model';
import { LicencesService } from '@modules/admin/apps/task/settings/licences/licences.service';
import { UnassignedComponent } from '@modules/admin/apps/task/settings/licences/unassigned/unassigned.component';
import { TranslateModule } from '@ngx-translate/core';
import { InvianLicence } from '@shared/functions/licence';

@Component({
    selector: 'app-licences',
    templateUrl: './licences.component.html',
    imports: [
        ReactiveFormsModule,
        MatPaginatorModule,
        MatMenuModule,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatRadioModule,
        MatFormFieldModule,
        MatInputModule,
        MatDatepickerModule,
        TranslateModule,
        InvianExportComponent,
        UnassignedComponent,
        AssignedComponent,
        InvianBreadCrumbComponent,
    ],
})
export class LicencesComponent extends InvianLicence<TaskLicence> {
    public exportMetadata = {
        filters: {
            type_licences: 'unit',
        },
    };

    public type: 'faces' | 'units' = 'units';

    /**
     * constructor
     */
    constructor(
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
     * Call the service to unassign a unit
     * @param data: TaskLicence - The unit that will be unassigned
     */
    private unassignLicence(data: TaskLicence): void {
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
     * @param data: TaskLicence - The unit that will be asigned
     */
    public addLicence(data: TaskLicence): void {
        this.loading.unassigned.set(data.id, true);

        const params = {
            units_id: this.type === 'units' ? data.id : data.unit.id,
            units_faces_id: this.type === 'faces' ? data.id : undefined,
        };

        this.licenceService.assign(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.loading.unassigned.set(data.id, false);
                this.update.unassigned.next();
                this.update.assigned.next();
            },
            error: () => {
                this.loading.unassigned.set(data.id, false);
            },
        });
    }

    /**
     * Open a dialog to confirm the deallocation of a unit.
     * @param data: TaskLicence - The unit that will be unassigned
     */
    public openDialogToUnassingLicence(data: TaskLicence): void {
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
