import { Component, effect, EventEmitter, Input, input, Output } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { CostPerDay } from '@modules/admin/apps/mercadooh/settings/general/general.model';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'app-cost-per-day-filter',
    templateUrl: './cost-per-day-filter.component.html',
    imports: [
        ReactiveFormsModule,
        MatIconModule,
        MatButtonModule,
        MatTooltipModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianTableComponent,
        FuseAlertComponent,
    ],
})
export class CostPerDayFilterComponent {
    @Input() platformSettingsForm?: FormGroup;
    @Input() costPerDay: CostPerDay[] = [];
    readonly hasPlatform = input<boolean>(false);

    public costPerDayFilterForm!: FormGroup;
    public columns: Columns[] = [
        {
            header: { key: 'from', label: 'from.label' },
            cell: 'from',
            type: 'text',
            sortable: false,
            hide: { label: 'from.label', visible: true },
        },
        {
            header: { key: 'to', label: 'to.label' },
            cell: 'to',
            type: 'text',
            sortable: false,
            hide: { label: 'to.label', visible: true },
        },
        {
            header: { key: 'delete_option', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    @Output() settingChange = new EventEmitter<CostPerDay[]>();

    constructor(private formBuilder: FormBuilder) {
        this.initForm();
        effect(() => (this.hasPlatform() ? this.costPerDayFilterForm.enable() : this.costPerDayFilterForm.disable()));
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------
    public initForm() {
        this.costPerDayFilterForm = this.formBuilder.group({
            from: [null, Validators.min(0)],
            to: [null, Validators.min(0)],
        });
    }

    get formControls() {
        return this.costPerDayFilterForm.controls;
    }

    /**
     * Add Row Cost Per Day
     */
    public addCostPerDay(): void {
        const cost_per_day: CostPerDay = {
            id: new Date().getTime(),
            from: this.formControls['from'].value,
            to: this.formControls['to'].value,
        };

        this.costPerDay = this.costPerDay.concat(cost_per_day);
        this.platformSettingsForm?.markAsDirty();
        this.settingChange.emit(this.costPerDay);

        this.formControls['from']?.setValue(null);
        this.formControls['to']?.setValue(null);
    }

    /**
     * Delete Row Cost Per Day by id
     * @param id
     */
    public deleteCostPerDay(id: number): void {
        this.costPerDay = this.costPerDay.filter((item) => item.id !== id);
        this.settingChange.emit(this.costPerDay);
        this.platformSettingsForm?.markAsDirty();
    }
}
