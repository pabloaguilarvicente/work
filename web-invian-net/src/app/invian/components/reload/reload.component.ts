import { isPlatformBrowser } from '@angular/common';
import { Component, Inject, PLATFORM_ID } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { SwUpdate } from '@angular/service-worker';
import { TranslateModule } from '@ngx-translate/core';
import { filter } from 'rxjs';

@Component({
    selector: 'invian-reload',
    templateUrl: './reload.component.html',
    imports: [MatIconModule, MatButtonModule, TranslateModule],
})
export class ReloadComponent {
    public newVersion = false;

    /**
     * Constructor
     */
    constructor(
        private swUpdate: SwUpdate,
        @Inject(PLATFORM_ID) private platformId: object
    ) {
        // Service-worker validation
        if (this.swUpdate.isEnabled && isPlatformBrowser(this.platformId)) {
            // version change
            this.swUpdate.versionUpdates.pipe(filter((event) => event.type === 'VERSION_READY')).subscribe(() => {
                this.newVersion = true;
            });

            // unrecoverable version
            this.swUpdate.unrecoverable.subscribe(() => {
                window.location.reload();
            });
        }
    }

    public reload(): void {
        window.location.reload();
    }

    public close(): void {
        this.newVersion = false;
    }
}
