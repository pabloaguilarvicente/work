import { ChangeDetectorRef, Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDrawer, MatSidenavModule } from '@angular/material/sidenav';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { FuseMediaWatcherService } from '@fuse/services/media-watcher/media-watcher.service';
import { TranslateModule } from '@ngx-translate/core';
import { Panel } from '@shared/models/panel.models';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-organization',
    templateUrl: './organization.component.html',
    imports: [
        RouterOutlet,
        RouterLink,
        RouterLinkActive,
        MatButtonModule,
        MatIconModule,
        MatSidenavModule,
        TranslateModule,
    ],
})
export class OrganizationComponent implements OnInit, OnDestroy {
    @ViewChild('drawer') drawer!: MatDrawer;

    public drawerMode: 'over' | 'side' = 'side';
    public drawerOpened = true;
    public panels: Panel[] = [];

    private onDestroy = new Subject<void>();

    /**
     * Constructor
     */
    constructor(
        private fuseMediaWatcherService: FuseMediaWatcherService,
        private changeDetectorRef: ChangeDetectorRef
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    /**
     * On init
     */
    ngOnInit(): void {
        // Setup available panels
        this.panels = [
            {
                id: 'basic-information',
                icon: 'heroicons_outline:cog',
                title: 'basic_information.label',
                description: 'basic_information.description',
                link: '/organization/basic-information',
            },
            {
                id: 'branding',
                icon: 'heroicons_outline:cog',
                title: 'branding.label',
                description: 'branding.description',
                link: '/organization/branding',
            },
            {
                id: 'settings',
                icon: 'heroicons_outline:cog',
                title: 'settings.label',
                description: 'settings.description',
                link: '/organization/settings',
            },
            {
                id: 'notifications',
                icon: 'heroicons_outline:cog',
                title: 'notifications.label',
                description: 'notifications.description',
                link: '/organization/notifications',
            },
            {
                id: 'integrations',
                icon: 'heroicons_outline:cog',
                title: 'integrations.label',
                description: 'integrations.description',
                link: '/organization/integrations',
            },
        ];

        // Subscribe to media changes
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

    /**
     * Navigate to the panel
     */
    public goToPanel(): void {
        // Close the drawer on 'over' mode
        if (this.drawerMode === 'over') {
            this.drawer.close();
        }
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
