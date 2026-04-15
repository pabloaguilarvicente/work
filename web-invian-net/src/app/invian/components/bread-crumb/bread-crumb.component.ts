import { Component, Input } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'invian-bread-crumb',
    templateUrl: './bread-crumb.component.html',
    imports: [TranslateModule],
})
export class InvianBreadCrumbComponent {
    @Input() items?: string[];
}
