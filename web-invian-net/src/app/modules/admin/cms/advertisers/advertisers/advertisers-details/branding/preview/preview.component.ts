import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { InvianBaseUrlPipe } from '@invian/pipes/base-url/base-url.pipe';
import { InvianNoCachePipe } from '@invian/pipes/no-cache/no-cache.pipe';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'app-preview',
    templateUrl: './preview.component.html',
    imports: [MatDialogModule, TranslateModule, InvianNoCachePipe, InvianBaseUrlPipe],
})
export class PreviewDialogComponent implements OnInit {
    public logo_url!: string;
    public logo_white!: string;
    public logo_grey!: string;

    public icon_url!: string;
    public icon_white!: string;
    public icon_grey!: string;

    /**
     * Constructor
     */
    constructor(@Inject(MAT_DIALOG_DATA) public data: Partial<Advertiser>) {}

    ngOnInit(): void {
        this.setColors();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private addColorToUrl(url: string, color: string): string {
        const lastIndexOfDot = url.lastIndexOf('.');
        const splitted = [url.slice(0, lastIndexOfDot), url.slice(lastIndexOfDot + 1)];

        return `${splitted[0]}_${color}.${splitted[1]}`;
    }

    private setColors(): void {
        if (this.data.logo_url) {
            this.logo_url = this.data.logo_url;
            this.logo_white = this.addColorToUrl(this.data.logo_url, 'white');
            this.logo_grey = this.addColorToUrl(this.data.logo_url, 'grey');
        }

        if (this.data.icon_url) {
            this.icon_url = this.data.icon_url;
            this.icon_grey = this.addColorToUrl(this.data.icon_url, 'grey');
            this.icon_white = this.addColorToUrl(this.data.icon_url, 'white');
        }
    }
}
