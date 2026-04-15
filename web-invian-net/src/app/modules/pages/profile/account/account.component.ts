import { NgClass } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianImagesPipe } from '@invian/pipes/images/images.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { InvianValidators } from '@invian/validators/validators';
import { PlatformRole } from '@modules/auth/sign-in/sign-in.models';
import { Gender, genderList } from '@modules/pages/profile/account/account.models';
import { ProfileComponent } from '@modules/pages/profile/profile.component';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { trimForm } from '@shared/functions/trimForm';
import { Person } from '@shared/models/person.model';
import { Profile } from '@shared/models/profile.models';
import { UploadFile } from '@shared/models/upload-file.models';
import { PersonService } from '@shared/services/person.service';
import { ProfileService } from '@shared/services/profile.service';
import { merge } from 'lodash-es';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'profile-account',
    templateUrl: './account.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        MatDatepickerModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianImagesPipe,
    ],
})
export class AccountComponent implements OnInit, IDeactivateComponent {
    private profile!: Profile;
    private today = new Date();

    public allowedTypes = ['image/jpeg'];
    public formGroup!: FormGroup;
    public genders: Gender[] = genderList;
    public loadingImage = false;
    public maxDate = new Date(this.today.getFullYear() - 17, 0, 1);
    public minDate = new Date(this.today.getFullYear() - 100, 0, 1);
    public pageView: 'reader' | 'editor' = 'reader';
    public person?: Person;
    public role: PlatformRole = 'media_owner';

    /**
     * Contructor
     */
    constructor(
        private profileService: ProfileService,
        private personService: PersonService,
        private translateService: TranslateService,
        private invianMessages: InvianMessagesService,
        private profileComponent: ProfileComponent,
        private invianFiltersService: InvianFiltersService,
        private invianConfirmation: InvianConfirmationService
    ) {
        this.formInit();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    /**
     * On init
     */
    ngOnInit(): void {
        this.getRole();
        this.getProfile();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            name: new FormControl<string>('', [Validators.required, Validators.minLength(3)]),
            lastname: new FormControl<string>('', [Validators.required, Validators.minLength(3)]),
            birthdate: new FormControl<string | null>(null),
            gender: new FormControl<string>('', [Validators.required]),
            email: new FormControl<string>('', [Validators.required, Validators.email]),
            phone: new FormControl<string>('', [InvianValidators.isPhonenumber]),
            avatar_url: new FormControl<string>('', [Validators.nullValidator]),
        });
        this.formGroup.disable();
    }

    /**
     * Get role
     */
    private getRole(): void {
        this.role = this.invianFiltersService.get('role', 'global') ?? 'media_owner';
    }

    /**
     * Get profile information
     */
    private getProfile(): void {
        this.profile = this.profileService.profile;
        switch (this.role) {
            case 'media_owner':
                this.getPerson();
                break;
            case 'advertiser':
                this.getNucleoohPerson();
                break;
        }
    }

    private getPerson(): void {
        this.personService.getPerson<Person>(this.profile.person.id).subscribe({
            next: (response) => {
                this.person = response.data;
                this.setPerson();
            },
        });
    }

    private getNucleoohPerson(): void {
        this.personService.getNucleoohPerson(this.profile.person.id).subscribe({
            next: (response) => {
                this.person = response.data;
                this.setPerson();
            },
        });
    }

    private setPerson(): void {
        if (!this.person) return;

        this.profile.person = merge(this.profile.person, this.person);
        this.profileService.profile = this.profile;

        this.formGroup.patchValue(this.person);

        if (this.person.birthdate) {
            this.formGroup.controls['birthdate'].setValue(new Date(this.person.birthdate + DateFormat.START_HOUR));
        }
    }

    private updatePerson(): void {
        this.formGroup.disable();
        const params = this.formGroup.getRawValue();

        if (params.birthdate) {
            params.birthdate = Dates.format(params.birthdate, DateFormat.DATE_01);
        }

        this.personService.updatePerson<Person>(this.profile.person.id, params).subscribe({
            next: (response) => {
                this.person = response.data;
                this.setPerson();
                this.pageView = 'reader';
                this.formGroup.markAsPristine();
                this.invianMessages.success(response.message);
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private updateNucleoohPerson(): void {
        this.formGroup.disable();
        const params = this.formGroup.getRawValue();

        if (params.birthdate) {
            params.birthdate = Dates.format(params.birthdate, DateFormat.DATE_01);
        }

        this.personService.updateNucleoohPerson<Person>(this.profile.person.id, params).subscribe({
            next: (response) => {
                this.person = response.data;
                this.setPerson();
                this.pageView = 'reader';
                this.formGroup.markAsPristine();
                this.invianMessages.success(response.message);
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private uploadFile(file: File): void {
        this.loadingImage = true;
        const formData = new FormData();
        formData.append('file', file);

        this.personService.uploadPhoto<UploadFile>(formData).subscribe({
            next: (response) => {
                this.formControls['avatar_url'].setValue(response.data.path);
                this.loadingImage = false;
                this.updatePerson();
            },
            error: (error: HttpErrorResponse) => {
                this.loadingImage = false;
                this.invianMessages.error(error.error?.message || error.message);
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get formControls() {
        return this.formGroup.controls;
    }

    public onUploadFile(fileList: FileList | null): void {
        // Return if canceled
        if (!fileList?.length) {
            return;
        }

        const file = fileList[0];

        // Return if the file is not allowed
        if (!this.allowedTypes.includes(file.type)) {
            this.invianMessages.open({ type: 'error', message: 'file.not_allowed', action: 'Ok', value: file.type });
            return;
        }

        if (file.size / 1024 / 1024 > 4) {
            let message = '';
            this.translateService.get('file.size_limit', { value: 4 }).subscribe((response: string) => {
                message = response;
            });
            this.invianMessages.open({ type: 'error', message: message, action: 'Ok' });
            return;
        }

        this.uploadFile(file);
    }

    public cancel(): void {
        this.pageView = 'reader';
        this.formGroup.disable();

        if (this.formGroup.dirty) {
            this.formGroup.markAsPristine();

            switch (this.role) {
                case 'media_owner':
                    this.getPerson();
                    break;
                case 'advertiser':
                    this.getNucleoohPerson();
                    break;
            }
        }
    }

    public submit(): void {
        trimForm(this.formGroup);
        switch (this.role) {
            case 'media_owner':
                this.updatePerson();
                break;
            case 'advertiser':
                this.updateNucleoohPerson();
                break;
        }
    }

    /**
     * Toggle the drawer
     */
    public toggleDrawer(): void {
        // Toggle the drawer
        this.profileComponent.drawer.toggle();
    }

    /**
     * Alert User Unsaved Changes
     */
    public canExit(): Observable<boolean> | boolean {
        if (this.formGroup?.dirty) {
            return this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .pipe(map((result) => result === 'confirmed'));
        } else {
            return true;
        }
    }
}
