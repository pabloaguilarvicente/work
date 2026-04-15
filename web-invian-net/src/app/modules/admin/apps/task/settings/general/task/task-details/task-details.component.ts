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
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatStepper, MatStepperModule } from '@angular/material/stepper';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { AssignedActivitiesComponent } from '@modules/admin/apps/task/settings/general/task/task-details/activities/assigned-activities/assigned-activities.component';
import { UnassignedActivitiesComponent } from '@modules/admin/apps/task/settings/general/task/task-details/activities/unassigned-activities/unassigned-activities.component';
import { BasicInformationComponent } from '@modules/admin/apps/task/settings/general/task/task-details/basic-information/basic-information.component';
import { AssignedUnitTypesComponent } from '@modules/admin/apps/task/settings/general/task/task-details/unit-types/assigned-unit-types/assigned-unit-types.component';
import { UnassignedUnitTypesComponent } from '@modules/admin/apps/task/settings/general/task/task-details/unit-types/unassigned-unit-types/unassigned-unit-types.component';
import { TaskService } from '@modules/admin/apps/task/settings/general/task/task.service';
import { TranslateModule } from '@ngx-translate/core';
import { Observable, Subject, map, takeUntil } from 'rxjs';

@Component({
    selector: 'app-task-details',
    templateUrl: './task-details.component.html',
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
        MatStepperModule,
        MatDatepickerModule,
        MatSlideToggleModule,
        MatSelectModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        BasicInformationComponent,
        UnassignedActivitiesComponent,
        AssignedActivitiesComponent,
        UnassignedUnitTypesComponent,
        AssignedUnitTypesComponent,
    ],
})
export class TaskDetailsComponent implements IDeactivateComponent, OnInit, OnDestroy {
    @ViewChild('stepper') private myStepper!: MatStepper;
    @ViewChild(BasicInformationComponent) private BasicInformationComponent!: BasicInformationComponent;

    public taskName = '';
    public editionMode = false;

    public steps = {
        basic_information: {
            completed: false,
        },
        activities: {
            completed: false,
        },
        unit_types: {
            completed: false,
        },
    };

    private onDestroy = new Subject<void>();

    /**
     * Constructor
     */
    constructor(
        private activatedRoute: ActivatedRoute,
        private invianConfirmation: InvianConfirmationService,
        private tasksService: TaskService,
        private router: Router
    ) {}

    ngOnInit(): void {
        this.activatedRoute.params.subscribe((params) => {
            if (!params['id']) return;

            const id = parseInt(params['id']);
            this.tasksService.setTaskId(id);
            this.steps.basic_information.completed = true;
            this.steps.activities.completed = true;
            this.steps.unit_types.completed = true;
            this.editionMode = true;
        });

        this.tasksService
            .getTaskName()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((name) => {
                this.taskName = name;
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

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onCompleteBasicInformation(): void {
        this.steps.basic_information.completed = true;
        this.steps.activities.completed = true;
        this.steps.unit_types.completed = true;
        setTimeout(() => {
            this.myStepper.next();
        });
    }

    public navigateBack() {
        this.router.navigate(['/apps/task/settings/general'], {
            fragment: 'tasks',
        });
    }

    /**
     * Alert User Unsaved Changes
     */
    public canExit(): Observable<boolean> | boolean {
        if (this.BasicInformationComponent?.basicInformation.dirty) {
            return this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .pipe(map((result) => result === 'confirmed'));
        } else {
            return true;
        }
    }
}
