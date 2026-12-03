import {readFile} from 'node:fs/promises';
import {expect,test} from '@playwright/test';

test('Legionella shows the verified 2025 unit and exports unresolved 2026 observations separately',async({page})=>{
 await page.route(/https:\/\/(fonts\.(googleapis|gstatic)\.com|tile\.openstreetmap\.org)\//,route=>route.abort());
 await page.goto('/cap-acqua-monitor/');
 await page.getByRole('button',{name:'Esplora dati'}).click();
 const period=page.locator('label').filter({has:page.getByText('Periodo',{exact:true})}).locator('select');
 const parameter=page.locator('label').filter({has:page.getByText('Parametro',{exact:true})}).locator('select');
 const rows=page.locator('tbody tr');
 const downloadCsv=page.getByRole('button',{name:'Esporta CSV'});

 for (const name of ['Legionella pneumophila','Legionella spp.']) {
  await period.selectOption('2025-q2');
  await parameter.selectOption({label:name+' · UFC/l'});
  await expect(rows).toHaveCount(68);
  await expect(rows.first().locator('td').nth(3)).toHaveText('< 100 UFC/l');
  await expect(parameter.locator('option').filter({hasText:name+' · µg/l'})).toHaveCount(0);

  await period.selectOption('2026-q3');
  await parameter.selectOption({label:name+' (unità da confermare)'});
  await expect(rows).toHaveCount(60);
  await expect(rows.first().locator('td').nth(3)).toHaveText('< 100');
  await expect(rows.first().locator('td').nth(4)).toHaveText('Non disponibile');
  await expect(rows.first().locator('td').last()).toHaveText('Non verificato');
  const [download]=await Promise.all([page.waitForEvent('download'),downloadCsv.click()]);
  const [, ...records]=(await readFile((await download.path())!,'utf8')).trimEnd().split('\n');
  expect(records).toHaveLength(60);
  for(const record of records) expect(record).toContain(`;"${name} (unità da confermare)";"";"100";"SI";"unknown";"2026-q3"`);
 }
});
