import { Clipboard } from '@angular/cdk/clipboard';
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { MarkAsResolvedDialogComponent } from '@modules/admin/dashboard/incidences/dialogs/mark-as-resolved-dialog/mark-as-resolved-dialog.component';
import { Incidence, incidencesTypeData } from '@modules/admin/dashboard/incidences/incidence.model';
import { IncidencesService } from '@modules/admin/dashboard/incidences/incidences.service';
import { CloseAllIncidencesDialogComponent } from '@modules/admin/settings/inventory/units/dialogs/unit-device-dialog/close-all-incidences-dialog/close-all-incidences-dialog.component';
import { UnitDevice } from '@modules/admin/settings/inventory/units/dialogs/unit-device-dialog/units-devices.model';
import { UnitsDevicesService } from '@modules/admin/settings/inventory/units/dialogs/unit-device-dialog/units-devices.service';
import { Unit } from '@modules/admin/settings/inventory/units/unit.model';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';

@Component({
    selector: 'app-unit-device-dialog',
    templateUrl: './unit-device-dialog.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatDialogModule,
        MatSlideToggleModule,
        MatMenuModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianDatesPipe,
        InvianTableComponent,
        InvianMediaFilesComponent,
    ],
})
export class UnitDeviceDialogComponent implements OnInit {
    public loading = {
        general: false,
        incidences: false,
        submit: false,
    };

    public unitDevice: UnitDevice | null = null;
    public upgradeableFormControl = new FormControl<boolean>(false);
    public incidences: Incidence[] = [];
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public incidencesLoading = new Set<number>();

    public columns: Columns[] = [
        {
            header: { key: 'type', label: 'incidence_type.label' },
            cell: 'type',
            type: 'template',
            sortable: true,
            hide: { label: 'incidence_type.label', visible: true },
        },
        {
            header: { key: 'image_url', label: 'image.initial' },
            cell: 'image_url',
            type: 'template',
            sortable: true,
            hide: { label: 'image.initial', visible: true },
        },
        {
            header: { key: 'captured.by.name', label: 'captured.by' },
            cell: 'captured.by.name',
            type: 'avatar',
            sortable: true,
            hide: { label: 'captured.by', visible: true },
            settings: {
                tooltip: (row: Incidence) => {
                    if (!row.captured.by) return null;

                    if (!row.captured.by.id) return 'Invian';

                    return row.captured.by.name + ' ' + row.captured.by.lastname;
                },
                hidden: (row: Incidence) => {
                    return !row.captured?.by;
                },
                avatar: (row: Incidence) => {
                    if (!row.captured.by) return null;

                    if (!row.captured.by.id) {
                        return {
                            id: 0,
                            name: 'Invian',
                        };
                    }

                    return {
                        id: row.captured.by.id,
                        name: row.captured.by.name,
                        lastname: row.captured.by.lastname,
                        avatar_url:
                            row.captured.by.avatar_url === 'invian-sources/images/profile.png'
                                ? undefined
                                : row.captured.by.avatar_url,
                    };
                },
            },
        },
        {
            header: { key: 'captured.at', label: 'capture_date.label' },
            cell: 'captured.at',
            type: 'template',
            sortable: true,
            hide: { label: 'capture_date.label', visible: true },
        },
        {
            header: { key: 'options', label: '' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public incidencesTypeData = incidencesTypeData;

    /**
     * Constructor
     */
    constructor(
        private matDialogRef: MatDialogRef<UnitDeviceDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: Unit,
        private router: Router,
        private clipboard: Clipboard,
        private matDialog: MatDialog,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private unitsDevicesService: UnitsDevicesService,
        private incidencesService: IncidencesService
    ) {}

    ngOnInit(): void {
        this.getUnitDevice();
        this.getIncidences();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getUnitDevice(): void {
        if (!this.data.id) return;

        this.loading.general = true;

        const params = {
            fields: ['id', 'serial', 'current_version', 'status', 'upgradeable', 'reinstall', 'last_installed_at'],
            unit: this.data.id,
        };
        this.unitsDevicesService.getAll(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    this.unitDevice = response.data[0];
                    this.upgradeableFormControl.setValue(this.unitDevice.upgradeable);
                }
                this.loading.general = false;
            },
            error: () => {
                this.loading.general = false;
            },
        });
    }

    private getIncidences(): void {
        if (!this.data.id) return;

        this.loading.incidences = true;

        const params = {
            fields: ['id', 'type', 'category', 'image_url', 'captured', 'unit.type_element'],
            units: this.data.id,
            status: 'pending',
            sort: { id: SortDirection.DESC },
            paginate: false,
        };
        this.incidencesService.getAll(params).subscribe({
            next: (response) => {
                this.incidences = response.data;
                this.loading.incidences = false;
            },
            error: () => {
                this.loading.incidences = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public copyToClipboard(): void {
        this.clipboard.copy(this.unitDevice?.serial ?? '');
        this.invianMessages.success('copy_to_clipboard.copied');
    }

    public onSelectRow(data: Incidence): void {
        this.matDialogRef.close();
        this.router.navigate(['dashboard/incidences/details', data.id]);
    }

    /**
     * Open a modal to mark as resolved and establish the diagnostic
     * @param row : Incidence - Row of the table
     */
    public markAsResolved(row: Incidence): void {
        this.incidencesLoading.add(row.id);
        this.matDialog
            .open(MarkAsResolvedDialogComponent, {
                width: '100%',
                maxHeight: '90vh',
                maxWidth: '375px',
                data: row,
            })
            .afterClosed()
            .subscribe((result) => {
                if (!result) {
                    this.incidencesLoading.delete(row.id);
                    return;
                }

                this.incidencesLoading.delete(row.id);
                this.getIncidences();
            });
    }

    public closeAllIncidences(): void {
        this.matDialog
            .open(CloseAllIncidencesDialogComponent, {
                width: '100%',
                maxHeight: '90vh',
                maxWidth: '375px',
                data: this.incidences,
                disableClose: true,
            })
            .afterClosed()
            .subscribe((result) => {
                if (result) {
                    this.getIncidences();
                }
            });
    }

    public reinstallDevice(): void {
        if (!this.unitDevice) return;

        this.invianConfirmation
            .ensureAction()
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    if (!this.unitDevice) return;

                    this.upgradeableFormControl.disable();

                    const params = {
                        reinstall: true,
                    };
                    this.unitsDevicesService.update(this.unitDevice.id, params).subscribe({
                        next: (response) => {
                            this.unitDevice = response.data;
                            this.upgradeableFormControl.enable();

                            if (!this.unitDevice.reinstall) {
                                this.invianMessages.error('device.without_reinstall');
                            } else {
                                this.invianMessages.success(response.message);
                            }
                        },
                        error: () => {
                            this.upgradeableFormControl.enable();
                        },
                    });
                }
            });
    }

    public submit(): void {
        if (!this.unitDevice) return;

        this.loading.submit = true;
        this.upgradeableFormControl.disable();

        const params = {
            upgradeable: this.upgradeableFormControl.value,
        };
        this.unitsDevicesService.update(this.unitDevice.id, params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.upgradeableFormControl.enable();
                this.upgradeableFormControl.markAsPristine();
                this.loading.submit = false;
            },
            error: () => {
                this.upgradeableFormControl.enable();
                this.loading.submit = false;
            },
        });
    }
}
