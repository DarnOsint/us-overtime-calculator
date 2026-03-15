/**
 * US Overtime Calculator 2025
 * FLSA-compliant overtime pay calculator
 *
 * Rules:
 *   - Federal: overtime after 40 hours/week at 1.5x regular rate
 *   - 2025 DOL salary threshold for exempt status: $58,656/year ($1,128/week)
 *   - California: double time after 12 hours/day
 */

(function () {
    'use strict';

    // === Constants ===
    const OVERTIME_THRESHOLD_HOURS = 40;
    const OVERTIME_MULTIPLIER = 1.5;
    const DOUBLE_TIME_MULTIPLIER = 2.0;
    const CA_DOUBLE_TIME_DAILY_THRESHOLD = 12;
    const EXEMPT_SALARY_YEARLY = 58656;
    const EXEMPT_SALARY_WEEKLY = 1128;
    const WEEKS_PER_YEAR = 52;
    const WEEKS_PER_BIWEEK = 2;
    const WEEKS_PER_MONTH = 52 / 12; // ~4.333

    // === DOM Elements ===
    const form = document.getElementById('overtime-form');
    const payTypeSelect = document.getElementById('pay-type');
    const hourlyRateGroup = document.getElementById('hourly-rate-group');
    const salaryGroup = document.getElementById('salary-group');
    const hourlyRateInput = document.getElementById('hourly-rate');
    const annualSalaryInput = document.getElementById('annual-salary');
    const hoursWorkedInput = document.getElementById('hours-worked');
    const payPeriodSelect = document.getElementById('pay-period');
    const caRulesCheckbox = document.getElementById('ca-rules');
    const dailyHoursGroup = document.getElementById('daily-hours-group');
    const dailyHoursInput = document.getElementById('daily-hours');

    const exemptWarning = document.getElementById('exempt-warning');
    const exemptSalarySpan = document.getElementById('exempt-salary');
    const exemptStatusSpan = document.getElementById('exempt-status');
    const exemptDetailSpan = document.getElementById('exempt-detail');

    const resultsSection = document.getElementById('results');
    const regularPayEl = document.getElementById('regular-pay');
    const regularHoursDisplayEl = document.getElementById('regular-hours-display');
    const overtimeHoursEl = document.getElementById('overtime-hours');
    const overtimeBreakdownEl = document.getElementById('overtime-breakdown');
    const overtimePayEl = document.getElementById('overtime-pay');
    const overtimeRateDisplayEl = document.getElementById('overtime-rate-display');
    const totalPayEl = document.getElementById('total-pay');
    const payPeriodDisplayEl = document.getElementById('pay-period-display');
    const effectiveRateEl = document.getElementById('effective-rate');

    const caDoubleTimeResults = document.getElementById('ca-double-time-results');
    const doubleTimeHoursEl = document.getElementById('double-time-hours');
    const doubleTimePayEl = document.getElementById('double-time-pay');
    const doubleTimeRateDisplayEl = document.getElementById('double-time-rate-display');

    // === Helpers ===
    function formatCurrency(value) {
        return '$' + value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    function formatHours(value) {
        return parseFloat(value.toFixed(2));
    }

    function getPeriodMultiplier(period) {
        switch (period) {
            case 'weekly': return 1;
            case 'biweekly': return WEEKS_PER_BIWEEK;
            case 'monthly': return WEEKS_PER_MONTH;
            default: return 1;
        }
    }

    function getPeriodLabel(period) {
        switch (period) {
            case 'weekly': return 'per week';
            case 'biweekly': return 'per 2 weeks';
            case 'monthly': return 'per month';
            default: return 'per week';
        }
    }

    // === UI Toggle ===
    payTypeSelect.addEventListener('change', function () {
        const isSalary = this.value === 'salary';
        hourlyRateGroup.classList.toggle('hidden', isSalary);
        salaryGroup.classList.toggle('hidden', !isSalary);
    });

    caRulesCheckbox.addEventListener('change', function () {
        dailyHoursGroup.classList.toggle('hidden', !this.checked);
    });

    // === Calculation ===
    form.addEventListener('submit', function (e) {
        e.preventDefault();
        calculate();
    });

    function calculate() {
        const payType = payTypeSelect.value;
        const hoursPerWeek = parseFloat(hoursWorkedInput.value) || 0;
        const payPeriod = payPeriodSelect.value;
        const caEnabled = caRulesCheckbox.checked;
        const dailyHours = parseFloat(dailyHoursInput.value) || 0;

        let hourlyRate = 0;
        let annualSalary = 0;

        if (payType === 'hourly') {
            hourlyRate = parseFloat(hourlyRateInput.value) || 0;
            if (hourlyRate <= 0 || hoursPerWeek <= 0) return;
            annualSalary = hourlyRate * OVERTIME_THRESHOLD_HOURS * WEEKS_PER_YEAR;
        } else {
            annualSalary = parseFloat(annualSalaryInput.value) || 0;
            if (annualSalary <= 0 || hoursPerWeek <= 0) return;
            // Derive hourly rate from salary assuming 40-hour weeks
            hourlyRate = annualSalary / WEEKS_PER_YEAR / OVERTIME_THRESHOLD_HOURS;
        }

        // === Exempt status check ===
        const isExempt = annualSalary >= EXEMPT_SALARY_YEARLY;

        if (payType === 'salary') {
            exemptWarning.classList.remove('hidden');
            exemptSalarySpan.textContent = formatCurrency(annualSalary);
            if (isExempt) {
                exemptStatusSpan.textContent = 'above the exempt threshold';
                exemptDetailSpan.textContent =
                    ' Employees earning at or above $58,656/year ($1,128/week) may be classified as exempt and not entitled to overtime under FLSA, provided they also meet the duties test.';
            } else {
                exemptStatusSpan.textContent = 'below the exempt threshold';
                exemptDetailSpan.textContent =
                    ' Employees earning below $58,656/year are generally non-exempt and entitled to overtime pay under FLSA.';
            }
        } else {
            exemptWarning.classList.add('hidden');
        }

        // === Weekly calculations ===
        const regularHours = Math.min(hoursPerWeek, OVERTIME_THRESHOLD_HOURS);
        let overtimeHours = Math.max(hoursPerWeek - OVERTIME_THRESHOLD_HOURS, 0);

        // If salaried and exempt, no overtime
        if (payType === 'salary' && isExempt) {
            overtimeHours = 0;
        }

        const regularPayWeekly = regularHours * hourlyRate;
        const overtimeRate = hourlyRate * OVERTIME_MULTIPLIER;

        // === California double time ===
        let doubleTimeHoursPerDay = 0;
        let doubleTimePayWeekly = 0;
        let adjustedOvertimeHours = overtimeHours;

        if (caEnabled && dailyHours > CA_DOUBLE_TIME_DAILY_THRESHOLD && overtimeHours > 0) {
            doubleTimeHoursPerDay = dailyHours - CA_DOUBLE_TIME_DAILY_THRESHOLD;
            // Assume 5 working days per week for CA double time
            const workingDays = Math.min(Math.ceil(hoursPerWeek / dailyHours), 7);
            const totalDoubleTimeHoursWeekly = doubleTimeHoursPerDay * workingDays;
            // Double time hours come out of overtime hours
            const actualDoubleTimeHours = Math.min(totalDoubleTimeHoursWeekly, overtimeHours);
            adjustedOvertimeHours = overtimeHours - actualDoubleTimeHours;
            const doubleTimeRate = hourlyRate * DOUBLE_TIME_MULTIPLIER;
            doubleTimePayWeekly = actualDoubleTimeHours * doubleTimeRate;

            caDoubleTimeResults.classList.remove('hidden');
        } else {
            doubleTimeHoursPerDay = 0;
            caDoubleTimeResults.classList.add('hidden');
        }

        const overtimePayWeekly = adjustedOvertimeHours * overtimeRate;
        const totalPayWeekly = regularPayWeekly + overtimePayWeekly + doubleTimePayWeekly;
        const effectiveHourlyRate = hoursPerWeek > 0 ? totalPayWeekly / hoursPerWeek : 0;

        // === Apply pay period multiplier ===
        const multiplier = getPeriodMultiplier(payPeriod);
        const periodLabel = getPeriodLabel(payPeriod);

        const regularPayPeriod = regularPayWeekly * multiplier;
        const overtimePayPeriod = overtimePayWeekly * multiplier;
        const doubleTimePayPeriod = doubleTimePayWeekly * multiplier;
        const totalPayPeriod = totalPayWeekly * multiplier;
        const overtimeHoursPeriod = overtimeHours * multiplier;

        // === Render results ===
        resultsSection.classList.remove('hidden');

        regularPayEl.textContent = formatCurrency(regularPayPeriod);
        regularHoursDisplayEl.textContent =
            formatHours(regularHours * multiplier) + ' hrs @ ' + formatCurrency(hourlyRate) + '/hr';

        overtimeHoursEl.textContent = formatHours(overtimeHoursPeriod);
        overtimeBreakdownEl.textContent = periodLabel;

        overtimePayEl.textContent = formatCurrency(overtimePayPeriod);
        overtimeRateDisplayEl.textContent =
            formatHours(adjustedOvertimeHours * multiplier) + ' hrs @ ' + formatCurrency(overtimeRate) + '/hr (1.5x)';

        totalPayEl.textContent = formatCurrency(totalPayPeriod);
        payPeriodDisplayEl.textContent = periodLabel;

        effectiveRateEl.textContent = formatCurrency(effectiveHourlyRate);

        // CA double time results
        if (caEnabled && doubleTimeHoursPerDay > 0) {
            const workingDays = Math.min(Math.ceil(hoursPerWeek / dailyHours), 7);
            const actualDoubleTimeHoursWeekly = Math.min(doubleTimeHoursPerDay * workingDays, overtimeHours);
            doubleTimeHoursEl.textContent = formatHours(actualDoubleTimeHoursWeekly * multiplier);
            doubleTimePayEl.textContent = formatCurrency(doubleTimePayPeriod);
            doubleTimeRateDisplayEl.textContent =
                formatHours(actualDoubleTimeHoursWeekly * multiplier) +
                ' hrs @ ' + formatCurrency(hourlyRate * DOUBLE_TIME_MULTIPLIER) + '/hr (2x)';
        }
    }
})();
