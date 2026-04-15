import { Component, OnDestroy, OnInit, ViewEncapsulation } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink, RouterOutlet } from '@angular/router';
import { NavigationService } from '@core/navigation/navigation.service';
import { Navigation } from '@core/navigation/navigation.types';
import { FuseFullscreenComponent } from '@fuse/components/fullscreen';
import { FuseLoadingBarComponent } from '@fuse/components/loading-bar';
import { FuseNavigationService, FuseVerticalNavigationComponent } from '@fuse/components/navigation';
import { FuseMediaWatcherService } from '@fuse/services/media-watcher';
import { ReloadComponent } from '@invian/components/reload/reload.component';
import { InvianUploadingListComponent } from '@invian/components/uploading-list/uploading-list.component';
import { InvianImagesPipe } from '@invian/pipes/images/images.pipe';
import { INVIAN_VERSION } from '@invian/version';
import { LanguagesComponent } from '@layout/common/languages/languages.component';
import { NotificationsComponent } from '@layout/common/notifications/notifications.component';
import { UserComponent } from '@layout/common/user/user.component';
import { Profile } from '@shared/models/profile.models';
import { ProfileService } from '@shared/services/profile.service';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'dense-layout',
    templateUrl: './dense.component.html',
    encapsulation: ViewEncapsulation.None,
    imports: [
        FuseLoadingBarComponent,
        FuseVerticalNavigationComponent,
        MatButtonModule,
        MatIconModule,
        LanguagesComponent,
        FuseFullscreenComponent,
        NotificationsComponent,
        UserComponent,
        RouterOutlet,
        RouterLink,
        ReloadComponent,
        InvianImagesPipe,
        InvianUploadingListComponent,
    ],
})
export class DenseLayoutComponent implements OnInit, OnDestroy {
    public isScreenSmall?: boolean;
    public navigation!: Navigation;
    public navigationAppearance: 'default' | 'dense' = 'dense';
    public profile?: Profile;
    public invianVersion = INVIAN_VERSION;

    private onDestroy: Subject<void> = new Subject<void>();

    /**
     * Constructor
     */
    constructor(
        private navigationService: NavigationService,
        private fuseMediaWatcherService: FuseMediaWatcherService,
        private fuseNavigationService: FuseNavigationService,
        private profileService: ProfileService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    /**
     * On init
     */
    ngOnInit(): void {
        // Subscribe to navigation data
        this.getNavigation();

        // Subscribe to media changes
        this.getMediaChanges();

        // Get profile information
        this.getProfile();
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

    getNavigation(): void {
        this.navigationService.navigation$.pipe(takeUntil(this.onDestroy)).subscribe((navigation: Navigation) => {
            this.navigation = navigation;
        });
    }

    getMediaChanges(): void {
        this.fuseMediaWatcherService.onMediaChange$.pipe(takeUntil(this.onDestroy)).subscribe(({ matchingAliases }) => {
            // Check if the screen is small
            this.isScreenSmall = !matchingAliases.includes('md');

            // Change the navigation appearance
            this.navigationAppearance = this.isScreenSmall ? 'default' : 'dense';
        });
    }

    /**
     * Get profile information
     */
    getProfile(): void {
        this.profileService.profile$.pipe(takeUntil(this.onDestroy)).subscribe((response) => {
            this.profile = response;
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Toggle navigation
     *
     * @param name
     */
    toggleNavigation(name: string): void {
        // Get the navigation
        const navigation = this.fuseNavigationService.getComponent<FuseVerticalNavigationComponent>(name);

        if (navigation) {
            // Toggle the opened status
            navigation.toggle();
        }
    }

    /**
     * Toggle the navigation appearance
     */
    toggleNavigationAppearance(): void {
        this.navigationAppearance = this.navigationAppearance === 'default' ? 'dense' : 'default';
    }
}
