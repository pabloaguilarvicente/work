import { Component, Inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'app-excessive-time',
    templateUrl: './excessive-time.component.html',
    imports: [MatButtonModule, MatIconModule, MatProgressSpinnerModule, MatDialogModule, TranslateModule],
})
export class ExcessiveTimeComponent {
    private MAX_TIME = 20;
    private _remaining = 0;
    private interval: ReturnType<typeof setInterval> | undefined;
    private pieceSize = 0;
    private trueValue = 0;

    protected falseValue = 0;

    constructor(@Inject(MAT_DIALOG_DATA) public data: { remaining: number; total: number }) {
        this.pieceSize = 100 / this.data.total;
        this.remaining = this.data.remaining;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get remaining() {
        return this._remaining;
    }

    public set remaining(value: number) {
        this._remaining = value;
        this.trueValue = (this.data.total - this._remaining) * this.pieceSize;

        this.falseValue = this.trueValue;

        if (this._remaining > 0) {
            this.computeFalseValue();
        } else {
            clearInterval(this.interval);
        }
    }

    public computeFalseValue() {
        clearInterval(this.interval);
        this.interval = setInterval(() => {
            this.falseValue += this.pieceSize / this.MAX_TIME;

            if (this.falseValue >= 100) {
                this.falseValue = 100;
                clearInterval(this.interval);
            }

            if (this.trueValue + this.pieceSize <= this.falseValue + 2) {
                clearInterval(this.interval);
            }
        }, 1000);
    }

    public getValue() {
        return 100 - (this.data.remaining * 100) / this.data.total;
    }
}
