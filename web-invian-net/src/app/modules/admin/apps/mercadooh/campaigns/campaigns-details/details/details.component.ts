import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Duration } from '@invian/pipes/duration/duration.model';
import { MercadoohCampaign } from '@modules/admin/apps/mercadooh/campaigns/mercadooh-campaigns';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'campaign-details',
    templateUrl: './details.component.html',
    imports: [MatFormFieldModule, MatInputModule, MatButtonModule, MatDatepickerModule, TranslateModule],
})
export class DetailsComponent implements OnChanges {
    @Input() campaign?: MercadoohCampaign;

    public timeInDays = '';

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['campaign']?.currentValue) {
            if (!this.campaign) return;

            this.timeInDays = Duration.convertRangeToReadableTime(
                this.campaign.finish_date,
                this.campaign.start_date,
                1
            );
        }
    }
}
