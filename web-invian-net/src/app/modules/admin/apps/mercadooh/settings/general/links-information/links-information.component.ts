import { Component, effect, Input, input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianTrimDirective } from '@invian/directives/trim-input/trim-input.directive';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'app-links-information',
    templateUrl: './links-information.component.html',
    imports: [
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianTrimDirective,
        FuseAlertComponent,
    ],
})
export class LinksInformationComponent {
    @Input() platformSettingsForm?: FormGroup;
    readonly hasPlatform = input<boolean>(false);

    constructor() {
        effect(() => (this.hasPlatform() ? this.platformSettingsForm!.enable() : this.platformSettingsForm!.disable()));
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    get formControls() {
        return (this.platformSettingsForm?.get('information_links') as FormGroup).controls;
    }
}
