import {
    Component,
    EventEmitter,
    Input,
    input,
    OnChanges,
    Output,
    SimpleChanges,
    ViewChild,
    ViewEncapsulation,
} from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule, MatMenuTrigger } from '@angular/material/menu';
import { MatSelectModule } from '@angular/material/select';
import {
    DirectionOption,
    directionsData,
} from '@invian/components/filter-menu/order-option-menu/order-option-menu.models';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { filter } from 'lodash-es';

@Component({
    selector: 'invian-order-option-menu',
    templateUrl: './order-option-menu.component.html',
    encapsulation: ViewEncapsulation.None,
    imports: [
        MatButtonModule,
        MatIconModule,
        MatMenuModule,
        MatSelectModule,
        MatFormFieldModule,
        FormsModule,
        ReactiveFormsModule,
        TranslateModule,
    ],
})
export class InvianOrderOptionComponent implements OnChanges {
    @ViewChild('menuTrigger') menuTrigger!: MatMenuTrigger;

    public formGroup!: FormGroup;
    public directions: DirectionOption[] = directionsData;

    @Input() columns: Columns[] = [];
    @Input() sort: Sort = { active: 'id', direction: SortDirection.DESC };
    readonly restoreParams = input<boolean>(false);
    readonly restoreKey = input<string>('sort');

    @Output() sortChange = new EventEmitter<Sort>();

    /**
     * constructor
     */
    constructor(private invianFiltersService: InvianFiltersService) {
        this.formInit();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnChanges(changes: SimpleChanges): void {
        if ('columns' in changes) {
            this.columns = filter(this.columns, 'sortable');
        }

        if ('sort' in changes) {
            this.setForm();

            if (!changes['sort'].firstChange) {
                this.setRestoreParams();
            }
        }

        if ('restoreParams' in changes) {
            this.getRestoreParams();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            active: new FormControl<string>(''),
            direction: new FormControl<string>(''),
        });
    }

    private setForm(): void {
        this.formGroup.setValue({
            active: this.sort.active,
            direction: this.sort.direction,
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
                this.formGroup.patchValue(savedFilter);
            }
        }
    }

    /**
     *  Set restore params to filter service
     */
    private setRestoreParams(): void {
        if (this.restoreParams()) {
            this.invianFiltersService.set(this.restoreKey(), this.sort);
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public accept(): void {
        this.closeMenu();
        this.sort = this.formGroup.getRawValue();
        this.setRestoreParams();
        this.sortChange.emit(this.sort);
        this.formGroup.markAsPristine();
    }

    public cancel(): void {
        this.setForm();
        this.closeMenu();
    }
}
