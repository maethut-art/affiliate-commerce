/** Architecture rules for the NestJS feature-module layout. Run: npm run lint:arch */
module.exports = {
  forbidden: [
    {
      name: 'common-is-generic',
      comment: 'common/ is framework-level and shared; it must not depend on feature modules, database or seeds',
      severity: 'error',
      from: { path: '^src/common/' },
      to: { path: '^src/(modules|database)/' },
    },
    {
      name: 'config-is-leaf',
      comment: 'config/ only reads the environment',
      severity: 'error',
      from: { path: '^src/config/' },
      to: { path: '^src/(modules|database|common)/' },
    },
    {
      name: 'no-foreign-repositories-or-controllers',
      comment: "a module uses another module through its exported service (or its entities for joins), never its repository or controller",
      severity: 'error',
      from: { path: '^src/modules/([^/]+)/' },
      to: { path: '^src/modules/[^/]+/.+\\.(repository|controller)\\.ts$', pathNot: '^src/modules/$1/' },
    },
    {
      name: 'modules-no-seeds',
      comment: 'seed data depends on modules, never the other way round',
      severity: 'error',
      from: { path: '^src/modules/' },
      to: { path: '^src/database/seeds/' },
    },
    {
      name: 'rules-are-pure',
      comment: '*.rules.ts holds pure business rules: no framework, no database',
      severity: 'error',
      from: { path: '\\.rules\\.ts$' },
      to: { path: ['node_modules/(@nestjs|drizzle-orm|pg|@electric-sql)', '\\.(service|repository|controller|module)\\.ts$', '^src/database/'] },
    },
    { name: 'no-circular', severity: 'error', from: {}, to: { circular: true } },
  ],
  options: { doNotFollow: { path: 'node_modules' }, tsConfig: { fileName: 'tsconfig.json' } },
};
