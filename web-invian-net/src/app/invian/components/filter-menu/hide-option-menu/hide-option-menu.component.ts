import {
    Component,
    EventEmitter,
    Input,
    input,
    OnChanges,
    OnInit,
    Output,
    SimpleChanges,
    ViewChild,
} from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule, MatMenuTrigger } from '@angular/material/menu';
import { Columns } from '@invian/components/table/table.models';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { TranslateModule } from '@ngx-translate/core';
import { cloneDeep, filter, map } from 'lodash-es';

@Component({
    selector: 'invian-hide-option-menu',
    templateUrl: './hide-option-menu.component.html',
    imports: [
        MatButtonModule,
        MatMenuModule,
        MatIconModule,
        MatListModule,
        MatFormFieldModule,
        FormsModule,
        ReactiveFormsModule,
        TranslateModule,
    ],
})
export class InvianHideOptionComponent implements OnInit, OnChanges {
    @ViewChild('menuTrigger') menuTrigger!: MatMenuTrigger;

    public formGroup!: FormGroup;

    @Input() columns: Columns[] = [];
    readonly restoreParams = input<boolean>(false);
    readonly restoreKey = input<string>('hideFilter');
    @Output() columnsChange = new EventEmitter<Columns[]>();

    /**
     * constructor
     */
    constructor(private invianFiltersService: InvianFiltersService) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnChanges(changes: SimpleChanges): void {
        if ('columns' in changes) {
            this.columns = cloneDeep(this.columns);
        }
    }

    ngOnInit(): void {
        this.formInit();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            column: new FormControl<string[]>(map(filter(this.columns, ['hide.visible', true]), 'header.key')),
        });

        this.getRestoreParams();
    }

    private setForm(): void {
        this.formGroup.setValue({
            column: map(filter(this.columns, ['hide.visible', true]), 'header.key'),
        });
    }

    private closeMenu(): void {
        this.menuTrigger.closeMenu();
    }

    /**
     * Get restore params from filter service
     */
    private getRestoreParams(): void {
        if (this.restoreParams()) {
            const savedFilter = this.invianFiltersService.get(this.restoreKey());

            if (savedFilter) {
                this.formGroup.setValue({
                    column: savedFilter,
                });

                this.updateColumns();

                this.columnsChange.emit(this.columns);
            }
        }
    }

    /**
     *  Set restore params to filter service
     */
    private setRestoreParams(): void {
        if (this.restoreParams()) {
            this.invianFiltersService.set(this.restoreKey(), this.formGroup.controls['column'].value);
        }
    }

    private updateColumns(): void {
        const values: string[] = this.formGroup.controls['column'].value;
        this.columns.forEach((option) => {
            if (option.hide && option.hide.hideable !== false) {
                option.hide!.visible = values.includes(option.header.key);
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public accept(): void {
        this.closeMenu();
        this.updateColumns();
        this.setRestoreParams();
        this.columnsChange.emit(this.columns);
        this.formGroup.markAsPristine();
    }

    public cancel(): void {
        this.setForm();
        this.closeMenu();
    }
}
