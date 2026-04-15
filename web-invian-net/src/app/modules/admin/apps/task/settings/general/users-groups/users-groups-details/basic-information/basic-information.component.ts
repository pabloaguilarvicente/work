/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, EventEmitter, OnDestroy, Output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { UsersGroupsService } from '@modules/admin/apps/task/settings/general/users-groups/users-groups.service';
import { TranslateModule } from '@ngx-translate/core';
import { trimForm } from '@shared/functions/trimForm';
import { Subject } from 'rxjs';

@Component({
    selector: 'vta-users-groups-basic-information',
    templateUrl: './basic-information.component.html',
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
        MatSlideToggleModule,
        MatSelectModule,
        TranslateModule,
        InvianValidationErrorPipe,
    ],
})
export class UsersGroupsBasicInformationComponent implements OnDestroy {
    @Output() completed = new EventEmitter<boolean>();

    private usersGroupsId?: number;
    private usersGroupsSelected?: any;
    private onDestroy = new Subject<void>();

    public basicInformation!: FormGroup;
    public isLoading? = false;

    /**
     * Constructor
     */
    constructor(
        private invianMessages: InvianMessagesService,
        private usersGroupsService: UsersGroupsService
    ) {
        this.formInit();
        this.usersGroupsService.usersGroupId.subscribe((id) => {
            this.usersGroupsId = id;
            if (this.usersGroupsId) {
                this.getUserGroup();
            } else {
                this.basicInformation.enable();
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle methods
    // -----------------------------------------------------------------------------------------------------

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.basicInformation = new FormGroup({
            name: new FormControl<string>('', [
                Validators.required,
                Validators.minLength(3),
                Validators.maxLength(150),
            ]),
            description: new FormControl<string>('', [Validators.maxLength(250)]),
            visible: new FormControl(true, [Validators.nullValidator]),
            enabled: new FormControl(true, [Validators.nullValidator]),
        });
        this.basicInformation.enable();
    }

    private setForm(): void {
        this.basicInformation.patchValue({
            name: this.usersGroupsSelected?.name,
            description: this.usersGroupsSelected?.description,
            visible: this.usersGroupsSelected?.visible,
            enabled: this.usersGroupsSelected?.enabled,
        });
        this.basicInformation.markAllAsTouched();
        this.basicInformation.markAsPristine();
    }

    private saveTask(): void {
        if (!this.usersGroupsId) {
            return;
        }
        this.basicInformation.disable();
        const params = this.basicInformation.getRawValue();
        this.usersGroupsService.editUsersGroup(this.usersGroupsId!, params).subscribe({
            next: (response) => {
                this.usersGroupsSelected = response.data;
                this.usersGroupsService.usersGroupName = response.data.name;
                this.invianMessages.success(response.message);
                this.basicInformation.enable();
                this.isLoading = false;
                this.basicInformation.markAsPristine();
                this.completed.emit(true);
            },
            error: () => {
                this.basicInformation.enable();
                this.isLoading = false;
            },
        });
    }

    private addTask(): void {
        this.basicInformation.disable();
        const params = this.basicInformation.getRawValue();
        this.usersGroupsService.addUsersGroup(params).subscribe({
            next: (response) => {
                this.usersGroupsSelected = response.data;
                this.usersGroupsId = response.data.id;
                this.usersGroupsService.usersGroupId = this.usersGroupsId!;
                this.usersGroupsService.usersGroupName = response.data.name;
                this.invianMessages.success(response.message);
                this.basicInformation.enable();
                this.completed.emit(true);
                this.isLoading = false;
            },
            error: () => {
                this.isLoading = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public submit(): void {
        trimForm(this.basicInformation);
        this.isLoading = true;

        if (this.usersGroupsId) {
            this.saveTask();
        } else {
            this.addTask();
        }
    }

    public getUserGroup(): void {
        this.isLoading = true;
        this.usersGroupsService.getUsersGroup(this.usersGroupsId!).subscribe({
            next: (response) => {
                this.usersGroupsSelected = response.data;
                if (this.usersGroupsSelected) {
                    this.setForm();
                    this.usersGroupsService.usersGroupName = this.usersGroupsSelected.name;
                }
                this.basicInformation.enable();
                this.isLoading = false;
            },
            error: () => {
                this.isLoading = false;
            },
        });
    }
}
