import { Component, OnDestroy, OnInit, ViewEncapsulation } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink, RouterOutlet } from '@angular/router';
import { NavigationService } from '@core/navigation/navigation.service';
import { Navigation } from '@core/navigation/navigation.types';
import { FuseFullscreenComponent } from '@fuse/components/fullscreen';
import { FuseLoadingBarComponent } from '@fuse/components/loading-bar';
import {
    FuseHorizontalNavigationComponent,
    FuseNavigationService,
    FuseVerticalNavigationComponent,
} from '@fuse/components/navigation';
import { FuseMediaWatcherService } from '@fuse/services/media-watcher';
import { ReloadComponent } from '@invian/components/reload/reload.component';
import { InvianUploadingListComponent } from '@invian/components/uploading-list/uploading-list.component';
import { InvianImagesPipe } from '@invian/pipes/images/images.pipe';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { INVIAN_VERSION } from '@invian/version';
import { LanguagesComponent } from '@layout/common/languages/languages.component';
import { NotificationsComponent } from '@layout/common/notifications/notifications.component';
import { UserComponent } from '@layout/common/user/user.component';
import { PlatformRole } from '@modules/auth/sign-in/sign-in.models';
import { Profile } from '@shared/models/profile.models';
import { ProfileService } from '@shared/services/profile.service';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'modern-layout',
    templateUrl: './modern.component.html',
    encapsulation: ViewEncapsulation.None,
    imports: [
        FuseLoadingBarComponent,
        FuseVerticalNavigationComponent,
        FuseHorizontalNavigationComponent,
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
export class ModernLayoutComponent implements OnInit, OnDestroy {
    public isScreenSmall?: boolean;
    public navigation!: Navigation;
    public profile?: Profile;
    public role: PlatformRole = 'media_owner';
    public invianVersion = INVIAN_VERSION;

    private onDestroy: Subject<void> = new Subject<void>();

    /**
     * Constructor
     */
    constructor(
        private navigationService: NavigationService,
        private fuseMediaWatcherService: FuseMediaWatcherService,
        private fuseNavigationService: FuseNavigationService,
        private profileService: ProfileService,
        private invianFiltersService: InvianFiltersService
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

        // Get the role
        this.getRole();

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
        });
    }

    /**
     * Get role
     */
    private getRole(): void {
        this.role = this.invianFiltersService.get('role', 'global') ?? 'media_owner';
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
}
