import { Component, Inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianChipsAutocompleteComponent } from '@invian/components/chips-autocomplete/chips-autocomplete.component';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianValidators } from '@invian/validators/validators';
import { ClientCategory } from '@modules/admin/settings/users/categories/categories.model';
import { UsersService } from '@modules/admin/settings/users/users/users.service';
import { TranslateModule } from '@ngx-translate/core';
import { NotificationData } from '@shared/components/dialogs/notification-dialog/notification-dialog.model';
import { removeNulls } from '@shared/functions/remove-nulls';
import { Person } from '@shared/models/person.model';
import { SortDirection } from '@shared/models/query-params';
import { ProfileService } from '@shared/services/profile.service';
import { union, unionBy } from 'lodash-es';

@Component({
    selector: 'app-notification-dialog',
    templateUrl: './notification-dialog.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatDialogModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianChipsAutocompleteComponent,
        InvianValidationErrorPipe,
        InvianFilterSimpleMenusComponent,
    ],
})
export class NotificationDialogComponent {
    public formGroup!: FormGroup;
    public categoryControl = new FormControl<string | null>(null);

    public emailsSelectorConfig: SelectorConfig<Person> = {
        fieldConfig: {
            value: 'email',
            labels: (row) => `${row?.name} ${row?.lastname}`,
            captions: 'email',
            tooltip: (row) => {
                if (row) {
                    return `${row.name} ${row.lastname} <${row.email}>`;
                }
                return '';
            },
            settings: {
                validationPattern: InvianValidators.emailRegex,
            },
        },
        serviceParams: {
            route: 'persons',
            params: {
                fields: ['id', 'name', 'lastname', 'email', 'avatar_url', 'user.id'],
                contains: { fields: ['fullname', 'email'] },
                sort: { name: SortDirection.ASC },
            },
        },
        dataSource: [],
    };

    public categorySelectorConfig: SelectorConfig<ClientCategory> = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: `clients/${this.profileService.profile.client?.id}/categories`,
            params: {
                fields: ['id', 'name'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: false,
            },
        },
    };

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: NotificationData | null,
        private matDialoRef: MatDialogRef<NotificationDialogComponent>,
        private profileService: ProfileService,
        private usersService: UsersService
    ) {
        this.initForm();
    }

    // --------------------------------------------------------------------------------------------
    // @ Private methods
    // --------------------------------------------------------------------------------------------

    private initForm(): void {
        this.formGroup = new FormGroup({
            emails: new FormControl<string[] | null>(null, [Validators.required]),
            subject: new FormControl<string | null>(null, [Validators.minLength(3), Validators.maxLength(250)]),
            message: new FormControl<string | null>(null, [Validators.minLength(3), Validators.maxLength(500)]),
        });

        this.patchFormData();

        if (this.data && this.data.persons && this.data.persons.length > 0) {
            this.emailsSelectorConfig.dataSource = this.data.persons;
        }
    }

    private patchFormData(): void {
        if (!this.data) return;

        this.formGroup.patchValue({
            emails: this.data.emails,
            subject: this.data.subject,
            message: this.data.message,
        });
    }

    private getPersonsEmails(categoryIds: number[]): void {
        const params = {
            fields: [],
            sort: { name: SortDirection.ASC },
            paginate: false,
            categories: categoryIds,
        };
        this.usersService.getPersons(params).subscribe({
            next: (response) => {
                if (!response.data || response.data.length === 0) {
                    return;
                }

                const newDataSource = unionBy(this.emailsSelectorConfig.dataSource, response.data, 'id');
                this.emailsSelectorConfig.dataSource = newDataSource;

                const emails = new Set<string>();
                response.data.forEach((person) => {
                    emails.add(person.email);
                });

                const newEmails = union(this.formGroup.controls['emails'].value ?? [], Array.from(emails));
                this.formGroup.controls['emails'].setValue(newEmails);
            },
        });
    }

    // --------------------------------------------------------------------------------------------
    // @ Public methods
    // --------------------------------------------------------------------------------------------

    public submit(): void {
        this.matDialoRef.close(removeNulls(this.formGroup.value));
    }

    public onCategorySelectionChange(data: ClientCategory[]): void {
        const categoryIds = data.map((item) => item.id);
        this.categoryControl.setValue(null);

        this.getPersonsEmails(categoryIds);
    }
}
