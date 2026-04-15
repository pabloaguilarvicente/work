import { NgClass } from '@angular/common';
import { Component, OnDestroy } from '@angular/core';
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
import { MatStepperModule } from '@angular/material/stepper';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { UsersGroupUser, UsersGroups } from '@modules/admin/apps/task/settings/general/users-groups/users-groups';
import { WOCreationAssignedUsersGroupsComponent } from '@modules/admin/apps/task/work-orders/work-orders-creation/users/users-groups/assigned-users-groups/assigned-users-groups.component';
import { WOCreationUnassignedUsersGroupsComponent } from '@modules/admin/apps/task/work-orders/work-orders-creation/users/users-groups/unassigned-users-groups/unassigned-users-groups.component';
import { WOCreationAssignedUsersComponent } from '@modules/admin/apps/task/work-orders/work-orders-creation/users/users/assigned-users/assigned-users.component';
import { WOCreationUnassignedUsersComponent } from '@modules/admin/apps/task/work-orders/work-orders-creation/users/users/unassigned-users/unassigned-users.component';
import { WorkOrdersCreationService } from '@modules/admin/apps/task/work-orders/work-orders-creation/work-orders-creation.service';
import { TranslateModule } from '@ngx-translate/core';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'work-orders-users',
    templateUrl: './users.component.html',
    imports: [
        NgClass,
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
        InvianSearchOptionComponent,
        WOCreationUnassignedUsersComponent,
        WOCreationAssignedUsersComponent,
        WOCreationAssignedUsersGroupsComponent,
        WOCreationUnassignedUsersGroupsComponent,
    ],
})
export class WOCreationUsersComponent implements OnDestroy {
    private onDestroy = new Subject<void>();

    public search = {
        unassigned: '',
        assigned: '',
    };

    public selectedOption = 'users';
    public selectionOptions = [
        {
            value: 'users',
            label: 'users.label',
        },
        {
            value: 'user_groups',
            label: 'user_groups.label',
        },
    ];
    public loading = true;
    public users: UsersGroupUser[] = [];
    public userGroups: UsersGroups[] = [];

    /**
     * Constructor
     */
    constructor(private workOrdersNewService: WorkOrdersCreationService) {
        this.getUsersObs();
        this.getUserGroupsObs();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getUsersObs(): void {
        this.workOrdersNewService
            .getUsersObservable()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.users = data.filter((element) => element.selected === true);
            });
    }

    private getUserGroupsObs(): void {
        this.workOrdersNewService
            .getUsersGroupsObservable()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.userGroups = data.filter((element) => element.selected === true);
            });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null, option: 'unassigned' | 'assigned'): void {
        this.search[option] = value ?? '';
    }

    public goForward(): void {
        this.workOrdersNewService.setCompleteStepObservable('users');
    }
}
