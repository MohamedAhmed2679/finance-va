import ExcelJS from 'exceljs';
import { expect, it } from 'vitest';
import { buildXlsx } from '../../src/reports/report';

it('exports all Zaylo report sheets as a readable workbook', async () => {
    const bytes = await buildXlsx({
        lang: 'en',
        owner: 'Test Account',
        periodLabel: 'December 2026',
        sections: ['expenses', 'bills', 'income'],
        generatedAt: new Date('2026-12-16T10:00:00Z'),
        workspaces: [{ name: 'Test workspace', currency: 'USD', expenses: [], bills: [], incomes: [] }],
    });
    const workbook = new ExcelJS.Workbook();
    const zip = Uint8Array.from(bytes);
    await workbook.xlsx.load(zip.buffer);
    expect(workbook.worksheets.map(sheet => sheet.name)).toEqual(['Summary', 'Expenses', 'Bills & Commitments', 'Income']);
    expect(workbook.getWorksheet('Summary')?.getCell('A1').value).toBe('Zaylo · Financial report');
});
