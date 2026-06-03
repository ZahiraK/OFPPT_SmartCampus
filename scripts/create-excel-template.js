/**
 * Génère data/eleves.xlsx avec les 19 stagiaires (modèle pour importStudents.js)
 */
import { mkdirSync, existsSync } from 'fs';
import XLSX from 'xlsx';

const rows = [
  { id: 'stag-001', nom: 'Youssef El Amrani', classe: 'Digital-groupe1', email: 'youssef.elamrani@cmc.ma' },
  { id: 'stag-002', nom: 'Aya Aoulad Ahmidou', classe: 'Digital-groupe1', email: 'aya.aouladahmidou@icloud.com' },
  { id: 'stag-003', nom: 'Zahira Ktaib', classe: 'Digital-groupe1', email: 'zahira.ktaib@gmail.com' },
  { id: 'stag-004', nom: 'Aya El Ouhabi', classe: 'Digital-groupe1', email: 'aya.elouhabi@gmail.com' },
  { id: 'stag-005', nom: 'Omar Benali', classe: 'Digital-groupe1', email: 'omar.benali@gmail.com' },
  { id: 'stag-006', nom: 'Fatima Zahra Idrissi', classe: 'Digital-groupe1', email: 'fatima.idrissi@gmail.com' },
  { id: 'stag-007', nom: 'Karim Moussaoui', classe: 'Digital-groupe1', email: 'karim.moussaoui@gmail.com' },
  { id: 'stag-008', nom: 'Salma Benhaddou', classe: 'Digital-groupe1', email: 'salma.benhaddou@gmail.com' },
  { id: 'stag-009', nom: 'Hamza Tazi', classe: 'Digital-groupe1', email: 'hamza.tazi@gmail.com' },
  { id: 'stag-010', nom: 'Nadia Lahlou', classe: 'Digital-groupe1', email: 'nadia.lahlou@gmail.com' },
  { id: 'stag-011', nom: 'Yassine Cherkaoui', classe: 'Digital-groupe1', email: 'yassine.cherkaoui@gmail.com' },
  { id: 'stag-012', nom: 'Meriem Bouzidi', classe: 'Digital-groupe1', email: 'meriem.bouzidi@gmail.com' },
  { id: 'stag-013', nom: 'Anas Alaoui', classe: 'Digital-groupe1', email: 'anas.alaoui@gmail.com' },
  { id: 'stag-014', nom: 'Hajar Bennani', classe: 'Digital-groupe1', email: 'hajar.bennani@gmail.com' },
  { id: 'stag-015', nom: 'Iliass Rochdi', classe: 'Digital-groupe1', email: 'iliass.rochdi@gmail.com' },
  { id: 'stag-016', nom: 'Zineb Mansouri', classe: 'Digital-groupe1', email: 'zineb.mansouri@gmail.com' },
  { id: 'stag-017', nom: 'Mehdi Ouazzani', classe: 'Digital-groupe1', email: 'mehdi.ouazzani@gmail.com' },
  { id: 'stag-018', nom: 'Rim Filali', classe: 'Digital-groupe1', email: 'rim.filali@gmail.com' },
  { id: 'stag-019', nom: 'Bilal Sabir', classe: 'Digital-groupe1', email: 'bilal.sabir@gmail.com' },
];

if (!existsSync('data')) mkdirSync('data');

const sheet = XLSX.utils.json_to_sheet(rows);
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, sheet, 'Eleves');
XLSX.writeFile(wb, 'data/eleves.xlsx');

console.log('✅ Fichier créé : data/eleves.xlsx (19 lignes)');
console.log('   Placez les photos dans photos/stag-001.jpg, etc.');
