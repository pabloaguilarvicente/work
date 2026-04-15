import { Component, ViewEncapsulation } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { environment } from '@environment';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'app-change-enviroment',
    templateUrl: './change-enviroment-dialog.component.html',
    styleUrls: ['./change-enviroment-dialog.component.scss'],
    encapsulation: ViewEncapsulation.None,
    imports: [MatIconModule, MatButtonModule, MatTooltipModule, MatDialogModule, TranslateModule],
})
export class ChangeEnviromentDialogComponent {
    public enviroments = [
        { name: 'production', url: 'https://web.invian.com' },
        { name: 'testing', url: 'https://test-web.invian.com' },
        { name: 'development', url: 'https://dev-web.invian.com' },
    ];

    public currentEnviroment: 'development' | 'testing' | 'production' | string = environment.environmentType;
    public enviromentSelected: string | null = null;

    /**
     * constructor
     */
    constructor(private matDialogRef: MatDialogRef<ChangeEnviromentDialogComponent>) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * On close
     */
    public onClose() {
        const enviroment = this.enviroments.find((env) => env.name === this.enviromentSelected);
        this.matDialogRef.close(enviroment);
    }
}
