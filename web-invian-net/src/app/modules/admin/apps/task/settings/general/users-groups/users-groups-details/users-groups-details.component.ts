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
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { UsersGroupsBasicInformationComponent } from '@modules/admin/apps/task/settings/general/users-groups/users-groups-details/basic-information/basic-information.component';
import { UsersGroupsAssignedUsersComponent } from '@modules/admin/apps/task/settings/general/users-groups/users-groups-details/users/assigned-users/assigned-users.component';
import { UsersGroupsUnassignedUsersComponent } from '@modules/admin/apps/task/settings/general/users-groups/users-groups-details/users/unassigned-users/unassigned-users.component';
import { UsersGroupsService } from '@modules/admin/apps/task/settings/general/users-groups/users-groups.service';
import { TranslateModule } from '@ngx-translate/core';
import { Observable, Subject, map, takeUntil } from 'rxjs';

@Component({
    selector: 'app-users-groups-details',
    templateUrl: './users-groups-details.component.html',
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
        MatDatepickerModule,
        MatSlideToggleModule,
        MatSelectModule,
        MatTabsModule,
        TranslateModule,
        UsersGroupsBasicInformationComponent,
        UsersGroupsUnassignedUsersComponent,
        UsersGroupsAssignedUsersComponent,
        UsersGroupsBasicInformationComponent,
        InvianHeaderDetailsComponent,
    ],
})
export class UsersGroupsDetailsComponent implements OnInit, OnDestroy, IDeactivateComponent {
    @ViewChild(UsersGroupsBasicInformationComponent)
    private BasicInformationComponent!: UsersGroupsBasicInformationComponent;
    private onDestroy = new Subject<void>();

    public resultsData = 0;
    public taskName = '';
    public editionMode = false;

    public steps = {
        basic_information: {
            completed: false,
        },
        users_groups: {
            completed: false,
        },
    };

    /**
     * Constructor
     */
    constructor(
        private activatedRoute: ActivatedRoute,
        private invianConfirmation: InvianConfirmationService,
        private usersGroupsService: UsersGroupsService
    ) {
        this.usersGroupsService.usersGroupName.pipe(takeUntil(this.onDestroy)).subscribe((name) => {
            this.taskName = name;
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.activatedRoute.params.subscribe((params) => {
            if (!params['id']) {
                return;
            }
            this.usersGroupsService.usersGroupId = parseInt(params['id']);
            this.steps.basic_information.completed = true;
            this.steps.users_groups.completed = true;
            this.editionMode = true;
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onCompleteBasicInformation(): void {
        this.steps.basic_information.completed = true;
    }

    public onLoadUsers(event: number): void {
        this.resultsData = event;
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
