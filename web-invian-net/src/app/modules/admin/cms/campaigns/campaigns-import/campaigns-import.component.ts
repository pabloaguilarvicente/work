import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTab, MatTabGroup } from '@angular/material/tabs';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { Languages } from '@core/translate/translate.model';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { Files } from '@invian/components/media-files/media-files.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { NewImportComponent } from '@modules/admin/cms/campaigns/campaigns-import/new-import/new-import.component';
import { ImportExcelService } from '@modules/admin/cms/campaigns/import-excel.service';
import { TranslateModule } from '@ngx-translate/core';
import { Observable } from 'rxjs';

@Component({
    selector: 'app-campaigns-import',
    templateUrl: './campaigns-import.component.html',
    imports: [
        InvianHeaderDetailsComponent,
        MatButtonModule,
        MatIconModule,
        MatMenuModule,
        MatProgressSpinnerModule,
        TranslateModule,
        MatTabGroup,
        MatTab,
        //components
        NewImportComponent,
    ],
})
export class CampaignsImportComponent implements IDeactivateComponent {
    public loading = false;
    public resultLength = 0;

    /**
     * Constructor
     */
    constructor(
        private importExcelService: ImportExcelService,
        private invianMessages: InvianMessagesService
    ) {}

    // --------------------------------------------------------------------------------------------
    // @ Public methods
    // --------------------------------------------------------------------------------------------

    public canExit(): Observable<boolean> | boolean {
        return true;
    }

    public onDownloadTemplate(type: string): void {
        const params = {
            template: type,
            lang: Languages.getLanguage().toLowerCase(),
        };

        this.importExcelService.downloadTemplate(params).subscribe({
            next: (response) => {
                Files.openBlobAsURL(response, `${type}-${params.lang}.xlsx`);
                this.loading = false;
            },
            error: (error: HttpErrorResponse) => {
                this.invianMessages.error(error.error?.message || error.message);
                this.loading = false;
            },
        });
    }
}
