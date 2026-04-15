/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, effect, EventEmitter, Input, input, Output } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { InvianTrimDirective } from '@invian/directives/trim-input/trim-input.directive';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianValidators } from '@invian/validators/validators';
import { App, Apps } from '@modules/admin/apps/mercadooh/settings/general/general.model';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'app-apps',
    templateUrl: './apps.component.html',
    imports: [
        ReactiveFormsModule,
        MatFormFieldModule,
        MatSelectModule,
        MatButtonModule,
        MatTooltipModule,
        MatIconModule,
        MatInputModule,
        TranslateModule,
        InvianCallbackPipe,
        InvianTrimDirective,
        InvianTableComponent,
        FuseAlertComponent,
    ],
})
export class AppsComponent {
    @Input() platformSettingsForm?: FormGroup;
    @Input() apps: App[] = [];
    readonly hasPlatform = input<boolean>(false);

    public Appform!: FormGroup;
    public appsList = Apps;
    public columns: Columns[] = [
        {
            header: { key: 'id', label: 'name.label' },
            cell: 'id',
            type: 'template',
            sortable: false,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'url', label: 'url.label' },
            cell: 'url',
            type: 'text',
            sortable: false,
            hide: { label: 'url.label', visible: true },
        },
        {
            header: { key: 'delete_option', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    @Output() settingChange = new EventEmitter<App[]>();

    /**
     * constructor
     */
    constructor(private formBuilder: FormBuilder) {
        this.initForm();
        effect(() => (this.hasPlatform() ? this.Appform.enable() : this.Appform.disable()));
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public initForm() {
        this.Appform = this.formBuilder.group({
            app: null,
            url: [null, [Validators.minLength(3), InvianValidators.isURL]],
        });
    }

    get formControls() {
        return this.Appform.controls;
    }

    /**
     * Add App
     */
    public addApp(): void {
        const app: App = this.formControls['app'].value;
        app.url = this.formControls['url'].value;
        app.selected = true;

        this.apps = this.apps.concat(app);
        this.platformSettingsForm?.markAsDirty();
        this.settingChange.emit(this.apps);
        this.formControls['app']?.setValue(null);
        this.formControls['url']?.setValue(null);
    }

    /**
     * Delete App by Id
     * @param data
     */
    public deleteApp(id: string | number): void {
        this.apps.forEach((item) => (item.id === id ? (item.selected = false) : null));
        this.apps = this.apps.filter((item) => item.id !== id);
        this.settingChange.emit(this.apps);

        this.platformSettingsForm?.markAsDirty();
    }

    /**
     * Validate Existence for object in object array
     * @param key Key name of object
     * @param dataSorce Array of object
     * @param valueId Value of id
     */
    public validateExistence(key: string, dataSorce: any[], valueId: any) {
        let AlreadyExist = false;

        if (dataSorce && dataSorce.length > 0) {
            dataSorce.forEach((element) => {
                if (element[key] === valueId) {
                    AlreadyExist = true;
                }
            });
        }

        return AlreadyExist;
    }
}
