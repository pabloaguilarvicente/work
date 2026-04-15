import { Component } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { ClientsComponent } from '@modules/admin/apps/mercadooh/advertiser/advertiser-list/clients/clients.component';
import { PotentialClientsComponent } from '@modules/admin/apps/mercadooh/advertiser/advertiser-list/potential-clients/potential-clients.component';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'mercadooh-advertiser-list',
    templateUrl: './advertiser-list.component.html',
    imports: [
        MatTabsModule,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        PotentialClientsComponent,
        ClientsComponent,
    ],
})
export class AdvertiserListComponent {}
