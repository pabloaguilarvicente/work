import { Component } from '@angular/core';
import { environment } from '@environment';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'app-apps-links',
    templateUrl: './apps-links.component.html',
    imports: [TranslateModule],
})
export class AppsLinksComponent {
    public apps = [
        {
            id: 'play_store',
            url: 'https://play.google.com/store/apps/details?id=com.invian.invian',
            label: 'play store',
            title: 'Play Store',
        },
        {
            id: 'apple_store',
            url: 'https://apps.apple.com/pe/app/invian/id1659691857',
            label: 'apple store',
            title: 'Apple Store',
        },
    ];

    public applicationUrl = '';

    /**
     * Constructor
     */
    constructor() {
        this.getApplicationUrl();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getApplicationUrl(): void {
        const type = environment.environmentType;

        switch (type) {
            case 'development':
                this.applicationUrl = environment.baseFileUrl + '/viia-software-dev/V6/InstallViiA.exe';
                break;
            case 'testing':
                this.applicationUrl = environment.baseFileUrl + '/viia-software-test/V6/InstallViiA.exe';
                break;
            default:
                this.applicationUrl = environment.baseFileUrl + '/viia-software/V6/InstallViiA.exe';
        }
    }
}
