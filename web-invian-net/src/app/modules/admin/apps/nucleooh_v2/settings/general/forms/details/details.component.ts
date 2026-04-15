import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MatStepperModule } from '@angular/material/stepper';
import { MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute, Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { BasicInformationComponent } from '@modules/admin/apps/nucleooh_v2/settings/general/forms/details/basic-information/basic-information.component';
import { InputsComponent } from '@modules/admin/apps/nucleooh_v2/settings/general/forms/details/inputs/inputs.component';
import { SettingsForm } from '@modules/admin/apps/nucleooh_v2/settings/general/forms/settings-forms.model';
import { TranslateModule } from '@ngx-translate/core';
import { Observable, Subject, map } from 'rxjs';

@Component({
    selector: 'nucleooh-settings-forms-details',
    templateUrl: './details.component.html',
    imports: [
        MatTabsModule,
        MatStepperModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        BasicInformationComponent,
        InputsComponent,
    ],
})
export class SettingsFormsDetailsComponent implements OnInit, OnDestroy, IDeactivateComponent {
    @ViewChild(BasicInformationComponent) private BasicInformationComponent!: BasicInformationComponent;

    public selectedTab = 0;
    public formsId?: number;
    public formsName = '';
    public editionMode = false;
    private onDestroy = new Subject<void>();

    constructor(
        private activatedRoute: ActivatedRoute,
        private invianConfirmation: InvianConfirmationService,
        private router: Router
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.activatedRoute.params.subscribe((params) => {
            if (!params['id']) {
                return;
            }
            const id = parseInt(params['id']);
            this.formsId = id;
            this.editionMode = true;
        });
    }
    /**
     * On destroy
     */
    ngOnDestroy(): void {
        // Unsubscribe from all subscriptions
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    navigateBack() {
        this.router.navigate(['/apps/nucleooh_v2/settings/general'], {
            fragment: 'forms',
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Alert User Unsaved Changes
     */
    public canExit(): Observable<boolean> | boolean {
        if (this.BasicInformationComponent?.formGroup.dirty) {
            return this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .pipe(map((result) => result === 'confirmed'));
        } else {
            return true;
        }
    }

    public onCompleteBasicInformation(data: SettingsForm) {
        this.formsId = data.id;
        this.formsName = data.name;
        if (!this.editionMode) {
            this.selectedTab = 1;
        }
    }
}
