/* eslint-disable @typescript-eslint/no-explicit-any */
import { LowerCasePipe, NgClass } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule, MatMenuTrigger } from '@angular/material/menu';
import { MatSliderModule } from '@angular/material/slider';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import Numbers from '@invian/pipes/numbers/numbers.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { InvianValidators } from '@invian/validators/validators';
import { TranslateModule } from '@ngx-translate/core';

interface ValueRange {
    from: number;
    to: number;
}

type RangesEmit = Record<string, ValueRange | null>;

@Component({
    selector: 'invian-filter-range',
    templateUrl: './filter-range.component.html',
    imports: [
        NgClass,
        LowerCasePipe,
        MatButtonModule,
        MatIconModule,
        MatMenuModule,
        MatSliderModule,
        FormsModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianCallbackPipe,
        InvianNumbersPipe,
    ],
})
export class InvianFilterRangeComponent implements OnInit {
    @ViewChild('menuTrigger') matMenuTrigger!: MatMenuTrigger;

    @Input() label = '';
    @Input() cleanable = false;
    @Input() disabled = false;
    @Input() max = 100;
    @Input() min = 0;

    @Input() type: 'basic' | 'range' = 'basic';
    @Input() unit?: string;
    @Input() unitLabel = '';
    @Input() restoreKey = 'rangeFilter';
    @Input() restoreParams = false;
    @Output() selectionChange = new EventEmitter<RangesEmit>();

    formGroupBasic!: FormGroup;
    formGroupRange!: FormGroup;

    protected formGroupRangeInputs!: FormGroup;
    protected formGroupBasicInputs!: FormGroup;

    formatLabel = (value: number) => Numbers.format(value);

    currentValue: any = null;
    formatInput = true;

    /**
     * Indicates if the range has been deleted
     */
    deleted = false;

    constructor(private invianFiltersService: InvianFiltersService) {}

    ngOnInit(): void {
        this.formGroupBasic = new FormGroup({
            normal: new FormControl(this.max),
        });

        this.formGroupRange = new FormGroup({
            from: new FormControl(this.min),
            to: new FormControl(this.max),
        });

        this.formGroupBasicInputs = new FormGroup({
            normal: new FormControl(this.max, [Validators.min(0), Validators.max(this.max)]),
        });

        this.formGroupRangeInputs = new FormGroup(
            {
                from: new FormControl(this.min, [Validators.min(this.min), Validators.max(this.max)]),
                to: new FormControl(this.max, [Validators.min(this.min), Validators.max(this.max)]),
            },
            {
                validators: InvianValidators.numberRangeValidator('from', 'to', true),
            }
        );

        this.sincronizeBasic();
        this.sincronizeRange();

        if (this.restoreParams) this.restoreParamsFromLocalStorage();
        this.handleCurrentValue();
    }

    private sincronizeBasic(): void {
        this.formGroupBasic.valueChanges.subscribe((value) => {
            this.deleted = false;
            this.formGroupBasicInputs.setValue(
                {
                    normal: value.normal,
                },
                {
                    emitEvent: false,
                    onlySelf: true,
                }
            );
        });

        this.formGroupBasicInputs.valueChanges.subscribe((value) => {
            this.deleted = false;
            this.formGroupBasic.setValue(
                {
                    normal: value.to,
                },
                {
                    emitEvent: false,
                    onlySelf: true,
                }
            );
        });
    }

    private sincronizeRange(): void {
        this.formGroupRange.valueChanges.subscribe((value) => {
            this.deleted = false;
            this.formGroupRangeInputs.setValue(
                {
                    from: value.from,
                    to: value.to,
                },
                {
                    emitEvent: false,
                    onlySelf: true,
                }
            );
        });

        this.formGroupRangeInputs.valueChanges.subscribe((value) => {
            this.deleted = false;
            this.formGroupRange.setValue(
                {
                    from: value.from,
                    to: value.to,
                },
                {
                    emitEvent: false,
                    onlySelf: true,
                }
            );
        });
    }

    handleCurrentValue(): void {
        if (this.type === 'basic') {
            if (this.formGroupBasic.value !== this.max) {
                this.currentValue = this.formGroupBasic.value;
                return;
            }
        } else {
            if (this.formGroupRange.value.from !== this.min || this.formGroupRange.value.to !== this.max) {
                this.currentValue = this.formGroupRange.value;
                return;
            }
        }
        this.currentValue = null;
    }

    restoreParamsFromLocalStorage(): void {
        const filterValue = this.invianFiltersService.get<ValueRange>(this.restoreKey!);

        if (filterValue) {
            if (this.type === 'basic') {
                this.formGroupBasic.setValue({ normal: filterValue.to });
            } else {
                this.formGroupRange.setValue(filterValue);
            }
        }
    }

    onDeleteRange(): void {
        const ranges: ValueRange = {
            from: this.min,
            to: this.max,
        };

        this.formGroupBasic.setValue({ normal: this.min });
        this.formGroupRange.setValue(ranges);

        if (this.restoreParams) {
            this.invianFiltersService.set(this.restoreKey, ranges);
        }

        this.deleted = true;
    }

    cancel(): void {
        if (this.type === 'basic') {
            this.formGroupBasic.setValue(
                this.currentValue ?? {
                    normal: this.max,
                }
            );
        } else {
            this.formGroupRange.setValue(
                this.currentValue ?? {
                    from: this.min,
                    to: this.max,
                }
            );
        }

        this.matMenuTrigger.closeMenu();
    }

    accept(): void {
        let ranges: ValueRange;

        if (this.type === 'basic') {
            ranges = {
                from: 0,
                to: this.formGroupBasic.value.basic,
            };
        } else {
            ranges = {
                from: this.formGroupRange.value.from,
                to: this.formGroupRange.value.to,
            };
        }

        if (this.deleted) {
            this.selectionChange.emit({
                [this.restoreKey]: null,
            });
        } else {
            this.selectionChange.emit({
                [this.restoreKey]: ranges,
            });
        }

        this.handleCurrentValue();

        if (this.restoreParams) {
            this.invianFiltersService.set(this.restoreKey, ranges);
        }

        this.matMenuTrigger.closeMenu();
    }
}
