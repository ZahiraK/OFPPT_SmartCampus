import { writeFileSync } from 'fs';
import { resolve } from 'path';
import XLSX from 'xlsx-js-style';
import { buildFullEdtWorkbook } from '../src/lib/edtExcel';

const out = resolve(process.cwd(), 'public/demo/modele-edt-grille-cmc.xlsx');
const wb = buildFullEdtWorkbook();
const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
writeFileSync(out, buf);
console.log('Wrote', out);
