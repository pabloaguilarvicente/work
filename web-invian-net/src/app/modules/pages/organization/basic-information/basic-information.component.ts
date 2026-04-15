import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { InvianValidators } from '@invian/validators/validators';
import { OrganizationComponent } from '@modules/pages/organization/organization.component';
import { Organization } from '@modules/pages/organization/organization.models';
import { TranslateModule } from '@ngx-translate/core';
import { trimForm } from '@shared/functions/trimForm';
import { Country } from '@shared/models/country.models';
import { Profile } from '@shared/models/profile.models';
import { SortDirection } from '@shared/models/query-params';
import { ClientsService } from '@shared/services/clients.service';
import { CountriesService } from '@shared/services/countries.service';
import { ProfileService } from '@shared/services/profile.service';
import { merge } from 'lodash-es';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'basic-information',
    templateUrl: './basic-information.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        ReactiveFormsModule,
        TranslateModule,
    ],
})
export class BasicInformationComponent implements OnInit, IDeactivateComponent {
    public formGroup!: FormGroup;
    public countries!: Country[];
    public pageView: 'reader' | 'editor' = 'reader';
    private organization?: Organization;
    private profile!: Profile;

    /**
     * Contructor
     */
    constructor(
        private profileService: ProfileService,
        private countriesService: CountriesService,
        private clientsService: ClientsService,
        private organizationComponent: OrganizationComponent,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService
    ) {
        this.formInit();
        this.getProfile();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.getCountries();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            name: new FormControl<string>('', [Validators.required, Validators.minLength(3)]),
            business_name: new FormControl<string>('', [Validators.required, Validators.minLength(3)]),
            nuit: new FormControl<string>('', [Validators.required, Validators.pattern('^[0-9]+$')]),
            countries_id: new FormControl<number | null>(null, [Validators.required]),
            phone: new FormControl<string>('', [InvianValidators.isPhonenumber]),
            address: new FormControl<string>('', [Validators.required, Validators.minLength(3)]),
        });
        this.formGroup.disable();
    }

    /**
     * Get profile information
     */
    private getProfile(): void {
        this.profile = this.profileService.profile;
        this.getOrganization();
    }

    private getCountries(): void {
        const params = {
            sort: { name: SortDirection.ASC },
        };
        this.countriesService.getCountries<Country[]>(params).subscribe({
            next: (response) => {
                this.countries = response.data;
            },
        });
    }

    private setOrganization(): void {
        if (this.organization) {
            this.profile.client = merge(this.profile.client, this.organization);
            this.profileService.profile = this.profile;
        } else {
            this.organization = this.profile.client;
        }

        this.formGroup.patchValue(this.organization!);
        this.formControls['countries_id'].setValue(this.organization?.country.id);
    }

    private updateOrganization(): void {
        this.formGroup.disable();
        const params = this.formGroup.getRawValue();

        this.clientsService.updateClient(this.profile.client!.id, params).subscribe({
            next: (response) => {
                this.pageView = 'reader';
                this.formGroup.markAsPristine();
                this.invianMessages.success(response.message);
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get formControls() {
        return this.formGroup.controls;
    }

    public getOrganization(): void {
        this.clientsService.getClient(this.profile.client!.id).subscribe({
            next: (response) => {
                this.organization = response.data;
                this.setOrganization();
            },
        });
    }

    public submit(): void {
        trimForm(this.formGroup);
        this.updateOrganization();
    }

    /**
     * Toggle the drawer
     */
    public toggleDrawer(): void {
        // Toggle the drawer
        this.organizationComponent.drawer.toggle();
    }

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
