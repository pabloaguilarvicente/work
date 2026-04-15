import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'app-error-404',
    templateUrl: './error-404.component.html',
    imports: [RouterLink, TranslateModule],
})
export class Error404Component {}
