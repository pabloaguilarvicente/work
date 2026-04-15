import { ChangeDetectionStrategy, Component, Input, OnDestroy, OnInit, ViewEncapsulation } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { RouterModule } from '@angular/router';
import { InvianImagesPipe } from '@invian/pipes/images/images.pipe';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { PlatformRole } from '@modules/auth/sign-in/sign-in.models';
import { TranslateModule } from '@ngx-translate/core';
import { Person } from '@shared/models/profile.models';
import { ProfileService } from '@shared/services/profile.service';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'user',
    templateUrl: './user.component.html',
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.OnPush,
    exportAs: 'user',
    imports: [
        MatButtonModule,
        MatMenuModule,
        MatIconModule,
        MatDividerModule,
        TranslateModule,
        RouterModule,
        InvianImagesPipe,
    ],
})
export class UserComponent implements OnInit, OnDestroy {
    private onDestroy = new Subject<void>();

    public person?: Person;
    public role: PlatformRole = 'media_owner';

    @Input() showAvatar = true;

    /**
     * Constructor
     */
    constructor(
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
        // Get profile information
        this.getPerson();

        // Get role
        this.getRole();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get profile information
     */
    private getPerson(): void {
        this.profileService.profile$.pipe(takeUntil(this.onDestroy)).subscribe((response) => {
            this.person = response.person;
        });
    }

    private getRole(): void {
        this.role = this.invianFiltersService.get('role', 'global') ?? 'media_owner';
    }
}
