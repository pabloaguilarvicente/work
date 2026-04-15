import { Component, input } from '@angular/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import { CreatorUpdaterInfo } from '@invian/components/creator-updater-info/creator-updater-info.model';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'invian-user-action',
    templateUrl: './user-action.component.html',
    imports: [InvianMediaFilesComponent, InvianTimeAgoPipe, TranslateModule, MatTooltipModule, InvianDatesPipe],
})
export class InvianUserActionComponent {
    public data = input.required<CreatorUpdaterInfo>();
    public action = input.required<string>();

    public get fullName() {
        return `${this.data().name} ${this.data().lastname}`;
    }
}
