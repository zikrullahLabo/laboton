const escapeXml = (value: string) => value.replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '').replace(/[<>&]/g, character => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[character]!);

type Sheet = { name: string; rows: string[][] };

export function seoWorkbook(sheets: Sheet[]) {
  const worksheets = sheets.map(({ name, rows }) =>
    '<Worksheet ss:Name="' + name + '"><Table>' + rows.map(row =>
      '<Row>' + row.map(value => '<Cell><Data ss:Type="String" xml:space="preserve">' +
        escapeXml(value) + '</Data></Cell>').join('') + '</Row>',
    ).join('') + '</Table></Worksheet>',
  ).join('');
  return '<?xml version="1.0" encoding="UTF-8"?>\n<?mso-application progid="Excel.Sheet"?>\n' +
    '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">' +
    worksheets + '</Workbook>';
}

export function downloadWorkbook(sheets: Sheet[], filename: string) {
  const url = URL.createObjectURL(new Blob([seoWorkbook(sheets)], { type: 'application/xml;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'laboton-' + filename + '.xml';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
