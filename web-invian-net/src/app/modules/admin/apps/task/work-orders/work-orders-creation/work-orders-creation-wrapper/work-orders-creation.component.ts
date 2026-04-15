import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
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
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { WOCreationActivitiesComponent } from '@modules/admin/apps/task/work-orders/work-orders-creation/activities/activities.component';
import { WOCreationBasicInformationComponent } from '@modules/admin/apps/task/work-orders/work-orders-creation/basic-information/basic-information.component';
import { WOCreationMaterialsComponent } from '@modules/admin/apps/task/work-orders/work-orders-creation/materials/materials.component';
import { WOCreationUnitsComponent } from '@modules/admin/apps/task/work-orders/work-orders-creation/units/units.component';
import { WOCreationUsersComponent } from '@modules/admin/apps/task/work-orders/work-orders-creation/users/users.component';
import { WorkOrdersCreationService } from '@modules/admin/apps/task/work-orders/work-orders-creation/work-orders-creation.service';
import { TranslateModule } from '@ngx-translate/core';
import { set } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-work-orders-creation',
    templateUrl: './work-orders-creation.component.html',
    imports: [
        ReactiveFormsModule,
        MatPaginatorModule,
        MatMenuModule,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatRadioModule,
        MatStepperModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        MatDatepickerModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        WOCreationBasicInformationComponent,
        WOCreationUsersComponent,
        WOCreationUnitsComponent,
        WOCreationActivitiesComponent,
        WOCreationMaterialsComponent,
    ],
})
export class WOCreationComponent implements OnInit, OnDestroy {
    @ViewChild(MatStepper) stepper?: MatStepper;

    public completed = {
        basic_information: false,
        users: false,
        units: false,
        activities: false,
        materials: false,
    };

    private onDestroy = new Subject<void>();

    /**
     * Constructor
     */
    constructor(private workOrdersCreationService: WorkOrdersCreationService) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.getCompleteObs();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getCompleteObs(): void {
        this.workOrdersCreationService
            .getCompleteStepObservable()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((value) => {
                this.completeStep(value);
            });
    }

    private completeStep(value: string): void {
        if (value in this.completed) {
            this.completed = set(this.completed, value, true);
            setTimeout(() => {
                this.stepper?.next();
            });
        }
    }
}
