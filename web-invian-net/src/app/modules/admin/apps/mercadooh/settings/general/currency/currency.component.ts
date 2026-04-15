import { Component, Input, OnInit } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { TranslateModule } from '@ngx-translate/core';
import { Currency } from '@shared/models/client-settings.models';
import { CurrenciesService } from '@shared/services/currencies.service';

@Component({
    selector: 'app-currency',
    templateUrl: './currency.component.html',
    imports: [ReactiveFormsModule, MatFormFieldModule, MatSelectModule, TranslateModule],
})
export class CurrencyComponent implements OnInit {
    @Input() currencyForm?: FormGroup;
    public currencies: Currency[] = [];

    /**
     * constructor
     */
    constructor(private currenciesService: CurrenciesService) {}

    ngOnInit(): void {
        this.getCurrencies();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get Currencies
     */
    private getCurrencies(): void {
        this.currenciesService.getCurrencies<Currency[]>().subscribe({
            next: (response) => {
                this.currencies = response.data;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    get formControls() {
        return this.currencyForm?.controls;
    }
}
