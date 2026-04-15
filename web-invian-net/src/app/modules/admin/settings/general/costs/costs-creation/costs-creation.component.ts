import { Component, OnDestroy, ViewChild } from '@angular/core';
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { BasicInformationComponent } from '@modules/admin/settings/general/costs/costs-elements/basic-information/basic-information.component';
import { AssignedFacesComponent } from '@modules/admin/settings/general/costs/costs-elements/faces/assigned-faces/assigned-faces.component';
import { UnassignedFacesComponent } from '@modules/admin/settings/general/costs/costs-elements/faces/unassigned-faces/unassigned-faces.component';
import { AssignedMaterialsComponent } from '@modules/admin/settings/general/costs/costs-elements/materials/assigned-materials/assigned-materials.component';
import { UnassignedMaterialsComponent } from '@modules/admin/settings/general/costs/costs-elements/materials/unassigned-materials/unassigned-materials.component';
import { CostsService } from '@modules/admin/settings/general/costs/costs.service';
import { TranslateModule } from '@ngx-translate/core';
import { Observable, Subject, map } from 'rxjs';

@Component({
    selector: 'app-costs-creation',
    templateUrl: './costs-creation.component.html',
    imports: [
        MatStepperModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        AssignedFacesComponent,
        UnassignedFacesComponent,
        BasicInformationComponent,
        AssignedMaterialsComponent,
        UnassignedMaterialsComponent,
    ],
})
export class CostsCreationComponent implements IDeactivateComponent, OnDestroy {
    @ViewChild('stepper') private stepper!: MatStepper;

    public hasChanges = false;
    public completed: Record<string, boolean> = {
        basicInformation: false,
        materials: false,
        arts: false,
    };

    private onDestroy = new Subject<void>();

    /**
     * Constructor
     */
    constructor(
        private invianConfirmation: InvianConfirmationService,
        private costsService: CostsService
    ) {}

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
        this.costsService.cleanData();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Alert User Unsaved Changes
     */
    public canExit(): Observable<boolean> | boolean {
        if (this.hasChanges) {
            return this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .pipe(map((result) => result === 'confirmed'));
        } else {
            return true;
        }
    }

    public onCompletedBasicInformation() {
        this.completed = { ...this.completed, basicInformation: true, materials: true, arts: true };

        setTimeout(() => {
            this.stepper.next();
        });
    }
}
