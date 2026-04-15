/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import {
    ChangeDetectorRef,
    Component,
    EventEmitter,
    Input,
    input,
    OnChanges,
    Output,
    SimpleChanges,
    ViewChild,
} from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule, MatMenuTrigger } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FieldConfig, Property } from '@invian/components/form-select-field/form-select-field.models';
import { InvianFormSelectListFieldComponent } from '@invian/components/form-select-list-field/form-select-list-field.component';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ServiceParams } from '@shared/models/query-params';
import { get, isArray, isFunction, isString } from 'lodash-es';

@Component({
    selector: 'invian-filter-simple-menus',
    templateUrl: './filter-simple-menus.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatMenuModule,
        MatTooltipModule,
        MatBadgeModule,
        MatFormFieldModule,
        FormsModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianFormSelectListFieldComponent,
        InvianCallbackPipe,
    ],
})
export class InvianFilterSimpleMenusComponent implements OnChanges {
    @ViewChild('menuTrigger') menuTrigger!: MatMenuTrigger;

    private currentValue: any = null;
    public selectedValue: any = null;
    public isRequired = false;

    @Input() selectControl: FormControl | any = new FormControl();
    readonly label = input<string>('');
    readonly hideLabelText = input<boolean>(false);
    readonly svgIcon = input<string | null>(null);
    readonly cleanable = input<boolean>(false);
    readonly multiple = input<boolean>(false);
    readonly searchable = input<boolean>(false);
    readonly loading = input<boolean>(false);
    readonly disabled = input<boolean>(false);
    readonly togglePosition = input<'before' | 'after'>('before');
    @Input() fieldConfig!: FieldConfig;
    @Input() serviceParams?: ServiceParams | null;
    @Input() dataSource?: any[] | null;
    @Input() lazy = true;
    readonly restoreParams = input<boolean>(false);
    readonly restoreKey = input<string>('simpleFilter');
    readonly showSelection = input<boolean>(true);

    @Output() selectionChange = new EventEmitter<any>();

    /**
     * Constructor
     */
    constructor(
        private changeDetectorRef: ChangeDetectorRef,
        private invianFiltersService: InvianFiltersService,
        public translateService: TranslateService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnChanges(changes: SimpleChanges): void {
        if ('selectControl' in changes) {
            this.currentValue = this.selectControl.value;
            this.isRequired = this.selectControl.hasValidator(Validators.required);
        }

        if ('restoreParams' in changes) {
            this.getRestoreParams();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getRestoreParams(): void {
        if (this.restoreParams()) {
            const savedFilter = this.invianFiltersService.get(this.restoreKey());

            if (savedFilter) {
                this.selectedValue = savedFilter;

                if (this.multiple()) {
                    this.selectControl.setValue(savedFilter.map((filter: any) => get(filter, this.fieldConfig.value)));
                } else {
                    this.selectControl.setValue(get(savedFilter, this.fieldConfig.value));
                }
            }
        }
    }

    private setRestoreParams(): void {
        if (this.restoreParams()) {
            this.invianFiltersService.set(this.restoreKey(), this.selectedValue);
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onSelectionChange(event: any): void {
        this.selectedValue = event;
        this.changeDetectorRef.detectChanges();
    }

    public cancel(): void {
        this.selectControl.setValue(this.currentValue);
        this.selectControl.markAsPristine();
        this.menuTrigger.closeMenu();
    }

    public accept(): void {
        this.currentValue = this.selectControl.value;

        this.setRestoreParams();

        this.selectionChange.emit(this.selectedValue);

        this.selectControl.markAsPristine();
        this.menuTrigger.closeMenu();
    }

    public closed(): void {
        if (!this.selectControl.pristine) {
            this.cancel();
        }
    }

    /**
     * Get text inside an array
     *
     * @param data
     * @param labels type string | Property[] | function
     * @returns
     */
    public getText(
        data: any,
        translateService: TranslateService,
        labels?: string | Property[] | ((row: any) => string)
    ): string {
        if (!data || !labels) return '';

        // If it is a string, it returns the value of the object.
        if (isString(labels)) {
            const value = get(data, labels);
            const translate = isString(value) ? translateService.instant(value) : value;
            return isString(translate) ? translate : value;
        }

        // If it is a function, it returns the result of the function.
        if (isFunction(labels)) return labels(data);

        // If it is an array, it returns the concatenated values of the object.
        if (isArray(labels)) {
            const response: string[] = [];

            labels.forEach((label) => {
                response.push(
                    [
                        label.before ? label.before : '',
                        label.value ? get(data, label.value) : '',
                        label.after ? label.after : '',
                    ].join('')
                );
            });

            return response.join(' ');
        }

        return '';
    }

    public getColors(status: boolean): string {
        if (status) {
            return 'mdc-button--unelevated mat-mdc-unelevated-button';
        } else {
            return 'mdc-button--outlined mat-mdc-outlined-button';
        }
    }
}
