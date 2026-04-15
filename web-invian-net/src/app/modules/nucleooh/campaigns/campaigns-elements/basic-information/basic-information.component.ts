import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { CreatorUpdaterMap } from '@invian/components/creator-updater-info/creator-updater-info.model';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { Currencies, Currency } from '@invian/pipes/currencies/currencies.models';
import { DateFormat } from '@invian/pipes/dates/dates.models';
import { Duration } from '@invian/pipes/duration/duration.model';
import { Campaign } from '@modules/nucleooh/campaigns/campaigns.models';
import { TranslateModule } from '@ngx-translate/core';
import { Origin } from '@shared/services/integrations/third-party/third-party.model';

@Component({
    selector: 'campaigns-basic-information',
    templateUrl: './basic-information.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatDatepickerModule,
        MatInputModule,
        TranslateModule,
        InvianMediaFilesComponent,
    ],
})
export class BasicInformationComponent implements OnChanges {
    public formGroup!: FormGroup;
    public creatorUpdater: CreatorUpdaterMap | null = null;
    public currencyCode: string = Currencies.getCurrency();
    public timeInDays = '';
    public responsablePhoto = '';

    @Input() campaign: Campaign | null = null;

    /**
     * Constructor
     */
    constructor() {
        this.formGroup = new FormGroup({
            contract_code: new FormControl(null),
            name: new FormControl(null, [Validators.required]),
            description: new FormControl(null, [Validators.minLength(3), Validators.maxLength(1000)]),
            amount: new FormControl(null),
            clients_id: new FormControl(null, [Validators.required]),
            responsable: new FormControl(null, [Validators.required]),
            types_operations_id: new FormControl(null, [Validators.required]),
            start_date: new FormControl(null, [Validators.required]),
            finish_date: new FormControl(null, [Validators.required]),
            origin: new FormControl(Origin.INVIAN, [Validators.required]),
        });

        this.formGroup.disable();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hook methods
    // -----------------------------------------------------------------------------------------------------

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['campaign']?.currentValue) {
            this.setFormData(changes['campaign'].currentValue);
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private setFormData(currentValue: Campaign) {
        setTimeout(() => {
            this.currencyCode = currentValue.payment?.currency?.code || Currency.USD;

            this.formGroup.patchValue({
                name: currentValue.name,
                amount: currentValue.amount,
                start_date: new Date(currentValue.start_date + DateFormat.START_HOUR),
                finish_date: new Date(currentValue.finish_date + DateFormat.END_HOUR),
                contract_code: currentValue.contract_code,
                types_operations_id: currentValue.operation.name,
                description: currentValue.description,
                clients_id: currentValue.client?.name,
                responsable: currentValue.responsable.name + ' ' + currentValue.responsable.lastname,
                origin: currentValue.origin,
            });

            this.timeInDays = Duration.convertRangeToReadableTime(currentValue.start_date, currentValue.finish_date, 1);

            this.responsablePhoto = currentValue.responsable.avatar_url;

            this.creatorUpdater = {
                creator: {
                    id: currentValue.created_by,
                    date: currentValue.created_at,
                },
                updater: {
                    id: currentValue.updated_by,
                    date: currentValue.updated_at,
                },
            };
        });
    }
}
