/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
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
import { MatDrawer, MatSidenavModule } from '@angular/material/sidenav';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, NavigationExtras, Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { FuseMediaWatcherService } from '@fuse/services/media-watcher';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { ActivitiesComponent } from '@modules/admin/apps/task/settings/general/activities/activities.component';
import { BreakCategoriesComponent } from '@modules/admin/apps/task/settings/general/break-categories/break-categories.component';
import { BreakComponent } from '@modules/admin/apps/task/settings/general/break/break.component';
import { panelList } from '@modules/admin/apps/task/settings/general/general.model';
import { GeneralComponent } from '@modules/admin/apps/task/settings/general/general/general.component';
import { IntegrationsComponent } from '@modules/admin/apps/task/settings/general/integrations/integrations.component';
import { TaskCategoriesComponent } from '@modules/admin/apps/task/settings/general/task-categories/task-categories.component';
import { TaskComponent } from '@modules/admin/apps/task/settings/general/task/task.component';
import { UsersGroupsComponent } from '@modules/admin/apps/task/settings/general/users-groups/users-groups-list/users-groups.component';
import { WorkOrdersCategoriesComponent } from '@modules/admin/apps/task/settings/general/work-orders-categories/work-orders-categories.component';
import { TranslateModule } from '@ngx-translate/core';
import { Panel } from '@shared/models/panel.models';
import { Observable, Subject, map, takeUntil } from 'rxjs';

@Component({
    selector: 'app-general',
    templateUrl: './general.component.html',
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
        MatSidenavModule,
        MatFormFieldModule,
        MatInputModule,
        MatDatepickerModule,
        MatSlideToggleModule,
        MatSelectModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        IntegrationsComponent,
        GeneralComponent,
        BreakCategoriesComponent,
        BreakComponent,
        TaskComponent,
        TaskCategoriesComponent,
        WorkOrdersCategoriesComponent,
        ActivitiesComponent,
        UsersGroupsComponent,
    ],
})
export class GeneralSettingsTaskComponent implements OnInit, OnDestroy, IDeactivateComponent {
    @ViewChild('drawer') drawer!: MatDrawer;
    @ViewChild('generalTask') generalTask!: GeneralComponent;
    @ViewChild('integration') integration!: IntegrationsComponent;

    public drawerMode: 'over' | 'side' = 'side';
    public drawerOpened = true;
    public panels: Panel[] = [];
    public selectedPanel = 'general';
    private onDestroy = new Subject<void>();

    /**
     * constructor
     */
    constructor(
        private activateRoute: ActivatedRoute,
        private router: Router,
        private fuseMediaWatcherService: FuseMediaWatcherService,
        private changeDetectorRef: ChangeDetectorRef,
        private invianConfirmation: InvianConfirmationService
    ) {
        // Setup available panels
        this.panels = panelList;
        this.activateRoute.fragment.subscribe((fragment) => {
            this.selectedPanel = fragment ?? 'general';
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.onMediaChange();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Subscribe to media changes
     */
    private onMediaChange(): void {
        this.fuseMediaWatcherService.onMediaChange$.pipe(takeUntil(this.onDestroy)).subscribe(({ matchingAliases }) => {
            // Set the drawerMode and drawerOpened
            if (matchingAliases.includes('lg')) {
                this.drawerMode = 'side';
                this.drawerOpened = true;
            } else {
                this.drawerMode = 'over';
                this.drawerOpened = false;
            }

            // Mark for check
            this.changeDetectorRef.markForCheck();
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Navigate to the panel
     * @param panel
     */
    public goToPanel(panel: string): void {
        this.selectedPanel = panel;
        // Close the drawer on 'over' mode
        if (this.drawerMode === 'over') {
            this.drawer.close();
        }
        const navigationExtras: NavigationExtras = {
            fragment: panel,
        };
        this.router.navigate([], navigationExtras);
    }

    /**
     * Get the details of the panel
     * @param id
     */
    public getPanelInfo(id: string): Panel | undefined {
        return this.panels.find((panel) => panel.id === id);
    }

    /**
     * Track by function for ngFor loops
     * @param index
     * @param item
     */
    public trackByFn(index: number, item: any): any {
        return item.id || index;
    }

    /**
     * Alert User about Unsaved Changes
     */
    public canExit(): Observable<boolean> | boolean {
        if (this.generalTask?.formGroup!.dirty || this.integration?.formGroup!.dirty) {
            return this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .pipe(map((result) => result === 'confirmed'));
        } else {
            return true;
        }
    }
}
