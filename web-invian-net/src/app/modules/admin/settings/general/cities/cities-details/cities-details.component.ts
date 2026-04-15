import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { City } from '@modules/admin/settings/general/cities/cities.model';
import { CitiesService } from '@modules/admin/settings/general/cities/cities.service';
import { TranslateModule } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { trimForm } from '@shared/functions/trimForm';
import { SortDirection } from '@shared/models/query-params';
import { CancelationService } from '@shared/services/cancelation.service';
import { ProfileService } from '@shared/services/profile.service';
import { cloneDeep, set } from 'lodash-es';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'app-cities-details',
    templateUrl: './cities-details.component.html',
    imports: [
        MatButtonModule,
        MatProgressSpinner,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianFormSelectFieldComponent,
        InvianValidationErrorPipe,
    ],
})
export class CitiesDetailsComponent implements OnInit, IDeactivateComponent {
    public formGroup!: FormGroup;
    public city?: City | null;

    public stateSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'l10n/states',
            params: {
                fields: ['id', 'name'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: false,
            },
        },
        dataSource: [],
    };

    public timezonesSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'description',
        },
        serviceParams: {
            route: 'l10n/timezones',
            params: {
                fields: ['id', 'description'],
                contains: { fields: ['description'] },
                sort: { description: SortDirection.ASC },
                paginate: false,
            },
        },
        dataSource: [],
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private citiesService: CitiesService,
        private activatedRoute: ActivatedRoute,
        private profileService: ProfileService,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private cancelationService: CancelationService
    ) {}

    ngOnInit(): void {
        this.formInit();

        this.activatedRoute.params.subscribe((params) => {
            this.getCity(parseInt(params['id']));
        });

        const clientCountryId = this.profileService.profile.client?.country?.id;
        if (!clientCountryId) return;

        this.stateSelectorConfig = cloneDeep(
            set(this.stateSelectorConfig, 'serviceParams.params.countries', clientCountryId)
        );

        this.timezonesSelectorConfig = cloneDeep(
            set(this.timezonesSelectorConfig, 'serviceParams.params.countries', clientCountryId)
        );
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            states_id: new FormControl<number | null>(null, [Validators.required]),
            name: new FormControl<string | null>(null, [
                Validators.required,
                Validators.minLength(3),
                Validators.maxLength(150),
            ]),
            timezones_id: new FormControl<number | null>(null, [Validators.required]),
        });
    }

    private getCity(cityId?: number): void {
        if (!cityId) {
            this.city = null;
            return;
        }
        this.formGroup.disable();
        this.citiesService.get(cityId).subscribe({
            next: (response) => {
                this.city = response.data;
                this.setCity();
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private setCity(): void {
        if (!this.city) return;
        this.formGroup.patchValue(this.city);
        this.formControls['states_id'].setValue(this.city.state?.id);
        this.formControls['timezones_id'].setValue(this.city.timezone?.id);
        this.formGroup.enable();

        if (this.city.state) {
            this.stateSelectorConfig.dataSource = [this.city.state];
        }

        if (this.city.timezone) {
            this.timezonesSelectorConfig.dataSource = [this.city.timezone];
        }
    }

    private addCity(): void {
        this.formGroup.disable();
        const params = this.formGroup.getRawValue();
        this.citiesService.create(removeNulls(params)).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.formGroup.reset();
                this.router.navigate(['settings/general/cities']);
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private updateCity(): void {
        if (!this.city?.id) return;
        this.formGroup.disable();
        const params = this.formGroup.getRawValue();
        this.citiesService.update(this.city?.id, params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.formGroup.markAsPristine();
                this.formGroup.enable();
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

    public submit(): void {
        trimForm(this.formGroup);

        if (this.city?.id) {
            this.updateCity();
        } else {
            this.addCity();
        }
    }

    public cancel(): void {
        this.cancelationService
            .onCancel(Boolean(this.city?.id), this.formGroup.dirty, '/settings/general/cities', () => {
                this.getCity(this.city?.id);
            })
            .subscribe((result: boolean) => {
                if (result) {
                    this.formGroup.markAsPristine();
                }
            });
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
