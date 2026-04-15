import { Component } from '@angular/core';
import { MatTabsModule } from '@angular/material/tabs';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { WithCampaignComponent } from '@modules/admin/apps/pop_old/proofs/general/add-proof/with-campaign/with-campaign.component';
import { WithoutCampaignComponent } from '@modules/admin/apps/pop_old/proofs/general/add-proof/without-campaign/without-campaign.component';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'app-add-proof',
    templateUrl: './add-proof.component.html',
    imports: [
        MatTabsModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        WithCampaignComponent,
        WithoutCampaignComponent,
    ],
})
export class AddProofComponent {}
