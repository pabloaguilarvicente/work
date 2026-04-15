import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { fuseAnimations } from '@fuse/animations/';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { AdvertiserType } from '@modules/admin/cms/advertisers/advertiser-types/advertiser-types.model';
import { AdvertiserTypesService } from '@modules/admin/cms/advertisers/advertiser-types/advertiser-types.service';
import { TranslateModule } from '@ngx-translate/core';
import { trimForm } from '@shared/functions/trimForm';
import { CancelationService } from '@shared/services/cancelation.service';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'app-advertiser-types-details',
    templateUrl: './advertiser-types-details.component.html',
    animations: fuseAnimations,
    imports: [
        MatButtonModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
    ],
})
export class AdvertiserTypesDetailsComponent implements IDeactivateComponent {
    public formGroup!: FormGroup;
    public id?: number;
    private advertiserType?: AdvertiserType;

    /**
     * Contructor
     */
    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private advertiserTypesService: AdvertiserTypesService,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private cancelationService: CancelationService
    ) {
        this.formInit();

        this.activatedRoute.params.subscribe((params) => {
            if (params['id']) {
                this.id = parseInt(params['id']);
                this.getAdvertiserType();
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            name: new FormControl<string>('', [
                Validators.required,
                Validators.minLength(3),
                Validators.maxLength(150),
            ]),
            description: new FormControl<string>('', [Validators.minLength(3), Validators.maxLength(250)]),
        });
    }

    private getAdvertiserType(): void {
        this.formGroup.disable();

        if (!this.id) return;

        this.advertiserTypesService.get(this.id).subscribe({
            next: (response) => {
                this.advertiserType = response.data;
                this.setAdvertiserType();
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private setAdvertiserType(): void {
        if (!this.advertiserType) return;
        this.formGroup.patchValue(this.advertiserType);
        this.formGroup.enable();
    }

    private addAdvertiserType(): void {
        this.formGroup.disable();
        const params = this.formGroup.getRawValue();
        this.advertiserTypesService.create(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.formGroup.reset();
                this.router.navigate(['cms/advertisers/advertiser-types']);
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private updateAdvertiserType(): void {
        if (!this.id) return;

        this.formGroup.disable();
        const params = this.formGroup.getRawValue();
        this.advertiserTypesService.update(this.id, params).subscribe({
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

        if (this.id) {
            this.updateAdvertiserType();
        } else {
            this.addAdvertiserType();
        }
    }

    public cancel(): void {
        this.cancelationService
            .onCancel(Boolean(this.id), this.formGroup.dirty, '/cms/advertisers/advertiser-types', () => {
                this.getAdvertiserType();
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
