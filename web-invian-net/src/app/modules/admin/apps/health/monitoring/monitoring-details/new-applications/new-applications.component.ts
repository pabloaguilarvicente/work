/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, Inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { HealthUnitsService } from '@modules/admin/apps/health/monitoring/monitoring.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';

@Component({
    selector: 'app-new-applications',
    templateUrl: './new-applications.component.html',
    imports: [
        MatButtonModule,
        MatProgressSpinnerModule,
        MatDialogModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
    ],
})
export class NewApplicationsDialogComponent {
    public formGroup!: FormGroup;

    public configurationTypeList: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        dataSource: [
            {
                id: 'white',
                name: 'white_list.label',
            },
            {
                id: 'black',
                name: 'black_list.label',
            },
        ],
    };

    public settingsApplicationsFilter: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'health/applications',
            params: {
                fields: [],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                distinct: true,
                not_assigned_to: this.data.licenceId,
            },
        },
    };

    public configurationCommandList: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'description',
        },
        serviceParams: {
            route: 'commands',
            params: {
                fields: [],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                distinct: true,
                not_assigned_to: this.data.licenceId,
            },
        },
    };

    /**
     * Constructor
     */
    constructor(
        private matDialogRef: MatDialogRef<NewApplicationsDialogComponent>,
        private healthUnitsService: HealthUnitsService,
        private invianMessages: InvianMessagesService,
        @Inject(MAT_DIALOG_DATA) public data: any
    ) {
        this.initForm();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private initForm(): void {
        if (this.data.selectedTabOption === 2) {
            this.formGroup = new FormGroup({
                tab: new FormControl({ value: this.data.selectedTabOption, disabled: false }),
                typeLists: new FormControl({ value: 'white', disabled: false }, [Validators.required]),
                applications: new FormControl({ value: null, disabled: false }, [Validators.required]),
                commands: new FormControl({ value: null, disabled: false }),
            });
        } else {
            this.formGroup = new FormGroup({
                tab: new FormControl({ value: this.data.selectedTabOption, disabled: false }),
                typeLists: new FormControl({ value: 'white', disabled: false }),
                applications: new FormControl({ value: null, disabled: false }),
                commands: new FormControl({ value: null, disabled: false }, [Validators.required]),
            });
        }
    }

    private addApplication(application: number, type: string): void {
        this.formGroup?.disable();
        const params = {
            licences_id: this.data.licenceId,
            applications_id: application,
            type: type,
            start: '00:00:00',
            end: '00:00:00',
        };
        this.healthUnitsService.addApplication(params).subscribe({
            next: (response) => {
                this.healthUnitsService.setRefreshApplications(type);
                this.invianMessages.success(response.message);
                this.formGroup?.enable();
                this.matDialogRef.close();
            },
        });
    }

    private addCommand(command: number): void {
        this.formGroup?.disable();
        const params = {
            units_devices_id: this.data.unitDeviceId,
            commands_id: command,
        };
        this.healthUnitsService.addCommand(params).subscribe({
            next: (response) => {
                this.healthUnitsService.setRefreshCommands(true);
                this.invianMessages.success(response.message);
                this.matDialogRef.close();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get formControls() {
        return this.formGroup.controls;
    }

    public submit(): void {
        if (!this.formGroup.dirty || this.formGroup.invalid || this.formGroup.disabled) return;

        const tabSelected = this.formGroup?.controls['tab'].value;
        const typeList = this.formGroup?.controls['typeLists'].value;

        if (tabSelected === 3) {
            this.addCommand(this.formGroup?.controls['commands'].value);
        } else {
            this.addApplication(this.formGroup?.controls['applications'].value, typeList);
        }
    }

    public onCancelClick(): void {
        this.matDialogRef.close();
    }
}
