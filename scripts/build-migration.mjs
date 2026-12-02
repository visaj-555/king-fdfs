import fs from 'node:fs';

const seats = fs.readFileSync('scripts/seat-values.sql', 'utf8');
const head = fs.readFileSync('scripts/migration-head.sql', 'utf8');
const tail = fs.readFileSync('scripts/migration-tail.sql', 'utf8');
fs.mkdirSync('supabase/migrations', { recursive: true });
fs.writeFileSync(
  'supabase/migrations/001_king_fdfs_setup.sql',
  `${head}${seats}${tail}`
);
console.log('wrote supabase/migrations/001_king_fdfs_setup.sql');
