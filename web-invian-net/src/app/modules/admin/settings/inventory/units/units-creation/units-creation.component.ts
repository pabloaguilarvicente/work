import { Component, OnDestroy, ViewChild } from '@angular/core';
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
import { Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { BasicInformationComponent } from '@modules/admin/settings/inventory/units/unit-elements/basic-information/basic-information.component';
import { CamerasComponent } from '@modules/admin/settings/inventory/units/unit-elements/cameras/cameras.component';
import { FacesComponent } from '@modules/admin/settings/inventory/units/unit-elements/faces/faces.component';
import { RestrictionsComponent } from '@modules/admin/settings/inventory/units/unit-elements/restrictions/restrictions.component';
import { UbicationComponent } from '@modules/admin/settings/inventory/units/unit-elements/ubication/ubication.component';
import { FullFilled } from '@modules/admin/settings/inventory/units/unit.model';
import { TranslateModule } from '@ngx-translate/core';
import { Observable, Subject, mergeMap, of } from 'rxjs';

@Component({
    selector: 'app-units-creation',
    templateUrl: './units-creation.component.html',
    imports: [
        MatStepperModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianNumbersPipe,
        BasicInformationComponent,
        UbicationComponent,
        CamerasComponent,
        FacesComponent,
        RestrictionsComponent,
    ],
})
export class UnitsCreationComponent implements IDeactivateComponent, OnDestroy {
    @ViewChild('stepper') private stepper!: MatStepper;
    @ViewChild(BasicInformationComponent) basicInfoComponent!: BasicInformationComponent;
    @ViewChild(UbicationComponent) ubicationComponent!: UbicationComponent;

    private onDestroy = new Subject<void>();

    public unitId!: number;
    public isTabCameraVisible = false;
    public loading = false;

    public isFullfilled: Record<string, boolean> = {
        basic_info: false,
        location: false,
        cameras: false,
        unit_faces: false,
        tags: false,
        restrictions: false,
    };

    public resultsLength = {
        cameras: 0,
        faces: 0,
        tags: 0,
        restrictions: 0,
    };

    /**
     * Constructor
     */
    constructor(
        private invianConfirmation: InvianConfirmationService,
        private router: Router
    ) {}

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Go to the next step
     */

    private nextStep(): void {
        setTimeout(() => {
            this.stepper.next();
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Go to the next step or finish the creation of the unit
     * @param values : Object with the values of the step
     * @param actualStep : Name of the current step
     */
    public goToNextStep(values: FullFilled, actualStep: string): void {
        if (values && values.start && values.unitCreated) {
            if (values.unitCreated.type_element) {
                this.isTabCameraVisible = values.unitCreated.type_element !== 'static';
            }

            if (values.unitCreated.id) {
                this.unitId = values.unitCreated.id;
            }
        }

        if (values && values.finish) {
            this.router.navigate(['/settings/inventory/units']);
            return;
        }

        this.isFullfilled[actualStep] = true;
        this.nextStep();
    }

    /**
     * Handle the cancelation procces or go back to the previous step
     * @param goBack : Boolean to know if the user is going back to the previous step or canceling the creation or edition of the unit
     * @returns
     */
    public goToPreviousStep(goBack: boolean): void {
        if (goBack) {
            setTimeout(() => {
                this.stepper.previous();
            });
            return;
        }
    }

    /**
     * Alert User about  Unsaved Changes
     */
    public canExit(): Observable<boolean> | boolean {
        const isBasicInfoFormDirty = this.basicInfoComponent?.formGroup.dirty;
        const isUbicationFormDirty = this.ubicationComponent?.formGroup.dirty;

        if (isBasicInfoFormDirty || isUbicationFormDirty) {
            return this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .pipe(
                    mergeMap((result) => {
                        if (result === 'confirmed') {
                            return of(true);
                        }
                        return of(false);
                    })
                );
        } else {
            return true;
        }
    }
}
