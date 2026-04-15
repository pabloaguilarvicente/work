import { NgClass } from '@angular/common';
import { ChangeDetectorRef, Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDrawer, MatSidenavModule } from '@angular/material/sidenav';
import { ActivatedRoute, NavigationExtras, Router } from '@angular/router';
import { FuseMediaWatcherService } from '@fuse/services/media-watcher';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { CategoriesComponent } from '@modules/admin/apps/nucleooh_v2/settings/general/categories/categories.component';
import { ClosureReasonsComponent } from '@modules/admin/apps/nucleooh_v2/settings/general/closure-reasons/closure-reasons.component';
import { FlowsListComponent } from '@modules/admin/apps/nucleooh_v2/settings/general/flows/list/list.component';
import { FormsComponent } from '@modules/admin/apps/nucleooh_v2/settings/general/forms/forms.component';
import { panelList } from '@modules/admin/apps/nucleooh_v2/settings/general/general.model';
import { GeneralComponent } from '@modules/admin/apps/nucleooh_v2/settings/general/general/general.component';
import { InputsComponent } from '@modules/admin/apps/nucleooh_v2/settings/general/inputs/inputs.component';
import { OpportunityTypesListComponent } from '@modules/admin/apps/nucleooh_v2/settings/general/opportunity-types/list/list.component';
import { TranslateModule } from '@ngx-translate/core';
import { Panel } from '@shared/models/panel.models';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-general',
    templateUrl: './general.component.html',
    imports: [
        NgClass,
        MatSidenavModule,
        MatButtonModule,
        MatIconModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        // Components
        GeneralComponent,
        OpportunityTypesListComponent,
        FlowsListComponent,
        FormsComponent,
        CategoriesComponent,
        InputsComponent,
        ClosureReasonsComponent,
    ],
})
export class NucleoohGeneralComponent implements OnInit, OnDestroy {
    @ViewChild('drawer') drawer!: MatDrawer;

    public drawerMode: 'over' | 'side' = 'side';
    public drawerOpened = true;
    public panels: Panel[] = [];
    public selectedPanel = 'general';

    private onDestroy = new Subject<void>();

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private activateRoute: ActivatedRoute,
        private fuseMediaWatcherService: FuseMediaWatcherService,
        private changeDetectorRef: ChangeDetectorRef
    ) {
        // Setup available panels
        this.panels = panelList;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    /**
     * On Init
     */
    ngOnInit(): void {
        // Subscribe to media changes
        this.activateRoute.fragment.subscribe((fragment) => {
            if (fragment) {
                this.selectedPanel = fragment;
            }
        });

        this.onMediaChange();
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
     *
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
     * Track by function for ngFor loops
     *
     * @param index
     * @param item
     */
    public trackByFn(index: number, item: Panel): string | number {
        return item.id || index;
    }
}
