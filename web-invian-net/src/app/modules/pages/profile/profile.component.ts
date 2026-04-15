import { ChangeDetectorRef, Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDrawer, MatSidenavModule } from '@angular/material/sidenav';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { FuseMediaWatcherService } from '@fuse/services/media-watcher';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { PlatformRole } from '@modules/auth/sign-in/sign-in.models';
import { TranslateModule } from '@ngx-translate/core';
import { Panel } from '@shared/models/panel.models';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-profile',
    templateUrl: './profile.component.html',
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
export class ProfileComponent implements OnInit, OnDestroy {
    @ViewChild('drawer') drawer!: MatDrawer;
    public drawerMode: 'over' | 'side' = 'side';
    public drawerOpened = true;
    public panels: Panel[] = [];
    private onDestroy = new Subject<void>();
    private role: PlatformRole = 'media_owner';

    /**
     * Constructor
     */
    constructor(
        private fuseMediaWatcherService: FuseMediaWatcherService,
        private changeDetectorRef: ChangeDetectorRef,
        private invianFiltersService: InvianFiltersService
    ) {
        this.getRole();

        switch (this.role) {
            case 'media_owner':
                // Setup available panels
                this.panels = [
                    {
                        id: 'account',
                        icon: 'heroicons_outline:user-circle',
                        title: 'account.label',
                        description: 'account.description',
                        link: '/profile/account',
                    },
                    {
                        id: 'appearance',
                        icon: 'heroicons_outline:cog',
                        title: 'appearance.label',
                        description: 'appearance.description',
                        link: '/profile/appearance',
                    },
                    {
                        id: 'security',
                        icon: 'heroicons_outline:lock-closed',
                        title: 'security.label',
                        description: 'security.description',
                        link: '/profile/security',
                    },
                ];
                break;
            case 'advertiser':
                // Setup available panels
                this.panels = [
                    {
                        id: 'account',
                        icon: 'heroicons_outline:user-circle',
                        title: 'account.label',
                        description: 'account.description',
                        link: '/profile/account',
                    },
                    {
                        id: 'security',
                        icon: 'heroicons_outline:lock-closed',
                        title: 'security.label',
                        description: 'security.description',
                        link: '/profile/security',
                    },
                ];
                break;
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    /**
     * On init
     */
    ngOnInit(): void {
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
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get role
     */
    private getRole(): void {
        this.role = this.invianFiltersService.get('role', 'global') ?? 'media_owner';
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
